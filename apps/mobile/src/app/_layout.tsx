import 'react-native-gesture-handler';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  createSequenceQueryClient,
  createSequenceTRPCClient,
  TRPCProvider,
} from '../api/client.ts';
import { hasCachedSession, useSession } from '../auth/client.ts';
import { ThemeProvider } from '../theme/theme-provider.tsx';

// Restoring from SecureStore takes milliseconds. The limit only matters when the
// cached session is unusable and the session request hangs.
const SESSION_RESTORE_TIMEOUT_MS = 2_000;

export default function RootLayout() {
  const [queryClient] = useState(() => createSequenceQueryClient());
  const [trpcClient] = useState(() => createSequenceTRPCClient());
  const session = useSession();
  const isSignedIn = Boolean(session.data?.user);
  const [isRestoring, setIsRestoring] = useState(hasCachedSession);

  if (isRestoring && (session.data || !session.isPending)) {
    setIsRestoring(false);
  }

  useEffect(() => {
    if (!isRestoring) return;
    const timeout = setTimeout(
      () => setIsRestoring(false),
      SESSION_RESTORE_TIMEOUT_MS,
    );
    return () => clearTimeout(timeout);
  }, [isRestoring]);

  // Mounting the guards before the cached session is back would treat a
  // signed-in user as signed out and drop the route the app was opened on.
  if (isRestoring) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          <ThemeProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Protected guard={isSignedIn}>
                <Stack.Screen name="index" />
                <Stack.Screen name="create" />
                <Stack.Screen name="history" />
                <Stack.Screen name="settings" />
              </Stack.Protected>
              <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)/login" />
                <Stack.Screen name="(auth)/signup" />
              </Stack.Protected>
              <Stack.Protected guard>
                <Stack.Screen name="join/index" />
                <Stack.Screen name="join/[code]" />
                <Stack.Screen name="game/[id]" />
              </Stack.Protected>
            </Stack>
          </ThemeProvider>
        </TRPCProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
