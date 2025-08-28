import { describe, it, expect } from 'vitest';
import { calculateJourneyPricing } from '../../utils/journeyPricingUtils';
import type { Journey, Leg } from '../../types';

describe('journeyPricingUtils', () => {
  describe('calculateJourneyPricing', () => {
    it('should handle journey without price and without Deutschland-Ticket', () => {
      const journey: Journey = {
        legs: [
          {
            line: { product: 'regional' },
            departure: '2023-12-01T14:00:00',
            arrival: '2023-12-01T15:00:00',
            origin: { name: 'Start' },
            destination: { name: 'End' }
          } as Leg
        ]
      };

      const result = calculateJourneyPricing(journey, false);
      
      expect(result.hasRegionalTrains).toBe(true);
      expect(result.isOnlyRegionalTrains).toBe(true);
      expect(result.cannotShowPrice).toBe(true);
    });

    it('should handle journey with Deutschland-Ticket and regional trains', () => {
      const journey: Journey = {
        legs: [
          {
            line: { product: 'regional' },
            departure: '2023-12-01T14:00:00',
            arrival: '2023-12-01T15:00:00',
            origin: { name: 'Start' },
            destination: { name: 'End' }
          } as Leg
        ]
      };

      const result = calculateJourneyPricing(journey, true);
      
      expect(result.hasRegionalTrains).toBe(true);
      expect(result.isOnlyRegionalTrains).toBe(true);
      expect(result.isFullyCovered).toBe(true);
      expect(result.finalPrice).toBe(0);
      expect(result.deutschlandTicketSavings).toBe(0);
    });

    it('should handle journey with API price', () => {
      const journey: Journey = {
        price: { amount: 50 },
        legs: [
          {
            line: { product: 'nationalexpress', name: 'ICE 123' },
            departure: '2023-12-01T14:00:00',
            arrival: '2023-12-01T15:00:00',
            origin: { name: 'Start' },
            destination: { name: 'End' }
          } as Leg
        ]
      };

      const result = calculateJourneyPricing(journey, false);
      
      expect(result.hasRegionalTrains).toBe(false);
      expect(result.isOnlyRegionalTrains).toBe(false);
      expect(result.originalPrice).toBe(50);
      expect(result.finalPrice).toBe(50);
      expect(result.deutschlandTicketSavings).toBe(0);
    });

    it('should handle empty journey', () => {
      const journey: Journey = { legs: [] };
      
      const result = calculateJourneyPricing(journey, false);
      
      expect(result.hasRegionalTrains).toBe(false);
      expect(result.isOnlyRegionalTrains).toBe(false);
    });

    it('should handle mixed train types', () => {
      const journey: Journey = {
        price: { amount: 80 },
        legs: [
          {
            line: { product: 'regional' },
            departure: '2023-12-01T14:00:00',
            arrival: '2023-12-01T15:00:00',
            origin: { name: 'Start' },
            destination: { name: 'Mid' }
          } as Leg,
          {
            line: { product: 'nationalexpress', name: 'ICE 456' },
            departure: '2023-12-01T15:30:00',
            arrival: '2023-12-01T17:00:00',
            origin: { name: 'Mid' },
            destination: { name: 'End' }
          } as Leg
        ]
      };

      const result = calculateJourneyPricing(journey, true);
      
      expect(result.hasRegionalTrains).toBe(true);
      expect(result.isOnlyRegionalTrains).toBe(false);
      expect(result.hasPartialCoverage).toBe(true);
    });
  });
});
