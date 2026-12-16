// M1a-FR02, FR03: the tab bar on its own, with a mock change handler.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { pressOnSpace, TabBar } from '../../src/components/TabBar';
import type { TabId } from '../../src/components/TabBar';
import { SIZE } from '../../src/theme';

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
  it('T-TAB-01 is a tablist with exactly two tabs, Today then Talk', async () => {
    await render(<TabBar current="today" onChange={() => undefined} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.props.accessibilityLabel)).toEqual(['Today', 'Talk']);
    expect(tablistOf(tabs[0])).toBe(tablistOf(tabs[1]));
  });

  it.each(['today', 'talk'] as const)('T-TAB-02 with current=%s, only that tab is selected', async (current) => {
    await render(<TabBar current={current} onChange={() => undefined} />);
    const other = current === 'today' ? 'Talk' : 'Today';
    const open = current === 'today' ? 'Today' : 'Talk';
    expect(screen.getByRole('tab', { name: open })).toBeSelected();
    expect(screen.getByRole('tab', { name: other })).not.toBeSelected();
  });

  it('T-TAB-03 each tab shows its word, so the state is not colour alone', async () => {
    await render(<TabBar current="today" onChange={() => undefined} />);
    expect(screen.getByText('Today')).toBeOnTheScreen();
    expect(screen.getByText('Talk')).toBeOnTheScreen();
  });

  it.each([
    ['Talk', 'talk'],
    ['Today', 'today'],
  ] as const)('T-TAB-04 pressing %s calls onChange(%s) once', async (name, id) => {
    const onChange = jest.fn<(tab: TabId) => void>();
    await render(<TabBar current="today" onChange={onChange} />);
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
    await render(<TabBar current="today" onChange={onChange} />);
    await fireEvent(screen.getByRole('tab', { name: 'Talk' }), 'keyDown', { nativeEvent: { key: ' ' }, preventDefault: () => undefined });
    expect(onChange).toHaveBeenCalledWith('talk');
  });

  it('T-TAB-05 the bar and tabs use minimum sizes (≥ 48), not fixed heights, so large text can grow them', async () => {
    await render(<TabBar current="today" onChange={() => undefined} />);
    const style = (el: Instance) => Object.assign({}, ...[el.props.style].flat(Infinity).filter(Boolean));
    const todayTab = screen.getByRole('tab', { name: 'Today' });
    const tab = style(todayTab);
    const bar = style(tablistOf(todayTab));
    expect(tab.minHeight).toBeGreaterThanOrEqual(SIZE.tapMin);
    expect(tab.height).toBeUndefined();
    expect(tab.width).toBeUndefined();
    expect(bar.height).toBeUndefined();
    expect(bar.minHeight).toBe(SIZE.tabBarHeight);
  });
});
