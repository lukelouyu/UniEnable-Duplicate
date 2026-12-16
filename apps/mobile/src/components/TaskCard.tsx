// The white task card from Figma "Today · Do next" (blocks D and E): a bold title, a grey line
// under it, and a › on the right when it can be opened.
// Based on startingkit/M1_FIRST_STEP.md section 7, plus: a "done" look that isn't only colour,
// text that wraps instead of being cut off, and a plain (not pressable) card when there's
// nowhere to go yet.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';
import { C, S } from '../theme';

/** Props of TaskCard. */
export interface TaskCardProps {
  /** The bold first line, e.g. "1.  Study session". Wraps when long. */
  title: string;
  /** The grey second line, e.g. "Priority 225 · 120 min · Between 08:00 and 18:00". */
  detail: string;
  /** Shows the done tick. Say "Done" in `detail` too, so it's in words. */
  done?: boolean;
  /** What pressing the card does. Without it the card is plain text with no ›. */
  onPress?: () => void;
}

/**
 * One task card. Screen readers read the title and the detail together.
 * @param props - The text, the done state and the optional press handler.
 * @returns The card.
 */
export function TaskCard({
  title, detail, done = false, onPress,
}: TaskCardProps): React.JSX.Element {
  const content = (
    <>
      {done && <CheckCircleIcon size={28} color={C.success} weight="fill" aria-hidden />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={S.h3}>{title}</Text>
        <Text style={S.muted}>{detail}</Text>
      </View>
      {onPress && <CaretRightIcon size={24} color={C.primary} weight="bold" aria-hidden />}
    </>
  );
  const label = `${title}. ${detail}`;

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={[S.card, S.row]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the task details"
      style={({ pressed }) => [S.card, S.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}
