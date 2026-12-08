import { TwitterApi } from "twitter-api-v2";
import type { PlatformId } from "@shared/constants";
import {
  THREADS_GRAPH_BASE,
  LEARNING_ENGAGEMENT_AUTO_SYNC_BRAND_PAUSE_MS,
  LEARNING_ENGAGEMENT_AUTO_SYNC_PER_BRAND_LIMIT,
  LEARNING_ENGAGEMENT_POST_PUBLISH_DEBOUNCE_MS,
  LEARNING_ENGAGEMENT_POST_PUBLISH_SYNC_LIMIT,
} from "@shared/constants";
import { ENV } from "./_core/env";
import {
  getAllBrands,
  getPlatformCredentialsForBrand,
  listSuccessfulPublishLogsForEngagementSync,
  updatePublishLogEngagement,
} from "./db";

export function credentialsMap(
  rows: Awaited<ReturnType<typeof getPlatformCredentialsForBrand>>
): Partial<Record<PlatformId, Record<string, string>>> {
  const out: Partial<Record<PlatformId, Record<string, string>>> = {};
  for (const r of rows) {
    out[r.platform as PlatformId] = r.credentials;
  }
  return out;
}

export function parseTwitterStatusId(url: string): string | null {
  const match = url.match(/status\/(\d+)/i);
  return match?.[1] ?? null;
}

export function parseMastodonStatusId(url: string): string | null {
  const m = url.match(/\/(\d+)(?:\?.*)?$/);
  return m?.[1] ?? null;
}

export type EngagementSyncResult = {
  scanned: number;
  updatedCount: number;
  failedCount: number;
  updated: Array<{
    id: number;
    platform: PlatformId;
    likes: number;
    reposts: number;
    clicks: number;
    impressions: number;
  }>;
  failed: Array<{ id: number; platform: PlatformId; message: string }>;
};

/**
 * Refreshes likes/reposts/etc. on publish_log for supported platforms.
 * Used by the owner TRPC mutation and by the optional automatic learning sync.
 */
export async function syncEngagementForBrand(
  brandId: string,
  options?: { platforms?: PlatformId[]; limit?: number }
): Promise<EngagementSyncResult> {
  const logs = await listSuccessfulPublishLogsForEngagementSync({
    brandId,
    platforms: options?.platforms,
    limit: options?.limit ?? 50,
  });
  const creds = credentialsMap(await getPlatformCredentialsForBrand(brandId));

  const updated: EngagementSyncResult["updated"] = [];
  const failed: EngagementSyncResult["failed"] = [];

  for (const row of logs) {
    const platform = row.platform as PlatformId;
    const postUrl = row.postUrl ?? "";
    try {
      if (platform === "twitter") {
        const id = parseTwitterStatusId(postUrl);
        const c = creds.twitter;
        if (!id || !c) {
          failed.push({
            id: row.id,
            platform,
            message: "Twitter sync requires tweet URL and credentials.",
          });
          continue;
        }
        const client = new TwitterApi({
          appKey: c.apiKey,
          appSecret: c.apiSecret,
          accessToken: c.accessToken,
          accessSecret: c.accessTokenSecret,
        });
        const tweet = await client.v2.singleTweet(id, {
          "tweet.fields": ["public_metrics"],
        });
        const m = tweet.data.public_metrics;
        await updatePublishLogEngagement(row.id, {
          likes: m?.like_count ?? 0,
          reposts: m?.retweet_count ?? 0,
          clicks: m?.reply_count ?? 0,
          impressions: 0,
        });
        updated.push({
          id: row.id,
          platform,
          likes: m?.like_count ?? 0,
          reposts: m?.retweet_count ?? 0,
          clicks: m?.reply_count ?? 0,
          impressions: 0,
        });
        continue;
      }

      if (platform === "mastodon") {
        const c = creds.mastodon;
        const statusId = parseMastodonStatusId(postUrl);
        const instanceUrl = c?.instanceUrl?.replace(/\/+$/, "");
        if (!c?.accessToken || !instanceUrl || !statusId) {
          failed.push({
            id: row.id,
            platform,
            message:
              "Mastodon sync requires instanceUrl/accessToken credentials and a status URL ending with numeric id.",
          });
          continue;
        }
        const res = await fetch(`${instanceUrl}/api/v1/statuses/${statusId}`, {
          headers: { Authorization: `Bearer ${c.accessToken}` },
        });
        if (!res.ok) {
          const message = await res.text().catch(() => res.statusText);
          failed.push({
            id: row.id,
            platform,
            message: `Mastodon API ${res.status}: ${message}`,
          });
          continue;
        }
        const data = (await res.json()) as {
          favourites_count?: number;
          reblogs_count?: number;
          replies_count?: number;
        };
        await updatePublishLogEngagement(row.id, {
          likes: Number(data.favourites_count ?? 0),
          reposts: Number(data.reblogs_count ?? 0),
          clicks: Number(data.replies_count ?? 0),
          impressions: 0,
        });
        updated.push({
          id: row.id,
          platform,
          likes: Number(data.favourites_count ?? 0),
          reposts: Number(data.reblogs_count ?? 0),
          clicks: Number(data.replies_count ?? 0),
          impressions: 0,
        });
        continue;
      }

      if (platform === "threads") {
        const c = creds.threads;
        const postId = postUrl.trim();
        if (!c?.accessToken || !postId) {
          failed.push({
            id: row.id,
            platform,
            message: "Threads sync requires accessToken credentials and a stored post id.",
          });
          continue;
        }
        const fields = "like_count,replies_count,reposts_count,quotes_count,views";
        const res = await fetch(
          `${THREADS_GRAPH_BASE}/${encodeURIComponent(
            postId
          )}?fields=${fields}&access_token=${encodeURIComponent(c.accessToken)}`
        );
        if (!res.ok) {
          const message = await res.text().catch(() => res.statusText);
          failed.push({
            id: row.id,
            platform,
            message: `Threads API ${res.status}: ${message}`,
          });
          continue;
        }
        const data = (await res.json()) as {
          like_count?: number;
          replies_count?: number;
          reposts_count?: number;
          quotes_count?: number;
          views?: number;
        };
        const reposts = Number(data.reposts_count ?? 0) + Number(data.quotes_count ?? 0);
        await updatePublishLogEngagement(row.id, {
          likes: Number(data.like_count ?? 0),
          reposts,
          clicks: Number(data.replies_count ?? 0),
          impressions: Number(data.views ?? 0),
        });
        updated.push({
          id: row.id,
          platform,
          likes: Number(data.like_count ?? 0),
          reposts,
          clicks: Number(data.replies_count ?? 0),
          impressions: Number(data.views ?? 0),
        });
        continue;
      }

      failed.push({
        id: row.id,
        platform,
        message: `${platform} engagement sync is not supported yet.`,
      });
    } catch (e) {
      failed.push({
        id: row.id,
        platform,
        message: e instanceof Error ? e.message : String(e),
      });
    }
  }

  return {
    scanned: logs.length,
    updatedCount: updated.length,
    failedCount: failed.length,
    updated,
    failed,
  };
}

const brandPostPublishTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Debounced pull after a real publish so platform APIs return metrics for the new post. */
export function scheduleDebouncedEngagementSyncAfterPublish(brandId: string): void {
  if (!ENV.autoSyncEngagement) return;
  const prior = brandPostPublishTimers.get(brandId);
  if (prior) clearTimeout(prior);
  const t = setTimeout(() => {
    brandPostPublishTimers.delete(brandId);
    void syncEngagementForBrand(brandId, { limit: LEARNING_ENGAGEMENT_POST_PUBLISH_SYNC_LIMIT })
      .then(r =>
        console.log(
          `[LearningSync] post-publish ${brandId}: updated ${r.updatedCount}/${r.scanned} (failed ${r.failedCount})`
        )
      )
      .catch(err => console.error("[LearningSync] post-publish sync failed", err));
  }, LEARNING_ENGAGEMENT_POST_PUBLISH_DEBOUNCE_MS);
  brandPostPublishTimers.set(brandId, t);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** Full sweep of active brands — used by the scheduler when AUTO_SYNC_ENGAGEMENT=1. */
export async function runAutomaticEngagementSyncPass(): Promise<void> {
  if (!ENV.autoSyncEngagement) return;
  const all = await getAllBrands(null);
  const active = all.filter(b => b.active);
  let totalUpdated = 0;
  for (const b of active) {
    try {
      const r = await syncEngagementForBrand(b.brandId, {
        limit: LEARNING_ENGAGEMENT_AUTO_SYNC_PER_BRAND_LIMIT,
      });
      totalUpdated += r.updatedCount;
    } catch (e) {
      console.error("[LearningSync] brand pass failed", b.brandId, e);
    }
    await sleep(LEARNING_ENGAGEMENT_AUTO_SYNC_BRAND_PAUSE_MS);
  }
  if (active.length > 0) {
    console.log(
      `[LearningSync] automatic pass — ${active.length} active brands, ~${totalUpdated} publish_log rows refreshed`
    );
  }
}
