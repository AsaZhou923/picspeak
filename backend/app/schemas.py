from __future__ import annotations

import json
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator, model_validator

from app.goal_assessment import GoalAssessment


REVIEW_SCHEMA_VERSION = '1.0'


def default_review_scores() -> dict[str, int]:
    return {
        'composition': 0,
        'lighting': 0,
        'color': 0,
        'impact': 0,
        'technical': 0,
    }


def default_review_tags() -> list[str]:
    return []


class ErrorPayload(BaseModel):
    code: str
    message: str
    request_id: str | None = None


class ErrorResponse(BaseModel):
    error: ErrorPayload


class PresignRequest(BaseModel):
    filename: str
    content_type: str
    size_bytes: int = Field(gt=0)
    sha256: str | None = Field(default=None, pattern=r'^[a-fA-F0-9]{64}$')


class PresignResponse(BaseModel):
    upload_id: str
    object_key: str
    put_url: str
    headers: dict[str, str]
    expires_at: datetime


class PhotoCreateRequest(BaseModel):
    upload_id: str
    exif_data: dict[str, Any] = Field(default_factory=dict)
    client_meta: dict[str, Any] = Field(default_factory=dict)


class PhotoCreateResponse(BaseModel):
    photo_id: str
    photo_url: str
    status: str


class ReviewCreateRequest(BaseModel):
    photo_id: str
    mode: str = Field(pattern='^(flash|pro)$')
    review_model: str = Field(default='qwen', pattern=r'^(qwen|gpt-5\.5|gpt-5\.6-(?:terra|luna)|gpt-6-(?:luna|sol)|gpt-6\.1-sol)$')
    image_type: str = Field(default='default', pattern='^(default|landscape|portrait|street|still_life|architecture)$')
    source_review_id: str | None = None
    practice_session_id: str | None = None
    analysis_type: str = Field(default='single', pattern='^(single|retake_compare)$')
    async_mode: bool = Field(default=True, alias='async')
    idempotency_key: str | None = None
    locale: str = Field(default='en', pattern='^(zh|en|ja)$')

    @model_validator(mode='after')
    def align_review_model_with_analysis_type(self):
        if self.analysis_type == 'retake_compare':
            if self.review_model not in {'gpt-6-luna', 'gpt-6-sol', 'gpt-6.1-sol'}:
                self.review_model = 'gpt-5.6-luna'
        elif self.review_model == 'gpt-5.5':
            self.review_model = 'gpt-5.6-luna'
        elif self.review_model == 'gpt-5.6-terra':
            raise ValueError('gpt-5.6-terra is reserved for legacy retake compatibility')
        return self


class GuestReviewMigrateRequest(BaseModel):
    guest_token: str | None = None
    recent_limit: int = Field(default=20, ge=1, le=100)


class AuthClerkExchangeRequest(BaseModel):
    guest_token: str | None = None
    recent_limit: int = Field(default=20, ge=1, le=100)


class GuestReviewMigrateResponse(BaseModel):
    migrated_reviews: int
    migrated_photos: int


class RetakeDimensionResult(BaseModel):
    before_score: int = Field(ge=0, le=10)
    after_score: int = Field(ge=0, le=10)
    delta: int = Field(ge=-10, le=10)
    trend: str = Field(pattern='^(improved|flat|declined)$')
    evidence: list[str] = Field(default_factory=list)
    remaining_gap: str = ''


class RetakeActionItem(BaseModel):
    priority: int = Field(ge=1, le=5)
    dimension: str = Field(pattern='^(composition|lighting|color|impact|technical)$')
    action: str
    success_check: str


class RetakeComparisonResult(BaseModel):
    applicability: dict[str, Literal['applicable', 'uncertain']] | None = None
    original_review_id: str
    original_photo_id: str
    retake_photo_id: str
    is_comparable: bool
    comparison_confidence: str = Field(pattern='^(low|medium|high)$')
    comparison_caveat: str = ''
    summary: str
    dimensions: dict[str, RetakeDimensionResult]
    overall_before: float = Field(ge=0, le=10)
    overall_after: float = Field(ge=0, le=10)
    overall_delta: float = Field(ge=-10, le=10)
    strongest_improvement: str = Field(pattern='^(composition|lighting|color|impact|technical)$')
    next_actions: list[RetakeActionItem] = Field(default_factory=list)
    visual_reference_prompt: str
    openai_response_id: str = ''


class ReviewResult(BaseModel):
    schema_version: str = REVIEW_SCHEMA_VERSION
    prompt_version: str = ''
    score_version: str = 'legacy'
    score_prompt_version: str = ''
    model_name: str = ''
    model_version: str = ''
    scorer_model_name: str = ''
    scorer_model_version: str = ''
    scorer_reasoning_effort: str = ''
    writer_model_name: str = ''
    writer_model_version: str = ''
    writer_reasoning_effort: str = ''
    scorer_preprocess_version: str = ''
    score_cache_hit: bool = False
    scores: dict[str, int] = Field(default_factory=default_review_scores)
    score_evidence: dict[str, Any] | None = None
    final_score: float = 0.0
    advantage: str = ''
    critique: str = ''
    suggestions: str = ''
    image_type: str = 'default'
    billing_info: dict[str, Any] = Field(default_factory=dict)
    visual_analysis: dict[str, Any] = Field(default_factory=dict)
    tonal_analysis: dict[str, Any] = Field(default_factory=dict)
    issue_marks: list[dict[str, Any]] = Field(default_factory=list)
    exif_info: dict[str, Any] = Field(default_factory=dict)
    share_info: dict[str, Any] = Field(default_factory=dict)
    comparison: RetakeComparisonResult | None = None
    goal_assessment: GoalAssessment | None = None


class ReviewCreateAsyncResponse(BaseModel):
    task_id: str
    status: str
    estimated_seconds: int
    practice_session_id: str | None = None
    practice_attempt_id: str | None = None


class InternalTaskExecuteRequest(BaseModel):
    task_id: str


class InternalNotificationProcessRequest(BaseModel):
    limit: int = Field(default=100, ge=1, le=100)


class ReviewCreateSyncResponse(BaseModel):
    review_id: str
    status: str
    result: ReviewResult
    practice_session_id: str | None = None
    practice_attempt_id: str | None = None


class ActiveTask(BaseModel):
    task_id: str
    status: Literal['PENDING', 'RUNNING']
    progress: int
    created_at: datetime
    mode: str | None = None


class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    progress: int
    review_id: str | None = None
    attempt_count: int = 0
    max_attempts: int = 0
    next_attempt_at: datetime | None = None
    last_heartbeat_at: datetime | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    error: dict[str, Any] | None = None


class GenerationTemplateItem(BaseModel):
    key: str
    label_zh: str
    label_en: str
    description: str
    default_negative: str


class GenerationTemplatesResponse(BaseModel):
    items: list[GenerationTemplateItem]
    credits_table: dict[str, dict[str, int]]


class GenerationCreateRequest(BaseModel):
    generation_mode: str = Field(default='general', pattern='^(general|review_linked)$')
    intent: str = Field(default='photo_inspiration', max_length=64)
    prompt: str = Field(min_length=3, max_length=4000)
    template_key: str | None = Field(default=None, max_length=64)
    prompt_example_id: str | None = Field(default=None, max_length=128)
    prompt_example_category: str | None = Field(default=None, max_length=64)
    source_photo_id: str | None = None
    source_review_id: str | None = None
    image_type: str = Field(default='default', pattern='^(default|landscape|portrait|street|still_life|architecture)$')
    quality: str = Field(default='low', pattern='^(low|medium|high)$')
    size: str = Field(default='1024x1024', max_length=32)
    style: str = Field(default='realistic', max_length=64)
    negative_prompt: str | None = Field(default=None, max_length=1000)
    output_format: str = Field(default='webp', pattern='^(webp|png|jpeg)$')
    async_mode: bool = Field(default=True, alias='async')
    idempotency_key: str | None = None
    analytics_source: str | None = Field(default=None, max_length=64)
    locale: str = Field(default='en', pattern='^(zh|en|ja)$')


class GenerationCreateResponse(BaseModel):
    task_id: str
    status: str
    estimated_seconds: int
    credits_reserved: int


class GenerationTaskStatusResponse(BaseModel):
    task_id: str
    status: str
    progress: int
    generation_id: str | None = None
    generation_mode: str = 'general'
    intent: str | None = None
    source_review_id: str | None = None
    attempt_count: int = 0
    max_attempts: int = 0
    next_attempt_at: datetime | None = None
    last_heartbeat_at: datetime | None = None
    started_at: datetime | None = None
    finished_at: datetime | None = None
    error: dict[str, Any] | None = None


class GeneratedImageItem(BaseModel):
    generation_id: str
    task_id: str | None = None
    image_url: str
    generation_mode: str
    intent: str
    prompt: str
    revised_prompt: str | None = None
    model_name: str
    model_snapshot: str | None = None
    quality: str
    size: str
    output_format: str
    credits_charged: int
    template_key: str | None = None
    source_photo_id: str | None = None
    source_review_id: str | None = None
    created_at: datetime


class GeneratedImageDetailResponse(GeneratedImageItem):
    cost_usd: float | None = None
    input_text_tokens: int | None = None
    input_image_tokens: int | None = None
    output_image_tokens: int | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class GeneratedImageHistoryResponse(BaseModel):
    items: list[GeneratedImageItem]
    next_cursor: str | None = None


class ReviewGetResponse(BaseModel):
    review_id: str
    score_revision: str | None = None
    task_id: str | None = None
    photo_id: str
    photo_url: str | None = None
    mode: str
    status: str
    image_type: str = 'default'
    source_review_id: str | None = None
    practice: dict[str, Any] | None = None
    practice_session_id: str | None = None
    goal_assessment: GoalAssessment | None = None
    viewer_is_owner: bool = False
    favorite: bool = False
    gallery_visible: bool = False
    gallery_audit_status: str = 'none'
    gallery_added_at: datetime | None = None
    gallery_rejected_reason: str | None = None
    tags: list[str] = Field(default_factory=default_review_tags)
    note: str | None = None
    result: ReviewResult
    created_at: datetime
    exif_data: dict[str, Any] | None = None


class ScoreFeedbackPutRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')

    expected_score_revision: str = Field(pattern=r'^[a-f0-9]{64}$')
    verdict: Literal['accurate', 'too_high', 'too_low']
    expected_feedback_version: int | None = Field(default=None, ge=0, strict=True)
    source_surface: Literal['result', 'gallery'] = 'result'


class ScoreFeedbackWithdrawRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')

    expected_feedback_version: int = Field(ge=1, strict=True)


class ScoreFeedbackResponse(BaseModel):
    feedback_id: str
    verdict: Literal['accurate', 'too_high', 'too_low']
    state: Literal['active', 'withdrawn']
    feedback_version: int
    created_at: datetime | None = None
    updated_at: datetime | None = None
    withdrawn_at: datetime | None = None


class ReviewScoreFeedbackResponse(BaseModel):
    review_id: str | None = None
    score_revision: str | None = None
    eligible: bool
    role: Literal['author', 'community'] | None = None
    reason: str | None = None
    my_feedback: ScoreFeedbackResponse | None = None


class ReviewListItem(BaseModel):
    review_id: str
    mode: str
    status: str


class PhotoReviewsResponse(BaseModel):
    items: list[ReviewListItem]
    next_cursor: str | None = None


class ReviewHistoryItem(BaseModel):
    review_id: str
    photo_id: str
    photo_url: str | None = None
    photo_thumbnail_url: str | None = None
    mode: str
    status: str
    image_type: str = 'default'
    source_review_id: str | None = None
    practice: dict[str, Any] | None = None
    practice_session_id: str | None = None
    comparison: RetakeComparisonResult | None = None
    goal_assessment: GoalAssessment | None = None
    final_score: float
    scores: dict[str, int] = Field(default_factory=default_review_scores)
    model_name: str = ''
    model_version: str = ''
    scorer_model_name: str = ''
    scorer_model_version: str = ''
    scorer_reasoning_effort: str = ''
    writer_model_name: str = ''
    writer_model_version: str = ''
    writer_reasoning_effort: str = ''
    score_version: str = 'legacy'
    favorite: bool = False
    gallery_visible: bool = False
    gallery_audit_status: str = 'none'
    gallery_added_at: datetime | None = None
    tags: list[str] = Field(default_factory=default_review_tags)
    note: str | None = None
    is_shared: bool = False
    created_at: datetime


class ReviewHistoryResponse(BaseModel):
    items: list[ReviewHistoryItem]
    next_cursor: str | None = None


class ReviewShareResponse(BaseModel):
    review_id: str
    share_token: str
    share_url: str
    enabled: bool = True


class ReviewVisibilityResponse(BaseModel):
    review_id: str
    is_public: bool = False
    gallery_visible: bool = False
    gallery_audit_status: str = 'none'
    gallery_added_at: datetime | None = None
    gallery_rejected_reason: str | None = None
    share_enabled: bool = False
    share_token: str | None = None
    share_url: str | None = None


class ReviewMetaUpdateRequest(BaseModel):
    favorite: bool | None = None
    gallery_visible: bool | None = None
    tags: list[str] | None = None
    note: str | None = None


class ReviewMetaResponse(BaseModel):
    review_id: str
    favorite: bool = False
    gallery_visible: bool = False
    gallery_audit_status: str = 'none'
    gallery_added_at: datetime | None = None
    gallery_rejected_reason: str | None = None
    tags: list[str] = Field(default_factory=default_review_tags)
    note: str | None = None


class PublicGalleryItem(BaseModel):
    review_id: str
    photo_id: str
    photo_url: str | None = None
    photo_thumbnail_url: str | None = None
    mode: str
    image_type: str = 'default'
    final_score: float
    score_version: str = 'legacy'
    summary: str = ''
    owner_username: str
    owner_avatar_url: str | None = None
    like_count: int = 0
    liked_by_viewer: bool = False
    recommended: bool = False
    score_percentile: float | None = None
    gallery_added_at: datetime
    created_at: datetime


class PublicGalleryResponse(BaseModel):
    items: list[PublicGalleryItem]
    total_count: int = 0
    next_cursor: str | None = None


class GalleryLikeResponse(BaseModel):
    review_id: str
    like_count: int = 0
    liked_by_viewer: bool = False


class NotificationTarget(BaseModel):
    type: str
    public_id: str | None = None
    href: str | None = None
    state: Literal['available', 'unavailable'] = 'available'


class NotificationItem(BaseModel):
    notification_id: str
    category: Literal['system', 'announcement', 'interaction']
    type: str
    title: str
    summary: str
    target: NotificationTarget | None = None
    occurred_at: datetime
    delivered_at: datetime
    read_at: datetime | None = None
    archived_at: datetime | None = None


class NotificationListResponse(BaseModel):
    items: list[NotificationItem]
    next_cursor: str | None = None
    unread_count: int = 0
    as_of: datetime


class NotificationUnreadCountResponse(BaseModel):
    total: int
    by_category: dict[str, int]
    as_of: datetime


class NotificationDetailResponse(NotificationItem):
    body: str
    rendered_locale: Literal['en', 'zh', 'ja']


class NotificationReadResponse(BaseModel):
    read_at: datetime
    unread_count: int
    as_of: datetime


class NotificationReadAllRequest(BaseModel):
    category: str | None = Field(default=None, pattern='^(all|system|announcement|interaction)$')


class NotificationReadAllResponse(BaseModel):
    changed_count: int
    unread_count: int
    as_of: datetime


class NotificationArchiveRequest(BaseModel):
    archived: StrictBool


class NotificationArchiveResponse(BaseModel):
    notification_id: str
    archived_at: datetime | None = None
    read_at: datetime | None = None
    unread_count: int
    as_of: datetime


class NotificationPreferencesResponse(BaseModel):
    likes_enabled: bool = False
    announcements_enabled: bool = False
    likes_enabled_at: datetime | None = None
    announcements_enabled_at: datetime | None = None
    updated_at: datetime | None = None


class NotificationPreferencesUpdateRequest(BaseModel):
    likes_enabled: StrictBool | None = None
    announcements_enabled: StrictBool | None = None

    @field_validator('likes_enabled', 'announcements_enabled', mode='before')
    @classmethod
    def reject_null(cls, value):
        if value is None:
            raise ValueError('Preference values cannot be null')
        return value



class BlogPostViewItem(BaseModel):
    slug: str
    view_count: int = 0


class BlogPostViewsResponse(BaseModel):
    items: list[BlogPostViewItem] = Field(default_factory=list)


class BlogPostViewIncrementResponse(BaseModel):
    slug: str
    view_count: int = 0


ANALYTICS_METADATA_MAX_KEYS = 50
ANALYTICS_METADATA_MAX_DEPTH = 4
ANALYTICS_METADATA_MAX_BYTES = 8 * 1024


def _json_depth(value: Any) -> int:
    if isinstance(value, dict):
        return 1 + max((_json_depth(item) for item in value.values()), default=0)
    if isinstance(value, list):
        return 1 + max((_json_depth(item) for item in value), default=0)
    return 0


class ProductAnalyticsTrackRequest(BaseModel):
    event_name: str = Field(min_length=1, max_length=64)
    source: str | None = Field(default=None, max_length=64)
    page_path: str | None = Field(default=None, max_length=512)
    locale: str | None = Field(default=None, max_length=16)
    session_id: str | None = Field(default=None, max_length=128)
    metadata: dict[str, Any] = Field(default_factory=dict)

    @field_validator('metadata')
    @classmethod
    def _bounded_metadata(cls, value: dict[str, Any]) -> dict[str, Any]:
        # Events are anonymous writes; keep each stored payload small.
        if len(value) > ANALYTICS_METADATA_MAX_KEYS:
            raise ValueError('metadata has too many keys')
        if _json_depth(value) > ANALYTICS_METADATA_MAX_DEPTH:
            raise ValueError('metadata is nested too deeply')
        encoded = json.dumps(value, ensure_ascii=False, separators=(',', ':'), default=str).encode('utf-8')
        if len(encoded) > ANALYTICS_METADATA_MAX_BYTES:
            raise ValueError('metadata is too large')
        return value


class ProductAnalyticsTrackResponse(BaseModel):
    status: str
    event_name: str


class ReviewExportPhoto(BaseModel):
    photo_id: str
    photo_url: str | None = None
    photo_thumbnail_url: str | None = None


class ReviewExportData(BaseModel):
    review_id: str
    source_review_id: str | None = None
    practice: dict[str, Any] | None = None
    practice_session_id: str | None = None
    mode: str
    status: str
    image_type: str = 'default'
    model_name: str = ''
    model_version: str = ''
    scorer_model_name: str = ''
    scorer_model_version: str = ''
    scorer_reasoning_effort: str = ''
    writer_model_name: str = ''
    writer_model_version: str = ''
    writer_reasoning_effort: str = ''
    score_version: str = 'legacy'
    final_score: float
    scores: dict[str, int] = Field(default_factory=default_review_scores)
    score_evidence: dict[str, Any] | None = None
    advantage: str = ''
    critique: str = ''
    suggestions: str = ''
    comparison: RetakeComparisonResult | None = None
    goal_assessment: GoalAssessment | None = None
    favorite: bool = False
    tags: list[str] = Field(default_factory=default_review_tags)
    note: str | None = None
    created_at: datetime
    exported_at: datetime


class ReviewExportResponse(BaseModel):
    photo: ReviewExportPhoto
    review: ReviewExportData


class UsageQuota(BaseModel):
    daily_total: int | None = None
    daily_used: int | None = None
    daily_remaining: int | None = None
    monthly_total: int | None = None
    monthly_used: int | None = None
    monthly_remaining: int | None = None
    pro_monthly_total: int | None = None
    pro_monthly_used: int | None = None
    pro_monthly_remaining: int | None = None
    monthly_soft_limit: int | None = None
    monthly_soft_used: int | None = None
    monthly_soft_reached: bool | None = None
    monthly_soft_resets_at: datetime | None = None
    monthly_soft_rate_limit_per_minute: int | None = None


class UsageFeatures(BaseModel):
    review_modes: list[str]
    history_retention_days: int | None = None
    priority_queue: bool


class UsageSubscription(BaseModel):
    provider: str | None = None
    status: str
    cancelled: bool = False
    renews_at: datetime | None = None
    ends_at: datetime | None = None
    current_period_ends_at: datetime | None = None
    renewal_pending_until: datetime | None = None
    last_payment_status: str | None = None


class UsageGenerationCredits(BaseModel):
    monthly_total: int | None = None
    monthly_used: int | None = None
    monthly_held: int | None = None
    monthly_remaining: int | None = None
    purchased_total: int | None = None
    purchased_used: int | None = None
    purchased_held: int | None = None
    purchased_remaining: int | None = None
    available_total: int | None = None


class WalletOffer(BaseModel):
    methods: list[Literal['alipay', 'wechat_pay']]
    amount_fen: int


class WalletSelection(BaseModel):
    model_config = ConfigDict(extra='forbid')

    method: Literal['alipay', 'wechat_pay']
    confirmed_country: Literal['CN']
    amount_fen: int = Field(strict=True, gt=0, le=99999999)


class UsageResponse(BaseModel):
    wallet_offers: dict[str, WalletOffer] = Field(default_factory=dict)
    plan: str
    quota: UsageQuota
    generation_credits: UsageGenerationCredits
    features: UsageFeatures
    subscription: UsageSubscription | None = None
    billing_subscription: UsageSubscription | None = None
    billing_portal_available: bool = False
    rate_limit: dict[str, Any]


class BillingCheckoutRequest(BaseModel):
    wallet: WalletSelection | None = None
    plan: str = Field(pattern='^(pro)$')
    offer: str | None = Field(default=None, pattern='^(pro_pass|recurring)$')
    locale: str | None = Field(default=None, max_length=16)


class BillingCheckoutResponse(BaseModel):
    status: str
    plan: str
    message: str
    checkout_url: str | None = None


class CreditPackCheckoutRequest(BaseModel):
    wallet: WalletSelection | None = None
    pack: str = Field(default='image_credits_300', pattern='^(image_credits_300)$')
    currency: str = Field(default='usd', pattern='^(usd|rmb|cny)$')
    locale: str | None = Field(default=None, max_length=16)


class CreditPackCheckoutResponse(BaseModel):
    status: str
    pack: str
    credits: int
    currency: str
    price: str
    message: str
    checkout_url: str | None = None


class BillingPortalResponse(BaseModel):
    status: str
    portal_url: str | None = None
    message: str


class ActivationCodeRedeemRequest(BaseModel):
    code: str = Field(min_length=6, max_length=128)


class ActivationCodeRedeemResponse(BaseModel):
    status: str
    plan: str
    provider: str
    message: str
    activated_until: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
    user_id: str
    plan: str
    auth_provider: str = 'google'
    clerk_user_id: str | None = None
    migrated_reviews: int = 0
    migrated_photos: int = 0


class AuthGuestResponse(AuthTokenResponse):
    auth_provider: str = 'guest'
