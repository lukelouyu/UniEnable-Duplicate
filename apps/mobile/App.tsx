// The app frame: loads the Figma font, keeps content inside the safe area (away from notches and
// the home indicator), and switches between the Today and Talk tabs. The app opens on Today.
// Based on startingkit/M1_FIRST_STEP.md section 9.2.
// Auth addendum: services come from a ServiceProvider, the app starts as a guest, a header
// "Account" button opens the Account screen, and the screen guard can never block Today or Talk.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { canOpenScreen, type ScreenId } from './src/auth/screenAccess';
import { useAuthState } from './src/auth/useAuthState';
import { AppHeader } from './src/components/AppHeader';
import { TabBar, type TabId } from './src/components/TabBar';
import { AccountScreen } from './src/screens/AccountScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { TalkFlow } from './src/screens/TalkFlow';
import type { Phrase } from './src/types';
import { toIsoDate } from './src/dates';
import { createAppServices } from './src/services/appServices';
import { ServiceProvider, type Services, useServices } from './src/services/ServiceContext';
import { C, S } from './src/theme';

/**
 * The app as Expo starts it: with its own services.
 * @returns The app.
 */
export default function App(): React.JSX.Element {
  return <AppRoot />;
}

/** Props of AppRoot. */
export interface AppProps {
  /** The services to use. Tests pass fakes; the real app makes its own once. */
  services?: Services;
}

/**
 * The root of the app, with services that tests can replace.
 * - While the font loads: a plain screen with a busy spinner (no text, since the font isn't ready).
 * - If the font fails to load: the app still opens, with the phone's own font, so the student is
 *   never left with a blank screen.
 * @returns The app.
 */
export function AppRoot({ services }: AppProps): React.JSX.Element {
  const [fontsLoaded, fontError] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [appServices] = useState(() => services ?? createAppServices(toIsoDate()));

  if (!fontsLoaded && !fontError) {
    return (
      <View
        style={[S.screen, { alignItems: 'center', justifyContent: 'center' }]}
        accessibilityLabel="Loading UniEnable"
        accessibilityState={{ busy: true }}
      >
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  return (
    <ServiceProvider services={appServices}>
      <SafeAreaProvider>
        <SafeAreaView style={S.screen} edges={['top', 'bottom', 'left', 'right']}>
          <StatusBar barStyle="dark-content" />
          <AppFrame />
        </SafeAreaView>
      </SafeAreaProvider>
    </ServiceProvider>
  );
}

/**
 * The tabs, header and Account screen. Restores the sign-in state once at start; whatever the
 * result (guest, signed in or a startup error), Today and Talk stay open.
 * @returns The frame.
 */
function AppFrame(): React.JSX.Element {
  const { auth } = useServices();
  const authState = useAuthState();
  const [tab, setTab] = useState<TabId>('today');
  /** An account screen shown over the tabs, or null for the tab itself. */
  const [overlay, setOverlay] = useState<Exclude<ScreenId, TabId> | null>(null);
  /** The student's own Talk phrases: in memory for this session only. */
  const [myPhrases, setMyPhrases] = useState<Phrase[]>([]);
  /** The email typed so far, kept between Sign in and Create an account (WCAG 3.3.7). */
  const [email, setEmail] = useState('');

  useEffect(() => { void auth.restore(); }, [auth]); // never rejects (AuthService contract)

  const shown = overlay && canOpenScreen(overlay, authState) ? overlay : null;
  const chooseTab = (next: TabId) => { setOverlay(null); setTab(next); };
  const goTo = (screen: Exclude<ScreenId, TabId>, typed = email) => { setEmail(typed); setOverlay(screen); };

  return (
    <>
      {!shown && <AppHeader onAccount={() => setOverlay('account')} />}
      <View style={S.flex}>
        {shown === 'account' && (
          <AccountScreen onBack={() => setOverlay(null)} onSignIn={() => goTo('login')} onRegister={() => goTo('register')} />
        )}
        {shown === 'login' && (
          <LoginScreen initialEmail={email} onDone={() => goTo('account', '')}
            onRegister={(typed) => goTo('register', typed)} onBack={() => setOverlay('account')} />
        )}
        {shown === 'register' && (
          <RegisterScreen initialEmail={email} onDone={() => goTo('account', '')}
            onSignIn={(typed) => goTo('login', typed)} onBack={() => setOverlay('account')} />
        )}
        {!shown && tab === 'today' && <TodayScreen />}
        {!shown && tab === 'talk' && (
          <TalkFlow myPhrases={myPhrases} onAddMyPhrase={(p) => setMyPhrases((list) => [...list, p])} />
        )}
      </View>
      <TabBar current={shown ? null : tab} onChange={chooseTab} />
    </>
  );
}
