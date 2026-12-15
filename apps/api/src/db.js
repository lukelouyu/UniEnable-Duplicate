// A small database kept in one JSON file (apps/api/data/db.json).
// Good enough for development. Delete the file to start again with the sample data.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const databasePath = () => process.env.DB_PATH || path.resolve(HERE, '../data/db.json');

// A date `days` from today, as YYYY-MM-DD.
const dayFromToday = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
};

// Sample data. Every name here is made up.
export function sampleData() {
  return {
    activities: [
      { id: 'task-1', name: 'Review tutorial slides', date: dayFromToday(0), startTime: '09:00', endTime: '10:00', demand: 'MEDIUM', importance: 4, urgency: 4, commitment: 3, completed: false },
      { id: 'task-2', name: 'Project group check-in', date: dayFromToday(1), startTime: '14:00', endTime: '15:00', demand: 'LOW', importance: null, urgency: null, commitment: null, completed: false },
      { id: 'task-3', name: 'Prepare demo materials', date: dayFromToday(3), startTime: '09:00', endTime: '10:30', demand: 'HIGH', importance: 5, urgency: 5, commitment: 4, completed: false }
    ],
    // The Talk phrase cards, from the Figma frame "Talk · All phrases".
    phrases: [
      { id: 'help', group: 'Help', icon: '🙋', label: 'I need help', text: 'I need assistance.' },
      { id: 'entrance', group: 'Help', icon: '♿', label: 'Accessible entrance?', text: 'Where is the accessible entrance?' },
      { id: 'hello', group: 'Talking', icon: '👋', label: 'Hello!', text: 'Hello!' },
      { id: 'wait', group: 'Talking', icon: '⏳', label: 'Please wait, I’m typing', text: 'Please wait, I’m typing.' },
      { id: 'cant-talk', group: 'Talking', icon: '🤐', label: 'I understand, but can’t talk', text: 'I can’t talk right now, but I understand.' },
      { id: 'type', group: 'Talking', icon: '⌨️', label: 'Please type your reply', text: 'Please type your reply.' },
      { id: 'repeat', group: 'Talking', icon: '🔁', label: 'Please repeat', text: 'Could you repeat that?' },
      { id: 'quiet', group: 'Breaks', icon: '🔇', label: 'Quiet room', text: 'I need a quiet space.' },
      { id: 'break', group: 'Breaks', icon: '☕', label: 'I need a break', text: 'I need a break.' }
    ]
  };
}

export function loadDb(file = databasePath()) {
  if (!fs.existsSync(file)) saveDb(sampleData(), file);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function saveDb(data, file = databasePath()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(temp, file); // replace in one step, so a crash never leaves half a file
}

// Load, change, save.
export function changeDb(change, file = databasePath()) {
  const data = loadDb(file);
  const result = change(data);
  saveDb(data, file);
  return result;
}
