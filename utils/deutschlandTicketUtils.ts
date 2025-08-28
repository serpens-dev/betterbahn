// importiere hilfsfunktion für stationsnamen
import { getStationName } from "./journeyUtils";
import type { Leg } from "../types";

// definiere spezifische ic/ice-strecken, die vom deutschland-ticket abgedeckt werden
const deutschlandTicketICRoutes: Array<{
	name: string;
	stations: string[];
	trains?: string[];
}> = [
	{
		name: "berlin - ber - elsterwerda",
		stations: [
			"berlin hbf",
			"flughafen ber terminal 1-2",
			"ber",
			"doberlug-kirchhain",
			"elsterwerda",
		],
		trains: ["IC", "ICE 1076"], // alle ic-züge auf dieser strecke plus spezifischer ice
	},
	{
		name: "berlin - prenzlau",
		stations: [
			"Berlin Südkreuz",
			"Berlin Spandau",
			"Berlin Gesundbrunnen",
			"Prenzlau",
		],
		trains: ["IC", "ICE"], // ic- und ice-züge auf dieser strecke
	},
	{
		name: "Potsdam - Berlin - Cottbus",
		stations: ["Potsdam", "Berlin Hbf", "Cottbus"],
		trains: ["IC 2431", "IC 2432"], // nur diese spezifischen ic-züge
	},
	{
		name: "Dresden - Freiberg - Chemnitz",
		stations: ["Dresden", "Freiberg", "Chemnitz"],
	},
	{
		name: "Dortmund - Siegen - Dillenburg",
		stations: [
			"Dortmund Hbf",
			"Witten Hbf",
			"Iserlohn-Letmathe",
			"Altena (Westf)",
			"Werdohl",
			"Plettenberg",
			"Finnentrop",
			"Lennestadt-Grevenbrück",
			"Lennestadt-Altenhundem",
			"Kreuztal",
			"Siegen-Weidenau",
			"Siegen Hbf",
			"Dillenburg",
		],
		trains: [
			"IC 2223",
			"IC 2225",
			"IC 2229",
			"IC 2323",
			"IC 2325",
			"IC 2327",
			"IC 2222",
			"IC 2224",
			"IC 2226",
			"IC 2320",
			"IC 2324",
			"IC 2326",
			"IC 2328",
		],
	},
	{
		name: "Bremen - Oldenburg - Emden - Norddeich",
		stations: [
			"Bremen Hbf",
			"Delmenhorst",
			"Hude",
			"Oldenburg(Oldb)Hbf",
			"Bad Zwischenahn",
			"Westerstede-Ocholt",
			"Augustfehn",
			"Leer(Ostfriesl)",
			"Emden Hbf",
		],
	},
	{
		name: "Rostock - Stralsund",
		stations: ["Rostock", "Ribnitz-Damgarten", "Velgast", "Stralsund"],
	},
	{
		name: "Erfurt - Weimar - Jena - Gera",
		stations: ["Erfurt", "Weimar", "Jena", "Gera"],
	},
	{
		name: "Stuttgart - Horb - Singen - Konstanz",
		stations: ["Stuttgart", "Horb", "Singen", "Konstanz"],
	},
];

// check if an ic/ice route is covered by deutschland-ticket
export const isICRouteCoveredByDeutschlandTicket = (leg: Leg): boolean => {
	if (!leg?.line || !leg.origin || !leg.destination) return false;
	const product: string | undefined = leg.line.product?.toLowerCase();
	if (!product || !["national", "nationalexpress"].includes(product))
		return false;

	const originName: string = getStationName(leg.origin).toLowerCase();
	const destinationName: string = getStationName(leg.destination).toLowerCase();
	const lineName: string = leg.line.name?.toUpperCase() || "";

	return deutschlandTicketICRoutes.some((route) => {
		const stationsLower: string[] = route.stations.map((s: string) => s.toLowerCase());
		const originOnRoute: boolean = stationsLower.some(
			(s: string) => originName.includes(s) || s.includes(originName)
		);
		const destinationOnRoute: boolean = stationsLower.some(
			(s: string) => destinationName.includes(s) || s.includes(destinationName)
		);
		if (!originOnRoute || !destinationOnRoute) return false;

		if (route.trains?.length) {
			return route.trains.some((pattern: string) => {
				if (pattern === "ic")
					return lineName.includes("IC") && !lineName.includes("ICE");
				if (pattern === "ice") return lineName.includes("ICE");
				return lineName.includes(pattern.toUpperCase());
			});
		}
		return true; // no specific trains listed
	});
};

// check if a leg is a flixtrain service
export const isFlixTrain = (leg: Leg): boolean => {
	if (!leg?.line) return false;
	const name: string = leg.line.name?.toUpperCase() || "";
	const product: string = leg.line.product?.toUpperCase() || "";
	return /FLX|FLIXTRAIN/.test(name + product);
};

// check if individual leg is covered by deutschland-ticket
export const isLegCoveredByDeutschlandTicket = (leg: Leg, hasDeutschlandTicket: boolean): boolean => {
	if (!hasDeutschlandTicket) return false;
	if (leg.walking) return true;
	if (!leg.line || isFlixTrain(leg)) return false; // flixtrains never covered
	const product: string = leg.line.product?.toLowerCase() || "";
	return (
		!["nationalexpress", "national"].includes(product) ||
		isICRouteCoveredByDeutschlandTicket(leg)
	);
};
