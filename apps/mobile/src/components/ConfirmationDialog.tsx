// M9 (Figma 09.1 · Confirm or cancel): a dialog that asks before something can't be taken back.
// The safe choice (Cancel) is the solid button and comes first, so it's the easy one to hit.
// The destructive choice is a red-tinted button that says exactly what it does.
import React from 'react';
import {
  Modal, Pressable, Text, View,
} from 'react-native';
import { C, S } from '../theme';
import { PrimaryButton } from './UI';

/** Props of ConfirmationDialog. */
export interface ConfirmationDialogProps {
  visible: boolean;
  /** The question, e.g. 'Delete “Study session”?'. Read out first. */
  title: string;
  /** One or two plain sentences under the question. */
  message: string;
  /** The destructive button's words, e.g. 'Delete activity'. */
  confirmLabel: string;
  /** Defaults to 'Cancel'. */
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * A modal confirmation. Android's back button and a tap outside the box both cancel.
 * @param props - See ConfirmationDialogProps.
 * @returns The dialog (nothing when not visible).
 */
export function ConfirmationDialog({
  visible, title, message, confirmLabel, cancelLabel = 'Cancel', onConfirm, onCancel,
}: ConfirmationDialogProps): React.JSX.Element {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{
        flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(16, 35, 63, 0.55)',
      }}>
        <View
          accessibilityViewIsModal
          aria-modal
          role="alertdialog"
          accessibilityLabel={title}
          style={[S.card, { gap: 14, padding: 20 }]}
        >
          <Text accessibilityRole="header" style={S.h2}>{title}</Text>
          <Text style={S.body}>{message}</Text>
          <PrimaryButton title={cancelLabel} onPress={onCancel} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
            onPress={onConfirm}
            style={({ pressed }) => [S.button, { backgroundColor: C.dangerLight, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[S.buttonText, { color: C.danger }]}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
