// Globaler API-Zähler für db-vendo-client Anfragen mit Race-Condition-Schutz
import { logger } from './logger';

let apiCallCount = 0;
let isResetting = false; // Flag für Reset-Operation

// Rate-Limit-Verfolgung mit besserer Thread-Sicherheit
let requestTimes: number[] = [];
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 Minute in Millisekunden
const MAX_REQUESTS_PER_MINUTE = 60; // DB API Limit

// Simple lock mechanism für kritische Operationen
let isLocked = false;

// Helper für atomic operations
function withLock<T>(operation: () => T): T {
	let attempts = 0;
	const maxAttempts = 100; // Vermeidet infinite loops
	
	while (isLocked && attempts < maxAttempts) {
		attempts++;
		// Busy wait mit kurzer Pause
		const start = Date.now();
		while (Date.now() - start < 1) { /* busy wait */ }
	}
	
	if (attempts >= maxAttempts) {
		logger.warn('API Counter: Lock timeout, proceeding anyway', { component: 'apiCounter' });
	}
	
	isLocked = true;
	try {
		return operation();
	} finally {
		isLocked = false;
	}
}

// Funktion zum thread-sicheren Erhöhen des API-Zählers
export function incrementApiCount(endpoint: string, description: string = ""): number {
	return withLock(() => {
		// Skip wenn Reset läuft
		if (isResetting) {
			logger.warn('API Counter: Skipping increment during reset', { component: 'apiCounter' });
			return apiCallCount;
		}

		apiCallCount++;

		// Anfragzeit für Rate-Limiting verfolgen
		const now = Date.now();
		requestTimes.push(now);

		// Alte Anfragen außerhalb des Zeitfensters entfernen (atomic operation)
		requestTimes = requestTimes.filter((time) => now - time < RATE_LIMIT_WINDOW);

		// strukturiertes logging statt console.log chaos
		logger.apiCall(endpoint, 'GET', undefined, {
			component: 'apiCounter',
			callNumber: apiCallCount,
			description,
			requestsInWindow: requestTimes.length,
			maxRequestsPerMinute: MAX_REQUESTS_PER_MINUTE,
		});

		// Warnung wenn Rate-Limit sich nähert
		if (requestTimes.length >= MAX_REQUESTS_PER_MINUTE * 0.8) {
			logger.warn(`Approaching rate limit!`, {
				component: 'apiCounter',
				currentRequests: requestTimes.length,
				maxRequests: MAX_REQUESTS_PER_MINUTE,
				percentage: Math.round((requestTimes.length / MAX_REQUESTS_PER_MINUTE) * 100),
			});
		}
		if (requestTimes.length >= MAX_REQUESTS_PER_MINUTE) {
			logger.error(`Rate limit reached! Consider adding delays between requests.`, undefined, {
				component: 'apiCounter',
				currentRequests: requestTimes.length,
				maxRequests: MAX_REQUESTS_PER_MINUTE,
			});
		}

		return apiCallCount;
	});
}

// Funktion zum Abrufen der aktuellen API-Anzahl
export function getApiCount(): number {
	return apiCallCount;
}

// Funktion zum thread-sicheren Zurücksetzen des API-Zählers
export function resetApiCount(): void {
	withLock(() => {
		isResetting = true;
		try {
			apiCallCount = 0;
			requestTimes = [];
			logger.info('API Counter reset to 0', { component: 'apiCounter' });
		} finally {
			isResetting = false;
		}
	});
}
