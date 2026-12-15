// ─────────────────────────────────────────────────────────────
// STARTER App.tsx: loads the font and switches between Today and Talk
// with two plain buttons.
// 👉 In M1 you replace this whole file with the real tab bar:
//    startingkit/M1_FIRST_STEP.md, section 9.2.
// ─────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { TodayScreen } from './src/screens/TodayScreen';
import { TalkScreen } from './src/screens/TalkScreen';
import { C, S } from './src/theme';

type Tab = 'today' | 'talk';
const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'talk', label: 'Talk' }
];

export default function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[S.flex, { backgroundColor: C.background }]}>
        <StatusBar barStyle="dark-content" />
        <View style={S.flex}>{tab === 'today' ? <TodayScreen /> : <TalkScreen />}</View>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.paper }}>
          {TABS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: tab === t.id }}
              style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={[S.body, { color: tab === t.id ? C.primary : C.muted }]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
