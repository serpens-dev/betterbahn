// hilfsfunktionen für reiseberechnungen und formatierung
import type { Journey, Leg, JourneyFilterOptions, QueryOptions } from "../types";
import { logger } from "./logger";

// formatiere zeit von iso-string zu hh:mm
export const formatTime = (dateString: string | null | undefined): string => {
	if (!dateString) return "unknown";
	const date = new Date(dateString);
	if (isNaN(date.getTime())) {
		logger.error("invalid date string", undefined, {
			component: 'journey-utils',
			dateString,
		});
		return "invalid time";
	}
	try {
		return date.toLocaleTimeString("de-DE", {
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch (e) {
		return "invalid time"; // fallback bei unwahrscheinlichem locale-fehler
	}
};

// berechne und formatiere reisedauer
export const formatDuration = (journey: Journey | { legs: Leg[] }): string => {
	const legs = journey?.legs;
	if (!legs?.length) return "unknown duration";
	const firstLeg = legs[0];
	const lastLeg = legs[legs.length - 1];
	if (!firstLeg.departure || !lastLeg.arrival) return "unknown duration";

	const departure = new Date(firstLeg.departure);
	const arrival = new Date(lastLeg.arrival);
	if (isNaN(departure.getTime()) || isNaN(arrival.getTime())) return "invalid duration";

	const diff = arrival.getTime() - departure.getTime();
	if (diff < 0) return "invalid duration";
	if (diff > 24 * 60 * 60 * 1000) return "long journey";

	const minutes = Math.floor(diff / 60000);
	return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

// hole zuglinie-informationen aus einem leg
export const getLineInfo = (leg: Leg): string | null => {
	if (leg.walking) return null;
	return leg.line?.name || leg.line?.product || "unknown";
};

// hole stationsnamen aus stop-objekt
export const getStationName = (stop: any): string =>
	stop?.station?.name || stop?.name || "unknown";

// calculate transfer time in minutes
export const calculateTransferTime = (leg: Leg): number => {
	if (!leg.walking || !leg.departure || !leg.arrival) return 0;
	return Math.round((new Date(leg.arrival).getTime() - new Date(leg.departure).getTime()) / 60000);
};

// filter out walking legs and get non-walking legs with transfer times
export const getJourneyLegsWithTransfers = (journey: Journey | { legs: Leg[] }): (Leg & { transferTimeAfter: number })[] => {
	const legs = journey?.legs || [];
	return legs
		.map((leg, i) => {
			if (leg.walking) return null;
			const next = legs[i + 1];
			return {
				...leg,
				transferTimeAfter: next?.walking ? calculateTransferTime(next) : 0,
			};
		})
		.filter((leg): leg is Leg & { transferTimeAfter: number } => leg !== null);
};

// =================
// API Functions
// =================

/**
 * searches for journeys using the extracted data
 * @param extractedData - the journey data extracted from url
 * @returns promise with array of journey objects
 * @throws error when api call fails or returns error
 */
export const searchForJourneys = async (extractedData: {
	fromStationId: string;
	toStationId: string;
	date?: string;
	time?: string;
	bahnCard?: string;
	hasDeutschlandTicket?: boolean;
	passengerAge?: string;
	travelClass?: string;
}): Promise<Journey[]> => {
	const {
		fromStationId,
		toStationId,
		date,
		time,
		bahnCard,
		hasDeutschlandTicket,
		passengerAge,
		travelClass,
	} = extractedData;

	// validate required fields
	if (!fromStationId || !toStationId) {
		throw new Error(
			"unvollständige reisedaten: start- und zielbahnhof erforderlich"
		);
	}

	let departureTime: string = "";
	if (date && time) {
		departureTime = `${date}T${time}:00`;
	}

	const urlParams = new URLSearchParams({
		from: fromStationId,
		to: toStationId,
		...(departureTime && { departure: departureTime }),
	});

	// add optional parameters
	if (bahnCard && bahnCard !== "none") {
		urlParams.append("bahnCard", bahnCard);
	}

	if (hasDeutschlandTicket) {
		urlParams.append("hasDeutschlandTicket", "true");
	}

	if (passengerAge && passengerAge.trim() !== "") {
		urlParams.append("passengerAge", passengerAge.trim());
	}

	if (travelClass) {
		urlParams.append("travelClass", travelClass);
	}

	try {
		const response = await fetch(`/api/journeys?${urlParams}`);
		const data = await response.json();

		if (!response.ok) {
			throw new Error(data.error || "fehler beim laden der verbindungen");
		}

		return data.journeys || [];
	} catch (error: any) {
		// re-throw with more user-friendly message if it's a network error
		if (error.message.includes("fetch")) {
			throw new Error(
				"netzwerkfehler: bitte überprüfe deine internetverbindung"
			);
		}
		throw error;
	}
};

/**
 * validates if the extracted data has the minimum required fields
 * @param extractedData - the journey data to validate
 * @returns true if data is valid
 */
export const validateJourneyData = (extractedData: { fromStationId?: string; toStationId?: string }): boolean =>
	Boolean(extractedData.fromStationId && extractedData.toStationId);

// =================
// Journey Filtering Functions
// =================

/**
 * creates a unique signature for a journey based on its legs and price
 * @param journey - the journey to create signature for
 * @returns unique string signature
 */
export const createJourneySignature = (journey: Journey): string => {
	if (!journey.legs || journey.legs.length === 0) return "";
	
	const legSignatures = journey.legs.map(
		(leg) => `${leg.line?.name || "walk"}-${leg.origin?.id}-${leg.destination?.id}-${leg.departure}`
	);
	
	return `${legSignatures.join("|")}-${journey.price?.amount || "no-price"}`;
};

/**
 * filters journeys to remove duplicates based on journey signature
 * @param journeys - array of journeys to filter
 * @returns filtered array without duplicates
 */
export const removeDuplicateJourneys = (journeys: Journey[]): Journey[] => {
	return journeys.filter((journey, index, arr) => {
		if (!journey.legs || journey.legs.length === 0) return false;
		
		const signature = createJourneySignature(journey);
		return arr.findIndex(j => createJourneySignature(j) === signature) === index;
	});
};

/**
 * filters journeys for exact matches based on given criteria
 * @param journeys - array of journeys to filter
 * @param options - filtering options
 * @returns filtered journeys matching exact criteria
 */
export const filterExactJourneyMatches = (
	journeys: Journey[], 
	options: JourneyFilterOptions
): Journey[] => {
	const { 
		targetDepartureTime, 
		fromStationId, 
		toStationId, 
		timeTolerance = 60000 // 1 minute default tolerance
	} = options;

	return journeys.filter((journey) => {
		if (!journey.legs || journey.legs.length === 0) return false;

		const firstLeg = journey.legs[0];
		const lastLeg = journey.legs[journey.legs.length - 1];

		// check station matches if provided
		if (fromStationId && firstLeg.origin?.id !== fromStationId) return false;
		if (toStationId && lastLeg.destination?.id !== toStationId) return false;

		// check time match if provided
		if (targetDepartureTime) {
			const journeyDeparture = new Date(firstLeg.departure);
			const timeDifference = Math.abs(
				journeyDeparture.getTime() - targetDepartureTime.getTime()
			);
			if (timeDifference > timeTolerance) return false;
		}

		return true;
	});
};

/**
 * sorts journeys by price (ascending)
 * @param journeys - array of journeys to sort
 * @returns sorted array
 */
export const sortJourneysByPrice = (journeys: Journey[]): Journey[] => {
	return [...journeys].sort((a, b) => {
		const priceA = a.price?.amount || 0;
		const priceB = b.price?.amount || 0;
		return priceA - priceB;
	});
};

/**
 * sorts journeys by departure time (ascending)
 * @param journeys - array of journeys to sort
 * @returns sorted array
 */
export const sortJourneysByDeparture = (journeys: Journey[]): Journey[] => {
	return [...journeys].sort((a, b) => {
		if (!a.legs?.length || !b.legs?.length) return 0;
		return new Date(a.legs[0].departure).getTime() - new Date(b.legs[0].departure).getTime();
	});
};

// =================
// Query Options Building Functions
// =================

/**
 * interface für journey search parameter
 */
export interface JourneySearchOptions {
	departure?: string;
	results?: number;
	bahnCard?: string;
	hasDeutschlandTicket?: boolean;
	passengerAge?: string;
	travelClass?: string;
}

/**
 * baut QueryOptions für die DB API basierend auf search parametern
 * @param options - journey search parameter
 * @returns configured QueryOptions object
 */
export const buildJourneyQueryOptions = (options: JourneySearchOptions): QueryOptions => {
	const {
		departure,
		results = 10,
		bahnCard,
		hasDeutschlandTicket,
		passengerAge,
		travelClass = "2",
	} = options;

	// base query options
	const queryOptions: QueryOptions = {
		results: departure ? 5 : results, // weniger ergebnisse bei genauer zeit um rauschen zu reduzieren
		stopovers: true,
		// bei genauer abfahrtszeit wollen wir exakte treffer und nicht verschiedene alternativen
		notOnlyFastRoutes: departure ? false : true, // nur schnelle routen bei genauer zeit
		remarks: true, // verbindungshinweise einschließen
		transfers: -1, // clanker system entscheidet über optimale anzahl umstiege
		// reiseklasse-präferenz setzen verwende einfach den firstClass boolean parameter
		firstClass: parseInt(travelClass) === 1, // true für erste klasse false für zweite klasse
	};

	// abfahrtszeit hinzufügen falls angegeben
	if (departure) {
		queryOptions.departure = new Date(departure);
	}

	// bahncard rabattkarte hinzufügen für die ganz reichen die das haben falls angegeben
	if (bahnCard && bahnCard !== "none") {
		const discount: number = parseInt(bahnCard);
		if ([25, 50, 100].includes(discount)) {
			// dynamischer import für loyaltyCards - wir können das hier nicht importieren da es zirkulär wäre
			// die aufrufende funktion muss loyaltyCards.BAHNCARD übergeben
			queryOptions.loyaltyCard = {
				type: "loyalty-card", // placeholder - wird von aufrufender funktion ersetzt
				discount: discount,
				class: parseInt(travelClass), // 1 für erste klasse 2 für zweite klasse
			};
		}
	}

	// passagieralter für angemessene preisgestaltung hinzufügen
	if (passengerAge && !isNaN(parseInt(passengerAge))) {
		queryOptions.age = parseInt(passengerAge);
	}

	// deutschland ticket optionen für genauere preisgestaltung(merz bitte mach wieder 9€)
	if (hasDeutschlandTicket) {
		queryOptions.deutschlandTicketDiscount = true;
		// das kann helfen genauere preise zurückzugeben wenn deutschland ticket verfügbar ist(bitte merz ich bin unermesslich)
		queryOptions.deutschlandTicketConnectionsOnly = false; // wir wollen alle verbindungen aber mit genauen preisen
	}

	return queryOptions;
};

/**
 * validiert request parameter für journey search
 * @param from - start station id
 * @param to - destination station id
 * @param departure - optional departure time
 * @returns validation result with error message if invalid
 */
export const validateJourneySearchParams = (
	from: string | null,
	to: string | null,
	departure?: string | null
): { valid: boolean; error?: string } => {
	// überprüfe ob start- und zielstation angegeben sind
	if (!from || !to) {
		return {
			valid: false,
			error: "Missing required parameters: from and to station IDs",
		};
	}

	// validiere dass abfahrtszeit nicht in der vergangenheit liegt
	if (departure) {
		const departureDate = new Date(departure);
		const now = new Date();

		if (departureDate < now) {
			return {
				valid: false,
				error: "Departure time cannot be in the past",
			};
		}
	}

	return { valid: true };
};

// =================
// URL Parsing Helper Functions
// =================

/**
 * extrahiert station id aus db url parameter
 * @param paramValue - url parameter wert
 * @returns station id oder null
 */
export const extractStationId = (paramValue: string | null): string | null => {
	if (!paramValue) return null;
	const match = paramValue.match(/@L=(\d+)/);
	return match ? match[1] : null;
};

/**
 * extrahiert station name aus db url parameter
 * @param paramValue - url parameter wert
 * @returns station name oder null
 */
export const extractStationName = (paramValue: string | null): string | null => {
	if (!paramValue) return null;
	const oMatch = paramValue.match(/@O=([^@]+)/);
	if (oMatch) {
		return decodeURIComponent(oMatch[1]).replace(/\+/g, " ").trim();
	}
	const parts = paramValue.split("@L=");
	if (parts.length > 0) {
		return decodeURIComponent(parts[0]).replace(/\+/g, " ").trim();
	}
	return decodeURIComponent(paramValue);
};

/**
 * extrahiert reisedetails aus hash-parametern
 * @param hash - url hash string
 * @returns partial journey details aus hash
 */
export const extractDetailsFromHash = (hash: string): Partial<import("../types").JourneyDetails> => {
	const details: Partial<import("../types").JourneyDetails> = {};

	const soidMatch = hash.match(/soid=([^&]+)/);
	const zoidMatch = hash.match(/zoid=([^&]+)/);
	const dateMatch = hash.match(/hd=([^&]+)/);
	const timeMatch = hash.match(/ht=([^&]+)/);
	const classMatch = hash.match(/kl=([^&]+)/);

	if (soidMatch) {
		const soidValue = decodeURIComponent(soidMatch[1]);
		details.fromStationId = extractStationId(soidValue);
		details.fromStation = extractStationName(soidValue);
	}

	if (zoidMatch) {
		const zoidValue = decodeURIComponent(zoidMatch[1]);
		details.toStationId = extractStationId(zoidValue);
		details.toStation = extractStationName(zoidValue);
	}

	if (dateMatch) {
		const dateValue = decodeURIComponent(dateMatch[1]);
		if (dateValue.includes("T")) {
			const [datePart, timePart] = dateValue.split("T");
			details.date = datePart;
			if (timePart && !details.time) {
				details.time = timePart.replace(":00", "");
			}
		} else {
			details.date = dateValue;
		}
	}

	if (timeMatch && !details.time) {
		details.time = decodeURIComponent(timeMatch[1]);
	}

	if (classMatch && classMatch[1]) {
		details.class = parseInt(classMatch[1]);
	}

	// legacy fallbacks
	const fromMatch = hash.match(/so=([^&]+)/);
	const toMatch = hash.match(/zo=([^&]+)/);
	if (fromMatch && !details.fromStation) {
		details.fromStation = decodeURIComponent(fromMatch[1]);
	}
	if (toMatch && !details.toStation) {
		details.toStation = decodeURIComponent(toMatch[1]);
	}

	return details;
};

/**
 * extrahiert reisedetails aus search parameters
 * @param searchParams - URLSearchParams objekt
 * @returns partial journey details aus search params
 */
export const extractDetailsFromSearchParams = (searchParams: URLSearchParams): Partial<import("../types").JourneyDetails> => {
	const details: Partial<import("../types").JourneyDetails> = {};

	if (searchParams.has("soid")) {
		const soidValue = searchParams.get("soid");
		details.fromStationId = extractStationId(soidValue);
		details.fromStation = extractStationName(soidValue);
	}
	if (searchParams.has("zoid")) {
		const zoidValue = searchParams.get("zoid");
		details.toStationId = extractStationId(zoidValue);
		details.toStation = extractStationName(zoidValue);
	}
	if (searchParams.has("hd")) details.date = searchParams.get("hd");
	if (searchParams.has("ht")) details.time = searchParams.get("ht");
	if (searchParams.has("kl")) {
		const klParam = searchParams.get("kl");
		if (klParam) details.class = parseInt(klParam);
	}
	if (searchParams.has("so") && !details.fromStation)
		details.fromStation = searchParams.get("so");
	if (searchParams.has("zo") && !details.toStation)
		details.toStation = searchParams.get("zo");

	return details;
};

/**
 * normalisiert travel class zu 1 oder 2
 * @param travelClass - travel class aus url
 * @returns normalisierte travel class
 */
export const normalizeTravelClass = (travelClass: number | null): number => {
	if (travelClass && (travelClass === 1 || travelClass === 2)) {
		return travelClass;
	}
	return 2; // default to second class
};

/**
 * extrahiert complete journey details aus einer db url
 * @param url - db website url
 * @returns journey details objekt
 */
export const extractJourneyDetailsFromUrl = (url: string): import("../types").JourneyDetails => {
	try {
		const urlObj = new URL(url);
		const hash: string = urlObj.hash;
		const searchParams: URLSearchParams = urlObj.searchParams;

		// initialisiere mit defaults
		let details: import("../types").JourneyDetails = {
			fromStation: null,
			fromStationId: null,
			toStation: null,
			toStationId: null,
			date: null,
			time: null,
			class: null,
		};

		// extrahiere aus hash (priorität)
		if (hash) {
			const hashDetails = extractDetailsFromHash(hash);
			details = { ...details, ...hashDetails };
		}

		// extrahiere aus search params als fallback
		const searchDetails = extractDetailsFromSearchParams(searchParams);
		// nur fehlende werte überschreiben
		Object.keys(searchDetails).forEach(key => {
			if (details[key as keyof typeof details] === null) {
				details[key as keyof typeof details] = searchDetails[key as keyof typeof searchDetails] as any;
			}
		});

		// normalisiere travel class
		details.class = normalizeTravelClass(details.class);

		return details;
	} catch (error: any) {
		logger.error("error extracting journey details", error, {
			component: 'journey-utils',
			url: url.substring(0, 100),
		});
		return {
			fromStation: null,
			fromStationId: null,
			toStation: null,
			toStationId: null,
			date: null,
			time: null,
			class: null,
		};
	}
};
