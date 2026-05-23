// ---------------------------------------------------------------------------
// InputStage — the central prompt + input form (dump mode)
// ---------------------------------------------------------------------------

import { useRef, type FormEvent } from 'react';
import styles from './InputStage.module.css';

interface Props {
  onSubmit: (text: string, inputEl: HTMLInputElement) => void;
  onOrganize: () => void;
}

export default function InputStage({ onSubmit, onOrganize }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const input = inputRef.current;
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    onSubmit(text, input);
    input.value = '';
    input.focus();
  }

  // Return focus to input on any stray click
  function handlePageClick(e: React.MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    inputRef.current?.focus();
  }

  return (
    // biome-ignore lint: click on background layer restores input focus
    <div className={styles.root} onClick={handlePageClick}>
      <main className={styles.stage}>
        <h1 className={styles.prompt}>Что вас беспокоит?</h1>

        <form className={styles.inputRow} onSubmit={handleSubmit} autoComplete="off">
          <input
            ref={inputRef}
            type="text"
            className={styles.input}
            placeholder="напишите, что в голове…"
            autoFocus
            spellCheck={false}
          />
          <button type="submit" className={styles.submitBtn} aria-label="Отпустить мысль">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M13 5l7 7-7 7" />
            </svg>
          </button>
        </form>

        <p className={styles.hint}>Enter — отпустить</p>
      </main>

      <button className={styles.modeToggle} onClick={onOrganize} aria-label="Перейти в режим раскладки">
        <span>разложить</span>
        <svg
          className={styles.arrow}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="M13 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
