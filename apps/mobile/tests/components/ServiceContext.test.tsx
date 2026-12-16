// M0-FR09 + component-testing smoke test. The component below exists ONLY in this test:
// no production screen is added in M0. It proves that React Native Testing Library renders,
// finds things by role and text, presses buttons, and that services come in through the
// ServiceProvider seam.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ServiceProvider, useServices } from '../../src/services/ServiceContext';
import { createFakePhraseService, createFakeServices } from '../mocks/fakeServices';

/** Test-only: lists phrase labels from the injected PhraseService and counts presses. */
function PhraseProbe(): React.JSX.Element {
  const { phrases } = useServices();
  const [labels, setLabels] = useState<string[] | null>(null);
  const [presses, setPresses] = useState(0);

  useEffect(() => {
    let active = true;
    phrases.list().then((items) => { if (active) setLabels(items.map((p) => p.label)); });
    return () => { active = false; };
  }, [phrases]);

  return (
    <View>
      {labels === null ? <Text>Loading</Text> : labels.map((label) => <Text key={label}>{label}</Text>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Press me" onPress={() => setPresses((n) => n + 1)}>
        <Text>{`Pressed ${presses}`}</Text>
      </Pressable>
    </View>
  );
}

describe('ServiceProvider / useServices', () => {
  it('T-CMP-01 renders with injected fake services and shows their data', async () => {
    await render(
      <ServiceProvider services={createFakeServices()}>
        <PhraseProbe />
      </ServiceProvider>,
    );
    expect(await screen.findByText('I need help')).toBeOnTheScreen();
    expect(screen.getByText('I need a break')).toBeOnTheScreen();
  });

  it('T-CMP-02 finds a button by role and name, and presses it', async () => {
    await render(
      <ServiceProvider services={createFakeServices()}>
        <PhraseProbe />
      </ServiceProvider>,
    );
    await screen.findByText('I need help');
    await fireEvent.press(screen.getByRole('button', { name: 'Press me' }));
    expect(screen.getByText('Pressed 1')).toBeOnTheScreen();
  });

  it('T-CMP-03 a different implementation can be swapped in without changing the component', async () => {
    const phrases = createFakePhraseService([{
      id: 'x', group: 'Help', icon: '🙋', label: 'Only card', text: 'Only card.',
    }]);
    await render(
      <ServiceProvider services={createFakeServices({ phrases })}>
        <PhraseProbe />
      </ServiceProvider>,
    );
    expect(await screen.findByText('Only card')).toBeOnTheScreen();
    expect(screen.queryByText('I need help')).toBeNull();
  });

  it('T-CMP-04 using services without a provider is a clear programming error', async () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<PhraseProbe />)).rejects.toThrow('useServices() needs a <ServiceProvider> above it.');
    quiet.mockRestore();
  });

  it('T-CMP-05 shows the loading state while the service has not answered', async () => {
    const never = { list: () => new Promise<never>(() => undefined) };
    await render(
      <ServiceProvider services={createFakeServices({ phrases: never })}>
        <PhraseProbe />
      </ServiceProvider>,
    );
    expect(screen.getByText('Loading')).toBeOnTheScreen();
  });
});
