import { act, cleanup, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

var mockSession: { data: unknown; isPending: boolean } = {
  data: null,
  isPending: false,
};
var mockHasCachedSession = false;
var mockRenderedScreenNames: string[] = [];
var mockProtectedGuards: boolean[] = [];

jest.mock('@tanstack/react-query', () => ({
  QueryClientProvider: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('expo-router', () => {
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function Stack({ children }: { children: ReactNode }) {
    return <>{children}</>;
  }

  Stack.Screen = ({ name }: { name: string }) => {
    mockRenderedScreenNames.push(name);
    return null;
  };
  Stack.Protected = ({
    children,
    guard,
  }: {
    children: ReactNode;
    guard: boolean;
  }) => {
    mockProtectedGuards.push(guard);
    return guard ? <>{children}</> : null;
  };

  return { Stack };
});

jest.mock('../api/client.ts', () => ({
  createSequenceQueryClient: jest.fn(() => ({})),
  createSequenceTRPCClient: jest.fn(() => ({})),
  TRPCProvider: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('../auth/client.ts', () => ({
  hasCachedSession: () => mockHasCachedSession,
  useSession: () => mockSession,
}));

jest.mock('../theme/theme-provider.tsx', () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => children,
}));

import RootLayout from '../app/_layout.tsx';

afterEach(() => {
  cleanup();
  mockSession = { data: null, isPending: false };
  mockHasCachedSession = false;
  mockRenderedScreenNames = [];
  mockProtectedGuards = [];
});

describe('RootLayout protected routing', () => {
  it('exposes auth and public join routes when unauthenticated', async () => {
    await render(<RootLayout />);

    expect(mockProtectedGuards).toEqual([false, true, true]);
    expect(mockRenderedScreenNames).toEqual([
      '(auth)/login',
      '(auth)/signup',
      'join/index',
      'join/[code]',
      'game/[id]',
    ]);
  });

  it('exposes the signed-in routes when authenticated', async () => {
    mockSession = {
      data: { user: { email: 'ada@example.test' } },
      isPending: false,
    };

    await render(<RootLayout />);

    expect(mockProtectedGuards).toEqual([true, false, true]);
    expect(mockRenderedScreenNames).toEqual([
      'index',
      'create',
      'history',
      'settings',
      'join/index',
      'join/[code]',
      'game/[id]',
    ]);
  });

  it('mounts no routes until a cached session is restored', async () => {
    mockHasCachedSession = true;
    mockSession = { data: null, isPending: true };

    const view = await render(<RootLayout />);
    expect(mockRenderedScreenNames).toEqual([]);

    mockSession = {
      data: { user: { email: 'ada@example.test' } },
      isPending: true,
    };
    await view.rerender(<RootLayout />);

    expect(mockRenderedScreenNames).toContain('history');
    expect(mockRenderedScreenNames).not.toContain('(auth)/login');
  });

  it('falls back to the auth routes when the cached session is rejected', async () => {
    mockHasCachedSession = true;
    mockSession = { data: null, isPending: true };
    const view = await render(<RootLayout />);

    mockSession = { data: null, isPending: false };
    await view.rerender(<RootLayout />);

    expect(mockRenderedScreenNames).toContain('(auth)/login');
  });

  it('stops waiting when the session check hangs', async () => {
    jest.useFakeTimers();
    try {
      mockHasCachedSession = true;
      mockSession = { data: null, isPending: true };
      await render(<RootLayout />);
      expect(mockRenderedScreenNames).toEqual([]);

      await act(async () => {
        jest.advanceTimersByTime(2_000);
      });

      expect(mockRenderedScreenNames).toContain('(auth)/login');
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows the auth routes while pending when no session is cached', async () => {
    mockSession = { data: null, isPending: true };

    await render(<RootLayout />);

    expect(mockRenderedScreenNames).toContain('(auth)/login');
  });
});
