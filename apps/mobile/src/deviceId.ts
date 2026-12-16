// This phone's random ID. The API uses it so each phone only sees its own tasks (there's no login yet).
//
// This is the ONE thing the app keeps on the phone. It is not the student's data: just a random
// code made on first launch. Everything the student saves still goes to the API.
// Only api.ts uses this file.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'unienabler.deviceId';
let cached: Promise<string> | null = null;

function randomId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function loadOrCreate(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return saved;
    const id = randomId();
    await AsyncStorage.setItem(KEY, id);
    return id;
  } catch {
    // Storage failed (rare, e.g. a private browser window): use an ID for this session only.
    return randomId();
  }
}

export function getDeviceId(): Promise<string> {
  cached ??= loadOrCreate();
  return cached;
}
