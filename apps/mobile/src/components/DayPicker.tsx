// A compact day choice: Today / Tomorrow chips and a button showing the chosen date. The button
// opens a pop-up with the Day / Month / Year selector; Done applies it, Cancel keeps the old day.
import React, { useState } from 'react';
import { Modal, View } from 'react-native';
import { addDays } from '../dates';
import { S } from '../theme';
import { DateField } from './DateTimeField';
import { Chip, PrimaryButton } from './UI';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Friday 18 December 2026" from YYYY-MM-DD. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAYS[weekday]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** Props of DayPicker. */
export interface DayPickerProps {
  label: string;
  value: string;
  today: string;
  onChange: (iso: string) => void;
}

/**
 * The chips, the date button and its pop-up.
 * @param props - See DayPickerProps.
 */
export function DayPicker({ label, value, today, onChange }: DayPickerProps): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  const tomorrow = addDays(today, 1);
  return (
    <View style={{ gap: 10 }}>
      <View style={S.wrap}>
        <Chip title={value === today ? '✓ Today' : 'Today'} label={`${label}: Today`} selected={value === today} onPress={() => onChange(today)} />
        <Chip title={value === tomorrow ? '✓ Tomorrow' : 'Tomorrow'} label={`${label}: Tomorrow`} selected={value === tomorrow} onPress={() => onChange(tomorrow)} />
      </View>
      <PrimaryButton title={`📅 ${longDate(value)}`} label={`${label}: ${longDate(value)}. Change day`} variant="outline" onPress={() => setDraft(value)} />
      <Modal visible={draft !== null} transparent animationType="fade" onRequestClose={() => setDraft(null)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(16, 35, 63, 0.55)' }}>
          <View accessibilityViewIsModal aria-modal role="dialog" accessibilityLabel={`Choose ${label.toLowerCase()}`} style={[S.card, { gap: 14, padding: 20 }]}>
            {draft !== null && <DateField label={label} value={draft} today={today} quickPicks={false} onChange={setDraft} />}
            <PrimaryButton title="Done" onPress={() => { if (draft) onChange(draft); setDraft(null); }} />
            <PrimaryButton title="Cancel" variant="outline" onPress={() => setDraft(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
