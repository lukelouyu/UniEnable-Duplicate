// ─────────────────────────────────────────────────────────────
// STARTER FILE: one white task card (blocks D and E)
// 👉 Your job: follow startingkit/M1_FIRST_STEP.md, section 7 (Build the task card).
//    Delete everything in this file and paste in the code from the guide.
// This placeholder only exists so the folder is ready and the app still builds.
// ─────────────────────────────────────────────────────────────
import React from 'react';
import { Text, View } from 'react-native';

type TaskCardProps = { title: string; detail: string; onPress?: () => void };

export function TaskCard({ title }: TaskCardProps) {
  return <View><Text>TODO: task card – {title}</Text></View>;
}
