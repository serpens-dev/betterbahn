// Importiere DB Vendo Client und notwendige Utilities
import { createClient } from "db-vendo-client";
import { profile as dbProfile } from "db-vendo-client/p/db/index.js";
import { data as loyaltyCards } from "db-vendo-client/format/loyalty-cards.js";
import {
	incrementApiCount,
	resetApiCount,
	getApiCount,
} from "../../../utils/apiCounter";
import {
	filterExactJourneyMatches,
	removeDuplicateJourneys,
	sortJourneysByPrice,
	sortJourneysByDeparture,
	buildJourneyQueryOptions,
	validateJourneySearchParams,
} from "../../../utils/journeyUtils";
import { logger } from "../../../utils/logger";
import type { JourneySearchParams, JourneySearchResponse, Journey, QueryOptions, JourneyFilterOptions } from "../../../types";

// Konfiguriere den DB-Client
const userAgent = "mail@lukasweihrauch.de";
const client = createClient(dbProfile, userAgent);

// GET-Route für Verbindungssuche
export async function GET(request: Request): Promise<Response> {
	let from: string | null = null;
	let to: string | null = null;
	let departure: string | null = null;

	try {
		resetApiCount();

		// URL-Parameter extrahieren und typisieren
		const { searchParams } = new URL(request.url);
		from = searchParams.get("from");
		to = searchParams.get("to");
		departure = searchParams.get("departure");
		const results: number = parseInt(searchParams.get("results") || "10");
		const bahnCard: string | null = searchParams.get("bahnCard");
		const hasDeutschlandTicket: boolean =
			searchParams.get("hasDeutschlandTicket") === "true";
		const passengerAge: string | null = searchParams.get("passengerAge");
		const travelClass: string = searchParams.get("travelClass") || "2";

		const validation = validateJourneySearchParams(from, to, departure);
		if (!validation.valid) {
			return Response.json(
				{ error: validation.error },
				{ status: 400 }
			);
		}

		const options: QueryOptions = buildJourneyQueryOptions({
			departure: departure || undefined,
			results,
			bahnCard: bahnCard || undefined,
			hasDeutschlandTicket,
			passengerAge: passengerAge || undefined,
			travelClass,
		});

		if (options.loyaltyCard && typeof options.loyaltyCard.type === "string" && options.loyaltyCard.type === "loyalty-card") {
			options.loyaltyCard.type = loyaltyCards.BAHNCARD as any; // type assertion für symbol compatibility
		}

		logger.debug("API options configured", {
			component: 'journeys-api',
			travelClass,
			hasDeutschlandTicket,
			options: {
				results: options.results,
				firstClass: options.firstClass,
				loyaltyCard: options.loyaltyCard ? { 
					discount: options.loyaltyCard.discount,
					class: options.loyaltyCard.class 
				} : null,
			}
		});

		incrementApiCount(
			"JOURNEY_SEARCH",
			`Searching journeys from ${from} to ${to}`
		);

		let allJourneys: Journey[] = [];
		try {
			const journeys = await client.journeys(from, to, options);
			allJourneys = journeys.journeys || [];
		} catch (apiError: any) {
			logger.apiError('JOURNEY_SEARCH', apiError, {
				component: 'journeys-api',
				from,
				to,
				departure,
			});
			let errorMessage = "Failed to fetch journeys from Deutsche Bahn API";
			if (apiError.message?.includes("rate limit")) {
				errorMessage = "Rate limit exceeded. Please try again in a moment.";
			} else if (apiError.message?.includes("network")) {
				errorMessage = "Network error while contacting Deutsche Bahn API.";
			} else if (apiError.message?.includes("timeout")) {
				errorMessage = "Request timed out. Please try again.";
			}
			
			return Response.json(
				{ 
					success: false,
					error: errorMessage,
					details: apiError.message,
					timestamp: new Date().toISOString(),
				},
				{ status: 503 } 
			);
		}

		logger.journeyAnalysis(`Received journeys from main query`, allJourneys.length, {
			component: 'journeys-api',
			from,
			to,
			departure,
		});

		if (departure && allJourneys.length > 0) {
			const targetDepartureTime = new Date(departure);
			logger.debug(`Filtering for exact matches to departure time`, {
				component: 'journeys-api', 
				targetDepartureTime: targetDepartureTime.toISOString(),
				totalJourneys: allJourneys.length,
			});

			const exactMatches = filterExactJourneyMatches(allJourneys, {
				targetDepartureTime,
				fromStationId: from || undefined,
				toStationId: to || undefined,
				timeTolerance: 60000, 
			});

			logger.journeyAnalysis(`Found exact matches`, exactMatches.length, {
				component: 'journeys-api',
				totalJourneys: allJourneys.length,
				hasExactMatches: exactMatches.length > 0,
			});

			if (exactMatches.length > 0) {
				const uniqueExactMatches = removeDuplicateJourneys(exactMatches);
				allJourneys = sortJourneysByPrice(uniqueExactMatches);
				logger.journeyAnalysis(`Using unique exact matches`, allJourneys.length);
			} else {
				logger.warn("No exact matches found, keeping all journeys as fallback", {
					component: 'journeys-api',
				});
			}
		} else {
			const uniqueJourneys = removeDuplicateJourneys(allJourneys);
			allJourneys = sortJourneysByDeparture(uniqueJourneys);
			logger.journeyAnalysis(`Total unique journeys processed`, allJourneys.length);
		}

		if (hasDeutschlandTicket) {
			logger.info("Deutschland-Ticket enabled - alle journeys sollten mit genauen preisen angezeigt werden", {
				component: 'journeys-api',
			});
		}

		logger.info(`Journey search completed`, {
			component: 'journeys-api',
			totalApiCalls: getApiCount(),
			finalJourneyCount: allJourneys.length,
		});

		return Response.json({
			success: true,
			journeys: allJourneys,
		});
	} catch (error: any) {
		logger.error("Error fetching journeys", error, {
			component: 'journeys-api',
			from,
			to,
			departure,
		});
		return Response.json(
			{ 
				success: false,
				error: "Failed to fetch journeys", 
				details: error.message,
				timestamp: new Date().toISOString(),
			},
			{ status: 500 }
		);
	}
}
