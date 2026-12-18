// Track B: the Fixed / Flexible switch at the top of the add screens.
import React from 'react';
import { TabSwitch } from './TabSwitch';

/** Which kind of task is being added. */
export type AddType = 'fixed' | 'flexible';

const TABS = [
  { id: 'fixed', label: 'Fixed', hint: 'A class or event at a set time' },
  { id: 'flexible', label: 'Flexible', hint: 'Work you can do any time' },
] as const;

/**
 * The Fixed / Flexible tab bar.
 * @param props - The chosen tab and what a tap does.
 */
export function AddTypeTabs({ value, onChange }: { value: AddType; onChange: (next: AddType) => void }): React.JSX.Element {
  return <TabSwitch options={TABS} value={value} onChange={onChange} />;
}
