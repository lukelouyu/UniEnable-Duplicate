// The app frame: loads the Figma font, keeps content inside the safe area (away from notches and
// the home indicator), and switches between the Today and Talk tabs. The app opens on Today.
// Based on startingkit/M1_FIRST_STEP.md section 9.2.
import React, { useState } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { TabBar, type TabId } from './src/components/TabBar';
import { TodayScreen } from './src/screens/TodayScreen';
import { TalkScreen } from './src/screens/TalkScreen';
import { C, S } from './src/theme';

/**
 * The root of the app.
 * - While the font loads: a plain screen with a busy spinner (no text, since the font isn't ready).
 * - If the font fails to load: the app still opens, with the phone's own font, so the student is
 *   never left with a blank screen.
 * @returns The app.
 */
export default function App(): React.JSX.Element {
  const [fontsLoaded, fontError] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [tab, setTab] = useState<TabId>('today');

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
    <SafeAreaProvider>
      <SafeAreaView style={S.screen} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />
        <View style={S.flex}>
          {tab === 'today' && <TodayScreen />}
          {tab === 'talk' && <TalkScreen />}
        </View>
        <TabBar current={tab} onChange={setTab} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
