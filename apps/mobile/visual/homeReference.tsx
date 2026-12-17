// Visual check only (docs/superpowers/specs/2026-12-17-home-screen-design.md, "Visual check"):
// the real app with fake in-memory services, the spec's frozen time (Wed 27 Jan 2027 07:30) and
// the Figma reference activity, so the emulator screenshot can be compared with "01 · Home".
// Synthetic data only; nothing is sent anywhere. Turned on only by EXPO_PUBLIC_VISUAL_FIXTURE.
import React from 'react';
import { AppRoot } from '../App';
import { API_MESSAGES, ApiIdentityError } from '../src/apiErrors';
import type { Activity } from '../src/types';
import { createFakeActivityService, createFakeServices } from '../tests/mocks/fakeServices';

/** Which Home state to show. */
export type VisualFixture = 'home' | 'home-empty' | 'home-error';

const NOW = new Date('2027-01-27T07:30:00+08:00');

/** The Figma reference activity (venue shown only in this fixture: the API has no venue). */
const REFERENCE: Activity = {
  id: '00000000-0000-4000-8000-0000000000a1',
  name: 'CS2113 Tutorial',
  date: '2027-01-27',
  startTime: '10:00',
  endTime: '11:00',
  demand: 'MEDIUM',
  importance: null,
  urgency: null,
  commitment: null,
  priorityScore: null,
  completed: false,
};

/**
 * The app in one fixed Home state.
 * @param fixture - Which state.
 * @returns A component for registerRootComponent.
 */
export function visualRoot(fixture: VisualFixture): () => React.JSX.Element {
  const activities = createFakeActivityService(fixture === 'home' ? [REFERENCE] : []);
  if (fixture === 'home-error') {
    // Every read fails the way DEF-001 does on Expo Go, so the error card can be seen.
    activities.list = async () => { throw new ApiIdentityError('identity-unavailable', API_MESSAGES.identity); };
  }
  const services = createFakeServices({ activities });
  const venueOf = (task: Activity) => (task.id === REFERENCE.id ? 'COM1-0208' : undefined);
  return function VisualRoot() {
    return <AppRoot services={services} now={NOW} venueOf={venueOf} />;
  };
}
