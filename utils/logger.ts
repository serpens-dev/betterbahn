export enum LogLevel {
	DEBUG = 0,
	INFO = 1,
	WARN = 2,
	ERROR = 3,
}

export interface LogContext {
	component?: string;
	action?: string;
	userId?: string;
	requestId?: string;
	url?: string;
	duration?: number;
	[key: string]: any;
}

class Logger {
	private level: LogLevel = LogLevel.INFO;

	constructor() {
		// setze log level basierend auf environment
		if (process.env.NODE_ENV === 'development') {
			this.level = LogLevel.DEBUG;
		} else if (process.env.LOG_LEVEL) {
			this.level = parseInt(process.env.LOG_LEVEL) || LogLevel.INFO;
		}
	}

	private shouldLog(level: LogLevel): boolean {
		return level >= this.level;
	}

	private formatMessage(level: string, message: string, context?: LogContext): string {
		const timestamp = new Date().toISOString();
		const contextStr = context ? ` | ${JSON.stringify(context)}` : '';
		return `[${timestamp}] ${level.toUpperCase()}: ${message}${contextStr}`;
	}

	debug(message: string, context?: LogContext): void {
		if (this.shouldLog(LogLevel.DEBUG)) {
			console.debug(this.formatMessage('debug', message, context));
		}
	}

	info(message: string, context?: LogContext): void {
		if (this.shouldLog(LogLevel.INFO)) {
			console.info(this.formatMessage('info', message, context));
		}
	}

	warn(message: string, context?: LogContext): void {
		if (this.shouldLog(LogLevel.WARN)) {
			console.warn(this.formatMessage('warn', message, context));
		}
	}

	error(message: string, error?: Error | any, context?: LogContext): void {
		if (this.shouldLog(LogLevel.ERROR)) {
			const errorContext = error ? { 
				...context, 
				error: error.message || error,
				stack: error.stack 
			} : context;
			console.error(this.formatMessage('error', message, errorContext));
		}
	}

	// spezielle methoden für häufige use cases
	apiCall(endpoint: string, method: string, duration?: number, context?: LogContext): void {
		this.info(`API call completed`, {
			...context,
			component: 'api',
			endpoint,
			method,
			duration,
		});
	}

	apiError(endpoint: string, error: Error | any, context?: LogContext): void {
		this.error(`API call failed`, error, {
			...context,
			component: 'api',
			endpoint,
		});
	}

	userAction(action: string, context?: LogContext): void {
		this.info(`User action`, {
			...context,
			component: 'frontend',
			action,
		});
	}

	journeyAnalysis(message: string, journeyCount: number, context?: LogContext): void {
		this.info(message, {
			...context,
			component: 'journey-analysis',
			journeyCount,
		});
	}

	urlParsing(message: string, url: string, success: boolean, context?: LogContext): void {
		this.info(message, {
			...context,
			component: 'url-parsing',
			url: url.substring(0, 100), // truncate long urls
			success,
		});
	}
}

// singleton instance
export const logger = new Logger();

// convenience exports für häufige patterns
export const logApiCall = logger.apiCall.bind(logger);
export const logApiError = logger.apiError.bind(logger);
export const logUserAction = logger.userAction.bind(logger);
export const logJourneyAnalysis = logger.journeyAnalysis.bind(logger);
export const logUrlParsing = logger.urlParsing.bind(logger);
