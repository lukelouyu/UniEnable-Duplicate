// One big Home action tile (Figma "01 · Home": 169 × 150, radius 22, fill #E4EEFF).
// The whole tile is one button named by its word; the icon is decoration.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { IconProps } from 'phosphor-react-native';
import { C, F } from '../theme';

/** Props of HomeTile. */
export interface HomeTileProps {
  /** The word under the icon, also the button's name. */
  label: string;
  /** A Phosphor icon (drawn duotone, 47). */
  Icon: React.ComponentType<IconProps>;
  onPress: () => void;
}

/**
 * A Home tile. Grows with large text (minimum height only), and the label wraps.
 * @param props - Label, icon and press handler.
 * @returns The tile.
 */
export function HomeTile({ label, Icon, onPress }: HomeTileProps): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 150,
        borderRadius: 22,
        backgroundColor: C.tile,
        alignItems: 'center',
        // Icon and word fill the tile: centred top to bottom (owner, 17 Dec; was Figma's top-aligned).
        justifyContent: 'center',
        paddingTop: 16,
        paddingBottom: 16,
        paddingHorizontal: 16, // a clear gap between the words and the tile's edges (owner, 17 Dec)
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        <Icon size={56} color={C.primary} weight="duotone" />
      </View>
      <Text
        android_hyphenationFrequency="normal" // a word that must break gets a hyphen
        style={{
        marginTop: 6, fontFamily: F.bold, fontSize: 18, lineHeight: 22, color: C.ink, textAlign: 'center',
      }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
