import type { DBSearchUrlParams, Station, Journey } from "../types";
import { logger } from "./logger";

/**
 * Erstellt eine Such-URL für die offizielle DB-Website
 * @param params - Suchparameter
 * @returns DB-Website Such-URL
 */
export function createDBSearchUrl(params: DBSearchUrlParams): string {
	const {
		from,
		to,
		date,
		class: travelClass = 2,
		fromStation = null,
		toStation = null,
	} = params;
	// Datum formatieren für DB-URL
	const formattedDate = formatDate(date);
	const parts = [
		"sts=true",
		`so=${encodeURIComponent(from)}`,
		`zo=${encodeURIComponent(to)}`,
		`kl=${travelClass}`,
		"r=13:16:KLASSENLOS:1",
	];

	// Hilfsfunktion zum Hinzufügen von Stationsdaten
	const addStation = (prefix: string, station: Station | null): void => {
		if (!station?.id) return;
		parts.push(`${prefix}oid=${createStationId(station)}`);
		parts.push(`${prefix}ei=${station.id}`);
	};

	// Start- und Zielstation hinzufügen
	addStation("so", fromStation);
	addStation("zo", toStation);
	parts.push("sot=ST", "zot=ST");

	// Weitere Parameter für die DB-Suche hinzufügen
	parts.push(
		`hd=${formattedDate}`,
		"hza=D",
		"hz=%5B%5D",
		"ar=false",
		"s=false",
		"d=false",
		"vm=00,01,02,03,04,05,06,07,08,09",
		"fm=false",
		"bp=false",
		"dlt=false",
		"dltv=false"
	);
	return `https://www.bahn.de/buchung/fahrplan/suche#${parts.join("&")}`;
}

/**
 * Formats a date string for DB URL parameters
 * @param date - ISO date string
 * @returns Formatted date string
 */
function formatDate(date: string): string {
	if (typeof date !== "string") return date;
	let formatted = date
		.replace(/\+\d{2}:\d{2}$/, "")
		.replace(/Z$/, "")
		.replace(/\.\d{3}/, "");
	if (/T\d{2}:\d{2}$/.test(formatted)) formatted += ":58"; // ensure seconds
	if (!formatted.includes("T")) formatted += "T08:32:58"; // default time
	return formatted;
}

/**
 * Creates a station ID string in DB format
 * @param station - Station object with name, id, and coordinates
 * @returns Encoded station ID
 */
function createStationId(station: Station): string {
	const stationString = Object.entries({
		A: "1",
		O: station.name,
		X: station.x ?? station.longitude ?? "",
		Y: station.y ?? station.latitude ?? "",
		U: "80",
		L: station.id,
		B: "1",
		p: "1750104613",
		i: `U×${String(station.id).padStart(9, "0")}`,
	})
		.map(([k, v]) => `${k}=${v}`)
		.join("@");
	return encodeURIComponent(stationString);
}

/**
 * Creates a DB search URL for a journey segment
 * @param segment - Journey segment object
 * @param travelClass - Travel class (1 or 2)
 * @returns DB website search URL
 */
export function createSegmentSearchUrl(segment: Journey, travelClass: number = 2): string {
	if (!segment?.legs?.length)
		throw new Error("Invalid segment: missing legs data");
	const legs = segment.legs;
	const firstLeg = legs[0];
	const lastLeg = legs[legs.length - 1];
	const cleanDate = formatDate(firstLeg.departure);
	const parts = [
		"sts=true",
		`so=${encodeURIComponent(firstLeg.origin.name || "")}`,
		`zo=${encodeURIComponent(lastLeg.destination.name || "")}`,
		`kl=${travelClass}`,
		"r=13:16:KLASSENLOS:1",
	];
	const originId = addStationId(firstLeg.origin, "s", parts);
	const destId = addStationId(lastLeg.destination, "z", parts);
	parts.push("sot=ST", "zot=ST");
	if (originId && firstLeg.origin.name) parts.push(`soei=${originId}`);
	if (destId && lastLeg.destination.name) parts.push(`zoei=${destId}`);
	parts.push(
		`hd=${cleanDate}`,
		"hza=D",
		"hz=%5B%5D",
		"ar=false",
		"s=false",
		"d=false",
		"vm=00,01,02,03,04,05,06,07,08,09",
		"fm=false",
		"bp=false",
		"dlt=false",
		"dltv=false"
	);
	return `https://www.bahn.de/buchung/fahrplan/suche#${parts.join("&")}`;
}

/**
 * Helper function to add station ID to URL parameters
 * @param station - Station object
 * @param type - Station type ('s' for origin, 'z' for destination)
 * @param parts - URL parts array to modify
 * @returns Station ID if found
 */
/**
 * Known problematic station mappings - station IDs that don't match expected names
 */
const PROBLEMATIC_STATION_IDS: Record<number, string> = {
	// Add known problematic mappings here
	8002235: "Senden", // This ID seems to resolve to Senden instead of Gengenbach
};

/**
 * Validates if a station ID should be used based on the station name
 * @param stationId - The station ID
 * @param stationName - The station name
 * @returns Whether the station ID is safe to use
 */
function shouldUseStationId(stationId: string, stationName: string): boolean {
	if (!stationId || !stationName) return false;
	const problematicName = PROBLEMATIC_STATION_IDS[parseInt(stationId)];
	if (
		problematicName &&
		!stationName.toLowerCase().includes(problematicName.toLowerCase())
	) {
		logger.warn(`Skipping problematic station ID`, {
			component: 'url-creation',
			stationId,
			stationName,
			mapsTo: problematicName,
		});
		return false;
	}
	return true;
}

function addStationId(station: any, type: string, parts: string[]): string | null {
	const stationId =
		station.id || station.stationId || station.uicCode || station.evaId;

	if (stationId && shouldUseStationId(stationId, station.name)) {
		const stationData = createStationId({
			name: station.name,
			id: stationId,
			x: station.longitude || station.x,
			y: station.latitude || station.y,
		});
		parts.push(`${type}oid=${stationData}`);
		return stationId;
	}

	return null;
}
