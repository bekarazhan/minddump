// ---------------------------------------------------------------------------
// App — root component. Owns the words state and mode (dump | organize).
//
// Angular analogy:
//   useState   ≈ component property bound to template
//   useEffect  ≈ ngOnInit / ngOnChanges lifecycle hook
// ---------------------------------------------------------------------------

import { useState, useCallback } from 'react';
import WordCloud from './components/WordCloud';
import InputStage from './components/InputStage';
import { loadWords, appendWord, type WordData } from './store/words';

// Unique id generator — simple enough without a library
let _idCounter = Date.now();
function uid() {
  return String(++_idCounter);
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

/**
 * Pick an orbital radius so the word:
 *   1. Stays fully inside the viewport at every angle.
 *   2. Doesn't pass through the central stage area (input + prompt).
 */
function pickOrbitRadius(stageEl: Element | null): number {
  const w = window.innerWidth;
  const h = window.innerHeight;

  // Estimate word diagonal as a rough bounding box — we don't have the DOM
  // element yet so we use a conservative estimate.
  const wordHalfDiag = 60; // px — safe upper bound for most words
  const edgeMargin = 24;
  const maxR = Math.min(w / 2, h / 2) - edgeMargin - wordHalfDiag;

  let minR = maxR * 0.35;
  if (stageEl) {
    const rect = stageEl.getBoundingClientRect();
    const stageHalfDiag = Math.sqrt(rect.width ** 2 + rect.height ** 2) / 2;
    minR = stageHalfDiag + 32 + wordHalfDiag;
  }

  minR = Math.min(minR, maxR * 0.85);
  return rand(minR, maxR);
}

type Mode = 'dump' | 'organize';

export default function App() {
  const [words, setWords] = useState<WordData[]>(() => loadWords());
  const [mode, setMode] = useState<Mode>('dump');

  // Called by InputStage when the user submits a thought
  const handleWordSubmit = useCallback(
    (text: string, inputEl: HTMLInputElement) => {
      const stageEl = inputEl.closest('main');
      const radius = pickOrbitRadius(stageEl);
      const angle = rand(0, Math.PI * 2);
      const fontSize = rand(1.1, 2.4);
      const opacity = rand(0.2, 0.34);

      const word: WordData = {
        id: uid(),
        text,
        fontSize,
        opacity,
        radius,
        angle,
        createdAt: Date.now(),
      };

      appendWord(word);
      setWords((prev) => [...prev, word]);
    },
    []
  );

  return (
    <>
      {/* Background word cloud — always rendered, frozen in organize mode */}
      <WordCloud words={words} frozen={mode === 'organize'} />

      {/* Foreground UI — swap based on mode */}
      {mode === 'dump' && (
        <InputStage
          onSubmit={handleWordSubmit}
          onOrganize={() => setMode('organize')}
        />
      )}

      {mode === 'organize' && (
        // Placeholder — OrganizeMode will live here in the next step
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
          }}
        >
          <button
            onClick={() => setMode('dump')}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 300,
              fontSize: '0.78rem',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--ink-soft)',
              background: 'rgba(255,255,255,0.7)',
              backdropFilter: 'blur(6px)',
              border: '1px solid rgba(26,26,26,0.18)',
              borderRadius: '999px',
              padding: '0.55rem 1.1rem',
              cursor: 'pointer',
            }}
          >
            назад
          </button>
        </div>
      )}
    </>
  );
}
