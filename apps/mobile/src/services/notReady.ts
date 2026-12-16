// Stand-ins for services that later milestones build. They fail loudly with a clear message
// instead of pretending to work, so a screen that calls one by mistake is easy to spot.

/** Thrown (or rejected) by a feature that isn't built yet. */
export class ServiceNotReadyError extends Error {
  /**
   * @param feature - What isn't ready, e.g. 'Speaking phrases'.
   */
  constructor(feature: string) {
    super(`${feature} isn't ready yet.`);
    this.name = 'ServiceNotReadyError';
  }
}

/**
 * A function that always throws ServiceNotReadyError.
 * @param feature - What isn't ready.
 * @returns The function.
 */
export function throwsNotReady(feature: string): () => never {
  return () => {
    throw new ServiceNotReadyError(feature);
  };
}

/**
 * An async function that always rejects with ServiceNotReadyError.
 * @param feature - What isn't ready.
 * @returns The function.
 */
export function rejectsNotReady(feature: string): () => Promise<never> {
  return () => Promise.reject(new ServiceNotReadyError(feature));
}
