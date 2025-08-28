import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import JourneyResults from '../../components/JourneyResults';
import type { Journey } from '../../types';
import React from 'react';

describe('JourneyResults', () => {
  const mockJourneys: Journey[] = [
    {
      legs: [
        {
          departure: '2023-12-01T14:00:00',
          arrival: '2023-12-01T16:00:00',
          origin: { name: 'Berlin Hbf' },
          destination: { name: 'München Hbf' },
          line: { name: 'ICE 123' }
        }
      ],
      price: { amount: 89 }
    }
  ];

  it('should render journey results', () => {
    render(
      <JourneyResults 
        journeys={mockJourneys}
        bahnCard="none"
        hasDeutschlandTicket={false}
      />
    );
    
    expect(screen.getAllByText(/berlin/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/münchen/i)[0]).toBeInTheDocument();
  });

  it('should render empty state for no journeys', () => {
    render(
      <JourneyResults 
        journeys={[]}
        bahnCard="none"
        hasDeutschlandTicket={false}
      />
    );
        expect(() => render(
      <JourneyResults 
        journeys={[]}
        bahnCard="none"
        hasDeutschlandTicket={false}
      />
    )).not.toThrow();
  });

  it('should render without crashing', () => {
    expect(() => render(
      <JourneyResults 
        journeys={mockJourneys}
        bahnCard="none"
        hasDeutschlandTicket={false}
      />
    )).not.toThrow();
  });
});
