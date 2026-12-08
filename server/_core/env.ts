export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "owner",
  isProduction: process.env.NODE_ENV === "production",
  llmApiUrl: process.env.LLM_API_URL ?? process.env.BUILT_IN_FORGE_API_URL ?? "https://openrouter.ai/api/v1",
  llmApiKey: process.env.LLM_API_KEY ?? process.env.BUILT_IN_FORGE_API_KEY ?? "",
  llmModel: process.env.LLM_MODEL ?? "google/gemini-2.0-flash-001",
  /** Built-in Forge / media APIs; explicit forge env wins, else LLM_* (see llmApiUrl / llmApiKey). */
  forgeApiUrl:
    (process.env.BUILT_IN_FORGE_API_URL ?? "").trim() || process.env.LLM_API_URL || "",
  forgeApiKey:
    (process.env.BUILT_IN_FORGE_API_KEY ?? "").trim() || process.env.LLM_API_KEY || "",
  /** Bcrypt hash for owner dashboard password (see auth.dashboardLogin) */
  dashboardPasswordHash: process.env.DASHBOARD_PASSWORD_HASH ?? "",
  /** When true, publishers record success without calling external APIs */
  simulatePublish: process.env.SIMULATE_PUBLISH === "1" || process.env.SIMULATE_PUBLISH === "true",
  /**
   * When true, the scheduler periodically refreshes publish_log engagement (Twitter / Mastodon / Threads)
   * and debounced sync runs after real publishes — keeps AI “pattern” prompts aligned with live metrics.
   * Enable with AUTO_SYNC_ENGAGEMENT=1 (off by default to avoid surprise API usage).
   */
  autoSyncEngagement:
    process.env.AUTO_SYNC_ENGAGEMENT === "1" || process.env.AUTO_SYNC_ENGAGEMENT === "true",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  stripePriceStarter: process.env.STRIPE_PRICE_STARTER_MONTHLY ?? "",
  stripePricePro: process.env.STRIPE_PRICE_PRO_MONTHLY ?? "",
  publicAppUrl: process.env.PUBLIC_APP_URL ?? "http://localhost:3000",
  ownerBillingEmail: process.env.OWNER_BILLING_EMAIL ?? "",
  videoGenerationApiUrl: process.env.VIDEO_GENERATION_API_URL ?? "",
  videoGenerationApiKey: process.env.VIDEO_GENERATION_API_KEY ?? "",
  /**
   * Shared secret for optional Makola → AEDE content-hints webhook.
   * If unset, inbound route returns 503; AEDE generate/publish still work normally.
   */
  makolaInboundApiKey: process.env.MAKOLA_INBOUND_API_KEY ?? "",
};
