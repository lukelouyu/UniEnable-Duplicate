// The bottom tab bar (Figma "01 · Home"): Home, Plan and Communicate.
// Based on startingkit/M1_FIRST_STEP.md section 6, plus: a separate word AND a filled icon for the
// open tab (not only colour), and sizes that grow with the largest text.
import React, { useEffect, useState } from 'react';
import {
  Keyboard, Pressable, Text, useWindowDimensions, View,
} from 'react-native';
import type { IconProps } from 'phosphor-react-native';
// One file per icon (an official export of the package). Importing from 'phosphor-react-native'
// itself would put all ~1,500 icons in the app: the web bundle grew from 0.4 MB to 6.3 MB.
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { ChatsCircleIcon } from 'phosphor-react-native/src/icons/ChatsCircle';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { C, S, SIZE } from '../theme';

/** The tabs. Add a tab by adding an id here and a row to TABS. Plan is the Today flow; Communicate is Talk. */
export type TabId = 'home' | 'plan' | 'communicate';

/** One tab: its id, the word under the icon (also its screen-reader name), and the Phosphor icon. */
interface TabDefinition {
  id: TabId;
  label: string;
  Icon: React.ComponentType<IconProps>;
  /** Figma width, so the bar matches the design at default text. */
  minWidth: number;
}

const TABS: readonly TabDefinition[] = [
  { id: 'home', label: 'Home', Icon: HouseIcon, minWidth: 102 },
  { id: 'plan', label: 'Plan', Icon: CalendarBlankIcon, minWidth: 98 },
  { id: 'communicate', label: 'Communicate', Icon: ChatsCircleIcon, minWidth: 150 },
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
 * blue text and, for screen readers, the "selected" state.
 * @param props - The open tab and the change handler.
 * @returns The tab bar, or nothing while the software keyboard is open.
 */
export function TabBar({ current, onChange }: TabBarProps): React.JSX.Element | null {
  // The Figma widths need the Figma 390 dp; narrower phones (360 dp is common) share the width.
  const fitsFigma = useWindowDimensions().width >= 390;
  // Leave the resized window to the form so its fields and actions can scroll into view.
  const [typing, setTyping] = useState(() => Keyboard.isVisible?.() ?? false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  if (typing) return null;

  return (
    <View style={S.tabBar} accessibilityRole="tablist">
      {TABS.map(({ id, label, Icon, minWidth }) => {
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
            style={({ pressed }) => [S.tab, fitsFigma ? { minWidth } : { flex: 1 }, selected && S.tabSelected, { opacity: pressed ? 0.7 : 1 }]}
          >
            {/* Figma: duotone blue icons. The open tab's icon is filled as well, so it isn't shown by the
                light pill alone (about 1.1:1 against white; WCAG 1.4.11). */}
            <Icon size={SIZE.tabIcon} color={C.primary} weight={selected ? 'fill' : 'duotone'} />
            {/* At the largest text "Communicate" can't fit on one line: break it with a hyphen. */}
            <Text android_hyphenationFrequency="normal" style={[S.tabText, selected && S.tabTextSelected]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
