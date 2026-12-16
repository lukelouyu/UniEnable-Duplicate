// The bottom tab bar (Figma block G): Today and Talk.
// Based on startingkit/M1_FIRST_STEP.md section 6, plus: a separate word AND a filled icon for the
// open tab (not only colour), and sizes that grow with the largest text.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { IconProps } from 'phosphor-react-native';
// One file per icon (an official export of the package). Importing from 'phosphor-react-native'
// itself would put all ~1,500 icons in the app: the web bundle grew from 0.4 MB to 6.3 MB.
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { ChatsCircleIcon } from 'phosphor-react-native/src/icons/ChatsCircle';
import { C, S, SIZE } from '../theme';

/** The tabs of the MVP. Add a tab by adding an id here and a row to TABS. */
export type TabId = 'today' | 'talk';

/** One tab: its id, the word under the icon (also its screen-reader name), and the Phosphor icon. */
interface TabDefinition {
  id: TabId;
  label: string;
  Icon: React.ComponentType<IconProps>;
}

const TABS: readonly TabDefinition[] = [
  { id: 'today', label: 'Today', Icon: CalendarBlankIcon },
  { id: 'talk', label: 'Talk', Icon: ChatsCircleIcon },
];

/** The part of a key event the Space handler needs (web keyboard events have this shape). */
interface SpaceKeyEvent {
  nativeEvent: { key?: string };
  preventDefault: () => void;
}

/**
 * Keyboard users press a tab with Enter or Space. react-native-web only lets Space press elements
 * with the "button" role, so Space is handled here. Enter is left to Pressable (no double press).
 * On phones there's no keyboard focus on tabs, so this never runs there.
 * @param event - The key event.
 * @param press - What pressing the tab does.
 */
export function pressOnSpace(event: SpaceKeyEvent, press: () => void): void {
  const { key } = event.nativeEvent;
  if (key === ' ' || key === 'Spacebar') {
    event.preventDefault(); // Space would otherwise scroll the page.
    press();
  }
}

/** Props of TabBar. */
export interface TabBarProps {
  /** The tab that is open now, or null when another screen (Account) is open. */
  current: TabId | null;
  /** Called with a tab's id when it is pressed, including the open one. */
  onChange: (tab: TabId) => void;
}

/**
 * The bottom tab bar. Shows which tab is open with a light-blue background, a filled icon,
 * blue text and, for screen readers, the "selected" state. Makes no requests and keeps no state.
 * @param props - The open tab and the change handler.
 * @returns The tab bar.
 */
export function TabBar({ current, onChange }: TabBarProps): React.JSX.Element {
  return (
    <View style={S.tabBar} accessibilityRole="tablist">
      {TABS.map(({ id, label, Icon }) => {
        const selected = id === current;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            onKeyDown={(event) => pressOnSpace(event, () => onChange(id))}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            // react-native-web ignores accessibilityState: without this, browser screen readers
            // can't tell which tab is open (found in the M1a browser check).
            aria-selected={selected}
            style={({ pressed }) => [S.tab, selected && S.tabSelected, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Icon size={SIZE.tabIcon} color={selected ? C.primary : C.ink} weight={selected ? 'fill' : 'regular'} />
            <Text style={[S.tabText, selected && S.tabTextSelected]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
