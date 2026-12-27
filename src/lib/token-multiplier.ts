import { prisma } from "@/lib/prisma";

export type PricingInput = {
  modelId: string;
  promptTokens: number;
  completionTokens: number;
  cachedTokens?: number;
  tierMultiplier?: number;
};

export type PricingConfig = {
  inputPriceIdrPer1k: number;
  outputPriceIdrPer1k: number;
  inputMultiplier: number;
  outputMultiplier: number;
  cachedMultiplier: number;
  globalMarginMultiplier: number;
  usdToIdrRate: number;
  source: "config" | "model-alias";
};

export type PricingResult = {
  rawTotalTokens: number;
  billableTokens: number;
  baseCostIdr: number;
  finalCostIdr: number;
  appliedMultipliers: { input: number; output: number; cached: number; tier: number };
  usdToIdrRateUsed: number;
};

const positive = (value: number, name: string) => {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} harus lebih besar dari 0`);
  return value;
};

export function calculateTokenCost(input: PricingInput, config: PricingConfig): PricingResult {
  const prompt = Math.max(0, Math.floor(input.promptTokens));
  const completion = Math.max(0, Math.floor(input.completionTokens));
  const cached = Math.min(prompt, Math.max(0, Math.floor(input.cachedTokens ?? 0)));
  const tier = input.tierMultiplier ?? config.globalMarginMultiplier;
  positive(tier, "tierMultiplier");
  const effectivePrompt = prompt - cached;
  const inputCost = ((effectivePrompt * config.inputMultiplier) + (cached * config.cachedMultiplier)) / 1000 * config.inputPriceIdrPer1k;
  const outputCost = (completion * config.outputMultiplier) / 1000 * config.outputPriceIdrPer1k;
  const baseCostIdr = inputCost + outputCost;
  return {
    rawTotalTokens: prompt + completion,
    billableTokens: effectivePrompt + cached + completion,
    baseCostIdr,
    finalCostIdr: Math.ceil(baseCostIdr * tier),
    appliedMultipliers: { input: config.inputMultiplier, output: config.outputMultiplier, cached: config.cachedMultiplier, tier },
    usdToIdrRateUsed: config.usdToIdrRate,
  };
}

export function extractCachedTokens(usage: unknown): number {
  if (!usage || typeof usage !== "object") return 0;
  const u = usage as Record<string, unknown>;
  const promptDetails = u.prompt_tokens_details;
  const inputDetails = u.input_tokens_details;
  const value = promptDetails && typeof promptDetails === "object"
    ? (promptDetails as Record<string, unknown>).cached_tokens
    : inputDetails && typeof inputDetails === "object"
      ? (inputDetails as Record<string, unknown>).cached_tokens
      : undefined;
  const candidate = value ?? u.cached_tokens ?? u.cache_read_input_tokens;
  return typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0 ? Math.floor(candidate) : 0;
}

export async function getPricingConfig(modelId: string): Promise<PricingConfig> {
  const [config, settings, model] = await Promise.all([
    prisma.modelPricingConfig.findUnique({ where: { modelId } }),
    prisma.appSettings.findUnique({ where: { id: "global" } }),
    prisma.modelAlias.findUnique({ where: { id: modelId }, select: { priceInput: true, priceOutput: true } }),
  ]);
  const rate = settings?.usdToIdrRate ?? 16000;
  const margin = Number(settings?.globalMarginMultiplier ?? 1);
  if (config?.isActive) return { inputPriceIdrPer1k: Number(config.inputPriceIdrPer1k), outputPriceIdrPer1k: Number(config.outputPriceIdrPer1k), inputMultiplier: Number(config.inputMultiplier), outputMultiplier: Number(config.outputMultiplier), cachedMultiplier: Number(config.cachedMultiplier), globalMarginMultiplier: margin, usdToIdrRate: rate, source: "config" };
  const input = Number(model?.priceInput ?? 0) / 1000;
  const output = Number(model?.priceOutput ?? 0) / 1000;
  if (input <= 0 || output <= 0) throw new Error(`Pricing tidak tersedia untuk model ${modelId}`);
  console.warn(`[billing] pricing fallback ModelAlias untuk model ${modelId}`);
  return { inputPriceIdrPer1k: input, outputPriceIdrPer1k: output, inputMultiplier: 1, outputMultiplier: 1, cachedMultiplier: 0.1, globalMarginMultiplier: margin, usdToIdrRate: rate, source: "model-alias" };
}