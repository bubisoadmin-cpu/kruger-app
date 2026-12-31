// The root layout wraps every screen in the app.
// It loads the lettering first, then shows one screen at a time in a "Stack".
import { Overpass_400Regular } from '@expo-google-fonts/overpass/400Regular';
import { Overpass_400Regular_Italic } from '@expo-google-fonts/overpass/400Regular_Italic';
import { Overpass_600SemiBold } from '@expo-google-fonts/overpass/600SemiBold';
import { Overpass_700Bold } from '@expo-google-fonts/overpass/700Bold';
import { Overpass_900Black } from '@expo-google-fonts/overpass/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { enter } from '@/components/enter';
import { MessageBox } from '@/components/message';
import { NewBadge } from '@/components/rewards/new-badge';
import { ToastLine } from '@/components/toast';
import { Colors } from '@/constants/theme';
import { tidyAccounts } from '@/lib/accounts';
import { readySamples } from '@/lib/samples';
import { useWho } from '@/lib/store';

SplashScreen.preventAutoHideAsync();

const never = () => () => {};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Overpass_400Regular,
    Overpass_400Regular_Italic,
    Overpass_600SemiBold,
    Overpass_700Bold,
    Overpass_900Black,
  });
  // Web pages are prepared before we know the size of the window, so wait until we do.
  const inWindow = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const ready = inWindow && (loaded || error !== null);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    // The page inside Claude has its own opening screen, and takes it away now.
    if (Platform.OS === 'web') window.dispatchEvent(new Event('app-ready'));
  }, [ready]);

  const who = useWho();
  useEffect(() => {
    if (!ready) return;
    readySamples();
    tidyAccounts();
  }, [ready, who]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: Colors.night }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.night }}>
      <StatusBar style="light" />
      <Stack
        screenLayout={enter}
        screenOptions={{
          headerShown: false,
          animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default',
          animationDuration: 260,
          contentStyle: { backgroundColor: Colors.night },
        }}>
        {/* Slides up over the screen you were on. */}
        <Stack.Screen name="log" options={{ presentation: 'modal', animation: 'slide_from_bottom', animationDuration: 260 }} />
        <Stack.Screen name="identify" options={{ presentation: 'modal', animation: 'slide_from_bottom', animationDuration: 260 }} />
        <Stack.Screen name="search" options={{ presentation: 'modal', animation: 'slide_from_bottom', animationDuration: 260 }} />
      </Stack>
      <NewBadge />
      <ToastLine />
      <MessageBox />
    </GestureHandlerRootView>
  );
}
