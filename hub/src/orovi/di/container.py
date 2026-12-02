"""Dependency injection container for the hub."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, cast

from httpx import AsyncClient, Limits, Timeout

from orovi.config import Settings, get_settings

# ``AIProvider`` is a Protocol-only declaration (zero runtime cost),
# so we import it for runtime use rather than gating it behind
# ``TYPE_CHECKING`` — doing so lets ``cast(AIProvider, ...)`` be a
# real name lookup instead of a forward-ref string.
from orovi.infrastructure.ai.ai_provider import AIProvider
from orovi.infrastructure.database.engine import Database
from orovi.infrastructure.social.social_provider import SocialProvider
from orovi.infrastructure.storage.cache_store import (
    BulkCacheAdmin,
    CacheStore,
    NullCacheStore,
)
from orovi.infrastructure.storage.local_table_store import LocalTableStore
from orovi.infrastructure.storage.supabase_table_store import SupabaseTableStore
from orovi.infrastructure.storage.table_store import TableStore

if TYPE_CHECKING:
    from orovi.application.ai.ai_service import AIService as AIServiceRuntime
    from orovi.application.ai.aisettings_service import AISettingsService
    from orovi.application.ai.context_builder import ContextBuilder
    from orovi.application.ai.conversation_service import ConversationService
    from orovi.application.ai.memory_service import MemoryService
    from orovi.application.ai.summary_service import SummaryService
    from orovi.application.journal.extraction_pipeline import JournalExtractionPipeline
    from orovi.application.journal.journal_service import JournalService
    from orovi.application.services.briefing_service import BriefingService
    from orovi.application.services.calendar_service import CalendarService
    from orovi.application.services.capture_service import CaptureService
    from orovi.application.services.health_service import HealthService
    from orovi.application.services.integration_service import IntegrationService
    from orovi.application.services.notification_service import NotificationService
    from orovi.application.services.referral_service import ReferralService
    from orovi.application.services.storage_service import StorageService
    from orovi.application.services.task_service import TaskService
    from orovi.application.services.usage_service import UsageService
    from orovi.application.social.social_service import SocialService
    from orovi.application.support.support_service import SupportService
    from orovi.application.waitlist.waitlist_service import WaitlistService
    from orovi.infrastructure.ai.health_cache import AIHealthCache


class Container:
    """Lightweight DI container.

    Three storage surfaces wired according to ``Settings.primary_storage``
    (ADR-009 "Strict Store Boundaries"):

    * ``primary_store`` — always present. Points to the authoritative
      writer. Application services use this for single-row CRUD.
    * ``cache_store`` — always present. Points to a
      :class:`CacheStore` (either :class:`LocalCacheStore` in
      production or :class:`NullCacheStore` no-op in dev/test) so
      Sync Engine call sites never have to ``None``-check.
    * ``cache_admin`` — present ONLY when ``primary_storage ==
      "supabase"``. Points to a :class:`BulkCacheAdmin` for full
      cache rebuilds via ``truncate``. ``None`` in dev/test.
      Asymmetry vs ``cache_store`` (which is total) is intentional:
      a destructive wipe is not a dev/test exercise, so Sync Engine
      code branches on this property instead of expecting an
      ``is None``-less no-op shape.

    AI layer (ADR-010 / ADR-011 / ADR-012):

    * ``ai_provider`` — cloud :class:`AIProvider`, or NullAIProvider
      when AI is disabled or credentials are absent. Lazy-instantiated.
    * ``ai_health_cache`` — TTL-bounded health snapshot.
    * ``ai_service``, ``conversation_service``, ``memory_service``,
      ``summary_service``, ``context_builder``, ``ai_settings_service``
      — application-layer singletons.

    All attributes are lazy-instantiated. ``primary_store``,
    ``cache_store``, ``cache_admin``, and ``ai_*`` attributes are
    singletons within one ``Container`` instance so background jobs
    subscribe to the same instance.
    """

    _integration_service: IntegrationService | None = None
    _briefing_service: BriefingService | None = None
    _task_service: TaskService | None = None

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.database = Database(self.settings.database_url)
        # NOTE: backing fields are underscore-prefixed; ``http_client``,
        # ``cache_store``, ``cache_admin`` etc. are read-only ``@property``
        # accessors declared below.
        self._http_client: AsyncClient | None = None
        self._primary_store: TableStore | None = None
        self._cache_store: CacheStore | None = None
        self._cache_admin: BulkCacheAdmin | None = None
        self._ai_provider: object | None = None
        self._ai_health_cache: AIHealthCache | None = None
        self._conversation_service: ConversationService | None = None
        self._memory_service: MemoryService | None = None
        self._summary_service: SummaryService | None = None
        self._ai_settings_service: AISettingsService | None = None
        self._context_builder: ContextBuilder | None = None
        self._journal_service: JournalService | None = None
        self._journal_extraction_pipeline: JournalExtractionPipeline | None = None
        self._ai_service: AIServiceRuntime | None = None
        self._social_provider: object | None = None
        self._social_provider_tried = False
        self._social_service: SocialService | None = None
        self._support_service: SupportService | None = None
        self._waitlist_service: WaitlistService | None = None
        self._notification_service: NotificationService | None = None
        self._calendar_service: CalendarService | None = None
        self._referral_service: ReferralService | None = None
        self._health_service: HealthService | None = None
        self._storage_service: StorageService | None = None
        self._capture_service: CaptureService | None = None
        self._usage_service: UsageService | None = None
        self._agent_service: Any | None = None
        self._coach_service: Any | None = None
        self._proactive_scheduler: Any | None = None

    @property
    def http_client(self) -> AsyncClient:
        if self._http_client is None:
            self._http_client = AsyncClient(
                timeout=Timeout(10.0, connect=3.0, pool=1.0),
                limits=Limits(max_connections=32, max_keepalive_connections=16),
            )
        return self._http_client

    async def aclose(self) -> None:
        """Release instantiated resources without creating lazy dependencies."""
        try:
            close_provider = getattr(self._ai_provider, "aclose", None)
            if close_provider is not None:
                await close_provider()
        finally:
            try:
                if self._http_client is not None:
                    await self._http_client.aclose()
            finally:
                self.database.engine.dispose()

    @property
    def primary_store(self) -> TableStore:
        if self._primary_store is None:
            if self.settings.primary_storage == "supabase":
                self._primary_store = SupabaseTableStore(self.settings, self.http_client)
            else:
                self._primary_store = LocalTableStore(self.database)
        return self._primary_store

    @property
    def cache_store(self) -> CacheStore:
        """Local cache surface — always a CacheStore, never None.

        In ``primary_storage == "local"`` mode this returns a
        :class:`NullCacheStore` whose methods return empty results.
        In ``primary_storage == "supabase"`` mode this returns a
        :class:`LocalCacheStore` against the local SQLite replica.
        Sync Engine code can therefore treat ``cache_store`` as
        total. Application layer MUST treat it as read-only — see
        ADR-009.
        """
        if self._cache_store is None:
            if self.settings.primary_storage == "supabase":
                # Lazy import keeps dev/TestClient startup cheap and
                # avoids a hard dependency for code paths that never
                # touch the cache.
                from orovi.infrastructure.storage.local_cache_store import (
                    LocalCacheStore,
                )

                self._cache_store = LocalCacheStore(self.database)
            else:
                self._cache_store = NullCacheStore()
        return self._cache_store

    @property
    def cache_admin(self) -> BulkCacheAdmin | None:
        """Destructive cache admin — None in dev/test.

        Returned ONLY when ``primary_storage == "supabase"``. The
        Sync Engine's full cache rebuild path calls
        ``cache_admin.truncate(...)`` after the ``cache_store`` is
        wired and confirmed reachable. In dev/test this property
        returns ``None`` so Sync Engine code branches before
        truncation — there is no production-shape rebuild path to
        exercise locally.
        """
        if self._cache_admin is None and self.settings.primary_storage == "supabase":
            from orovi.infrastructure.storage.local_cache_admin import LocalCacheAdmin

            self._cache_admin = LocalCacheAdmin(self.database)
        return self._cache_admin

    # ---- AI layer (ADR-010 / ADR-011 / ADR-012) --------------------------

    def ai_provider_for_model(self, model: str) -> AIProvider:
        """Use the deployment model, including for legacy local preferences.

        Only the advertised cloud model is available. Old local settings
        resolve to it without any attempt to reach a local inference server.
        """
        if model.startswith("cloud:") and model != self.settings.ai_default_active_model:
            from orovi.infrastructure.ai.null_ai_provider import NullAIProvider

            return NullAIProvider("The selected AI model is no longer available")
        return self.ai_provider

    def cloud_ai_available(self) -> bool:
        """Whether cloud AI is enabled and has server-side credentials."""
        return (
            not self.settings.ai_disabled
            and self.settings.cloud_ai_enabled
            and bool((self.settings.cloud_ai_api_key or "").strip())
            and bool(self.settings.cloud_ai_default_model.strip())
        )

    @property
    def ai_provider(self) -> AIProvider:
        """Cloud provider, or an unavailable provider when unconfigured."""
        if self._ai_provider is None:
            if not self.cloud_ai_available():
                from orovi.infrastructure.ai.null_ai_provider import NullAIProvider

                self._ai_provider = NullAIProvider(
                    "AI is disabled" if self.settings.ai_disabled else "Cloud AI is not configured"
                )
            else:
                from orovi.infrastructure.ai.cloud_provider import OpenAICompatibleProvider

                self._ai_provider = OpenAICompatibleProvider(
                    base_url=self.settings.cloud_ai_base_url,
                    api_key=self.settings.cloud_ai_api_key,
                    default_model=self.settings.cloud_ai_default_model.removeprefix("cloud:"),
                    request_timeout=self.settings.ai_request_timeout_seconds,
                )
        return cast(AIProvider, self._ai_provider)

    @property
    def ai_health_cache(self) -> AIHealthCache:
        if self._ai_health_cache is None:
            from orovi.infrastructure.ai.health_cache import AIHealthCache

            self._ai_health_cache = AIHealthCache(
                self.ai_provider,
                ttl_seconds=self.settings.ai_health_cache_ttl_seconds,
            )
        return self._ai_health_cache

    @property
    def conversation_service(self) -> ConversationService:
        if self._conversation_service is None:
            from orovi.application.ai.conversation_service import (
                ConversationService,
            )

            self._conversation_service = ConversationService(self.primary_store)
        return self._conversation_service

    @property
    def memory_service(self) -> MemoryService:
        if self._memory_service is None:
            from orovi.application.ai.memory_service import MemoryService

            self._memory_service = MemoryService(self.primary_store)
        return self._memory_service

    @property
    def summary_service(self) -> SummaryService:
        if self._summary_service is None:
            from orovi.application.ai.summary_service import SummaryService

            self._summary_service = SummaryService(
                primary_store=self.primary_store,
                conversation_service=self.conversation_service,
                ai_provider=self.ai_provider,
            )
        return self._summary_service

    @property
    def ai_settings_service(self) -> AISettingsService:
        if self._ai_settings_service is None:
            from orovi.application.ai.aisettings_service import AISettingsService

            self._ai_settings_service = AISettingsService(self.primary_store, self.settings)
        return self._ai_settings_service

    @property
    def context_builder(self) -> ContextBuilder:
        if self._context_builder is None:
            from orovi.application.ai.context_builder import ContextBuilder

            self._context_builder = ContextBuilder(
                total_tokens=self.settings.ai_context_total_tokens,
            )
        return self._context_builder

    @property
    def journal_service(self) -> JournalService:
        """Phase 5: the Journal feature's application-layer service."""

        if self._journal_service is None:
            from orovi.application.journal.journal_service import JournalService

            self._journal_service = JournalService(
                primary_store=self.primary_store,
                database=self.database,
            )
        return self._journal_service

    @property
    def journal_extraction_pipeline(self) -> JournalExtractionPipeline:
        """Phase 5: the fire-and-forget memory extraction pipeline."""

        if self._journal_extraction_pipeline is None:
            from orovi.application.journal.extraction_pipeline import (
                JournalExtractionPipeline,
            )

            self._journal_extraction_pipeline = JournalExtractionPipeline(
                ai_provider=self.ai_provider,
                memory_service=self.memory_service,
                journal_service=self.journal_service,
                settings=self.settings,
            )
        return self._journal_extraction_pipeline

    @property
    def ai_service(self) -> AIServiceRuntime:
        """The single AI orchestrator — wired lazily so unit tests can
        override individual dependencies via dependency_overrides."""

        if self._ai_service is None:
            from orovi.application.ai.ai_service import AIService
            from orovi.application.ai.workspace_context import WorkspaceContext
            from orovi.application.services.growth_service import GrowthService

            self._ai_service = AIService(
                ai_provider=self.ai_provider,
                conversation_service=self.conversation_service,
                memory_service=self.memory_service,
                summary_service=self.summary_service,
                settings_service=self.ai_settings_service,
                journal_service=self.journal_service,
                context_builder=self.context_builder,
                provider_for_model=self.ai_provider_for_model,
                growth_service=GrowthService(self.primary_store),
                workspace_context=WorkspaceContext(self.primary_store),
            )
        return self._ai_service

    # ---- Social publishing (launch pipeline) ------------------------------

    @property
    def social_provider(self) -> SocialProvider | None:
        """Configured social provider, or ``None`` when unconfigured.

        Selection follows ``Settings.social_provider`` and requires
        ``SOCIAL_ENABLED=true`` plus the provider's keys — a real publish
        with no provider fails closed in the service layer.
        """

        if not self._social_provider_tried:
            self._social_provider_tried = True
            settings = self.settings
            if settings.social_enabled:
                if settings.social_provider == "x_api_v2" and (
                    settings.social_x_api_key
                    and settings.social_x_api_secret
                    and settings.social_x_access_token
                    and settings.social_x_access_token_secret
                ):
                    from orovi.infrastructure.social.x_api_v2_provider import (
                        XApiV2Provider,
                    )

                    self._social_provider = XApiV2Provider(
                        api_key=settings.social_x_api_key,
                        api_secret=settings.social_x_api_secret,
                        access_token=settings.social_x_access_token,
                        access_token_secret=settings.social_x_access_token_secret,
                        http_client=self.http_client,
                    )
                elif settings.social_provider == "webhook" and settings.social_webhook_url:
                    from orovi.infrastructure.social.webhook_provider import (
                        WebhookSocialProvider,
                    )

                    self._social_provider = WebhookSocialProvider(
                        webhook_url=settings.social_webhook_url,
                        token=settings.social_webhook_token,
                        http_client=self.http_client,
                    )
        return cast(SocialProvider | None, self._social_provider)

    @property
    def notification_service(self) -> NotificationService:
        """The caller's durable notification rows."""

        if self._notification_service is None:
            from orovi.application.services.notification_service import NotificationService

            self._notification_service = NotificationService(self.primary_store)
        return self._notification_service

    @property
    def calendar_service(self) -> CalendarService:
        """The household's calendar events."""

        if self._calendar_service is None:
            from orovi.application.services.calendar_service import CalendarService

            self._calendar_service = CalendarService(self.primary_store)
        return self._calendar_service

    @property
    def support_service(self) -> SupportService:
        """Customer support: tickets + privacy-safe diagnostics."""

        if self._support_service is None:
            from orovi.application.support.support_service import SupportService

            self._support_service = SupportService(
                store=self.primary_store,
                settings=self.settings,
            )
        return self._support_service

    @property
    def waitlist_service(self) -> WaitlistService:
        """Public beta waitlist: signups + thank-you emails."""

        if self._waitlist_service is None:
            from orovi.application.services.referral_service import ReferralService
            from orovi.application.waitlist.waitlist_service import WaitlistService

            # Create referral service first
            if self._referral_service is None:
                self._referral_service = ReferralService(self.primary_store)

            self._waitlist_service = WaitlistService(
                store=self.primary_store,
                settings=self.settings,
                referral_service=self._referral_service,
            )
        return self._waitlist_service

    @property
    def integration_service(self) -> Any:
        """Integration orchestration service."""
        if not hasattr(self, "_integration_service") or self._integration_service is None:
            from orovi.application.services.integration_service import IntegrationService

            self._integration_service = IntegrationService()
        return self._integration_service

    @property
    def referral_service(self) -> ReferralService:
        """Referral/viral loop service for waitlist."""

        if self._referral_service is None:
            from orovi.application.services.referral_service import ReferralService

            self._referral_service = ReferralService(self.primary_store)
        return self._referral_service

    @property
    def briefing_service(self) -> Any:
        """Real briefing service — connects calendar + tasks + health (manual entry first)."""
        if not hasattr(self, "_briefing_service") or self._briefing_service is None:
            from orovi.application.services.briefing_service import BriefingService

            self._briefing_service = BriefingService(
                store=self.primary_store,
                calendar_service=self.calendar_service,
                task_service=None,  # Until wired, the agent reads tasks from the store.
                ai_service=self.ai_service,
            )
        return self._briefing_service

    @property
    def task_service(self) -> Any:
        """Task service — connected to briefing_service."""
        if not hasattr(self, "_task_service") or self._task_service is None:
            from orovi.application.services.record_service import RecordService
            from orovi.application.services.task_service import TaskService

            self._task_service = TaskService(self.primary_store, RecordService(self.primary_store))
        return self._task_service

    @property
    def coach_service(self) -> Any:
        """Proactive AI coach with persona adaptation."""
        if not hasattr(self, "_coach_service") or self._coach_service is None:
            from orovi.application.ai.coach.coach_service import CoachService
            from orovi.application.ai.workspace_context import WorkspaceContext
            from orovi.application.services.growth_service import GrowthService

            self._coach_service = CoachService(
                ai_provider=self.ai_provider,
                store=self.primary_store,
                growth_service=GrowthService(self.primary_store),
                workspace_context=WorkspaceContext(self.primary_store),
                settings_service=self.ai_settings_service,
            )
        return self._coach_service

    @property
    def agent_service(self) -> Any:
        """Hermes — the user's in-app agent.

        Wired with the narrow set of application services its tools are
        allowed to touch (tasks, journal, memory) plus the primary store
        it writes run/step rows to. The AI settings service supplies the
        profile's active model so Hermes plans with the same model the
        user chats with.
        """
        if self._agent_service is None:
            from orovi.application.agent.agent_service import AgentService

            self._agent_service = AgentService(
                store=self.primary_store,
                ai_provider=self.ai_provider,
                provider_for_model=self.ai_provider_for_model,
                settings_service=self.ai_settings_service,
                default_model=self.settings.ai_default_active_model,
                services={
                    "store": self.primary_store,
                    "task_service": self.task_service,
                    "journal_service": self.journal_service,
                    "memory_service": self.memory_service,
                    "coach_service": self.coach_service,
                },
            )
        return self._agent_service

    @property
    def proactive_scheduler(self) -> Any:
        """Proactive scheduler for AI coach triggers."""
        if self._proactive_scheduler is None:
            from orovi.application.ai.coach.proactive_scheduler import ProactiveScheduler
            from orovi.application.services.growth_service import GrowthService

            self._proactive_scheduler = ProactiveScheduler(
                store=self.primary_store,
                coach_service=self.coach_service,
                growth_service=GrowthService(self.primary_store),
            )
        return self._proactive_scheduler

    @property
    def social_service(self) -> SocialService:
        """Launch-week calendar + publishing service (dry-run safe)."""

        if self._social_service is None:
            from orovi.application.social.social_service import SocialService

            self._social_service = SocialService(
                provider=self.social_provider,
                settings=self.settings,
            )
        return self._social_service

    @property
    def health_service(self) -> HealthService:
        """Hub health check service for widget status."""
        if self._health_service is None:
            from orovi.application.services.health_service import HealthService

            self._health_service = HealthService(self.settings, self)
        return self._health_service

    @property
    def storage_service(self) -> StorageService:
        """Storage stats service for widget status."""
        if self._storage_service is None:
            from orovi.application.services.storage_service import StorageService

            self._storage_service = StorageService(self.database, self.primary_store)
        return self._storage_service

    @property
    def capture_service(self) -> CaptureService:
        """Capture inbox service for widget."""
        if self._capture_service is None:
            from orovi.application.services.capture_service import CaptureService

            self._capture_service = CaptureService(self.primary_store)
        return self._capture_service

    @property
    def usage_service(self) -> UsageService:
        """Token usage service for budget widget."""
        if self._usage_service is None:
            from orovi.application.services.usage_service import UsageService

            self._usage_service = UsageService(self.primary_store)
        return self._usage_service

    @property
    def sync_engine(self) -> Any:
        """Sync Engine — offline-first synchronization with Supabase."""
        if getattr(self, "_sync_engine", None) is None:
            from orovi.infrastructure.sync.engine import create_sync_engine

            self._sync_engine = create_sync_engine(
                settings=self.settings,
                primary_store=self.primary_store,
                cache_store=self.cache_store,
                cache_admin=self.cache_admin,
                http_client=self.http_client,
                database=self.database,
            )
        return self._sync_engine
