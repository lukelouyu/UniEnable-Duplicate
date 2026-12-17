// The bottom tab bar (Figma "01 · Home"): Home, Plan, Communicate and Account (UI plan G4, 17 Dec).
// Based on startingkit/M1_FIRST_STEP.md section 6, plus: a separate word AND a filled icon for the
// open tab (not only colour), and sizes that grow with the largest text.
import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import type { IconProps } from 'phosphor-react-native';
// One file per icon (an official export of the package). Importing from 'phosphor-react-native'
// itself would put all ~1,500 icons in the app: the web bundle grew from 0.4 MB to 6.3 MB.
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { ChatsCircleIcon } from 'phosphor-react-native/src/icons/ChatsCircle';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { UserCircleIcon } from 'phosphor-react-native/src/icons/UserCircle';
import { C, S, SIZE } from '../theme';

/** The tabs. Add a tab by adding an id here and a row to TABS. Plan is the Today flow; Communicate is Talk. */
export type TabId = 'home' | 'plan' | 'communicate' | 'account';

/** One tab: its id, its screen-reader name, and the Phosphor icon. */
interface TabDefinition {
  id: TabId;
  label: string;
  Icon: React.ComponentType<IconProps>;
}

const TABS: readonly TabDefinition[] = [
  { id: 'home', label: 'Home', Icon: HouseIcon },
  { id: 'plan', label: 'Plan', Icon: CalendarBlankIcon },
  { id: 'communicate', label: 'Communicate', Icon: ChatsCircleIcon },
  { id: 'account', label: 'Account', Icon: UserCircleIcon },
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

const PILL = {
  flexDirection: 'row', backgroundColor: C.paper, borderWidth: 2, borderColor: C.border,
  borderRadius: 999, padding: 6, gap: 4,
} as const;
const ROUND_TAB = {
  flex: 1, minHeight: 56, borderRadius: 999, justifyContent: 'center', paddingTop: 0, paddingBottom: 0,
} as const;

/** Props of TabBar. */
export interface TabBarProps {
  /** The tab that is open now, or null when another screen (Account) is open. */
  current: TabId | null;
  /** Called with a tab's id when it is pressed, including the open one. */
  onChange: (tab: TabId) => void;
  /** What screen readers say for the Account tab, e.g. "Account, using as a guest". Default: "Account". */
  accountLabel?: string;
}

/**
 * The bottom tab bar. Shows which tab is open with a light-blue background, a filled icon,
 * blue text and, for screen readers, the "selected" state.
 * @param props - The open tab and the change handler.
 * @returns The tab bar, or nothing while the software keyboard is open.
 */
export function TabBar({ current, onChange, accountLabel }: TabBarProps): React.JSX.Element | null {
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
    // A floating round pill with a 2 px outline (owner, 17 Dec), on the screen's background.
    <View style={{ backgroundColor: C.background, paddingHorizontal: SIZE.screenPadding, paddingTop: 8, paddingBottom: 16 }}>
    <View style={PILL} accessibilityRole="tablist">
      {TABS.map(({ id, label, Icon }) => {
        const selected = id === current;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            onKeyDown={(event) => pressOnSpace(event, () => onChange(id))}
            accessibilityRole="tab"
            accessibilityLabel={id === 'account' && accountLabel ? accountLabel : label}
            accessibilityState={{ selected }}
            // react-native-web ignores accessibilityState: without this, browser screen readers
            // can't tell which tab is open (found in the M1a browser check).
            aria-selected={selected}
            // Four tabs always share the width: the three-tab Figma widths would overflow.
            style={({ pressed }) => [S.tab, ROUND_TAB, selected && S.tabSelected, { opacity: pressed ? 0.7 : 1 }]}
          >
            {/* Icons only, no words under them (owner, 17 Dec); the name is still spoken (accessibilityLabel).
                The open tab's icon is filled as well as the light pill, so the state isn't colour alone. */}
            <Icon size={SIZE.tabIcon} color={C.primary} weight={selected ? 'fill' : 'duotone'} />
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}
