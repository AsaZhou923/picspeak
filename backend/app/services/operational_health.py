from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Iterable

from app.core.config import settings


TASK_KINDS = ('review', 'generation')
TASK_STATUSES = ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'DEAD_LETTER', 'EXPIRED')
CHECKOUT_EVENTS = {'checkout_started', 'credit_pack_checkout_started'}


@dataclass(slots=True)
class OperationalTaskSample:
    kind: str
    status: str
    created_at: datetime
    updated_at: datetime | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    next_attempt_at: datetime | None = None
    last_heartbeat_at: datetime | None = None
    error_code: str | None = None
    error_message: str | None = None


@dataclass(slots=True)
class OperationalCostSample:
    kind: str
    created_at: datetime
    cost_usd: Decimal | float | int | None = None
    cost_rate_version: str | None = None
    credits_charged: Decimal | float | int | None = None
    quality: str | None = None
    size: str | None = None


@dataclass(slots=True)
class UsageLedgerSample:
    usage_type: str
    amount: Decimal | float | int
    unit: str
    bill_date: date
    metadata: dict[str, Any] | None = None


@dataclass(slots=True)
class GenerationCreditReservationSample:
    status: str
    credits: Decimal | float | int
    bill_period_start: date
    bill_period_end: date
    created_at: datetime


@dataclass(slots=True)
class PaymentEventSample:
    event_name: str
    created_at: datetime
    source: str = 'analytics'
    outcome: str | None = None
    processed_at: datetime | None = None
    metadata: dict[str, Any] | None = None


@dataclass(slots=True)
class GalleryAuditSample:
    review_id: str
    created_at: datetime
    gallery_visible: bool
    gallery_audit_status: str
    has_thumbnail: bool
    summary: str | None = None


def _as_utc_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _money(value: Decimal | float | int | None) -> float:
    if value is None:
        return 0.0
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def _is_credit_refund_entry(entry: Any) -> bool:
    # Refund revocations are positive ledger rows but are not generation spend.
    metadata = getattr(entry, 'metadata_json', None) or {}
    return metadata.get('grant_type') == 'lemonsqueezy_credit_pack_refund'


def _status_value(value: str) -> str:
    normalized = str(value or '').strip().upper()
    return normalized if normalized in TASK_STATUSES else 'UNKNOWN'


def _kind_value(value: str) -> str:
    normalized = str(value or '').strip().lower()
    return normalized if normalized in TASK_KINDS else 'unknown'


def _reservation_status(value: str) -> str:
    return str(value or '').strip().lower()


def _in_datetime_window(value: datetime, start_date: date, end_date: date) -> bool:
    current = _as_utc_datetime(value).date()
    return start_date <= current <= end_date


def _failure_cluster(error_code: str | None, error_message: str | None) -> str:
    haystack = f'{error_code or ""} {error_message or ""}'.lower()
    if any(token in haystack for token in ('storage', 's3', 'object', 'thumbnail', 'upload')):
        return 'storage'
    if any(token in haystack for token in ('openai', 'ai_', 'model', 'prompt', 'generation')):
        return 'ai'
    if any(token in haystack for token in ('quota', 'credit', 'exhausted', 'limit')):
        return 'quota'
    if any(token in haystack for token in ('auth', 'permission', 'forbidden', 'unauthorized', 'user_not_found')):
        return 'auth'
    if any(token in haystack for token in ('schema', 'json', 'parse', 'validation', 'payload')):
        return 'schema'
    if any(token in haystack for token in ('network', 'timeout', 'connection', '503', '502')):
        return 'network'
    if any(token in haystack for token in ('worker', 'dispatch', 'stalled', 'dead_letter', 'expired')):
        return 'worker'
    return 'unknown'


def _avg_seconds(tasks: Iterable[OperationalTaskSample]) -> float:
    durations: list[float] = []
    for task in tasks:
        if task.started_at is None or task.finished_at is None:
            continue
        started_at = _as_utc_datetime(task.started_at)
        finished_at = _as_utc_datetime(task.finished_at)
        if finished_at >= started_at:
            durations.append((finished_at - started_at).total_seconds())
    if not durations:
        return 0.0
    return round(sum(durations) / len(durations), 1)


def build_operational_health_snapshot(
    *,
    tasks: list[OperationalTaskSample],
    costs: list[OperationalCostSample],
    ledger_entries: list[UsageLedgerSample],
    payment_events: list[PaymentEventSample],
    gallery_audit_samples: list[GalleryAuditSample],
    credit_reservations: list[GenerationCreditReservationSample] | None = None,
    start_date: date,
    end_date: date,
    now: datetime | None = None,
    pending_timeout_minutes: int = 20,
    running_timeout_minutes: int = 15,
    notification_health: dict[str, Any] | None = None,
    billing_exceptions: dict[str, dict] | None = None,
    oldest_pending_seconds_override: dict[str, float | None] | None = None,
    worker_health: dict[str, Any] | None = None,
) -> dict[str, Any]:
    now_utc = _as_utc_datetime(now or datetime.now(timezone.utc))
    period_tasks = [
        task
        for task in tasks
        if _in_datetime_window(task.created_at, start_date, end_date)
        or (
            _status_value(task.status) in {'PENDING', 'RUNNING'}
            and _as_utc_datetime(task.created_at).date() <= end_date
        )
    ]
    period_costs = [cost for cost in costs if _in_datetime_window(cost.created_at, start_date, end_date)]
    period_ledger = [entry for entry in ledger_entries if start_date <= entry.bill_date <= end_date]
    period_reservations = [
        reservation
        for reservation in (credit_reservations or [])
        if _in_datetime_window(reservation.created_at, start_date, end_date)
        or (
            _reservation_status(reservation.status) == 'held'
            and reservation.bill_period_start <= end_date
            and reservation.bill_period_end > start_date
        )
    ]
    period_payments = [event for event in payment_events if _in_datetime_window(event.created_at, start_date, end_date)]

    task_rows: dict[str, dict[str, Any]] = {}
    stale_pending: list[OperationalTaskSample] = []
    stale_running: list[OperationalTaskSample] = []
    failed_tasks: list[OperationalTaskSample] = []

    for kind in TASK_KINDS:
        kind_tasks = [task for task in period_tasks if _kind_value(task.kind) == kind]
        status_counts = Counter(_status_value(task.status) for task in kind_tasks)
        kind_stale_pending = [
            task
            for task in kind_tasks
            if _status_value(task.status) == 'PENDING'
            and now_utc - _as_utc_datetime(task.next_attempt_at or task.created_at) > timedelta(minutes=pending_timeout_minutes)
        ]
        kind_stale_running = [
            task
            for task in kind_tasks
            if _status_value(task.status) == 'RUNNING'
            and now_utc - _as_utc_datetime(task.last_heartbeat_at or task.started_at or task.updated_at or task.created_at)
            > timedelta(minutes=running_timeout_minutes)
        ]
        kind_failed = [
            task
            for task in kind_tasks
            if _status_value(task.status) in {'FAILED', 'DEAD_LETTER'} or task.error_code
        ]
        stale_pending.extend(kind_stale_pending)
        stale_running.extend(kind_stale_running)
        failed_tasks.extend(kind_failed)

        kind_pending = [task for task in kind_tasks if _status_value(task.status) == 'PENDING']
        oldest_pending_seconds: float | None = None
        if oldest_pending_seconds_override is not None and kind in oldest_pending_seconds_override:
            oldest_pending_seconds = oldest_pending_seconds_override[kind]
        elif kind_pending:
            oldest_created = min(_as_utc_datetime(task.created_at) for task in kind_pending)
            oldest_pending_seconds = round(max(0.0, (now_utc - oldest_created).total_seconds()), 1)

        task_rows[kind] = {
            'total': len(kind_tasks),
            'by_status': {status: status_counts.get(status, 0) for status in TASK_STATUSES},
            'stale_pending': len(kind_stale_pending),
            'stale_running': len(kind_stale_running),
            'oldest_pending_seconds': oldest_pending_seconds,
            'failed_or_dead_letter': len(kind_failed),
            'failure_rate': round(len(kind_failed) / len(kind_tasks), 4) if kind_tasks else 0.0,
            'avg_processing_seconds': _avg_seconds(kind_tasks),
        }

    failure_clusters = Counter(_failure_cluster(task.error_code, task.error_message) for task in failed_tasks)
    top_failure_reasons = Counter(
        f"{_kind_value(task.kind)}:{task.error_code or 'missing_error_code'}"
        for task in failed_tasks
    )

    review_cost_usd = sum(_money(cost.cost_usd) for cost in period_costs if _kind_value(cost.kind) == 'review')
    generation_cost_usd = sum(_money(cost.cost_usd) for cost in period_costs if _kind_value(cost.kind) == 'generation')
    review_cost_missing = sum(
        1
        for cost in period_costs
        if _kind_value(cost.kind) == 'review'
        and (cost.cost_usd is None or not str(cost.cost_rate_version or '').strip())
    )
    generated_credits = sum(_money(cost.credits_charged) for cost in period_costs if _kind_value(cost.kind) == 'generation')
    ledger_credits_consumed = sum(
        _money(entry.amount)
        for entry in period_ledger
        if entry.usage_type == 'image_generation_credit' and _money(entry.amount) > 0
        and not _is_credit_refund_entry(entry)
    )
    ledger_credits_refunded = sum(
        _money(entry.amount)
        for entry in period_ledger
        if entry.usage_type == 'image_generation_credit' and _is_credit_refund_entry(entry)
    )
    ledger_credits_granted = sum(
        abs(_money(entry.amount))
        for entry in period_ledger
        if entry.usage_type == 'image_generation_credit' and _money(entry.amount) < 0
    )
    review_quota_used = sum(
        _money(entry.amount)
        for entry in period_ledger
        if entry.usage_type == 'review_request'
    )
    reservation_rows = {
        status: {
            'count': sum(
                1
                for reservation in period_reservations
                if _reservation_status(reservation.status) == status
            ),
            'credits': round(
                sum(
                    _money(reservation.credits)
                    for reservation in period_reservations
                    if _reservation_status(reservation.status) == status
                ),
                2,
            ),
        }
        for status in ('held', 'consumed', 'released')
    }

    checkout_started = sum(
        1
        for event in period_payments
        if event.source == 'analytics' and event.event_name in CHECKOUT_EVENTS
    )
    paid_success = sum(
        1
        for event in period_payments
        if event.source == 'analytics' and event.event_name == 'paid_success'
    )
    webhook_events = [event for event in period_payments if event.source == 'webhook']
    processed_webhooks = [
        event for event in webhook_events if event.processed_at is not None
    ]

    visible_gallery = [sample for sample in gallery_audit_samples if sample.gallery_visible]
    approved_gallery = [
        sample for sample in visible_gallery if sample.gallery_audit_status.strip().lower() == 'approved'
    ]
    rejected_gallery = [
        sample for sample in gallery_audit_samples if sample.gallery_audit_status.strip().lower() == 'rejected'
    ]
    thumbnail_missing = [sample for sample in approved_gallery if not sample.has_thumbnail]
    summary_missing = [sample for sample in approved_gallery if not str(sample.summary or '').strip()]

    warnings: list[str] = []
    if stale_pending:
        warnings.append('pending_tasks_stale')
    if stale_running:
        warnings.append('running_tasks_stale')
    if any(row['by_status']['DEAD_LETTER'] for row in task_rows.values()):
        warnings.append('dead_letter_tasks_present')
    if checkout_started > 0 and paid_success == 0:
        warnings.append('checkout_without_paid_success')
    if len(webhook_events) > len(processed_webhooks):
        warnings.append('unprocessed_billing_webhooks')
    if thumbnail_missing:
        warnings.append('public_gallery_thumbnail_missing')
    if summary_missing:
        warnings.append('public_gallery_summary_missing')
    if review_cost_missing:
        warnings.append('review_cost_missing')
    notifications = notification_health or {
        'status': 'unavailable',
        'pending_count': 0,
        'failed_count': 0,
        'last_successful_processed_at': None,
        'stale_pending_over_5m': False,
        'failed_events_present': False,
    }
    if notifications.get('stale_pending_over_5m'):
        warnings.append('notification_sweep_stale')
    if notifications.get('failed_events_present'):
        warnings.append('notification_events_failed')

    # The worker heartbeat lives in the worker process's memory. A snapshot built
    # elsewhere (e.g. the standalone exporter) cannot observe it, so it says so
    # instead of reporting "unknown" as if it were a measurement.
    pending_alert_threshold = int(settings.worker_pending_task_alert_threshold_seconds)
    worker_section: dict[str, Any] = {
        'status': 'not_observable',
        'heartbeat_observable': False,
        'enabled': None,
        'running': None,
        'heartbeat_stale': None,
        'last_loop_at': None,
        'last_loop_age_seconds': None,
        'last_error': None,
        'last_error_at': None,
        'oldest_pending_review_seconds': task_rows['review']['oldest_pending_seconds'],
        'oldest_pending_generation_seconds': task_rows['generation']['oldest_pending_seconds'],
        'pending_alert_threshold_seconds': pending_alert_threshold,
    }
    if worker_health:
        worker_section['heartbeat_observable'] = True
        worker_section.update(worker_health)
        worker_section['oldest_pending_review_seconds'] = task_rows['review']['oldest_pending_seconds']
        worker_section['oldest_pending_generation_seconds'] = task_rows['generation']['oldest_pending_seconds']
        if 'status' not in worker_health:
            if worker_section.get('heartbeat_stale'):
                worker_section['status'] = 'stale'
            elif worker_section.get('running'):
                worker_section['status'] = 'running'
            elif worker_section.get('enabled') is False:
                worker_section['status'] = 'disabled'
    if worker_section.get('heartbeat_stale') is True:
        warnings.append('worker_heartbeat_stale')
    # Cross-process signal: a backlog older than the alert threshold is visible
    # from any process that can read the database, whether or not a worker is alive.
    pending_ages = [
        age
        for age in (worker_section['oldest_pending_review_seconds'], worker_section['oldest_pending_generation_seconds'])
        if isinstance(age, (int, float))
    ]
    if pending_ages and max(pending_ages) > pending_alert_threshold:
        warnings.append('pending_task_backlog_stale')

    billing_alerts = {name for name, metric in (billing_exceptions or {}).items() if metric['count']}
    warnings.extend(f'billing_{name}' for name in sorted(billing_alerts))
    status = 'healthy'
    if warnings:
        status = 'attention'
    if stale_running or any(row['by_status']['DEAD_LETTER'] for row in task_rows.values()) or notifications.get('failed_events_present'):
        status = 'critical'
    if billing_alerts & {
        'paid_unfulfilled', 'pending_paid_invoice_events', 'deleted_user_renewals',
        'deleted_user_payments', 'migrated_ls_payments', 'reversed_refund_events',
    }:
        status = 'critical'

    return {
        'window_start': start_date.isoformat(),
        'window_end': end_date.isoformat(),
        'generated_at': now_utc.isoformat(),
        'status': status,
        'warnings': warnings,
        'tasks': task_rows,
        'failures': {
            'total': len(failed_tasks),
            'clusters': dict(sorted(failure_clusters.items())),
            'top_reasons': [
                {'reason': reason, 'count': count}
                for reason, count in top_failure_reasons.most_common(5)
            ],
        },
        'costs': {
            'review_cost_usd': round(review_cost_usd, 4),
            'review_cost_missing': review_cost_missing,
            'generation_cost_usd': round(generation_cost_usd, 4),
            'total_ai_cost_usd': round(review_cost_usd + generation_cost_usd, 4),
            'generated_image_credits_charged': round(generated_credits, 2),
            'ledger_credits_consumed': round(ledger_credits_consumed, 2),
            'ledger_credits_granted': round(ledger_credits_granted, 2),
            'ledger_credits_refunded': round(ledger_credits_refunded, 2),
            'review_quota_used': round(review_quota_used, 2),
        },
        'generation_credit_reservations': {
            'total': len(period_reservations),
            'by_status': reservation_rows,
        },
        'payments': {
            'exceptions': billing_exceptions,
            'checkout_started': checkout_started,
            'paid_success': paid_success,
            'checkout_to_paid_rate': round(paid_success / checkout_started, 4) if checkout_started else 0.0,
            'webhook_events': len(webhook_events),
            'processed_webhooks': len(processed_webhooks),
            'unprocessed_webhooks': len(webhook_events) - len(processed_webhooks),
        },
        'gallery_audit': {
            'sampled_reviews': len(gallery_audit_samples),
            'visible_reviews': len(visible_gallery),
            'approved_visible_reviews': len(approved_gallery),
            'rejected_reviews': len(rejected_gallery),
            'thumbnail_missing': len(thumbnail_missing),
            'summary_missing': len(summary_missing),
        },
        'notifications': notifications,
        'worker': worker_section,
    }


def _format_percent(value: float) -> str:
    return f'{value * 100:.1f}%'


def render_operational_health_markdown(snapshot: dict[str, Any]) -> str:
    warnings = ', '.join(snapshot.get('warnings') or []) or '无'
    lines = [
        '# PicSpeak 运营健康快照',
        '',
        f"- 时间窗口：{snapshot['window_start']} -> {snapshot['window_end']}",
        f"- 生成时间：{snapshot.get('generated_at', '')}",
        f"- 总体状态：{snapshot.get('status', 'unknown')}",
        f"- 告警：{warnings}",
        f"- 站内信处理：{(snapshot.get('notifications') or {}).get('status', 'unknown')}",
        '',
        '## 任务健康',
        '',
        '| 任务类型 | 总数 | PENDING | RUNNING | SUCCEEDED | FAILED | DEAD_LETTER | stale pending | stale running | 失败率 | 平均处理秒 |',
        '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ]
    for kind in TASK_KINDS:
        row = snapshot.get('tasks', {}).get(kind, {})
        status_counts = row.get('by_status', {})
        lines.append(
            '| {kind} | {total} | {pending} | {running} | {succeeded} | {failed} | {dead_letter} | {stale_pending} | {stale_running} | {failure_rate} | {avg_processing_seconds} |'.format(
                kind=kind,
                total=row.get('total', 0),
                pending=status_counts.get('PENDING', 0),
                running=status_counts.get('RUNNING', 0),
                succeeded=status_counts.get('SUCCEEDED', 0),
                failed=status_counts.get('FAILED', 0),
                dead_letter=status_counts.get('DEAD_LETTER', 0),
                stale_pending=row.get('stale_pending', 0),
                stale_running=row.get('stale_running', 0),
                failure_rate=_format_percent(row.get('failure_rate', 0.0)),
                avg_processing_seconds=row.get('avg_processing_seconds', 0),
            )
        )

    notifications = snapshot.get('notifications') or {}
    lines.extend(
        [
            '',
            '## 站内信处理',
            '',
            f"- 状态：{notifications.get('status', 'unknown')}",
            f"- 待处理事件：{notifications.get('pending_count', 0)}",
            f"- 失败事件：{notifications.get('failed_count', 0)}",
            f"- 最早待处理时间：{notifications.get('pending_oldest_available_at') or '无'}",
            f"- 最近成功处理时间：{notifications.get('last_successful_processed_at') or '无'}",
        ]
    )

    worker_info = snapshot.get('worker') or {}
    oldest_review = worker_info.get('oldest_pending_review_seconds')
    oldest_generation = worker_info.get('oldest_pending_generation_seconds')
    heartbeat_stale = worker_info.get('heartbeat_stale')
    last_loop_age = worker_info.get('last_loop_age_seconds')
    threshold = worker_info.get('pending_alert_threshold_seconds')
    lines.extend(['', '## Worker 状态', '', f"- 状态：{worker_info.get('status', 'not_observable')}"])
    if worker_info.get('heartbeat_observable') is False:
        not_observable = '当前进程不可观测（worker 心跳只保存在 worker 进程内存中）'
        lines.extend(
            [
                f'- 心跳是否过期：{not_observable}',
                f'- 最近循环时间：{not_observable}',
                f'- 最近错误：{not_observable}',
            ]
        )
    else:
        lines.extend(
            [
                f"- 心跳是否过期：{'未知' if heartbeat_stale is None else ('是' if heartbeat_stale else '否')}",
                f"- 最近循环时间：{worker_info.get('last_loop_at') or '无'}",
                f"- 距上次循环秒数：{'无' if last_loop_age is None else last_loop_age}",
                f"- 最近错误：{worker_info.get('last_error') or '无'}",
            ]
        )
    lines.extend(
        [
            f"- 最早 PENDING 评图任务等待秒数：{'无' if oldest_review is None else oldest_review}",
            f"- 最早 PENDING 生图任务等待秒数：{'无' if oldest_generation is None else oldest_generation}",
            '- 跨进程告警信号：最早 PENDING 任务等待秒数，超过'
            f"{'告警阈值' if threshold is None else f' {threshold} 秒'}时出现 `pending_task_backlog_stale` 警告",
        ]
    )

    lines.extend(
        [
            '',
            '## 失败聚类',
            '',
            '| 聚类 | 数量 |',
            '| --- | ---: |',
        ]
    )
    clusters = snapshot.get('failures', {}).get('clusters') or {}
    for cluster, count in clusters.items():
        lines.append(f'| {cluster} | {count} |')
    if not clusters:
        lines.append('| 无 | 0 |')

    lines.extend(
        [
            '',
            '| 失败原因 | 数量 |',
            '| --- | ---: |',
        ]
    )
    top_reasons = snapshot.get('failures', {}).get('top_reasons') or []
    for item in top_reasons:
        lines.append(f"| {item.get('reason', 'unknown')} | {item.get('count', 0)} |")
    if not top_reasons:
        lines.append('| 无 | 0 |')

    costs = snapshot.get('costs', {})
    lines.extend(
        [
            '',
            '## 成本与 Credits',
            '',
            '| 指标 | 数值 |',
            '| --- | ---: |',
            f"| review AI cost USD | {costs.get('review_cost_usd', 0)} |",
            f"| review cost missing | {costs.get('review_cost_missing', 0)} |",
            f"| generation AI cost USD | {costs.get('generation_cost_usd', 0)} |",
            f"| total AI cost USD | {costs.get('total_ai_cost_usd', 0)} |",
            f"| generated image credits charged | {costs.get('generated_image_credits_charged', 0)} |",
            f"| ledger credits consumed | {costs.get('ledger_credits_consumed', 0)} |",
            f"| ledger credits granted | {costs.get('ledger_credits_granted', 0)} |",
            f"| ledger credits refunded | {costs.get('ledger_credits_refunded', 0)} |",
            f"| review quota used | {costs.get('review_quota_used', 0)} |",
        ]
    )
    reservations = snapshot.get('generation_credit_reservations', {})
    reservation_statuses = reservations.get('by_status', {})
    lines.extend(
        [
            '',
            '| generation reservation | count | credits |',
            '| --- | ---: | ---: |',
            *[
                f"| {status} | {reservation_statuses.get(status, {}).get('count', 0)} | {reservation_statuses.get(status, {}).get('credits', 0)} |"
                for status in ('held', 'consumed', 'released')
            ],
        ]
    )

    payments = snapshot.get('payments', {})
    lines.extend(
        [
            '',
            '## 支付健康',
            '',
            '| 指标 | 数值 |',
            '| --- | ---: |',
            f"| checkout started | {payments.get('checkout_started', 0)} |",
            f"| paid success | {payments.get('paid_success', 0)} |",
            f"| checkout -> paid | {_format_percent(payments.get('checkout_to_paid_rate', 0.0))} |",
            f"| webhook events | {payments.get('webhook_events', 0)} |",
            f"| processed webhooks | {payments.get('processed_webhooks', 0)} |",
            f"| unprocessed webhooks | {payments.get('unprocessed_webhooks', 0)} |",
        ]
    )

    exceptions = payments.get('exceptions')
    if exceptions is not None:
        lines.extend([
            '', '### 账单异常', '',
            '当前配置环境。积压跨日期统计，订单年龄从创建起算，待确认超过 24 小时、处理中超过 15 分钟列为积压。',
            '退款、争议与忽略的订单只计报告期内的事件，可重复涉及同一笔订单。缺失的 Stripe 指标表示未监测。',
            '', '| 信号 | 数量 | 最早记录距今（秒） |', '| --- | ---: | ---: |',
        ])
        for name, metric in exceptions.items():
            age = metric['oldest_seconds']
            lines.append(f"| {name} | {metric['count']} | {age if age is not None else '—'} |")

    gallery = snapshot.get('gallery_audit', {})
    lines.extend(
        [
            '',
            '## 公开内容抽查',
            '',
            '| 指标 | 数值 |',
            '| --- | ---: |',
            f"| sampled reviews | {gallery.get('sampled_reviews', 0)} |",
            f"| visible reviews | {gallery.get('visible_reviews', 0)} |",
            f"| approved visible reviews | {gallery.get('approved_visible_reviews', 0)} |",
            f"| rejected reviews | {gallery.get('rejected_reviews', 0)} |",
            f"| thumbnail missing | {gallery.get('thumbnail_missing', 0)} |",
            f"| server-visible summary missing | {gallery.get('summary_missing', 0)} |",
        ]
    )
    return '\n'.join(lines) + '\n'


def _review_summary_from_result(result_json: dict[str, Any] | None) -> str:
    from app.services.gallery_summary import extract_review_gallery_summary

    return extract_review_gallery_summary(result_json)


def _review_cost_rate_version(review: Any) -> str | None:
    value = getattr(review, 'cost_rate_version', None)
    if isinstance(value, str) and value.strip():
        return value.strip()
    result = dict(getattr(review, 'result_json', None) or {})
    billing_info = result.get('billing_info')
    if isinstance(billing_info, dict):
        raw_version = billing_info.get('cost_rate_version')
        if isinstance(raw_version, str) and raw_version.strip():
            return raw_version.strip()
    return None


def load_operational_health_snapshot_from_db(
    db,
    *,
    start_date: date,
    end_date: date,
    now: datetime | None = None,
    gallery_sample_limit: int = 20,
    worker_health: dict[str, Any] | None = None,
) -> dict[str, Any]:
    from sqlalchemy import func, or_, select

    from app.db.models import (
        BillingWebhookEvent,
        GenerationCreditReservation,
        GeneratedImage,
        ImageGenerationTask,
        Photo,
        ProductAnalyticsEvent,
        Review,
        ReviewTask,
        TaskStatus,
        UsageLedger,
    )
    from app.services.billing_monitoring import billing_exceptions, webhook_scope
    from app.services.notification_processor import notification_health_snapshot
    from app.services.worker_health import oldest_pending_task_ages_seconds

    window_start = datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc)
    window_end = datetime.combine(end_date + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc)
    stale_floor = window_start - timedelta(days=7)

    review_tasks = (
        db.query(ReviewTask)
        .filter(
            ReviewTask.created_at >= stale_floor,
            ReviewTask.created_at < window_end,
            or_(
                ReviewTask.created_at >= window_start,
                ReviewTask.status.in_([TaskStatus.PENDING, TaskStatus.RUNNING]),
            ),
        )
        .all()
    )
    generation_tasks = (
        db.query(ImageGenerationTask)
        .filter(
            ImageGenerationTask.created_at >= stale_floor,
            ImageGenerationTask.created_at < window_end,
            or_(
                ImageGenerationTask.created_at >= window_start,
                ImageGenerationTask.status.in_([TaskStatus.PENDING, TaskStatus.RUNNING]),
            ),
        )
        .all()
    )
    review_rows = (
        db.query(Review)
        .filter(Review.created_at >= window_start, Review.created_at < window_end, Review.deleted_at.is_(None))
        .all()
    )
    generated_rows = (
        db.query(GeneratedImage)
        .filter(GeneratedImage.created_at >= window_start, GeneratedImage.created_at < window_end, GeneratedImage.deleted_at.is_(None))
        .all()
    )
    ledger_rows = (
        db.query(UsageLedger)
        .filter(UsageLedger.bill_date >= start_date, UsageLedger.bill_date <= end_date)
        .all()
    )
    reservation_rows = (
        db.query(GenerationCreditReservation)
        .filter(
            or_(
                (
                    (GenerationCreditReservation.created_at >= window_start)
                    & (GenerationCreditReservation.created_at < window_end)
                ),
                (
                    (GenerationCreditReservation.status == 'held')
                    & (GenerationCreditReservation.bill_period_start <= end_date)
                    & (GenerationCreditReservation.bill_period_end > start_date)
                ),
            )
        )
        .all()
    )
    analytics_payment_rows = (
        db.query(ProductAnalyticsEvent)
        .filter(
            ProductAnalyticsEvent.created_at >= window_start,
            ProductAnalyticsEvent.created_at < window_end,
            ProductAnalyticsEvent.event_name.in_(['checkout_started', 'credit_pack_checkout_started', 'paid_success']),
        )
        .all()
    )
    webhook_rows = (
        db.query(BillingWebhookEvent)
        .filter(webhook_scope(), BillingWebhookEvent.created_at >= window_start, BillingWebhookEvent.created_at < window_end)
        .all()
    )
    gallery_rows = (
        db.query(Review, Photo)
        .join(Photo, Photo.id == Review.photo_id)
        .filter(
            Review.gallery_visible.is_(True),
            Review.deleted_at.is_(None),
        )
        .order_by(Review.gallery_added_at.desc().nullslast(), Review.created_at.desc())
        .limit(max(1, int(gallery_sample_limit)))
        .all()
    )

    tasks = [
        OperationalTaskSample(
            kind='review',
            status=row.status.value if hasattr(row.status, 'value') else str(row.status),
            created_at=row.created_at,
            updated_at=row.updated_at,
            started_at=row.started_at,
            finished_at=row.finished_at,
            next_attempt_at=row.next_attempt_at,
            last_heartbeat_at=row.last_heartbeat_at,
            error_code=row.error_code,
            error_message=row.error_message,
        )
        for row in review_tasks
    ]
    tasks.extend(
        OperationalTaskSample(
            kind='generation',
            status=row.status.value if hasattr(row.status, 'value') else str(row.status),
            created_at=row.created_at,
            updated_at=row.updated_at,
            started_at=row.started_at,
            finished_at=row.finished_at,
            next_attempt_at=row.next_attempt_at,
            last_heartbeat_at=row.last_heartbeat_at,
            error_code=row.error_code,
            error_message=row.error_message,
        )
        for row in generation_tasks
    )

    costs = [
        OperationalCostSample(
            kind='review',
            created_at=row.created_at,
            cost_usd=row.cost_usd,
            cost_rate_version=_review_cost_rate_version(row),
        )
        for row in review_rows
    ]
    costs.extend(
        OperationalCostSample(
            kind='generation',
            created_at=row.created_at,
            cost_usd=row.cost_usd,
            credits_charged=row.credits_charged,
            quality=row.quality,
            size=row.size,
        )
        for row in generated_rows
    )

    payments = [
        PaymentEventSample(
            event_name=row.event_name,
            created_at=row.created_at,
            source='analytics',
            metadata=dict(row.metadata_json or {}),
        )
        for row in analytics_payment_rows
    ]
    payments.extend(
        PaymentEventSample(
            event_name=row.event_name,
            created_at=row.created_at,
            source='webhook',
            outcome=row.outcome,
            processed_at=row.processed_at,
            metadata=dict(row.payload_json or {}),
        )
        for row in webhook_rows
    )

    gallery_samples = [
        GalleryAuditSample(
            review_id=review.public_id,
            created_at=review.created_at,
            gallery_visible=bool(review.gallery_visible),
            gallery_audit_status=str(review.gallery_audit_status or 'none'),
            has_thumbnail=bool(dict(photo.client_meta or {}).get('gallery_thumbnail_key')),
            summary=_review_summary_from_result(review.result_json),
        )
        for review, photo in gallery_rows
    ]

    oldest_pending = oldest_pending_task_ages_seconds(db, now=now)

    # Receipts use server timestamps. Even a small skew between the collector
    # and PostgreSQL can omit a newly committed receipt from the backlog.
    if now is None and db.get_bind().dialect.name == 'postgresql':
        now = db.scalar(select(func.statement_timestamp()))
    now = _as_utc_datetime(now or datetime.now(timezone.utc))
    return build_operational_health_snapshot(
        tasks=tasks,
        costs=costs,
        ledger_entries=[
            UsageLedgerSample(
                usage_type=row.usage_type,
                amount=row.amount,
                unit=row.unit,
                bill_date=row.bill_date,
                metadata=dict(row.metadata_json or {}),
            )
            for row in ledger_rows
        ],
        payment_events=payments,
        gallery_audit_samples=gallery_samples,
        credit_reservations=[
            GenerationCreditReservationSample(
                status=row.status,
                credits=row.credits,
                bill_period_start=row.bill_period_start,
                bill_period_end=row.bill_period_end,
                created_at=row.created_at,
            )
            for row in reservation_rows
        ],
        start_date=start_date,
        end_date=end_date,
        now=now,
        notification_health=notification_health_snapshot(db),
        billing_exceptions=billing_exceptions(db, now=now, start=window_start, end=window_end),
        oldest_pending_seconds_override={
            'review': oldest_pending['oldest_pending_review_seconds'],
            'generation': oldest_pending['oldest_pending_generation_seconds'],
        },
        worker_health=worker_health,
    )
