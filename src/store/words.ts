// ---------------------------------------------------------------------------
// Word store — localStorage persistence for the word cloud
// ---------------------------------------------------------------------------

export type Sphere = 'work' | 'health' | 'growth' | 'relationships' | 'finance';

export interface WordData {
  id: string;
  text: string;
  fontSize: number;   // rem
  opacity: number;
  radius: number;     // px, orbit radius from viewport center
  angle: number;      // radians, current angle on orbit
  createdAt: number;  // Date.now()
  sphere?: Sphere;    // set when the word is placed into an organize zone
}

const STORAGE_KEY = 'minddump.words.v1';

export function loadWords(): WordData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWords(words: WordData[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  } catch {
    // localStorage full or unavailable — fail silently
  }
}

export function appendWord(word: WordData): void {
  const words = loadWords();
  words.push(word);
  saveWords(words);
}

export function clearWords(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
