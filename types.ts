// zentrale type definitions für betterbahn
// endlich mal ordentliche typen statt any gott ich hasse any so sehr(spoiler es taucht gleich unten auf weil mein fauler arsch nicht dazu in der lage war das zu übernehmen wir haben 3 uhr nachts niemand kann mich blamen)

// ==================== BASIC TYPES ====================

export interface Station {
  id: string;
  name: string;
  longitude?: number;
  latitude?: number;
  x?: number;
  y?: number;
  uicCode?: string;
  evaId?: string;
  stationId?: string;
}

export interface Stop {
  station?: Station;
  name?: string;
  id?: string;
  longitude?: number;
  latitude?: number;
}

export interface Price {
  amount: number;
  currency?: string;
  hint?: string;
}

// ==================== JOURNEY & LEG TYPES ====================

export interface Line {
  name?: string;
  product?: string;
  productName?: string;
  mode?: string;
  operator?: {
    name: string;
    id: string;
  };
}

export interface Leg {
  origin: Stop;
  destination: Stop;
  departure: string; // ISO datetime string
  arrival: string; // ISO datetime string
  departurePlatform?: string;
  arrivalPlatform?: string;
  line?: Line;
  mode?: string;
  walking?: boolean;
  duration?: string;
  delay?: number;
  cancelled?: boolean;
  stopovers?: Stopover[];
  price?: Price;
  // für transfer calculation
  transferTimeAfter?: number;
}

export interface Stopover {
  stop: Stop;
  arrival?: string;
  departure?: string;
  loadFactor?: string;
}

export interface Journey {
  legs: Leg[];
  price?: Price;
  duration?: string;
  // calculated fields
  refreshToken?: string;
}

// ==================== SPLIT JOURNEY TYPES ====================

export interface SplitPoint {
  station: Station;
  arrival: string;
  departure: string;
  trainLine?: Line;
  loadFactor?: string;
  legIndex: number;
  stopIndex: number;
}

export interface SplitOption {
  type: string;
  splitStations: Station[];
  segments: Journey[];
  totalPrice: number;
  originalPrice: number;
  savings: number;
  savingsPercentage: string;
  trainInfo?: {
    line: string;
    product: string;
  };
  // computed pricing fields
  isFullyCovered?: boolean;
  hasRegionalTrains?: boolean;
  hasFlixTrains?: boolean;
  cannotShowPrice?: boolean;
  hasPartialPricing?: boolean;
  segmentsWithoutPricing?: number[];
  adjustedTotalPrice?: number;
  adjustedSavings?: number;
}

// ==================== API REQUEST/RESPONSE TYPES ====================

export interface JourneySearchParams {
  from: string;
  to: string;
  departure?: string;
  results?: number;
  bahnCard?: string;
  hasDeutschlandTicket?: boolean;
  passengerAge?: number;
  travelClass?: string;
}

export interface JourneySearchResponse {
  success: boolean;
  journeys: Journey[];
  error?: string;
}

export interface ParseUrlRequest {
  url: string;
}

export interface JourneyDetails {
  fromStation: string | null;
  fromStationId: string | null;
  toStation: string | null;
  toStationId: string | null;
  date: string | null;
  time: string | null;
  class: number | null;
}

export interface ParseUrlResponse {
  success: boolean;
  journeyDetails: JourneyDetails;
  error?: string;
}

export interface SplitJourneyRequest {
  originalJourney: Journey;
  bahnCard?: string;
  hasDeutschlandTicket?: boolean;
  passengerAge?: number;
  travelClass?: string;
  useStreaming?: boolean;
}

export interface SplitJourneyResponse {
  success: boolean;
  splitOptions: SplitOption[];
  originalPrice: number;
  error?: string;
}

// ==================== COMPONENT PROPS TYPES ====================

export interface JourneyCardProps {
  journey: Journey;
  index: number;
  bahnCard?: string;
  hasDeutschlandTicket?: boolean;
  travelClass?: string;
  isSelected?: boolean;
}

export interface JourneyResultsProps {
  journeys: Journey[];
  bahnCard?: string;
  hasDeutschlandTicket?: boolean;
  passengerAge?: string;
  travelClass?: string;
  onJourneySelect?: (journey: Journey, index: number) => void;
  selectedJourney?: Journey | null;
}

export interface SplitOptionsProps {
  splitOptions: SplitOption[];
  originalJourney: Journey;
  loadingSplits: boolean;
  hasDeutschlandTicket: boolean;
  bahnCard: string;
}

// ==================== FORM & STATE TYPES ====================

export interface FormData {
  fromStation: string;
  toStation: string;
  fromStationId: string;
  toStationId: string;
  date: string;
  time: string;
  bahnCard: string;
  hasDeutschlandTicket: boolean;
  passengerAge: string;
  travelClass: string;
}

export interface ExtractedData extends FormData {
  // same as FormData but separated for clarity
}

// ==================== UTILITY & HELPER TYPES ====================

export interface LoyaltyCard {
  type: string;
  discount: number;
  class: number;
}

export interface QueryOptions {
  results?: number;
  stopovers?: boolean;
  firstClass?: boolean;
  loyaltyCard?: LoyaltyCard;
  age?: number;
  deutschlandTicketDiscount?: boolean;
  deutschlandTicketConnectionsOnly?: boolean;
  departure?: Date;
  notOnlyFastRoutes?: boolean;
  remarks?: boolean;
  transfers?: number;
}

// ==================== STREAMING & PROGRESS TYPES ====================

export interface ProgressInfo {
  checked: number;
  total: number;
  message?: string;
  currentStation?: string;
}

export interface StreamingEvent {
  type: 'progress' | 'complete' | 'error';
  checked?: number;
  total?: number;
  message?: string;
  currentStation?: string;
  splitOptions?: SplitOption[];
  originalPrice?: number;
  error?: string;
}

// ==================== PRICING & CALCULATION TYPES ====================

export interface JourneyPricingResult {
  originalPrice: number;
  deutschlandTicketSavings: number;
  finalPrice: number;
  isFullyCovered: boolean;
  hasPartialCoverage: boolean;
  coveredLegs: any[]; // TODO: das hier später richtig typen
  uncoveredLegs: any[]; // TODO: das hier später richtig typen
  cannotShowPrice: boolean;
  hasRegionalTrains: boolean;
  isOnlyRegionalTrains: boolean;
  legAnalysis?: any[]; // TODO: das hier später richtig typen was ein heuchler sagt er hasst any aber nutzt es dann wehe jemand spricht das hier an
}

// ==================== STATUS ENUMS ====================

export const STATUS = {
  LOADING: 'loading',
  SELECTING: 'selecting', 
  ANALYZING: 'analyzing',
  DONE: 'done',
  ERROR: 'error',
} as const;

export type Status = typeof STATUS[keyof typeof STATUS];

// ==================== API CONSTANTS ====================

export const API_ENDPOINTS = {
  JOURNEYS: '/api/journeys',
  PARSE_URL: '/api/parse-url',
  SPLIT_JOURNEY: '/api/split-journey',
} as const;

export const BAHN_CARD_TYPES = {
  NONE: 'none',
  BAHN_CARD_25: '25',
  BAHN_CARD_50: '50',
  BAHN_CARD_100: '100',
} as const;

export const TRAVEL_CLASS = {
  FIRST: '1',
  SECOND: '2',
} as const;

export const STREAMING_EVENT_TYPES = {
  PROGRESS: 'progress',
  COMPLETE: 'complete',
  ERROR: 'error',
} as const;

export const API_CALL_TYPES = {
  JOURNEY_SEARCH: 'JOURNEY_SEARCH',
  SPLIT_SEARCH_SEGMENT_1: 'SPLIT_SEARCH_SEGMENT_1', 
  SPLIT_SEARCH_SEGMENT_2: 'SPLIT_SEARCH_SEGMENT_2',
} as const;

// ==================== URL CREATION TYPES ====================

export interface DBSearchUrlParams {
  from: string;
  to: string;
  date: string;
  class?: number;
  fromStation?: Station | null;
  toStation?: Station | null;
}

export interface SegmentSearchUrlParams {
  segment: Journey;
  travelClass?: number;
}

// ==================== JOURNEY FILTERING TYPES ====================

export interface JourneyFilterOptions {
  targetDepartureTime?: Date;
  fromStationId?: string;
  toStationId?: string;
  timeTolerance?: number;
}

// ==================== ERROR TYPES ====================

export interface ApiError {
	error: string;
	details?: string;
	status?: number;
}

export interface StandardApiResponse<T = any> {
	success: boolean;
	data?: T;
	error?: string;
	details?: string;
	timestamp?: string;
}

// helper function für einheitliche fehlerformatierung
export function createApiError(
	error: string,
	details?: string,
	status: number = 500
): Response {
	const errorResponse: StandardApiResponse = {
		success: false,
		error,
		details,
		timestamp: new Date().toISOString(),
	};
	return Response.json(errorResponse, { status });
}

export function createApiSuccess<T>(
	data: T,
	status: number = 200
): Response {
	const successResponse: StandardApiResponse<T> = {
		success: true,
		data,
		timestamp: new Date().toISOString(),
	};
	return Response.json(successResponse, { status });
}

// ==================== NEXT.JS SPECIFIC TYPES ====================

export interface SearchParams {
  [key: string]: string | string[] | undefined;
}

export interface PageProps {
  params: { [key: string]: string };
  searchParams: SearchParams;
}

// ==================== REACT COMPONENT TYPES ====================

export interface StatusBoxProps {
  message: string;
  isLoading: boolean;
  progressInfo?: ProgressInfo | null;
}

export interface OriginalJourneyCardProps {
  extractedData: ExtractedData | null;
  selectedJourney: Journey | null;
}

export interface SplitOptionsCardProps {
  splitOptions: SplitOption[] | null;
  selectedJourney: Journey | null;
  extractedData: ExtractedData | null;
  status: Status;
}

export interface ErrorDisplayProps {
  error: string;
}
