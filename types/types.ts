// central type definitions for betterbahn
// finally proper types instead of any god i hate any so much(spoiler it appears below because my lazy ass couldn't take it and we had 3 hours at night no one can blame me)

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

// ==================== URL PARSING TYPES ====================

export interface UrlExtractionMethod {
  name: string;
  priority: number;
  extract: (url: string) => Promise<JourneyDetails | null> | JourneyDetails | null;
}

export interface UrlParsingResult {
  success: boolean;
  method: string;
  journeyDetails: JourneyDetails | null;
  error?: string;
  fallbackUsed?: boolean;
}

export interface StationExtractionData {
  id?: string;
  name?: string;
  coordinates?: {
    longitude?: number;
    latitude?: number;
    x?: number;
    y?: number;
  };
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

export interface LegAnalysis {
  leg: Leg;
  isCovered: boolean;
  trainType: string;
  isRegional: boolean;
}

export interface JourneyPricingResult {
  originalPrice: number;
  deutschlandTicketSavings: number;
  finalPrice: number;
  isFullyCovered: boolean;
  hasPartialCoverage: boolean;
  coveredLegs: LegAnalysis[];
  uncoveredLegs: LegAnalysis[];
  cannotShowPrice: boolean;
  hasRegionalTrains: boolean;
  isOnlyRegionalTrains: boolean;
  legAnalysis?: LegAnalysis[];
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

export const API_CONSTANTS = {
  RATE_LIMIT: {
    WINDOW_MS: 60 * 1000, // 1 Minute
    MAX_REQUESTS: 60, // DB API Limit
    WARNING_THRESHOLD: 0.8, // 80% of limit
  },
  TIMEOUTS: {
    BROWSER_NAVIGATION: 30000,
    BROWSER_WAIT: 3000,
    API_REQUEST: 15000,
  },
  BATCH_SIZES: {
    DEFAULT_SPLIT: 1,
    MAX_CONCURRENT: 3,
  },
  TOLERANCES: {
    TIME_MATCHING_MS: 60000, // 1 minute
    PRICE_SAVINGS_FACTOR: 1, // Must be < original * 0.98
  }
} as const;

export const PUPPETEER_CONFIG = {
  ARGS: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
  ],
  VIEWPORT: {
    width: 1366,
    height: 768,
  },
  WAIT_UNTIL: 'domcontentloaded' as const,
} as const;

export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn', 
  INFO: 'info',
  DEBUG: 'debug',
} as const;

export type LogLevel = typeof LOG_LEVELS[keyof typeof LOG_LEVELS];

// ==================== ERROR TYPES ====================

export interface ApiError {
  error: string;
  details?: string;
  status?: number;
  code?: string;
  timestamp?: string;
}

export interface StandardApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  timestamp?: string;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ErrorContext {
  endpoint: string;
  method: string;
  parameters?: Record<string, any>;
  timestamp: string;
  userAgent?: string;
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
