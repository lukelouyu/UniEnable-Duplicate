import { registerRootComponent } from 'expo';
import App from './App';

// The visual check (Home vs Figma) bundles with EXPO_PUBLIC_VISUAL_FIXTURE=home|home-empty|home-error.
// Unset in every normal build, so the app below is what students get.
const fixture = process.env.EXPO_PUBLIC_VISUAL_FIXTURE;
if (fixture) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { visualRoot } = require('./visual/homeReference') as typeof import('./visual/homeReference');
  registerRootComponent(visualRoot(fixture as import('./visual/homeReference').VisualFixture));
} else {
  registerRootComponent(App);
}
