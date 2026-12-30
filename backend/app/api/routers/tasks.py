from __future__ import annotations

import secrets
from typing import Literal

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.api.deps import CurrentActor, get_current_actor, get_db, get_optional_actor, rate_limit_endpoint
from app.core.config import settings
from app.core.errors import api_error
from app.db.models import ImageGenerationTask, Review, ReviewTask, ReviewTaskEvent, TaskStatus, UserPlan
from app.schemas import ActiveTask, InternalTaskExecuteRequest, TaskStatusResponse
from app.services.guard import enforce_guest_api_rate_limit, guest_rate_limit_scope_key
from app.services.image_generation_task_processor import process_image_generation_task
from app.services.review_task_processor import (
    process_review_task,
    public_task_error_message,
    review_task_failure_stage,
)

router = APIRouter(tags=['tasks'])


def _is_retryable_task_error(task: ReviewTask) -> bool:
    if not task.error_code:
        return False
    if task.status == TaskStatus.PENDING and task.next_attempt_at is not None:
        return True
    if task.status == TaskStatus.RUNNING:
        return True
    return False


def _serialize_task_status(task: ReviewTask, review: Review | None = None) -> dict:
    error = None
    if task.error_code or task.error_message:
        retryable = _is_retryable_task_error(task)
        error = {
            'code': task.error_code,
            'message': public_task_error_message(task.error_code, retryable=retryable),
            'retryable': retryable,
            'timeout': task.error_code in {'TASK_EXPIRED', 'TASK_STALLED'},
            'failure_stage': review_task_failure_stage(task.error_code),
            'quota_charged': False,
        }
    return {
        'task_id': task.public_id,
        'status': task.status.value,
        'progress': task.progress,
        'review_id': review.public_id if review else None,
        'attempt_count': task.attempt_count,
        'max_attempts': task.max_attempts,
        'next_attempt_at': task.next_attempt_at,
        'last_heartbeat_at': task.last_heartbeat_at,
        'started_at': task.started_at,
        'finished_at': task.finished_at,
        'error': error,
    }


def _load_task_snapshot(db: Session, *, task_id: str, owner_user_id: int) -> tuple[ReviewTask | None, Review | None, ReviewTaskEvent | None]:
    task = db.query(ReviewTask).filter(ReviewTask.public_id == task_id, ReviewTask.owner_user_id == owner_user_id).first()
    if task is None:
        return None, None, None

    review = db.query(Review).filter(Review.task_id == task.id).first()
    latest_event = (
        db.query(ReviewTaskEvent)
        .filter(ReviewTaskEvent.task_id == task.id)
        .order_by(ReviewTaskEvent.created_at.desc(), ReviewTaskEvent.id.desc())
        .first()
    )
    return task, review, latest_event


@router.get('/me/active-tasks')
def list_active_tasks(
    kind: Literal['review', 'generation'],
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    actor: CurrentActor | None = Depends(get_optional_actor),
) -> list[ActiveTask]:
    """Locate unfinished work without opening history or creating a guest."""
    response.headers['Cache-Control'] = 'private, no-store'
    if actor is None:
        raise api_error(status.HTTP_401_UNAUTHORIZED, 'AUTH_MISSING', 'Sign in to check tasks')
    if actor.plan == UserPlan.guest:
        enforce_guest_api_rate_limit(db, actor, rate_limit_endpoint(request), guest_rate_limit_scope_key(request, actor.user))
        db.commit()

    model = ReviewTask if kind == 'review' else ImageGenerationTask
    fields = [model.public_id, model.status, model.progress, model.created_at]
    if kind == 'review':
        fields.append(ReviewTask.mode)
    rows = (
        db.query(*fields)
        .filter(model.owner_user_id == actor.user.id, model.status.in_((TaskStatus.PENDING, TaskStatus.RUNNING)))
        .order_by(model.created_at.desc(), model.id.desc())
        .limit(20)
        .all()
    )
    return [
        ActiveTask(
            task_id=row.public_id,
            status=row.status.value,
            progress=row.progress,
            created_at=row.created_at,
            mode=row.mode.value if kind == 'review' else None,
        )
        for row in rows
    ]


@router.get('/tasks/{task_id}', response_model=TaskStatusResponse)
def get_task_status(
    task_id: str,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    actor: CurrentActor = Depends(get_current_actor),
):
    task, review, _latest_event = _load_task_snapshot(db, task_id=task_id, owner_user_id=actor.user.id)
    if task is None:
        raise api_error(status.HTTP_404_NOT_FOUND, 'TASK_NOT_FOUND', 'Task not found')
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    return TaskStatusResponse(**_serialize_task_status(task, review))


@router.post('/internal/tasks/reviews/execute')
def execute_review_task(payload: InternalTaskExecuteRequest, request: Request):
    if not settings.cloud_tasks_enabled:
        raise api_error(status.HTTP_404_NOT_FOUND, 'TASK_DISPATCH_DISABLED', 'Cloud Tasks execution is not enabled')
    header_secret = request.headers.get('X-Task-Dispatch-Secret', '')
    if not secrets.compare_digest(header_secret, settings.cloud_tasks_secret):
        raise api_error(status.HTTP_401_UNAUTHORIZED, 'TASK_DISPATCH_UNAUTHORIZED', 'Invalid task dispatch secret')
    result = process_review_task(payload.task_id, worker_name='cloud-tasks')
    if result.get('result') == 'delayed':
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, 'TASK_RETRY_NOT_READY', 'Task is scheduled for a later retry')
    return result


@router.post('/internal/tasks/generations/execute')
def execute_image_generation_task(payload: InternalTaskExecuteRequest, request: Request):
    if not settings.cloud_tasks_enabled:
        raise api_error(status.HTTP_404_NOT_FOUND, 'TASK_DISPATCH_DISABLED', 'Cloud Tasks execution is not enabled')
    header_secret = request.headers.get('X-Task-Dispatch-Secret', '')
    if not secrets.compare_digest(header_secret, settings.cloud_tasks_secret):
        raise api_error(status.HTTP_401_UNAUTHORIZED, 'TASK_DISPATCH_UNAUTHORIZED', 'Invalid task dispatch secret')
    result = process_image_generation_task(payload.task_id, worker_name='cloud-tasks')
    if result.get('result') == 'delayed':
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, 'TASK_RETRY_NOT_READY', 'Task is scheduled for a later retry')
    if result.get('reason') == 'lease_mismatch':
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, 'TASK_ALREADY_RUNNING', 'Task is already running')
    return result
