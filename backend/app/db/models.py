from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
import enum
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class UserPlan(str, enum.Enum):
    guest = 'guest'
    free = 'free'
    pro = 'pro'


class UserStatus(str, enum.Enum):
    active = 'active'
    suspended = 'suspended'
    deleted = 'deleted'


class PhotoStatus(str, enum.Enum):
    UPLOADING = 'UPLOADING'
    READY = 'READY'
    REJECTED = 'REJECTED'
    # The stored original is being removed (PURGING) or is gone (PURGED) under the
    # retention policy; the row, reviews and scores stay.
    PURGING = 'PURGING'
    PURGED = 'PURGED'


class ReviewMode(str, enum.Enum):
    flash = 'flash'
    pro = 'pro'


class TaskStatus(str, enum.Enum):
    PENDING = 'PENDING'
    RUNNING = 'RUNNING'
    SUCCEEDED = 'SUCCEEDED'
    FAILED = 'FAILED'
    EXPIRED = 'EXPIRED'
    DEAD_LETTER = 'DEAD_LETTER'


class ReviewStatus(str, enum.Enum):
    SUCCEEDED = 'SUCCEEDED'
    FAILED = 'FAILED'


class GenerationMode(str, enum.Enum):
    general = 'general'
    review_linked = 'review_linked'


class User(Base):
    __tablename__ = 'users'

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    clerk_user_id: Mapped[str | None] = mapped_column(Text, unique=True)
    avatar_url: Mapped[str | None] = mapped_column(Text)
    public_profile_id: Mapped[str | None] = mapped_column(Text, unique=True)
    public_profile_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    username: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(Text)
    plan: Mapped[UserPlan] = mapped_column(Enum(UserPlan, name='user_plan'), nullable=False, default=UserPlan.free)
    daily_quota_total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    daily_quota_used: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    daily_quota_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    status: Mapped[UserStatus] = mapped_column(Enum(UserStatus, name='user_status'), nullable=False, default=UserStatus.active)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class Photo(Base):
    __tablename__ = 'photos'
    __table_args__ = (
        UniqueConstraint('bucket', 'object_key', name='uq_photos_bucket_object'),
        CheckConstraint('size_bytes > 0', name='chk_photos_size_bytes'),
        CheckConstraint('nsfw_score IS NULL OR (nsfw_score >= 0 AND nsfw_score <= 1)', name='chk_photos_nsfw_score'),
        Index('idx_photos_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_photos_status', 'status'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    upload_id: Mapped[str] = mapped_column(Text, nullable=False)
    bucket: Mapped[str] = mapped_column(Text, nullable=False)
    object_key: Mapped[str] = mapped_column(Text, nullable=False)
    content_type: Mapped[str] = mapped_column(Text, nullable=False)
    size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    checksum_sha256: Mapped[str | None] = mapped_column(Text)
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[PhotoStatus] = mapped_column(Enum(PhotoStatus, name='photo_status'), nullable=False, default=PhotoStatus.UPLOADING)
    exif_data: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    client_meta: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    nsfw_label: Mapped[str | None] = mapped_column(Text)
    nsfw_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 4))
    rejected_reason: Mapped[str | None] = mapped_column(Text)
    original_purged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    original_purge_reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class ReviewTask(Base):
    __tablename__ = 'review_tasks'
    __table_args__ = (
        UniqueConstraint('owner_user_id', 'idempotency_key', name='uq_review_tasks_user_idempotency'),
        Index('idx_review_tasks_status_created', 'status', 'created_at'),
        Index('idx_review_tasks_photo_created', 'photo_id', 'created_at'),
        Index('idx_review_tasks_owner_created', 'owner_user_id', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    photo_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('photos.id'), nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    mode: Mapped[ReviewMode] = mapped_column(Enum(ReviewMode, name='review_mode'), nullable=False)
    status: Mapped[TaskStatus] = mapped_column(Enum(TaskStatus, name='task_status'), nullable=False, default=TaskStatus.PENDING)
    idempotency_key: Mapped[str | None] = mapped_column(Text)
    request_payload: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    max_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error_code: Mapped[str | None] = mapped_column(Text)
    error_message: Mapped[str | None] = mapped_column(Text)
    next_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    claimed_by: Mapped[str | None] = mapped_column(Text)
    last_heartbeat_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    dead_lettered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expire_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    photo: Mapped[Photo] = relationship()


class ReviewCallCost(Base):
    __tablename__ = 'review_call_costs'
    __table_args__ = (
        UniqueConstraint('task_id', 'call_key', name='uq_review_call_costs_task_call_key'),
        Index('idx_review_call_costs_task_created', 'task_id', 'created_at'),
        Index('idx_review_call_costs_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_review_call_costs_stage_outcome_created', 'stage', 'outcome', 'created_at'),
        CheckConstraint("stage IN ('scorer', 'writer', 'pair')", name='chk_review_call_costs_stage'),
        CheckConstraint("outcome IN ('succeeded', 'failed', 'unknown')", name='chk_review_call_costs_outcome'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    task_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('review_tasks.id'), nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    call_key: Mapped[str] = mapped_column(Text, nullable=False)
    stage: Mapped[str] = mapped_column(Text, nullable=False)
    outcome: Mapped[str] = mapped_column(Text, nullable=False)
    model_name: Mapped[str | None] = mapped_column(Text)
    input_tokens: Mapped[int | None] = mapped_column(Integer)
    output_tokens: Mapped[int | None] = mapped_column(Integer)
    cost_usd: Mapped[Decimal | None] = mapped_column(Numeric(12, 6))
    cost_rate_version: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    task: Mapped[ReviewTask] = relationship()


class Review(Base):
    __tablename__ = 'reviews'
    __table_args__ = (
        Index('idx_reviews_photo_created', 'photo_id', 'created_at'),
        Index('idx_reviews_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_reviews_owner_deleted_created', 'owner_user_id', 'deleted_at', 'created_at'),
        Index('idx_reviews_owner_image_type_created', 'owner_user_id', 'image_type', 'created_at'),
        Index('idx_reviews_mode_created', 'mode', 'created_at'),
        Index('idx_reviews_source_review', 'source_review_id'),
        Index(
            'idx_reviews_gallery_public',
            'gallery_added_at',
            'id',
            postgresql_where=text(
                "gallery_visible = TRUE AND gallery_audit_status = 'approved' AND deleted_at IS NULL"
            ),
        ),
        Index(
            'idx_reviews_gallery_recommendation',
            'image_type',
            'final_score',
            'id',
            postgresql_where=text(
                "gallery_visible = TRUE AND gallery_audit_status = 'approved' AND deleted_at IS NULL"
            ),
        ),
        Index('uq_reviews_share_token', 'share_token', unique=True),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    task_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('review_tasks.id'), unique=True)
    photo_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('photos.id'), nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    source_review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    mode: Mapped[ReviewMode] = mapped_column(Enum(ReviewMode, name='review_mode'), nullable=False)
    status: Mapped[ReviewStatus] = mapped_column(Enum(ReviewStatus, name='review_status'), nullable=False)
    image_type: Mapped[str] = mapped_column(Text, nullable=False, default='default', server_default='default')
    schema_version: Mapped[str] = mapped_column(Text, nullable=False, default='1.0')
    result_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    final_score: Mapped[Decimal] = mapped_column(Numeric(4, 2), nullable=False)
    is_public: Mapped[bool] = mapped_column(nullable=False, default=False, server_default='false')
    share_token: Mapped[str | None] = mapped_column(Text)
    favorite: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    gallery_visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    gallery_audit_status: Mapped[str] = mapped_column(Text, nullable=False, default='none', server_default='none')
    gallery_added_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    gallery_rejected_reason: Mapped[str | None] = mapped_column(Text)
    tags_json: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    note: Mapped[str | None] = mapped_column(Text)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    input_tokens: Mapped[int | None] = mapped_column(Integer)
    output_tokens: Mapped[int | None] = mapped_column(Integer)
    cost_usd: Mapped[Decimal | None] = mapped_column(Numeric(12, 6))
    cost_rate_version: Mapped[str | None] = mapped_column(Text)
    latency_ms: Mapped[int | None] = mapped_column(Integer)
    model_name: Mapped[str | None] = mapped_column(Text)
    scorer_model_name: Mapped[str | None] = mapped_column(Text)
    writer_model_name: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class ReviewScoreSnapshot(Base):
    __tablename__ = 'review_score_snapshots'
    __table_args__ = (
        UniqueConstraint('review_id', 'revision_hash', name='uq_review_score_snapshots_revision'),
        CheckConstraint("analysis_type = 'single'", name='chk_review_score_snapshots_analysis_type'),
        CheckConstraint('final_score >= 0 AND final_score <= 10', name='chk_review_score_snapshots_score'),
        Index('idx_review_score_snapshots_review_created', 'review_id', 'created_at'),
        Index('idx_review_score_snapshots_version_mode', 'score_version', 'mode', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    review_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('reviews.id', ondelete='CASCADE'), nullable=False)
    revision_hash: Mapped[str] = mapped_column(Text, nullable=False)
    snapshot_schema_version: Mapped[str] = mapped_column(Text, nullable=False)
    analysis_type: Mapped[str] = mapped_column(Text, nullable=False)
    mode: Mapped[str] = mapped_column(Text, nullable=False)
    image_type: Mapped[str] = mapped_column(Text, nullable=False)
    final_score: Mapped[Decimal] = mapped_column(Numeric(10, 6), nullable=False)
    scores_json: Mapped[dict] = mapped_column(JSONB, nullable=False)
    score_version: Mapped[str | None] = mapped_column(Text)
    score_prompt_version: Mapped[str | None] = mapped_column(Text)
    scorer_model_name: Mapped[str | None] = mapped_column(Text)
    scorer_model_version: Mapped[str | None] = mapped_column(Text)
    scorer_reasoning_effort: Mapped[str | None] = mapped_column(Text)
    scorer_preprocess_version: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ReviewScoreFeedback(Base):
    __tablename__ = 'review_score_feedback'
    __table_args__ = (
        UniqueConstraint('snapshot_id', 'user_id', name='uq_review_score_feedback_snapshot_user'),
        CheckConstraint("verdict IN ('accurate', 'too_high', 'too_low')", name='chk_review_score_feedback_verdict'),
        CheckConstraint("role_at_submission IN ('author', 'community')", name='chk_review_score_feedback_role'),
        CheckConstraint("source_surface IN ('result', 'gallery')", name='chk_review_score_feedback_surface'),
        CheckConstraint("state IN ('active', 'withdrawn')", name='chk_review_score_feedback_state'),
        CheckConstraint('feedback_version >= 1', name='chk_review_score_feedback_version'),
        CheckConstraint("(state = 'active' AND withdrawn_at IS NULL) OR (state = 'withdrawn' AND withdrawn_at IS NOT NULL)", name='chk_review_score_feedback_withdrawn'),
        Index('idx_review_score_feedback_snapshot_role_state', 'snapshot_id', 'role_at_submission', 'state'),
        Index('idx_review_score_feedback_user_created', 'user_id', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    snapshot_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('review_score_snapshots.id', ondelete='CASCADE'), nullable=False)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    role_at_submission: Mapped[str] = mapped_column(Text, nullable=False)
    source_surface: Mapped[str] = mapped_column(Text, nullable=False)
    verdict: Mapped[str] = mapped_column(Text, nullable=False)
    state: Mapped[str] = mapped_column(Text, nullable=False, default='active', server_default='active')
    feedback_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default='1')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PracticeSession(Base):
    __tablename__ = 'practice_sessions'
    __table_args__ = (
        UniqueConstraint('owner_user_id', 'idempotency_key', name='uq_practice_sessions_user_idempotency'),
        Index('idx_practice_sessions_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_practice_sessions_owner_lifecycle_created', 'owner_user_id', 'lifecycle', 'created_at'),
        CheckConstraint("practice_kind IN ('capture_retake', 'edit_revision', 'same_image_recheck')", name='chk_practice_sessions_kind'),
        CheckConstraint("lifecycle IN ('active', 'completed', 'archived')", name='chk_practice_sessions_lifecycle'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    source_review_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('reviews.id'), nullable=False)
    source_photo_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('photos.id'), nullable=False)
    practice_kind: Mapped[str] = mapped_column(Text, nullable=False)
    lifecycle: Mapped[str] = mapped_column(Text, nullable=False, default='active', server_default='active')
    goal_snapshot: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    success_criteria: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    locale: Mapped[str] = mapped_column(Text, nullable=False, default='en', server_default='en')
    idempotency_key: Mapped[str | None] = mapped_column(Text)
    request_hash: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    source_review: Mapped[Review] = relationship(foreign_keys=[source_review_id])
    source_photo: Mapped[Photo] = relationship(foreign_keys=[source_photo_id])


class PracticeSceneGroup(Base):
    __tablename__ = 'practice_scene_groups'
    __table_args__ = (
        UniqueConstraint('session_id', name='uq_practice_scene_groups_session'),
        Index('idx_practice_scene_groups_owner_label', 'owner_user_id', 'label'),
        Index('idx_practice_scene_groups_owner_updated', 'owner_user_id', 'updated_at'),
        CheckConstraint("visibility IN ('private')", name='chk_practice_scene_groups_visibility'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    session_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('practice_sessions.id'), nullable=False)
    label: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    visibility: Mapped[str] = mapped_column(Text, nullable=False, default='private', server_default='private')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    session: Mapped[PracticeSession] = relationship()


class PracticeAttempt(Base):
    __tablename__ = 'practice_attempts'
    __table_args__ = (
        UniqueConstraint('task_id', name='uq_practice_attempts_task'),
        UniqueConstraint('review_id', name='uq_practice_attempts_review'),
        UniqueConstraint('session_id', 'sequence', name='uq_practice_attempts_session_sequence'),
        Index('idx_practice_attempts_session_created', 'session_id', 'created_at'),
        Index('idx_practice_attempts_owner_created', 'owner_user_id', 'created_at'),
        CheckConstraint("attempt_kind IN ('capture_retake', 'edit_revision', 'same_image_recheck')", name='chk_practice_attempts_kind'),
        CheckConstraint('sequence > 0', name='chk_practice_attempts_sequence_positive'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    session_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('practice_sessions.id'), nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    task_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('review_tasks.id'), nullable=False)
    review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    photo_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('photos.id'), nullable=False)
    source_review_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('reviews.id'), nullable=False)
    attempt_kind: Mapped[str] = mapped_column(Text, nullable=False)
    request_hash: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    session: Mapped[PracticeSession] = relationship()
    task: Mapped[ReviewTask] = relationship()
    review: Mapped[Review | None] = relationship(foreign_keys=[review_id])


class PracticeFeedback(Base):
    __tablename__ = 'practice_feedback'
    __table_args__ = (
        Index('idx_practice_feedback_session_created', 'session_id', 'created_at'),
        Index('idx_practice_feedback_owner_created', 'owner_user_id', 'created_at'),
        CheckConstraint("verdict IN ('helpful', 'not_helpful', 'incorrect')", name='chk_practice_feedback_verdict'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    session_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('practice_sessions.id'), nullable=False)
    attempt_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('practice_attempts.id'))
    review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    verdict: Mapped[str] = mapped_column(Text, nullable=False)
    reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ReviewLike(Base):
    __tablename__ = 'review_likes'
    __table_args__ = (
        UniqueConstraint('review_id', 'user_id', name='uq_review_likes_review_user'),
        Index('idx_review_likes_review_created', 'review_id', 'created_at'),
        Index('idx_review_likes_user_created', 'user_id', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    review_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('reviews.id'), nullable=False)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class Announcement(Base):
    __tablename__ = 'announcements'
    __table_args__ = (
        UniqueConstraint('idempotency_key', name='uq_announcements_idempotency_key'),
        Index(
            'uq_announcements_active_update',
            'update_id',
            unique=True,
            postgresql_where=text("update_id IS NOT NULL AND status = 'published'"),
        ),
        Index('idx_announcements_status_published', 'status', 'published_at'),
        CheckConstraint("status IN ('draft', 'published', 'cancelled')", name='chk_announcements_status'),
        CheckConstraint("audience_type IN ('all_existing_users', 'specific_users')", name='chk_announcements_audience_type'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    content_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default='1')
    title_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    summary_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    body_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    cta_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    audience_type: Mapped[str] = mapped_column(Text, nullable=False)
    audience_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(Text, nullable=False, default='draft', server_default='draft')
    idempotency_key: Mapped[str | None] = mapped_column(Text)
    content_fingerprint: Mapped[str] = mapped_column(Text, nullable=False)
    update_id: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[str | None] = mapped_column(Text)
    operation_log_json: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class NotificationPreference(Base):
    __tablename__ = 'notification_preferences'
    __table_args__ = (
        UniqueConstraint('user_id', name='uq_notification_preferences_user'),
    )

    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True)
    likes_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    announcements_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    likes_enabled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    announcements_enabled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class NotificationEvent(Base):
    __tablename__ = 'notification_events'
    __table_args__ = (
        UniqueConstraint('dedupe_key', name='uq_notification_events_dedupe_key'),
        Index('idx_notification_events_status_available', 'status', 'available_at', 'id'),
        Index('idx_notification_events_recipient_occurred', 'recipient_user_id', 'occurred_at'),
        CheckConstraint(
            "status IN ('pending', 'processing', 'delivered', 'suppressed_preferences', 'suppressed_limit', 'suppressed_inactive', 'suppressed_self', 'expired_delivery', 'failed')",
            name='chk_notification_events_status',
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    event_type: Mapped[str] = mapped_column(Text, nullable=False)
    dedupe_key: Mapped[str] = mapped_column(Text, nullable=False)
    schema_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default='1')
    payload_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    recipient_user_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('users.id', ondelete='CASCADE'))
    optional_preference_eligible: Mapped[bool | None] = mapped_column(Boolean)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    status: Mapped[str] = mapped_column(Text, nullable=False, default='pending', server_default='pending')
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default='0')
    available_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error_code: Mapped[str | None] = mapped_column(Text)
    cursor_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)


class Notification(Base):
    __tablename__ = 'notifications'
    __table_args__ = (
        UniqueConstraint('recipient_user_id', 'dedupe_key', name='uq_notifications_recipient_dedupe'),
        Index('idx_notifications_recipient_delivered', 'recipient_user_id', 'delivered_at', 'id'),
        Index(
            'idx_notifications_recipient_unread',
            'recipient_user_id',
            'delivered_at',
            postgresql_where=text('read_at IS NULL AND archived_at IS NULL AND revoked_at IS NULL'),
        ),
        Index('idx_notifications_announcement', 'announcement_id'),
        CheckConstraint("category IN ('system', 'announcement', 'interaction')", name='chk_notifications_category'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    recipient_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    category: Mapped[str] = mapped_column(Text, nullable=False)
    notification_type: Mapped[str] = mapped_column(Text, nullable=False)
    dedupe_key: Mapped[str] = mapped_column(Text, nullable=False)
    template_key: Mapped[str] = mapped_column(Text, nullable=False)
    template_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default='1')
    template_params_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    target_type: Mapped[str | None] = mapped_column(Text)
    target_public_id: Mapped[str | None] = mapped_column(Text)
    announcement_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('announcements.id'))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    delivered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class BlogPostView(Base):
    __tablename__ = 'blog_post_views'
    __table_args__ = (
        CheckConstraint('view_count >= 0', name='chk_blog_post_views_count_non_negative'),
        UniqueConstraint('slug', name='uq_blog_post_views_slug'),
        Index('idx_blog_post_views_count', 'view_count'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    slug: Mapped[str] = mapped_column(Text, nullable=False)
    view_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default='0')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class ReviewTaskEvent(Base):
    __tablename__ = 'review_task_events'
    __table_args__ = (
        Index('idx_review_task_events_task_created', 'task_id', 'created_at'),
        Index('idx_review_task_events_public_created', 'task_public_id', 'created_at'),
        Index('idx_review_task_events_type_created', 'event_type', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    task_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('review_tasks.id', ondelete='CASCADE'), nullable=False)
    task_public_id: Mapped[str] = mapped_column(Text, nullable=False)
    event_type: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False)
    progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error_code: Mapped[str | None] = mapped_column(Text)
    message: Mapped[str | None] = mapped_column(Text)
    payload_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ImageGenerationTask(Base):
    __tablename__ = 'image_generation_tasks'
    __table_args__ = (
        UniqueConstraint('owner_user_id', 'idempotency_key', name='uq_image_generation_tasks_user_idempotency'),
        Index('idx_image_generation_tasks_status_created', 'status', 'created_at'),
        Index('idx_image_generation_tasks_status_next_attempt', 'status', 'next_attempt_at'),
        Index('idx_image_generation_tasks_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_image_generation_tasks_review_created', 'source_review_id', 'created_at'),
        Index(
            'idx_image_generation_tasks_pending_request_event',
            'id',
            postgresql_where=text("request_payload ? 'pending_request_event'"),
        ),
        Index(
            'idx_image_generation_tasks_pending_terminal_event',
            'id',
            postgresql_where=text("request_payload ? 'pending_terminal_event'"),
        ),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    source_photo_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('photos.id'))
    source_review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    status: Mapped[TaskStatus] = mapped_column(Enum(TaskStatus, name='task_status'), nullable=False, default=TaskStatus.PENDING)
    generation_mode: Mapped[str] = mapped_column(Text, nullable=False, default='general', server_default='general')
    intent: Mapped[str] = mapped_column(Text, nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    prompt_hash: Mapped[str] = mapped_column(Text, nullable=False)
    idempotency_key: Mapped[str | None] = mapped_column(Text)
    request_payload: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default='0')
    max_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=2, server_default='2')
    progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default='0')
    error_code: Mapped[str | None] = mapped_column(Text)
    error_message: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    next_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    claimed_by: Mapped[str | None] = mapped_column(Text)
    last_heartbeat_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class GeneratedImage(Base):
    __tablename__ = 'generated_images'
    __table_args__ = (
        Index('idx_generated_images_owner_created', 'owner_user_id', 'created_at'),
        Index('idx_generated_images_task', 'task_id'),
        Index('idx_generated_images_review_created', 'source_review_id', 'created_at'),
        Index('idx_generated_images_object', 'object_bucket', 'object_key'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    task_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('image_generation_tasks.id'))
    owner_user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    source_photo_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('photos.id'))
    source_review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    object_bucket: Mapped[str] = mapped_column(Text, nullable=False)
    object_key: Mapped[str] = mapped_column(Text, nullable=False)
    content_type: Mapped[str] = mapped_column(Text, nullable=False, default='image/webp', server_default='image/webp')
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    intent: Mapped[str] = mapped_column(Text, nullable=False)
    generation_mode: Mapped[str] = mapped_column(Text, nullable=False, default='general', server_default='general')
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    revised_prompt: Mapped[str | None] = mapped_column(Text)
    model_name: Mapped[str] = mapped_column(Text, nullable=False)
    model_snapshot: Mapped[str | None] = mapped_column(Text)
    quality: Mapped[str] = mapped_column(Text, nullable=False)
    size: Mapped[str] = mapped_column(Text, nullable=False)
    output_format: Mapped[str] = mapped_column(Text, nullable=False)
    input_text_tokens: Mapped[int | None] = mapped_column(Integer)
    input_image_tokens: Mapped[int | None] = mapped_column(Integer)
    output_image_tokens: Mapped[int | None] = mapped_column(Integer)
    cost_usd: Mapped[Decimal | None] = mapped_column(Numeric(12, 6))
    credits_charged: Mapped[int] = mapped_column(Integer, nullable=False)
    template_key: Mapped[str | None] = mapped_column(Text)
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    object_purged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class UsageLedger(Base):
    __tablename__ = 'usage_ledger'
    __table_args__ = (
        Index('idx_usage_ledger_user_bill_date', 'user_id', 'bill_date'),
        Index('idx_usage_ledger_type_bill_date', 'usage_type', 'bill_date'),
        Index('idx_usage_ledger_user_type', 'user_id', 'usage_type'),
        UniqueConstraint('billing_purchase_id', 'billing_action', name='uq_usage_ledger_purchase_action'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    review_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('reviews.id'))
    task_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('review_tasks.id'))
    billing_purchase_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('billing_purchases.id'))
    billing_action: Mapped[str | None] = mapped_column(Text)
    usage_type: Mapped[str] = mapped_column(Text, nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    unit: Mapped[str] = mapped_column(Text, nullable=False)
    bill_date: Mapped[date] = mapped_column(Date, nullable=False)
    metadata_json: Mapped[dict] = mapped_column('metadata', JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ReviewQuotaReservation(Base):
    __tablename__ = 'review_quota_reservations'
    __table_args__ = (
        Index('idx_review_quota_reservations_user_day_status', 'user_id', 'bill_date', 'status'),
        CheckConstraint("status IN ('held', 'consumed', 'released')", name='chk_review_quota_reservations_status'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    task_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('review_tasks.id', ondelete='CASCADE'), unique=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    mode: Mapped[str] = mapped_column(Text, nullable=False)
    bill_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class GenerationCreditReservation(Base):
    __tablename__ = 'generation_credit_reservations'
    __table_args__ = (
        UniqueConstraint('generation_task_id', name='uq_generation_credit_reservations_task'),
        UniqueConstraint('consumed_usage_ledger_id', name='uq_generation_credit_reservations_consumed_ledger'),
        CheckConstraint("status IN ('held', 'consumed', 'released')", name='chk_generation_credit_reservations_status'),
        CheckConstraint('credits > 0', name='chk_generation_credit_reservations_credits_positive'),
        CheckConstraint('bill_period_end > bill_period_start', name='chk_generation_credit_reservations_period'),
        Index('idx_generation_credit_reservations_user_period_status', 'user_id', 'bill_period_start', 'status'),
        Index('idx_generation_credit_reservations_status_created', 'status', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    generation_task_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('image_generation_tasks.id'), nullable=False)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    credits: Mapped[int] = mapped_column(Integer, nullable=False)
    bill_period_start: Mapped[date] = mapped_column(Date, nullable=False)
    bill_period_end: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default='held', server_default='held')
    consumed_usage_ledger_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('usage_ledger.id'))
    release_reason: Mapped[str | None] = mapped_column(Text)
    held_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class BillingSubscription(Base):
    __tablename__ = 'billing_subscriptions'
    __table_args__ = (
        Index('uq_billing_subscriptions_provider_subscription', 'provider', 'provider_subscription_id', unique=True),
        Index('idx_billing_subscriptions_user_provider', 'user_id', 'provider'),
        Index('idx_billing_subscriptions_provider_customer', 'provider_customer_id'),
        Index('idx_billing_subscriptions_status_updated', 'status', 'updated_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    provider: Mapped[str] = mapped_column(Text, nullable=False, default='lemonsqueezy')
    purchase_kind: Mapped[str | None] = mapped_column(Text)
    paid_through: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    superseded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    billing_owner: Mapped[str | None] = mapped_column(Text)
    provider_customer_id: Mapped[str | None] = mapped_column(Text)
    provider_order_id: Mapped[str | None] = mapped_column(Text)
    provider_subscription_id: Mapped[str | None] = mapped_column(Text)
    store_id: Mapped[str | None] = mapped_column(Text)
    product_id: Mapped[str | None] = mapped_column(Text)
    variant_id: Mapped[str | None] = mapped_column(Text)
    product_name: Mapped[str | None] = mapped_column(Text)
    variant_name: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, nullable=False, default='pending')
    user_email: Mapped[str | None] = mapped_column(Text)
    cancelled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    test_mode: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    renews_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    trial_ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    update_payment_method_url: Mapped[str | None] = mapped_column(Text)
    customer_portal_url: Mapped[str | None] = mapped_column(Text)
    customer_portal_update_subscription_url: Mapped[str | None] = mapped_column(Text)
    last_event_name: Mapped[str | None] = mapped_column(Text)
    last_event_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_invoice_id: Mapped[str | None] = mapped_column(Text)
    last_payment_status: Mapped[str | None] = mapped_column(Text)
    last_payment_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    raw_payload: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class BillingCustomerLink(Base):
    __tablename__ = 'billing_customer_links'
    __table_args__ = (
        UniqueConstraint('provider', 'account_id', 'test_mode', 'customer_id', name='uq_billing_customer_external'),
        UniqueConstraint('provider', 'account_id', 'test_mode', 'user_id', name='uq_billing_customer_user'),
    )

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, 'sqlite'), primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'))
    provider: Mapped[str] = mapped_column(Text)
    account_id: Mapped[str] = mapped_column(Text)
    test_mode: Mapped[bool] = mapped_column(Boolean)
    customer_id: Mapped[str] = mapped_column(Text)


class BillingMigrationLink(Base):
    __tablename__ = 'billing_migration_links'
    __table_args__ = (
        UniqueConstraint('test_mode', 'ls_subscription_id', name='uq_billing_migration_source'),
        UniqueConstraint('account_id', 'test_mode', 'stripe_subscription_id', name='uq_billing_migration_target'),
        CheckConstraint("status IN ('pending','migrated','failed','opted_out')", name='chk_billing_migration_status'),
    )

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, 'sqlite'), primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'))
    account_id: Mapped[str] = mapped_column(Text)
    test_mode: Mapped[bool] = mapped_column(Boolean)
    ls_customer_id: Mapped[str] = mapped_column(Text)
    ls_subscription_id: Mapped[str] = mapped_column(Text)
    stripe_customer_id: Mapped[str] = mapped_column(Text)
    stripe_subscription_id: Mapped[str | None] = mapped_column(Text)
    batch: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, default='pending', server_default='pending')
    cutover_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    snapshot_json: Mapped[dict] = mapped_column(JSONB, default=dict)


class BillingPurchase(Base):
    __tablename__ = 'billing_purchases'
    __table_args__ = (
        UniqueConstraint('provider', 'account_id', 'test_mode', 'provider_session_id', name='uq_purchase_session'),
        UniqueConstraint('provider', 'account_id', 'test_mode', 'payment_intent_id', name='uq_purchase_intent'),
        UniqueConstraint('provider', 'account_id', 'test_mode', 'invoice_id', name='uq_purchase_invoice'),
        Index('idx_purchase_user_sku_status', 'user_id', 'sku', 'status'),
    )

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, 'sqlite'), primary_key=True)
    public_id: Mapped[str] = mapped_column(Text, unique=True, default=lambda: str(uuid4()))
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'))
    provider: Mapped[str] = mapped_column(Text)
    account_id: Mapped[str] = mapped_column(Text)
    test_mode: Mapped[bool] = mapped_column(Boolean)
    sku: Mapped[str] = mapped_column(Text)
    checkout_method: Mapped[str] = mapped_column(Text, default='managed', server_default='managed')
    price_id: Mapped[str] = mapped_column(Text)
    product_id: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(Text, default='pending', server_default='pending')
    provider_session_id: Mapped[str | None] = mapped_column(Text)
    payment_intent_id: Mapped[str | None] = mapped_column(Text)
    invoice_id: Mapped[str | None] = mapped_column(Text)
    customer_id: Mapped[str | None] = mapped_column(Text)
    subscription_id: Mapped[str | None] = mapped_column(Text)
    amount_total: Mapped[int | None] = mapped_column(Integer)
    currency: Mapped[str | None] = mapped_column(Text)
    refunded_amount: Mapped[int] = mapped_column(Integer, default=0, server_default='0')
    fulfilled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    refunded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class BillingRefund(Base):
    __tablename__ = 'billing_refunds'
    __table_args__ = (UniqueConstraint('purchase_id', 'provider_refund_id', name='uq_purchase_refund'),)

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, 'sqlite'), primary_key=True)
    purchase_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('billing_purchases.id'))
    provider_refund_id: Mapped[str] = mapped_column(Text)
    amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(Text)


class BillingActivationCode(Base):
    __tablename__ = 'billing_activation_codes'
    __table_args__ = (
        UniqueConstraint('code_hash', name='uq_billing_activation_codes_hash'),
        CheckConstraint('duration_days > 0', name='chk_billing_activation_codes_duration_days'),
        Index('idx_billing_activation_codes_prefix', 'code_prefix'),
        Index('idx_billing_activation_codes_batch_created', 'batch_id', 'created_at'),
        Index('idx_billing_activation_codes_redeemed', 'redeemed_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    code_hash: Mapped[str] = mapped_column(Text, nullable=False)
    code_prefix: Mapped[str] = mapped_column(Text, nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False, default=30, server_default='30')
    source: Mapped[str] = mapped_column(Text, nullable=False, default='ifdian', server_default='ifdian')
    batch_id: Mapped[str | None] = mapped_column(Text)
    note: Mapped[str | None] = mapped_column(Text)
    redeemed_by_user_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('users.id'))
    redeemed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    disabled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class BillingWebhookEvent(Base):
    __tablename__ = 'billing_webhook_events'
    __table_args__ = (
        Index('uq_billing_webhook_events_provider_hash', 'provider', 'event_hash', unique=True),
        UniqueConstraint('provider', 'account_id', 'test_mode', 'provider_event_id', name='uq_billing_event_external'),
        Index('idx_billing_webhook_events_provider_created', 'provider', 'created_at'),
        Index('idx_billing_webhook_events_event_name_created', 'event_name', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    provider: Mapped[str] = mapped_column(Text, nullable=False, default='lemonsqueezy')
    event_name: Mapped[str] = mapped_column(Text, nullable=False)
    event_hash: Mapped[str] = mapped_column(Text, nullable=False)
    provider_event_id: Mapped[str | None] = mapped_column(Text)
    account_id: Mapped[str | None] = mapped_column(Text)
    resource_type: Mapped[str | None] = mapped_column(Text)
    resource_id: Mapped[str | None] = mapped_column(Text)
    test_mode: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    outcome: Mapped[str | None] = mapped_column(Text)
    user_id: Mapped[int | None] = mapped_column(BigInteger, ForeignKey('users.id'))
    payload_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class RateLimitCounter(Base):
    __tablename__ = 'rate_limit_counters'
    __table_args__ = (
        UniqueConstraint('scope', 'scope_key', 'endpoint', 'window_start', 'window_seconds', name='uq_rate_limit_window'),
        Index('idx_rate_limit_scope_window', 'scope', 'scope_key', 'window_start'),
        Index('idx_rate_limit_window_start', 'window_start'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    scope: Mapped[str] = mapped_column(Text, nullable=False)
    scope_key: Mapped[str] = mapped_column(Text, nullable=False)
    endpoint: Mapped[str | None] = mapped_column(Text)
    window_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    window_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    hit_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class IdempotencyKey(Base):
    __tablename__ = 'idempotency_keys'
    __table_args__ = (
        UniqueConstraint('user_id', 'endpoint', 'idempotency_key', name='uq_idempotency_user_endpoint_key'),
        Index('idx_idempotency_expire_at', 'expire_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey('users.id'), nullable=False)
    endpoint: Mapped[str] = mapped_column(Text, nullable=False)
    idempotency_key: Mapped[str] = mapped_column(Text, nullable=False)
    request_hash: Mapped[str] = mapped_column(Text, nullable=False)
    http_status: Mapped[int | None] = mapped_column(Integer)
    response_json: Mapped[dict | None] = mapped_column(JSONB)
    expire_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ApiRequestLog(Base):
    __tablename__ = 'api_request_logs'
    __table_args__ = (
        Index('idx_api_request_logs_created', 'created_at'),
        Index('idx_api_request_logs_user_created', 'user_public_id', 'created_at'),
        Index('idx_api_request_logs_ip_created', 'client_ip', 'created_at'),
        Index('idx_api_request_logs_path_created', 'path', 'created_at'),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    request_id: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    method: Mapped[str] = mapped_column(Text, nullable=False)
    path: Mapped[str] = mapped_column(Text, nullable=False)
    query_string: Mapped[str | None] = mapped_column(Text)
    endpoint: Mapped[str | None] = mapped_column(Text)
    client_ip: Mapped[str | None] = mapped_column(Text)
    user_public_id: Mapped[str | None] = mapped_column(Text)
    user_agent: Mapped[str | None] = mapped_column(Text)
    request_body: Mapped[str | None] = mapped_column(Text)
    status_code: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class ProductAnalyticsEvent(Base):
    __tablename__ = 'product_analytics_events'
    __table_args__ = (
        Index('idx_product_analytics_events_name_created', 'event_name', 'created_at'),
        Index('idx_product_analytics_events_source_created', 'source', 'created_at'),
        Index('idx_product_analytics_events_plan_created', 'plan', 'created_at'),
        Index('idx_product_analytics_events_user_created', 'user_public_id', 'created_at'),
        Index('idx_product_analytics_events_device_created', 'device_id', 'created_at'),
        Index('uq_product_analytics_events_dedupe_key', 'dedupe_key', unique=True),
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    event_name: Mapped[str] = mapped_column(Text, nullable=False)
    user_public_id: Mapped[str | None] = mapped_column(Text)
    plan: Mapped[str] = mapped_column(Text, nullable=False, default='guest', server_default='guest')
    device_id: Mapped[str | None] = mapped_column(Text)
    session_id: Mapped[str | None] = mapped_column(Text)
    source: Mapped[str] = mapped_column(Text, nullable=False, default='unknown', server_default='unknown')
    page_path: Mapped[str | None] = mapped_column(Text)
    locale: Mapped[str | None] = mapped_column(Text)
    dedupe_key: Mapped[str | None] = mapped_column(Text)
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
