import { z } from "zod";

/** Stored on publish_log / approval_queue — ties outcomes back to AI drafts for the learning loop. */
export type PublishLearningMeta = {
  source: "manual" | "ai_generate";
  /** Which AI variant (0-based) matched the published body, when `source` is ai_generate. */
  variantIndex?: number;
  /** How many variants the model returned for that generate call. */
  variantCount?: number;
  /** Truncated user hint from Composer, if any. */
  hintSnippet?: string;
};

export const publishLearningMetaSchema = z.object({
  source: z.enum(["manual", "ai_generate"]),
  variantIndex: z.number().int().min(0).max(9).optional(),
  variantCount: z.number().int().min(1).max(10).optional(),
  hintSnippet: z.string().max(500).optional(),
});
