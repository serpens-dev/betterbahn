import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import SearchForm from '../../components/SearchForm';
import React from 'react';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  usePathname: vi.fn(() => '/'),
}));

describe('SearchForm', () => {
  it('should render search form elements', () => {
    render(<SearchForm />);
    
    expect(screen.getByText(/bessere verbindung suchen/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/teilen/i)).toBeInTheDocument();
  });

  it('should render without crashing', () => {
    expect(() => render(<SearchForm />)).not.toThrow();
  });
});
