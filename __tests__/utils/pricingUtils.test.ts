// schlanke tests für pricing utility funktionen
import { describe, it, expect } from 'vitest';
import { isRegionalTrain } from '../../utils/pricingUtils';
import type { Leg } from '../../types';

describe('pricingUtils', () => {
  describe('isRegionalTrain', () => {
    it('should identify regional trains by product type', () => {
      const leg: Leg = {
        line: { product: 'regional' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(true);
    });

    it('should identify RB trains by line name', () => {
      const leg: Leg = {
        line: { name: 'RB 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(true);
    });

    it('should identify RE trains by line name', () => {
      const leg: Leg = {
        line: { name: 'RE42' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(true);
    });

    it('should identify S-Bahn trains', () => {
      const leg: Leg = {
        line: { name: 'S1' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(true);
    });

    it('should not identify ICE as regional', () => {
      const leg: Leg = {
        line: { product: 'nationalexpress', name: 'ICE 123' },
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(false);
    });

    it('should handle walking legs', () => {
      const leg: Leg = {
        walking: true,
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T14:05:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(false);
    });

    it('should handle legs without line info', () => {
      const leg: Leg = {
        departure: '2023-12-01T14:00:00',
        arrival: '2023-12-01T15:00:00',
        origin: { name: 'Start' },
        destination: { name: 'End' }
      };
      expect(isRegionalTrain(leg)).toBe(false);
    });
  });
});
