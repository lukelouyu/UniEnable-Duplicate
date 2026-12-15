// ─────────────────────────────────────────────────────────────
// STARTER FILE: the bottom tab bar (block G)
// 👉 Your job: follow startingkit/M1_FIRST_STEP.md, section 6 (Build the tab bar).
//    Delete everything in this file and paste in the code from the guide.
// This placeholder only exists so the folder is ready and the app still builds.
// ─────────────────────────────────────────────────────────────
import React from 'react';
import { Text, View } from 'react-native';

export type TabId = 'today' | 'talk';

type TabBarProps = { current: TabId; onChange: (tab: TabId) => void };

export function TabBar(_props: TabBarProps) {
  return <View><Text>TODO: tab bar</Text></View>;
}
