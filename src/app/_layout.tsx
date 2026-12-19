import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
// import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Colors } from '../theme/colors';
import { Toast } from '../components/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from '../lib/query-client';
import { Provider as StoreProvider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { persistor, store } from '../store/store';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearAuth } from '../store/slices/auth-slice';
import { clearPermissions } from '../store/slices/permissions-slice';
import { resetAssistant } from '../store/slices/assistant-slice';
import { fetchAndStorePermissions } from '../store/permissions-actions';
import { tokenStore } from '../lib/api/utils';
import { isTokenValid, refreshAccessToken } from '../lib/api/refresh_token_strategy';
import { configureNotificationHandler, registerForPushNotifications } from '../lib/push-notifications';
import { connectNotificationsSocket } from '../lib/notifications-socket';

configureNotificationHandler();

// Routes reachable without a valid session. Everything else redirects to
// Login when unauthenticated — new authenticated screens are covered
// automatically, no per-screen enumeration needed.
const PUBLIC_ROUTES = new Set(['/', '/sign-up', '/verify-otp', '/select-organization']);
const AUTH_REDIRECT_SOURCES = new Set(['/', '/select-organization']);

function LoadingScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background }}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  );
}

function useProtectedRoute(isBootstrapping: boolean) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAppSelector((state) => !!state.auth.user);

  useEffect(() => {
    if (isBootstrapping) return;
    const isPublic = PUBLIC_ROUTES.has(pathname);
    if (!isAuthenticated && !isPublic) {
      router.replace('/');
    } else if (isAuthenticated && AUTH_REDIRECT_SOURCES.has(pathname)) {
      router.replace('/home');
    }
  }, [isBootstrapping, isAuthenticated, pathname]);
}

function AppNavigator() {
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const dispatch = useAppDispatch();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await tokenStore.hydrate();
      let token = tokenStore.get();
      if (!isTokenValid(token)) {
        token = await refreshAccessToken();
      }
      if (!token) {
        tokenStore.clear();
        dispatch(clearAuth());
        dispatch(clearPermissions());
        dispatch(resetAssistant());
        persistor.purge();
        // Same reasoning as the sign-out/401 paths — the query cache
        // outlives Redux state on its own.
        queryClient.clear();
      } else {
        // Refreshes the persisted permission set in the background on
        // every relaunch of an existing session — doesn't block
        // bootstrapping, the last-known copy is already good enough to
        // render the menu with.
        fetchAndStorePermissions(dispatch);
        // Same reasoning — re-registers this device's push token on every
        // relaunch of an existing session (tokens can rotate/expire).
        registerForPushNotifications();
        connectNotificationsSocket(dispatch);
      }
      if (!cancelled) setIsBootstrapping(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useProtectedRoute(isBootstrapping);

  if (isBootstrapping) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaProvider>
      {/* `animationDuration` only applies on Android/Web (a native-stack
          limitation) — quickened from the ~350ms default since the fade
          felt sluggish at full speed. */}
      <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: 150 }}>
        <Stack.Screen name="create-shift" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="bulk-schedule" options={{ animation: Platform.OS === 'android' ? 'slide_from_right' : 'default' }} />
        <Stack.Screen
          name="bulk-schedule-view"
          options={{ animation: Platform.OS === 'android' ? 'slide_from_left' : 'default' }}
        />
        <Stack.Screen name="schedule-detail" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="write-message" options={{ animation: Platform.OS === 'android' ? 'slide_from_right' : 'slide_from_left' }} />
        <Stack.Screen name="employee-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen
          name="employee-permissions"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="designation-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen
          name="schedule-template-slots"
          options={{ animation: Platform.OS === 'android' ? 'slide_from_right' : 'default' }}
        />
        <Stack.Screen
          name="designation-permissions"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
      <Toast />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return <LoadingScreen />;
  }

  return (
    // <GestureHandlerRootView style={{ flex: 1 }}>
    <StoreProvider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <QueryClientProvider client={queryClient}>
          <AppNavigator />
        </QueryClientProvider>
      </PersistGate>
    </StoreProvider>
    // </GestureHandlerRootView>
  );
}
