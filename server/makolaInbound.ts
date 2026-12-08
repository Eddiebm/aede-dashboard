import type { Request, Response } from "express";
import { ENV } from "./_core/env";
import {
  getBrandByMakolaProductSlug,
  updateBrandContentHints,
} from "./db";

/**
 * Optional Makola → AEDE bridge.
 * AEDE never requires Makola; if MAKOLA_INBOUND_API_KEY is unset, this returns 503.
 *
 * POST /api/integrations/makola/hints
 * Authorization: Bearer <MAKOLA_INBOUND_API_KEY>
 * Body: { productSlug: string, themesSummary: string, periodStart?: string, periodEnd?: string }
 */
export async function handleMakolaContentHints(req: Request, res: Response) {
  if (!ENV.makolaInboundApiKey) {
    res.status(503).json({
      ok: false,
      error: "Makola inbound is not configured (set MAKOLA_INBOUND_API_KEY).",
    });
    return;
  }

  const auth = req.headers.authorization ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || token !== ENV.makolaInboundApiKey) {
    res.status(401).json({ ok: false, error: "Unauthorized" });
    return;
  }

  const body = req.body as {
    productSlug?: unknown;
    themesSummary?: unknown;
    periodStart?: unknown;
    periodEnd?: unknown;
  };

  const productSlug =
    typeof body.productSlug === "string" ? body.productSlug.trim() : "";
  const themesSummary =
    typeof body.themesSummary === "string" ? body.themesSummary.trim() : "";

  if (!productSlug || !themesSummary) {
    res.status(400).json({
      ok: false,
      error: "productSlug and themesSummary (non-empty strings) are required.",
    });
    return;
  }

  if (themesSummary.length > 12_000) {
    res.status(400).json({
      ok: false,
      error: "themesSummary is too long (max 12000 characters).",
    });
    return;
  }

  const brand = await getBrandByMakolaProductSlug(productSlug);
  if (!brand) {
    res.status(404).json({
      ok: false,
      error: `No AEDE brand linked to makolaProductSlug="${productSlug}". Set that field on a brand first.`,
    });
    return;
  }

  const periodBits = [
    typeof body.periodStart === "string" ? `Period start: ${body.periodStart}` : null,
    typeof body.periodEnd === "string" ? `Period end: ${body.periodEnd}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const stored = periodBits
    ? `${periodBits}\n\n${themesSummary}`
    : themesSummary;

  await updateBrandContentHints(brand.brandId, stored);

  console.log(
    `[MakolaInbound] Updated contentHints for brand=${brand.brandId} product=${productSlug}`
  );
  res.status(200).json({
    ok: true,
    brandId: brand.brandId,
    updatedAt: new Date().toISOString(),
  });
}
