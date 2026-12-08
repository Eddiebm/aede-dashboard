/** Platform identifiers — single source for API + DB enums */
export const PLATFORMS = [
  "twitter",
  "linkedin",
  "bluesky",
  "mastodon",
  "threads",
  "telegram",
  "discord",
  /** Zernio cross-post (server needs ZERNIO_API_KEY; brand needs profileId or targetsJson). */
  "zernio",
] as const;
export type PlatformId = (typeof PLATFORMS)[number];

/** Session cookie for opaque DB-backed dashboard + client sessions (never use req.cookies — parse `headers.cookie`). */
export const DASHBOARD_SESSION_COOKIE = "aede_dashboard_session";

/** Legacy JWT session cookie name (Manus OAuth) — kept for compatibility */
export const COOKIE_NAME = "app_session_id";

export const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = "Please login (10001)";
export const NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

/** Character limits per platform (text posts) */
export const PLATFORM_CHAR_LIMIT: Record<PlatformId, number> = {
  twitter: 280,
  linkedin: 3000,
  bluesky: 300,
  mastodon: 500,
  threads: 500,
  telegram: 4096,
  discord: 2000,
  zernio: 10000,
};
export const DEFAULT_TEXT_CHAR_LIMIT = 280;

export const BLUESKY_SERVICE_URL = "https://bsky.social";
export const TELEGRAM_API_BASE = "https://api.telegram.org";
export const LINKEDIN_UGC_POSTS_URL = "https://api.linkedin.com/v2/ugcPosts";
export const THREADS_GRAPH_BASE = "https://graph.threads.net/v1.0";

/** Default Zernio API base (override with ZERNIO_API_BASE). */
export const ZERNIO_API_BASE_DEFAULT = "https://zernio.com/api/v1";

export const PUBLISHER_HTTP_TIMEOUT_MS = 30_000;
export const SCHEDULER_POLL_INTERVAL_MS = 60_000;
/** Max scheduled rows to process per scheduler tick */
export const SCHEDULER_BATCH_LIMIT = 25;
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024;
export const DEFAULT_VIDEO_GENERATION_DURATION_SEC = 8;
export const LEARNING_LOOKBACK_DAYS = 30;
/** Background refresh of publish_log metrics (when AUTO_SYNC_ENGAGEMENT=1). */
export const LEARNING_ENGAGEMENT_AUTO_SYNC_INTERVAL_MS = 30 * 60 * 1000;
/** Logs per brand each automatic pass (rate-limit friendly). */
export const LEARNING_ENGAGEMENT_AUTO_SYNC_PER_BRAND_LIMIT = 15;
/** Pause between brands during automatic pass (ms). */
export const LEARNING_ENGAGEMENT_AUTO_SYNC_BRAND_PAUSE_MS = 400;
/** After a real publish, debounce engagement pull so new URLs exist on platforms. */
export const LEARNING_ENGAGEMENT_POST_PUBLISH_DEBOUNCE_MS = 90_000;
export const LEARNING_ENGAGEMENT_POST_PUBLISH_SYNC_LIMIT = 20;
export const LEARNING_TOP_POSTS_PER_PLATFORM = 10;
export const LEARNING_ENGAGEMENT_WEIGHTS = {
  likes: 1,
  reposts: 2,
  clicks: 2,
  impressions: 0.1,
};
export const LEARNING_CTA_KEYWORDS = [
  "read",
  "subscribe",
  "join",
  "learn",
  "comment",
  "reply",
  "dm",
  "message",
  "download",
  "guide",
  "check",
  "watch",
] as const;
export const LEARNING_MAX_FETCH_MULTIPLIER = 10;

export const PLANS = ["free", "starter", "pro"] as const;
export type PlanId = (typeof PLANS)[number];

/** Brand / post limits per plan */
export const PLAN_BRAND_LIMIT: Record<PlanId, number> = {
  free: 2,
  starter: 10,
  pro: 100,
};

export const PLAN_MONTHLY_POST_LIMIT: Record<PlanId, number> = {
  free: 50,
  starter: 500,
  pro: 10000,
};

export const STRIPE_PRICE_STARTER_MONTHLY = process.env.STRIPE_PRICE_STARTER_MONTHLY ?? "";
export const STRIPE_PRICE_PRO_MONTHLY = process.env.STRIPE_PRICE_PRO_MONTHLY ?? "";
