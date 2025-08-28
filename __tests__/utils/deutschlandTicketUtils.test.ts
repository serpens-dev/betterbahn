import { describe, it, expect } from 'vitest';
import { isLegCoveredByDeutschlandTicket, isFlixTrain } from '../../utils/deutschlandTicketUtils';
import type { Leg } from '../../types';

describe('deutschlandTicketUtils', () => {
  describe('isLegCoveredByDeutschlandTicket', () => {
    it('should return false if no Deutschland-Ticket', () => {
      const leg: Leg = {
        line: { product: 'regional' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isLegCoveredByDeutschlandTicket(leg, false)).toBe(false);
    });

    it('should cover walking legs when Deutschland-Ticket active', () => {
      const leg: Leg = {
        walking: true,
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T14:05:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isLegCoveredByDeutschlandTicket(leg, true)).toBe(true);
    });

    it('should cover regional trains with Deutschland-Ticket', () => {
      const leg: Leg = {
        line: { product: 'regional' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isLegCoveredByDeutschlandTicket(leg, true)).toBe(true);
    });

    it('should not cover FlixTrain even with Deutschland-Ticket', () => {
      const leg: Leg = {
        line: { name: 'FLX 123', product: 'national' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isLegCoveredByDeutschlandTicket(leg, true)).toBe(false);
    });

    it('should not cover ICE by default', () => {
      const leg: Leg = {
        line: { product: 'nationalexpress', name: 'ICE 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isLegCoveredByDeutschlandTicket(leg, true)).toBe(false);
    });
  });

  describe('isFlixTrain', () => {
    it('should identify FlixTrain by name', () => {
      const leg: Leg = {
        line: { name: 'FLX 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isFlixTrain(leg)).toBe(true);
    });

    it('should identify FLIXTRAIN by name', () => {
      const leg: Leg = {
        line: { name: 'FLIXTRAIN 42' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isFlixTrain(leg)).toBe(true);
    });

    it('should not identify regular trains as FlixTrain', () => {
      const leg: Leg = {
        line: { name: 'ICE 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isFlixTrain(leg)).toBe(false);
    });

    it('should handle legs without line info', () => {
      const leg: Leg = {
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isFlixTrain(leg)).toBe(false);
    });
  });
});
