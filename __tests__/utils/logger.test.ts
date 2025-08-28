// schlanke tests für das logging system
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { logger, LogLevel } from '../../utils/logger';

// mock console methods
const consoleMocks = {
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(console, consoleMocks);
});

describe('logger', () => {
  it('should log info messages', () => {
    logger.info('test message');
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('INFO: test message')
    );
  });

  it('should log with context', () => {
    logger.info('test message', { component: 'test' });
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('test message | {"component":"test"}')
    );
  });

  it('should log errors with error details', () => {
    const error = new Error('test error');
    logger.error('error occurred', error, { component: 'test' });
    
    expect(consoleMocks.error).toHaveBeenCalledWith(
      expect.stringContaining('ERROR: error occurred')
    );
    expect(consoleMocks.error).toHaveBeenCalledWith(
      expect.stringContaining('test error')
    );
  });

  it('should use apiCall method correctly', () => {
    logger.apiCall('/test/endpoint', 'GET', 150, { userId: '123' });
    
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('API call completed')
    );
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('/test/endpoint')
    );
  });

  it('should use userAction method correctly', () => {
    logger.userAction('button-click', { button: 'submit' });
    
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('User action')
    );
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('button-click')
    );
  });

  it('should format journey analysis correctly', () => {
    logger.journeyAnalysis('found journeys', 5, { from: 'Berlin', to: 'München' });
    
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('found journeys')
    );
    expect(consoleMocks.info).toHaveBeenCalledWith(
      expect.stringContaining('"journeyCount":5')
    );
  });
});
