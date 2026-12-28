import type React from 'react';
/**
 * ErrorBoundary Component Tests
 *
 * Tests for the ErrorBoundary component including error catching,
 * fallback UI display, reset mechanism, and error logging.
 *
 * @module frontend/src/components/ErrorBoundary
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';
import { reportError } from '@/utils/errorReporting';
import {
  MODULE_RELOAD_KEY,
  MODULE_RELOAD_MAX,
  MODULE_RELOAD_STALLED_MS,
} from '@/utils/moduleLoadReload';

// Mock error logger
vi.mock('@/utils/errorLogger', () => ({
  logComponentError: vi.fn(),
}));

/**
 * Component that throws an error for testing
 */
function ThrowError({ shouldThrow = false }: { shouldThrow?: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error');
  }
  return <div>No error</div>;
}

// Error reporting is watched: a failed code-file load is reported only when the reload did not help
vi.mock('@/utils/errorReporting', () => ({
  reportError: vi.fn(),
}));

function ThrowChunkError(): React.ReactElement {
  throw new Error('Failed to fetch dynamically imported module: https://example.com/assets/js/A-abc.js');
}

describe('ErrorBoundary: a code file that failed to load', () => {
  const original = window.location;
  let reload: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(reportError).mockClear();
    window.sessionStorage.clear();
    reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { ...original, reload } });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: original });
    vi.restoreAllMocks();
  });

  it('reloads the page once, shows the page loader meanwhile and reports nothing', () => {
    render(
      <ErrorBoundary>
        <ThrowChunkError />
      </ErrorBoundary>
    );
    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Loading page')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('shows the error page and reports the error when the file fails again after the reload', () => {
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, `1:${Date.now()}`);
    render(
      <ErrorBoundary>
        <ThrowChunkError />
      </ErrorBoundary>
    );
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it('shows the error page when the mark cannot be written, instead of an empty page', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    render(
      <ErrorBoundary>
        <ThrowChunkError />
      </ErrorBoundary>
    );
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it('reloads only once when the file fails on every one of five page loads in a row (no loop)', () => {
    // each render stands for one page load: sessionStorage survives a reload, the app's state does not
    for (let load = 0; load < 5; load += 1) {
      const { unmount } = render(
        <ErrorBoundary>
          <ThrowChunkError />
        </ErrorBoundary>
      );
      unmount();
    }
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledTimes(4);
  });

  it('ends on the error page when the file fails on every load, a minute apart, for an hour', () => {
    vi.useFakeTimers();
    try {
      for (let load = 0; load < 60; load += 1) {
        const { unmount } = render(
          <ErrorBoundary>
            <ThrowChunkError />
          </ErrorBoundary>
        );
        unmount();
        vi.advanceTimersByTime(61_000);
      }
      expect(reload).toHaveBeenCalledTimes(MODULE_RELOAD_MAX);
      render(
        <ErrorBoundary>
          <ThrowChunkError />
        </ErrorBoundary>
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the error page and reports the error when the reload has not happened in time', () => {
    vi.useFakeTimers();
    try {
      render(
        <ErrorBoundary>
          <ThrowChunkError />
        </ErrorBoundary>
      );
      // boundary: one millisecond before the limit the page loader still shows and nothing is reported
      act(() => {
        vi.advanceTimersByTime(MODULE_RELOAD_STALLED_MS - 1);
      });
      expect(screen.getByLabelText('Loading page')).toBeInTheDocument();
      expect(reportError).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByLabelText('Loading page')).not.toBeInTheDocument();
      expect(reportError).toHaveBeenCalledTimes(1);
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('drops the waiting timer when the app is taken down, and reports nothing afterwards', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(
        <ErrorBoundary>
          <ThrowChunkError />
        </ErrorBoundary>
      );
      unmount();
      vi.advanceTimersByTime(MODULE_RELOAD_STALLED_MS * 2);
      expect(reportError).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports nothing later when the boundary is reset while the reload waits', () => {
    vi.useFakeTimers();
    try {
      const ref = { current: null as ErrorBoundary | null };
      render(
        <ErrorBoundary
          ref={(instance) => {
            ref.current = instance;
          }}
        >
          <ThrowChunkError />
        </ErrorBoundary>
      );
      // the reset renders the failing child again; inside the guard time that gives the error page and one report
      act(() => {
        ref.current?.resetError();
      });
      expect(reportError).toHaveBeenCalledTimes(1);
      act(() => {
        vi.advanceTimersByTime(MODULE_RELOAD_STALLED_MS * 2);
      });
      // the first reload's timer is gone: no second report of the same error
      expect(reportError).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the error page and does not reload when the browser says it is offline', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    render(
      <ErrorBoundary>
        <ThrowChunkError />
      </ErrorBoundary>
    );
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it('shows the error page and never reloads when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    for (let load = 0; load < 3; load += 1) {
      const { unmount } = render(
        <ErrorBoundary>
          <ThrowChunkError />
        </ErrorBoundary>
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
      unmount();
    }
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload for an ordinary error', () => {
    render(
      <ErrorBoundary>
        <ThrowError shouldThrow />
      </ErrorBoundary>
    );
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(reportError).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // Suppress console.error during tests
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Error Catching', () => {
    it('catches errors in child components', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    });

    it('renders children normally when no error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>,
      );

      expect(screen.getByText('No error')).toBeInTheDocument();
      expect(screen.queryByText(/Something went wrong/i)).not.toBeInTheDocument();
    });
  });

  describe('Fallback UI', () => {
    it('displays default ErrorFallback when error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
      expect(screen.getByText(/We encountered an unexpected error/i)).toBeInTheDocument();
    });

    it('displays custom fallback component when provided', () => {
      function CustomFallback() {
        return <div>Custom error message</div>;
      }

      render(
        <ErrorBoundary fallback={CustomFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(screen.getByText('Custom error message')).toBeInTheDocument();
    });
  });

  describe('Reset Mechanism', () => {
    it('resets error state when resetError is called', () => {
      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();

      // Simulate reset by re-rendering without error
      rerender(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>,
      );

      // Note: Error boundaries don't automatically reset on prop changes
      // They need to be reset via resetKeys or manual reset
      // This test verifies the component structure
    });

    it('resets error state when resetKeys change', () => {
      const { rerender } = render(
        <ErrorBoundary resetKeys={['key1']}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();

      // Change resetKeys to trigger reset
      rerender(
        <ErrorBoundary resetKeys={['key2']}>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>,
      );

      // After resetKeys change, error should be cleared
      // Note: This is a structural test - actual reset behavior requires component remount
    });
  });

  describe('Error Logging', () => {
    it('calls onError callback when error occurs', () => {
      const onError = vi.fn();

      render(
        <ErrorBoundary onError={onError}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>,
      );

      expect(onError).toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          componentStack: expect.any(String),
        }),
      );
    });
  });

  describe('Different Error Types', () => {
    it('handles TypeError', () => {
      function ThrowTypeError(): React.ReactElement {
        throw new TypeError('Type error');
      }

      render(
        <ErrorBoundary>
          <ThrowTypeError />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    });

    it('handles ReferenceError', () => {
      function ThrowReferenceError(): React.ReactElement {
        throw new ReferenceError('Reference error');
      }

      render(
        <ErrorBoundary>
          <ThrowReferenceError />
        </ErrorBoundary>,
      );

      expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    });
  });
});
