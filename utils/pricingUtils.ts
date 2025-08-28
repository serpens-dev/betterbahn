import type { Leg } from "../types";

const REGIONAL_PRODUCTS = new Set([
	"regional",
	"regionalbahn",
	"regionalexpress",
	"sbahn",
	"suburban",
]);

// regex-patterns for regional train recognition
const REGIONAL_PATTERNS: RegExp[] = [/^re\s*\d+/i, /^rb\s*\d+/i, /^s\s*\d+/i, /^s-bahn/i]; //gott ich HASSE REGEX 14 GOTTVERDAMMTE VERSUCHE NUR WEGEN EINEM ^

// check if a leg is a regional train
export const isRegionalTrain = (leg: Leg): boolean => {
	if (!leg || leg.walking || !leg.line) return false;

	// check product type
	const product: string | undefined = leg.line.product?.toLowerCase();
	if (product && REGIONAL_PRODUCTS.has(product)) return true;

	// check line name against patterns
	const lineName: string = leg.line.name?.toLowerCase() || "";
	return REGIONAL_PATTERNS.some((pattern: RegExp) => pattern.test(lineName));
};
