import { describe, it, expect } from 'vitest';
import { formatTime, formatDuration, getLineInfo, getStationName } from '../../utils/journeyUtils';
import type { Journey, Leg } from '../../types';

describe('journeyUtils', () => {
  describe('formatTime', () => {
    it('should format valid ISO time string', () => {
      expect(formatTime('2023-12-01T14:30:00')).toBe('14:30');
    });

    it('should handle null/undefined gracefully', () => {
      expect(formatTime(null)).toBe('unknown');
      expect(formatTime(undefined)).toBe('unknown');
    });

    it('should handle invalid date strings', () => {
      expect(formatTime('invalid-date')).toBe('invalid time');
    });
  });

  describe('formatDuration', () => {
    it('should format journey duration correctly', () => {
      const journey: Journey = {
        legs: [
          {
            departure: '2023-12-01T14:00:00',
            arrival: '2023-12-01T14:30:00',
            origin: { name: 'Start' },
            destination: { name: 'End' }
          } as Leg,
          {
            departure: '2023-12-01T14:30:00', 
            arrival: '2023-12-01T16:15:00',
            origin: { name: 'End' },
            destination: { name: 'Final' }
          } as Leg
        ]
      };

      expect(formatDuration(journey)).toBe('2h 15m');
    });

    it('should handle empty legs', () => {
      const journey: Journey = { legs: [] };
      expect(formatDuration(journey)).toBe('unknown duration');
    });

    it('should handle missing journey', () => {
      expect(formatDuration(null as any)).toBe('unknown duration');
    });

    it('should handle invalid dates', () => {
      const journey: Journey = {
        legs: [
          {
            departure: 'invalid',
            arrival: 'invalid',
            origin: { name: 'Start' },
            destination: { name: 'End' }
          } as Leg
        ]
      };
      expect(formatDuration(journey)).toBe('invalid duration');
    });
  });

  describe('getLineInfo', () => {
    it('should return line name if available', () => {
      const leg: Leg = {
        line: { name: 'ICE 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T16:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(getLineInfo(leg)).toBe('ICE 123');
    });

    it('should return product if no name', () => {
      const leg: Leg = {
        line: { product: 'ICE' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T16:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(getLineInfo(leg)).toBe('ICE');
    });

    it('should return null for walking leg', () => {
      const leg: Leg = {
        walking: true,
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T14:05:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(getLineInfo(leg)).toBe(null);
    });
  });

  describe('getStationName', () => {
    it('should return station name from station object', () => {
      const stop = { station: { name: 'Berlin Hbf', id: '123' } };
      expect(getStationName(stop)).toBe('Berlin Hbf');
    });

    it('should return name directly if no station object', () => {
      const stop = { name: 'München Hbf' };
      expect(getStationName(stop)).toBe('München Hbf');
    });

    it('should return unknown for empty object', () => {
      expect(getStationName({})).toBe('unknown');
      expect(getStationName(null)).toBe('unknown');
    });
  });
});
