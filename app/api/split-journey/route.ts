// importiere db vendo client und notwendige utilities
import { createClient } from "db-vendo-client";
import { profile as dbProfile } from "db-vendo-client/p/db/index.js";
import { data as loyaltyCards } from "db-vendo-client/format/loyalty-cards.js";
import { incrementApiCount, getApiCount } from "../../../utils/apiCounter";
import type { SplitJourneyRequest, SplitJourneyResponse, Journey, SplitOption, SplitPoint, QueryOptions } from "../../../types";

// konfiguriere db-client
const client = createClient(dbProfile, "mail@lukasweihrauch.de");

// ---- konfiguration ----
const MIN_SINGLE_SAVINGS_FACTOR: number = 1; // preis muss < original * 0.98 sein
const TIME_TOLERANCE_MS: number = 60_000; // 1 minute toleranz
const DEFAULT_BATCH_SIZE: number = 1; // konservativ für rate-limits
const VERBOSE: boolean = true; // ausführliche logs ein/ausschalten

// post-route für split-journey analyse
export async function POST(request: Request): Promise<Response> {
	try {
		// übergebene daten aus der anfrage extrahieren
		const {
			originalJourney,
			bahnCard,
			hasDeutschlandTicket,
			passengerAge,
			travelClass,
			useStreaming,
		}: SplitJourneyRequest = await request.json();

		// validiere dass originaljourney vorhanden ist
		if (!originalJourney?.legs) {
					return Response.json(
			{ success: false, error: "missing originaljourney", splitOptions: [], originalPrice: 0 },
			{ status: 400 }
		);
		}

		// split-kandidaten aus vorhandenen legs ableiten (keine zusätzlichen api calls)
		const splitPoints: SplitPoint[] = extractSplitPoints(originalJourney);

		if (splitPoints.length === 0) {
					return Response.json({
			success: true,
			splitOptions: [],
			originalPrice: originalJourney.price?.amount || 0,
		});
		}

		// behandle streaming-response falls gewünscht
		if (useStreaming) {
			return handleStreamingResponse(
				originalJourney,
				splitPoints,
				bahnCard,
				hasDeutschlandTicket,
				passengerAge,
				travelClass
			);
		}

		// baue die abfrageoptionen basierend auf den übergebenen parametern wie bahncard, db-ticket usw.
		const queryOptions: QueryOptions = buildQueryOptions({
			bahnCard,
			hasDeutschlandTicket,
			passengerAge,
			travelClass,
		});

		// speichert den originalpreis der reise, um ihn später für die einsparungsberechnung zu verwenden
		const originalPrice: number = originalJourney.price?.amount || 0;

		const splitOptions: SplitOption[] = await analyzeSplitPoints(
			originalJourney,
			splitPoints,
			queryOptions,
			originalPrice
		);

		console.log(
			`\n✅ split analysis completed - total api calls: ${getApiCount()}\n`
		);

		// gibt die ergebnisse als json zurück
		return Response.json({
			success: true,
			splitOptions: splitOptions.sort((a, b) => b.savings - a.savings),
			originalPrice,
		});
	} catch (error: any) {
		console.error("split analysis error:", error);
		return Response.json(
			{ success: false, error: "failed to analyze split journeys", splitOptions: [], originalPrice: 0 },
			{ status: 500 }
		);
	}
}

// helper functions
function buildQueryOptions({
	bahnCard,
	hasDeutschlandTicket,
	passengerAge,
	travelClass,
}: {
	bahnCard?: string;
	hasDeutschlandTicket?: boolean;
	passengerAge?: number;
	travelClass?: string;
}): QueryOptions {
	const options: QueryOptions = {
		results: 1,
		stopovers: true,
		firstClass: parseInt(travelClass || "2", 10) === 1,
	};
	const discount: number = parseInt(bahnCard || "0", 10);
	if (bahnCard && bahnCard !== "none" && [25, 50, 100].includes(discount)) {
		options.loyaltyCard = {
			type: loyaltyCards.BAHNCARD as any, // Type assertion für symbol compatibility
			discount,
			class: parseInt(travelClass || "2", 10),
		};
	}
	if (typeof passengerAge === "number") options.age = passengerAge;
	if (hasDeutschlandTicket) options.deutschlandTicketDiscount = true;
	return options;
}

function extractSplitPoints(journey: Journey): SplitPoint[] {
	const map = new Map<string, SplitPoint>();
	journey.legs.forEach((leg, legIndex) => {
		if (leg.walking || !leg.stopovers) return;
		leg.stopovers.forEach((s, stopIndex) => {
			if (
				(legIndex === 0 && stopIndex === 0) ||
				(legIndex === journey.legs.length - 1 &&
					stopIndex === leg.stopovers!.length - 1)
			)
				return;
			if (s.arrival && s.departure && s.stop && !map.has(s.stop.id!)) {
				map.set(s.stop.id!, {
					station: { id: s.stop.id!, name: s.stop.name! },
					arrival: s.arrival,
					departure: s.departure,
					trainLine: leg.line,
					loadFactor: s.loadFactor,
					legIndex,
					stopIndex,
				});
			}
		});
	});
	const uniqueStops: SplitPoint[] = Array.from(map.values());
	if (VERBOSE)
		console.log(`extracted ${uniqueStops.length} unique split candidates.`);
	return uniqueStops;
}

async function analyzeSplitPoints(
	originalJourney: Journey,
	splitPoints: SplitPoint[],
	queryOptions: QueryOptions,
	originalPrice: number,
	{ onProgress, batchSize = DEFAULT_BATCH_SIZE }: {
		onProgress?: (progress: any) => void;
		batchSize?: number;
	} = {}
): Promise<SplitOption[]> {
	const splitOptions: SplitOption[] = [];
	const streaming: boolean = typeof onProgress === "function";
	if (VERBOSE)
		console.log(
			`\n🔍 analyse von ${splitPoints.length} split-stationen gestartet (streaming=${streaming})`
		);

	const processBatch = async (points) => {
		const results = await Promise.allSettled(
			points.map((sp) =>
				analyzeSingleSplit(originalJourney, sp, queryOptions, originalPrice)
			)
		);
		results.forEach((res, idx) => {
			const sp = points[idx];
			if (
				res.status === "fulfilled" &&
				res.value &&
				res.value.totalPrice < originalPrice * MIN_SINGLE_SAVINGS_FACTOR
			) {
				splitOptions.push(res.value);
				if (VERBOSE)
					console.log(
						`✅ ${sp.station.name}: €${res.value.totalPrice} (saves €${res.value.savings})`
					);
			} else if (res.status === "rejected" && VERBOSE) {
				console.log(`❌ ${sp.station.name}:`, res.reason?.message || "error");
			}
		});
	};

	if (streaming) {
		for (let i = 0; i < splitPoints.length; i++) {
			const sp = splitPoints[i];
			onProgress?.({
				checked: i,
				total: splitPoints.length,
				message: `prüfe ${sp.station.name}...`,
				currentStation: sp.station.name,
			});
			try {
				const option = await analyzeSingleSplit(
					originalJourney,
					sp,
					queryOptions,
					originalPrice
				);
				if (
					option &&
					option.totalPrice < originalPrice * MIN_SINGLE_SAVINGS_FACTOR
				)
					splitOptions.push(option);
			} catch {
				/* logged */
			}
			onProgress?.({
				checked: i + 1,
				total: splitPoints.length,
				message:
					i + 1 === splitPoints.length
						? "analyse abgeschlossen"
						: `${i + 1}/${splitPoints.length} stationen geprüft`,
				currentStation: sp.station.name,
			});
			if (i < splitPoints.length - 1)
				await new Promise((r) => setTimeout(r, 100));
		}
	} else {
		for (let i = 0; i < splitPoints.length; i += batchSize) {
			await processBatch(splitPoints.slice(i, i + batchSize));
			if (i + batchSize < splitPoints.length)
				await new Promise((r) => setTimeout(r, 100));
		}
	}
	return splitOptions;
}

// Split Analysis Functions
async function analyzeSingleSplit(
	originalJourney: Journey,
	splitPoint: SplitPoint,
	queryOptions: QueryOptions,
	originalPrice: number
): Promise<SplitOption | null> {
	const origin = originalJourney.legs[0].origin;
	const destination =
		originalJourney.legs[originalJourney.legs.length - 1].destination;
	const originalDeparture: Date = new Date(originalJourney.legs[0].departure);
	const splitDeparture: Date = new Date(splitPoint.departure);

	try {
		// Increment API counters for both segments
		incrementApiCount(
			"SPLIT_SEARCH_SEGMENT_1",
			`${origin.name} → ${splitPoint.station.name}`
		);
		incrementApiCount(
			"SPLIT_SEARCH_SEGMENT_2",
			`${splitPoint.station.name} → ${destination.name}`
		);

		// Make both API calls in parallel using Promise.allSettled for robustness
		const [firstResult, secondResult] = await Promise.allSettled([
			client.journeys(origin.id, splitPoint.station.id, {
				...queryOptions,
				departure: originalDeparture,
			}),
			client.journeys(splitPoint.station.id, destination.id, {
				...queryOptions,
				departure: splitDeparture,
			}),
		]);

		// check if both API calls succeeded
		if (firstResult.status === 'rejected') {
			throw new Error(`First segment API call failed: ${firstResult.reason?.message || 'Unknown error'}`);
		}
		if (secondResult.status === 'rejected') {
			throw new Error(`Second segment API call failed: ${secondResult.reason?.message || 'Unknown error'}`);
		}

		const firstSegment = firstResult.value;
		const secondSegment = secondResult.value;

		const firstJourney = findMatchingJourney(
			firstSegment.journeys,
			originalDeparture
		);
		if (!firstJourney) return null;
		const secondJourney = findMatchingJourney(
			secondSegment.journeys,
			splitDeparture
		);
		if (!secondJourney) return null;

		// Calculate pricing
		const firstPrice = firstJourney.price?.amount || 0;
		const secondPrice = secondJourney.price?.amount || 0;
		const totalPrice = firstPrice + secondPrice;

		if (totalPrice > 0 && totalPrice < originalPrice) {
			return createSplitResult(
				"single",
				[splitPoint.station],
				[firstJourney, secondJourney],
				totalPrice,
				originalPrice,
				splitPoint.trainLine
			);
		}

		return null;
	} catch (error) {
		console.log(
			`Single split analysis error at ${splitPoint.station.name}:`,
			error.message
		);
		throw error; // Re-throw to be handled by Promise.allSettled
	}
}

function createSplitResult(
	type: string,
	splitStations: any[],
	segments: Journey[],
	totalPrice: number,
	originalPrice: number,
	trainLine: any
): SplitOption {
	const savings: number = originalPrice - totalPrice;
	return {
		type: `same-train-${type}-split`,
		splitStations,
		segments,
		totalPrice,
		originalPrice,
		savings,
		savingsPercentage: ((savings / originalPrice) * 100).toFixed(1),
		trainInfo: {
			line: trainLine?.name || "Unknown",
			product: trainLine?.product || "Unknown",
		},
	};
}

function findMatchingJourney(journeys: Journey[] | undefined, targetDeparture: Date): Journey | null {
	if (!journeys?.length) return null;
	const expected: number = targetDeparture.getTime();
	return (
		journeys.find(
			(j: Journey) =>
				Math.abs(new Date(j.legs[0].departure).getTime() - expected) <=
				TIME_TOLERANCE_MS
		) || null
	);
}

// Streaming handler for real-time progress updates
async function handleStreamingResponse(
	originalJourney: Journey,
	splitPoints: SplitPoint[],
	bahnCard?: string,
	hasDeutschlandTicket?: boolean,
	passengerAge?: number,
	travelClass?: string
): Promise<Response> {
	const encoder = new TextEncoder();

	const stream = new ReadableStream({
		async start(controller) {
			try {
				// Build query options
				const queryOptions = buildQueryOptions({
					bahnCard,
					hasDeutschlandTicket,
					passengerAge,
					travelClass,
				});

				const originalPrice = originalJourney.price?.amount || 0;

				// Send initial progress
				const initialData = {
					type: "progress",
					checked: 0,
					total: splitPoints.length,
					message: "Analyse gestartet...",
				};
				controller.enqueue(
					encoder.encode(`data: ${JSON.stringify(initialData)}\n\n`)
				);

				// Find split options with progress updates
				const splitOptions = await analyzeSplitPoints(
					originalJourney,
					splitPoints,
					queryOptions,
					originalPrice,
					{
						onProgress: (progress) => {
							controller.enqueue(
								encoder.encode(
									`data: ${JSON.stringify({
										type: "progress",
										checked: progress.checked,
										total: progress.total,
										message: progress.message,
										currentStation: progress.currentStation,
									})}\n\n`
								)
							);
						},
						batchSize: 1,
					}
				);

				// Send final result
				const finalData = {
					type: "complete",
					success: true,
					splitOptions: splitOptions.sort((a, b) => b.savings - a.savings),
					originalPrice,
				};
				controller.enqueue(
					encoder.encode(`data: ${JSON.stringify(finalData)}\n\n`)
				);
			} catch (error) {
				const errorData = {
					type: "error",
					error: error.message || "Failed to analyze split journeys",
				};
				controller.enqueue(
					encoder.encode(`data: ${JSON.stringify(errorData)}\n\n`)
				);
			} finally {
				controller.close();
			}
		},
	});

	return new Response(stream, {
		headers: {
			"Content-Type": "text/event-stream",
			"Cache-Control": "no-cache",
			Connection: "keep-alive",
		},
	});
}
