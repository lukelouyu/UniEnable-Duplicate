// Home dashboard tile (Figma "01 · Home"): one big button per action.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { HomeTile } from '../../src/components/HomeTile';
import { Logo } from '../../src/components/Logo';

describe('HomeTile', () => {
  it('T-HTILE-01 a tile is one button named by its word, at least 48 tall, and calls onPress once', async () => {
    const onPress = jest.fn();
    await render(<HomeTile label="Navigate" Icon={CompassIcon} onPress={onPress} />);
    const tile = screen.getByRole('button', { name: 'Navigate' });
    const style = StyleSheet.flatten(tile.props.style) ?? {};
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
    expect(style.height).toBeUndefined();
    await fireEvent.press(tile);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('T-HTILE-03 the words keep a clear gap from the tile\'s edges (owner, 17 Dec)', async () => {
    await render(<HomeTile label="Find facilities" Icon={CompassIcon} onPress={() => undefined} />);
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Find facilities' }).props.style) ?? {};
    expect(style.paddingHorizontal).toBeGreaterThanOrEqual(16);
  });

  it('T-HTILE-04 the icon and word sit in the middle of the tile, filling it (owner, 17 Dec)', async () => {
    await render(<HomeTile label="Plan" Icon={CompassIcon} onPress={() => undefined} />);
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Plan' }).props.style) ?? {};
    expect(style.justifyContent).toBe('center');
    expect(style.paddingTop).toBe(style.paddingBottom);
  });

  it('T-HTILE-05 tile words are 18 pt, the same as button words (owner, 17 Dec)', async () => {
    await render(<HomeTile label="Plan" Icon={CompassIcon} onPress={() => undefined} />);
    expect(StyleSheet.flatten(screen.getByText('Plan').props.style).fontSize).toBe(18);
  });

  it('T-HTILE-02 long labels wrap (no line limit) and the icon is hidden from screen readers', async () => {
    await render(<HomeTile label="Find facilities" Icon={CompassIcon} onPress={() => undefined} />);
    expect(screen.getByText('Find facilities').props.numberOfLines).toBeUndefined();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByLabelText(/compass/i)).toBeNull();
  });

  it('T-LOGO-01 the logo is decoration only: not announced on its own', async () => {
    await render(<Logo />);
    expect(screen.queryAllByRole('image')).toHaveLength(0);
  });
});
