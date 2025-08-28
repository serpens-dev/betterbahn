import type { Leg } from "../types";

// vorberechnete lookups für regionalzüge
const REGIONAL_PRODUCTS = new Set([
	"regional",
	"regionalbahn",
	"regionalexpress",
	"sbahn",
	"suburban",
]);

// regex-patterns für regionalzug-erkennung
const REGIONAL_PATTERNS: RegExp[] = [/^re\s*\d+/i, /^rb\s*\d+/i, /^s\s*\d+/i, /^s-bahn/i]; //gott ich HASSE REGEX

// überprüfe ob ein leg ein regionalzug ist
export const isRegionalTrain = (leg: Leg): boolean => {
	if (!leg || leg.walking || !leg.line) return false;

	// überprüfe produkttyp
	const product: string | undefined = leg.line.product?.toLowerCase();
	if (product && REGIONAL_PRODUCTS.has(product)) return true;

	// überprüfe linienname gegen patterns
	const lineName: string = leg.line.name?.toLowerCase() || "";
	return REGIONAL_PATTERNS.some((pattern: RegExp) => pattern.test(lineName));
};
