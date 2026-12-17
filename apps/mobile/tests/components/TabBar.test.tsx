// M1a-FR02, FR03 (Home update, 17 Dec 2026): the tab bar on its own, with a mock change handler.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { DeviceEventEmitter, Dimensions, StyleSheet } from 'react-native';
import { pressOnSpace, TabBar } from '../../src/components/TabBar';
import type { TabId } from '../../src/components/TabBar';
import { C, SIZE } from '../../src/theme';

type Instance = ReturnType<typeof screen.getByRole>;

/**
 * Finds the tablist container above a tab. The container is deliberately NOT an accessible element
 * (that would merge its tabs into one for screen readers), so getByRole can't match it.
 */
function tablistOf(tab: Instance): Instance {
  let node: Instance | null = tab.parent;
  while (node && node.props.accessibilityRole !== 'tablist') node = node.parent;
  if (!node) throw new Error('No tablist above the tab');
  return node;
}

describe('TabBar', () => {
  it.each(['plan', 'communicate'] as const)('DEF-002 hides tabs while typing on %s and restores the selection', async (current) => {
    await render(<TabBar current={current} onChange={() => undefined} />);
    try {
      await act(() => { DeviceEventEmitter.emit('keyboardDidShow', { endCoordinates: { height: 300 } }); });
      expect(screen.queryAllByRole('tab')).toHaveLength(0);
    } finally {
      await act(() => { DeviceEventEmitter.emit('keyboardDidHide', {}); });
    }
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    expect(screen.getByRole('tab', { name: NAMES[current] })).toBeSelected();
  });

  const NAMES: Record<TabId, string> = {
    home: 'Home', plan: 'Plan', communicate: 'Communicate', account: 'Account',
  };

  it('T-TAB-01 is a tablist with exactly four tabs, Home, Plan, Communicate then Account (G4)', async () => {
    await render(<TabBar current="home" onChange={() => undefined} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.props.accessibilityLabel)).toEqual(['Home', 'Plan', 'Communicate', 'Account']);
    expect(tablistOf(tabs[0])).toBe(tablistOf(tabs[1]));
    expect(tablistOf(tabs[0])).toBe(tablistOf(tabs[2]));
  });

  it.each(['home', 'plan', 'communicate', 'account'] as const)('T-TAB-02 with current=%s, only that tab is selected', async (current) => {
    await render(<TabBar current={current} onChange={() => undefined} />);
    for (const [id, name] of Object.entries(NAMES)) {
      if (id === current) expect(screen.getByRole('tab', { name })).toBeSelected();
      else expect(screen.getByRole('tab', { name })).not.toBeSelected();
    }
  });

  it('T-TAB-02b with current=null (a screen over the tabs), no tab is selected', async () => {
    await render(<TabBar current={null} onChange={() => undefined} />);
    for (const name of Object.values(NAMES)) expect(screen.getByRole('tab', { name })).not.toBeSelected();
  });

  it('T-TAB-03 icons only (owner, 17 Dec): no words under the icons; each tab keeps its spoken name; the open tab has a filled icon', async () => {
    await render(<TabBar current="home" onChange={() => undefined} />);
    for (const name of Object.values(NAMES)) {
      expect(screen.queryByText(name, { includeHiddenElements: true })).toBeNull();
      expect(screen.getByRole('tab', { name })).toBeOnTheScreen();
      // with no word below it, the icon sits in the middle of its pill
      expect(StyleSheet.flatten(screen.getByRole('tab', { name }).props.style).justifyContent).toBe('center');
    }
    expect(screen.getByTestId('phosphor-react-native-house-fill', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByTestId('phosphor-react-native-calendar-blank-fill', { includeHiddenElements: true })).toBeNull();
  });

  it.each([
    ['Home', 'home'],
    ['Plan', 'plan'],
    ['Communicate', 'communicate'],
  ] as const)('T-TAB-04 pressing %s calls onChange(%s) once', async (name, id) => {
    const onChange = jest.fn<(tab: TabId) => void>();
    await render(<TabBar current="plan" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('tab', { name }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(id);
  });

  it.each([
    [' ', 1],
    ['Spacebar', 1],
    ['Enter', 0],
    ['a', 0],
    [undefined, 0],
  ] as const)('T-TAB-06 pressOnSpace with key %p presses %i time(s)', (key, times) => {
    const press = jest.fn();
    const preventDefault = jest.fn();
    pressOnSpace({ nativeEvent: { key }, preventDefault }, press);
    expect(press).toHaveBeenCalledTimes(times);
    expect(preventDefault).toHaveBeenCalledTimes(times);
  });

  it('T-TAB-07 a Space key-down on a tab calls onChange with that tab', async () => {
    const onChange = jest.fn<(tab: TabId) => void>();
    await render(<TabBar current="home" onChange={onChange} />);
    await fireEvent(screen.getByRole('tab', { name: 'Communicate' }), 'keyDown', { nativeEvent: { key: ' ' }, preventDefault: () => undefined });
    expect(onChange).toHaveBeenCalledWith('communicate');
  });

  it('T-TAB-09 on a phone narrower than Figma (360 dp) the tabs share the width instead of overflowing (review I2)', async () => {
    const window = Dimensions.get('window');
    Dimensions.set({ window: { ...window, width: 360 }, screen: { ...Dimensions.get('screen'), width: 360 } });
    try {
      await render(<TabBar current="home" onChange={() => undefined} />);
      for (const name of ['Home', 'Plan', 'Communicate']) {
        const style = StyleSheet.flatten(screen.getByRole('tab', { name }).props.style) ?? {};
        expect(style.minWidth).toBeUndefined();
        expect(style.flex).toBe(1);
      }
    } finally {
      Dimensions.set({ window, screen: { ...Dimensions.get('screen'), width: window.width } });
    }
  });

  it('G4 the Account tab can say more to screen readers', async () => {
    await render(<TabBar current="home" onChange={() => undefined} accountLabel="Account, using as a guest" />);
    expect(screen.getByRole('tab', { name: 'Account, using as a guest' })).toBeOnTheScreen();
  });

  it('G4 four tabs always share the width (the three-tab Figma widths would overflow)', async () => {
    await render(<TabBar current="home" onChange={() => undefined} />);
    for (const name of Object.values(NAMES)) {
      const style = StyleSheet.flatten(screen.getByRole('tab', { name }).props.style) ?? {};
      expect(style.minWidth).toBeUndefined();
      expect(style.flex).toBe(1);
    }
  });

  it('T-TAB-09 the bar is a round pill with a 2 px outline, and the open tab is a round pill (owner, 17 Dec)', async () => {
    await render(<TabBar current="home" onChange={() => undefined} />);
    const bar = StyleSheet.flatten(tablistOf(screen.getByRole('tab', { name: 'Home' })).props.style);
    expect(bar.borderWidth).toBe(2);
    expect(bar.borderColor).toBe(C.border);
    expect(bar.borderRadius).toBeGreaterThanOrEqual(999);
    const tab = StyleSheet.flatten(screen.getByRole('tab', { name: 'Home' }).props.style);
    expect(tab.borderRadius).toBeGreaterThanOrEqual(999);
    expect(tab.minHeight).toBeGreaterThanOrEqual(SIZE.tapMin);
  });

  it('T-TAB-05 the bar and tabs use minimum sizes (≥ 48), not fixed heights, so large text can grow them', async () => {
    await render(<TabBar current="home" onChange={() => undefined} />);
    const style = (el: Instance) => Object.assign({}, ...[el.props.style].flat(Infinity).filter(Boolean));
    const homeTab = screen.getByRole('tab', { name: 'Home' });
    const tab = style(homeTab);
    const bar = style(tablistOf(homeTab));
    expect(tab.minHeight).toBeGreaterThanOrEqual(SIZE.tapMin);
    expect(tab.height).toBeUndefined();
    expect(tab.width).toBeUndefined();
    expect(bar.height).toBeUndefined();
    expect(bar.minHeight ?? SIZE.tapMin).toBeGreaterThanOrEqual(SIZE.tapMin); // the pill (owner, 17 Dec) replaced Figma's 98-tall bar
  });
});
