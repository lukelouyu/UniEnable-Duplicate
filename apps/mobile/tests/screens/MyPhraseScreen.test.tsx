// M2: My phrase form and the Talk flow.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { MyPhraseScreen } from '../../src/screens/MyPhraseScreen';
import { TalkFlow } from '../../src/screens/TalkFlow';
import { ServiceProvider } from '../../src/services/ServiceContext';
import type { Phrase } from '../../src/types';
import { createFakeServices } from '../mocks/fakeServices';

describe('My phrase', () => {
  it('T-MYP-01 blank or spaces: error under the field, nothing saved', async () => {
    const onSave = jest.fn();
    await render(<MyPhraseScreen onSave={onSave} onCancel={() => undefined} />);
    await fireEvent.changeText(screen.getByLabelText('My phrase'), '   ');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(screen.getByText('Write a phrase first.')).toBeOnTheScreen();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('T-MYP-02 too long (201) refused; saves with the chosen group (default Talking)', async () => {
    const onSave = jest.fn();
    await render(<MyPhraseScreen onSave={onSave} onCancel={() => undefined} />);
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'a'.repeat(201));
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(screen.getByText('Use 200 characters or fewer. You have 201.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('My phrase'), 'Please speak slowly.');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(onSave).toHaveBeenLastCalledWith('Please speak slowly.', 'Talking');
    await fireEvent.press(screen.getByRole('button', { name: 'Group: Breaks' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(onSave).toHaveBeenLastCalledWith('Please speak slowly.', 'Breaks');
  });

  it('T-MYP-03 Cancel and Back both leave without saving', async () => {
    const onCancel = jest.fn(); const onSave = jest.fn();
    await render(<MyPhraseScreen onSave={onSave} onCancel={onCancel} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('T-MYP-04 Talk flow: + My phrase → Save and show adds the card and selects it', async () => {
    const onSelect = jest.fn();
    function Harness(): React.JSX.Element {
      const [mine, setMine] = useState<Phrase[]>([]);
      return <TalkFlow myPhrases={mine} onAddMyPhrase={(p) => setMine((l) => [...l, p])} onSelect={onSelect} />;
    }
    await render(<ServiceProvider services={createFakeServices()}><Harness /></ServiceProvider>);
    await fireEvent.press(await screen.findByRole('button', { name: '+ My phrase' }));
    await fireEvent.changeText(screen.getByLabelText('My phrase'), '  Please speak slowly. ');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and show' }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'my-1', text: 'Please speak slowly.' }));
    expect(screen.getByRole('header', { name: 'Please speak slowly.' })).toBeOnTheScreen(); // shown big (M3a)
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('header', { name: 'My phrases' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '+ My phrase' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('header', { name: 'Talk' })).toBeOnTheScreen();
  });
});
