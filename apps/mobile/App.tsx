// The app frame: loads the Figma font, keeps content inside the safe area (away from notches and
// the home indicator), and switches between the Home, Plan and Communicate tabs. The app opens on
// Home (Figma "01 · Home"; the owner's request of 17 Dec 2026). Plan is the Today flow, Communicate
// is the Talk flow. Based on startingkit/M1_FIRST_STEP.md section 9.2.
// Auth addendum: services come from a ServiceProvider, the app starts as a guest, a header
// "Account" button (on Plan and Communicate) opens the Account screen, and the screen guard can
// never block a tab.
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, AppState, BackHandler, StatusBar, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { canOpenScreen } from './src/auth/screenAccess';
import { useAuthState } from './src/auth/useAuthState';
import { TabBar, type TabId } from './src/components/TabBar';
import { toIsoDate } from './src/dates';
import { AccountScreen } from './src/screens/AccountScreen';
import { ActivityListScreen } from './src/screens/ActivityListScreen';
import { PhraseListScreen } from './src/screens/PhraseListScreen';
import { isEnabled } from './src/featureFlags';
import { applyChanges, NO_CHANGES, type PhraseChanges } from './src/lists/phraseChanges';
import { HomeScreen } from './src/screens/HomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { NusmodsFlow } from './src/screens/NusmodsFlow';
import { TodayFlow } from './src/screens/TodayFlow';
import { TalkFlow } from './src/screens/TalkFlow';
import { UnavailableScreen } from './src/screens/UnavailableScreen';
import { AudioHelpScreen } from './src/screens/AudioHelpScreen';
import { RECOGNITION_UNAVAILABLE } from './src/services/speechRecognitionService';
import type { Activity, Phrase } from './src/types';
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
  /** The time now for Home's "Up next today" (tests and the visual check fix it). Default: the phone's clock. */
  now?: Date;
  /** The room for a task, when one is known. The API has none, so the real app passes nothing. */
  venueOf?: (task: Activity) => string | undefined;
}

/** What Android's Back button does (decided from the frame's state; see AppFrame). */
export type BackAction = 'close-overlay' | 'home' | 'exit';

/**
 * Android Back: a screen over the tabs closes first; anywhere outside Home goes to Home; on Home
 * Android does its default (leave the app). Screens inside Plan/Communicate also go to Home for now.
 * @param state - Whether a screen is shown over the tabs, the open tab, and whether a Home shortcut is open.
 * @returns What to do.
 */
export function decideBack(state: { overlay: boolean; tab: TabId; shortcut: boolean }): BackAction {
  if (state.overlay) return 'close-overlay';
  if (state.shortcut || state.tab !== 'home') return 'home';
  return 'exit';
}

/** Quick-start note on the chat opened by Home's Voice conversation. */
const VOICE_NOTE = 'Listening isn’t available yet. Type, or use Speak on a phrase.';

/** The note for Voice conversation: v0.1.0's, or (Track E) none when this phone can listen. */
function voiceNote(voice: Services['voice']): string {
  if (!voice) return VOICE_NOTE;
  return voice.recognition.isAvailable ? '' : RECOGNITION_UNAVAILABLE;
}

/**
 * The root of the app, with services that tests can replace.
 * - While the font loads: a plain screen with a busy spinner (no text, since the font isn't ready).
 * - If the font fails to load: the app still opens, with the phone's own font, so the student is
 *   never left with a blank screen.
 * @returns The app.
 */
export function AppRoot({ services, now, venueOf }: AppProps): React.JSX.Element {
  const [fontsLoaded, fontError] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [appServices] = useState(() => services ?? createAppServices());

  // Track C: bring reminders up to date when the app opens and each time it comes back, so a
  // change made while offline (or on another phone) is picked up with the next sync.
  useEffect(() => {
    const { reminders } = appServices;
    if (!reminders) return undefined;
    void reminders.refresh();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void reminders.refresh();
    });
    return () => sub.remove();
  }, [appServices]);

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
          <AppFrame now={now} venueOf={venueOf} />
        </SafeAreaView>
      </SafeAreaProvider>
    </ServiceProvider>
  );
}

/** A Home shortcut into a flow: Back from its first screen returns to Home. */
type Shortcut = { kind: 'details'; task: Activity } | { kind: 'chat' } | { kind: 'add' } | { kind: 'nusmods' };

/**
 * The tabs, header and the screens shown over them. Restores the sign-in state once at start;
 * whatever the result (guest, signed in or a startup error), every tab stays open.
 * @param props - Fixed time and venue lookup for Home (optional).
 * @returns The frame.
 */
function AppFrame({ now, venueOf }: Pick<AppProps, 'now' | 'venueOf'>): React.JSX.Element {
  const { auth, nusmods, voice } = useServices();
  const authState = useAuthState();
  const [tab, setTab] = useState<TabId>('home');
  /** Sign in or Create an account, shown over the Account tab, or null. */
  const [overlay, setOverlay] = useState<'login' | 'register' | null>(null);
  /** The Home action shown as "not available yet", or null. */
  const [unavailable, setUnavailable] = useState<string | null>(null);
  /** A Home shortcut that is open (Details or Voice conversation), or null. */
  const [shortcut, setShortcut] = useState<Shortcut | null>(null);
  /** The student's own Talk phrases: in memory for this session only. */
  const [myPhrases, setMyPhrases] = useState<Phrase[]>([]);
  /** Edits and deletes of phrases, and when each own phrase was added (this session only). */
  const [phraseChanges, setPhraseChanges] = useState<PhraseChanges>(NO_CHANGES);
  /**
   * How Plan / Communicate was opened. With the lists flag on, the bottom tab opens the activity
   * or phrase list; Home's Plan and Communicate cards (and shortcuts) open Today's Plan and Talk.
   */
  const [viaCard, setViaCard] = useState(false);
  const listsOn = isEnabled('listsEnabled');
  /** Track D is on: the flag, and a NUSMods service to talk to. */
  const nusmodsOn = isEnabled('nusmodsEnabled') && nusmods !== undefined;
  /** Said once by My activities when it opens again after the "+" (e.g. "Added …"). */
  const [listNotice, setListNotice] = useState<string | null>(null);
  /** The email typed so far, kept between Sign in and Create an account (WCAG 3.3.7). */
  const [email, setEmail] = useState('');
  /** Tasks whose DELETE was sent when the Plan flow was left, and hasn't answered yet: hidden everywhere. */
  const [deleting, setDeleting] = useState<readonly string[]>([]);
  /** Bumped when such a DELETE answers, so Home reads the tasks again. */
  const [deleted, setDeleted] = useState(0);
  const trackDelete = (id: string, sent: Promise<unknown>) => {
    setDeleting((ids) => [...ids, id]);
    void sent.finally(() => {
      setDeleting((ids) => ids.filter((x) => x !== id));
      setDeleted((n) => n + 1);
    });
  };

  useEffect(() => { void auth.restore(); }, [auth]); // never rejects (AuthService contract)

  const shown = overlay && canOpenScreen(overlay, authState) ? overlay : null;
  const notYet = unavailable !== null && canOpenScreen('unavailable', authState) ? unavailable : null;
  const covered = shown !== null || notYet !== null;
  const chooseTab = (next: TabId, card = false) => {
    setOverlay(null); setUnavailable(null); setShortcut(null); setViaCard(card); setTab(next);
  };
  const goHome = () => chooseTab('home');
  /** Back from Add a task opened by My activities' "+": the list again, with what happened. */
  const backToList = (message?: string) => { setListNotice(message ?? null); chooseTab('plan'); };
  const addMyPhrase = (p: Phrase) => {
    setMyPhrases((list) => [...list, p]);
    setPhraseChanges((c) => ({ ...c, addedOn: { ...c.addedOn, [p.id]: toIsoDate(now) } }));
  };
  const goTo = (screen: 'account' | 'login' | 'register', typed = email) => {
    setEmail(typed);
    if (screen === 'account') chooseTab('account');
    else setOverlay(screen);
  };
  const signedIn = authState.status === 'authenticated' || authState.status === 'refreshing';
  // G4: the status is said by the Account tab (there's no status bar at the top any more).
  const accountLabel = signedIn ? `Account, signed in as ${authState.account.email}` : 'Account, using as a guest';
  const openShortcut = (next: Shortcut) => {
    setOverlay(null); setUnavailable(null); setShortcut(next); setViaCard(true); setTab(next.kind === 'chat' ? 'communicate' : 'plan');
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!covered && (shortcut?.kind === 'add' || shortcut?.kind === 'nusmods')) {
        backToList(); // Android Back from Add a task goes back to My activities, like its own Back
        return true;
      }
      const action = decideBack({ overlay: covered, tab, shortcut: shortcut !== null });
      if (action === 'exit') return false;
      if (action === 'home') goHome();
      else if (notYet !== null) setUnavailable(null);
      else setOverlay(null); // Sign in / Create an account: back to the Account tab, same as their own Back
      return true;
    });
    return () => subscription.remove();
  });

  // Sign in / Create an account belong to the Account tab; "not available yet" belongs to no tab.
  let openTab: TabId | null = shown ? 'account' : tab;
  if (notYet !== null) openTab = null;

  return (
    <>
      <View style={S.flex}>
        {!covered && tab === 'account' && (
          <AccountScreen onBack={goHome} onSignIn={() => goTo('login')} onRegister={() => goTo('register')} />
        )}
        {shown === 'login' && (
          <LoginScreen initialEmail={email} onDone={() => goTo('account', '')}
            onRegister={(typed) => goTo('register', typed)} onBack={() => goTo('account')} />
        )}
        {shown === 'register' && (
          <RegisterScreen initialEmail={email} onDone={() => goTo('account', '')}
            onSignIn={(typed) => goTo('login', typed)} onBack={() => goTo('account')} />
        )}
        {!shown && notYet === 'Audio help' && voice && (
          <AudioHelpScreen preferences={voice.preferences} onDone={() => setUnavailable(null)} />
        )}
        {!shown && notYet !== null && !(notYet === 'Audio help' && voice) && (
          <UnavailableScreen feature={notYet} onBack={() => setUnavailable(null)} />
        )}
        {!covered && tab === 'home' && (
          <HomeScreen
            now={now}
            venueOf={venueOf}
            hiddenIds={deleting}
            refreshKey={deleted}
            onNavigate={() => setUnavailable('Navigate')}
            onFindFacilities={() => setUnavailable('Find facilities')}
            onAudioHelp={() => setUnavailable('Audio help')}
            onPlan={() => chooseTab('plan', true)}
            onCommunicate={() => chooseTab('communicate', true)}
            onVoice={() => openShortcut({ kind: 'chat' })}
            onDetails={(task) => openShortcut({ kind: 'details', task })}
          />
        )}
        {!covered && tab === 'plan' && listsOn && !viaCard && (
          <ActivityListScreen
            key={listNotice ?? 'list'}
            today={toIsoDate(now)}
            initialNotice={listNotice}
            onAdd={() => { setListNotice(null); openShortcut({ kind: 'add' }); }}
            onNusmods={nusmodsOn ? () => { setListNotice(null); openShortcut({ kind: 'nusmods' }); } : undefined}
          />
        )}
        {!covered && tab === 'plan' && shortcut?.kind === 'nusmods' && (
          <NusmodsFlow start="manage" onBack={() => backToList()} onDone={backToList} />
        )}
        {!covered && tab === 'plan' && (!listsOn || viaCard) && shortcut?.kind !== 'nusmods' && (
          // A new key when a shortcut opens or closes, so the flow starts again on the right screen.
          <TodayFlow
            key={shortcut?.kind === 'details' ? `home-${shortcut.task.id}` : shortcut?.kind ?? 'tab'}
            today={now ? toIsoDate(now) : undefined}
            initialTask={shortcut?.kind === 'details' ? shortcut.task : undefined}
            startOnAdd={shortcut?.kind === 'add'}
            onExit={shortcut?.kind === 'add' ? backToList : goHome}
            hiddenIds={deleting}
            onLeaveDelete={trackDelete}
            refreshKey={deleted}
          />
        )}
        {!covered && tab === 'communicate' && listsOn && !viaCard && (
          <PhraseListScreen today={toIsoDate(now)} myPhrases={myPhrases} changes={phraseChanges} onChange={setPhraseChanges}
            onAddMyPhrase={addMyPhrase} />
        )}
        {!covered && tab === 'communicate' && (!listsOn || viaCard) && (
          <TalkFlow
            key={shortcut?.kind === 'chat' ? 'home-chat' : 'tab'}
            myPhrases={myPhrases}
            onAddMyPhrase={addMyPhrase}
            adjust={(list) => applyChanges(list, phraseChanges)}
            initialChatNote={shortcut?.kind === 'chat' ? voiceNote(voice) : undefined}
            onExit={goHome}
          />
        )}
      </View>
      <TabBar current={openTab} onChange={chooseTab} accountLabel={accountLabel} />
    </>
  );
}
