// The nine Talk phrase cards, copied word for word and in order from the Django backend's
// migration core/migrations/0002_add_phrases.py (commit 0f3d0b7). Don't invent variants.
import type { Phrase } from '../../src/types';

export const SEED_PHRASES: readonly Phrase[] = [
  {
    id: 'help', group: 'Help', icon: '🙋', label: 'I need help', text: 'I need assistance.',
  },
  {
    id: 'entrance', group: 'Help', icon: '♿', label: 'Accessible entrance?', text: 'Where is the accessible entrance?',
  },
  {
    id: 'hello', group: 'Talking', icon: '👋', label: 'Hello!', text: 'Hello!',
  },
  {
    id: 'wait', group: 'Talking', icon: '⏳', label: 'Please wait, I’m typing', text: 'Please wait, I’m typing.',
  },
  {
    id: 'cant-talk', group: 'Talking', icon: '🤐', label: 'I understand, but can’t talk', text: 'I can’t talk right now, but I understand.',
  },
  {
    id: 'type', group: 'Talking', icon: '⌨️', label: 'Please type your reply', text: 'Please type your reply.',
  },
  {
    id: 'repeat', group: 'Talking', icon: '🔁', label: 'Please repeat', text: 'Could you repeat that?',
  },
  {
    id: 'quiet', group: 'Breaks', icon: '🔇', label: 'Quiet room', text: 'I need a quiet space.',
  },
  {
    id: 'break', group: 'Breaks', icon: '☕', label: 'I need a break', text: 'I need a break.',
  },
];
