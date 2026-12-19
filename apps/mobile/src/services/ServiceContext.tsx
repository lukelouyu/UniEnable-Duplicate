// Hands services to screens without screens creating them.
// The app (from M1a) wraps everything in <ServiceProvider services={...}>; a test wraps a
// screen in one with fake services. A screen then calls useServices() and never imports
// api.ts, storage or the planner directly.
import React, { createContext, useContext } from 'react';
import type {
  ActivityService, AudioPreferences, AuthService, ChatService, NotificationService, NusmodsService, PhraseService, PlanningService, SeriesService, SpeechRecognitionService, SpeechService,
} from './contracts';
import type { ReminderService } from './notificationScheduler';

/** Every service a screen may use. (The device ID is only used inside api.ts, so it isn't here.) */
export interface Services {
  activities: ActivityService;
  phrases: PhraseService;
  speech: SpeechService;
  chat: ChatService;
  notifications: NotificationService;
  planning: PlanningService;
  /** Optional sign-in (PROVISIONAL contract; mock until M1c). Guest is the default. */
  auth: AuthService;
  /** Weekly series (Track B). Optional: screens show series features only when it is present and seriesEnabled is on. */
  series?: SeriesService;
  /** NUSMods import (Track D). Optional: present only when nusmodsEnabled is on. */
  nusmods?: NusmodsService;
  /** Task reminders (Track C). Optional: present only when remindersEnabled is on. */
  reminders?: ReminderService;
  /** Voice (Track E). Optional: present only when voiceEnabled is on. */
  voice?: { recognition: SpeechRecognitionService; preferences: AudioPreferences };
}

const ServiceContext = createContext<Services | null>(null);

/** Props of ServiceProvider. */
export interface ServiceProviderProps {
  /** The services to hand down. Keep the same object between renders. */
  services: Services;
  /** The screens that use them. */
  children: React.ReactNode;
}

/**
 * Makes `services` available to everything inside it through useServices().
 * @param props - The services and the children.
 * @returns The children, with the services available.
 */
export function ServiceProvider({ services, children }: ServiceProviderProps): React.JSX.Element {
  return <ServiceContext.Provider value={services}>{children}</ServiceContext.Provider>;
}

/**
 * Gets the services from the nearest ServiceProvider.
 * @returns The services.
 * @throws Error if there is no ServiceProvider above: a programming mistake.
 */
export function useServices(): Services {
  const services = useContext(ServiceContext);
  if (!services) {
    throw new Error('useServices() needs a <ServiceProvider> above it.');
  }
  return services;
}
