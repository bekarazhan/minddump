// ---------------------------------------------------------------------------
// WordCloud — renders orbiting words in the background layer.
//
// Architecture (same invariants as v0.4):
//   - Words NEVER rotate around their own axis. transform is always
//     translate(-50%, -50%) scale(N) — nothing more.
//   - Orbital movement: JS requestAnimationFrame updates left/top each tick.
//   - Fly-in: CSS transition on left/top/opacity/transform for 1.8s.
//     After settling, .orbiting class removes that transition so the
//     rAF loop can update position without lag.
// ---------------------------------------------------------------------------

import { useEffect, useRef } from 'react';
import type { WordData } from '../store/words';
import styles from './WordCloud.module.css';

interface Props {
  words: WordData[];
  /** When true the cloud freezes (organize mode) */
  frozen?: boolean;
}

interface Orbiter {
  el: HTMLSpanElement;
  radius: number;
  angle: number;
}

const ORBIT_PERIOD_SEC = 540; // 9 minutes per full revolution

export default function WordCloud({ words, frozen = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Map from word id → DOM span, so we can update positions without
  // re-rendering the whole list.
  const orbitersRef = useRef<Map<string, Orbiter>>(new Map());
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number | null>(null);
  const frozenRef = useRef(frozen);

  // Keep frozenRef in sync so the rAF callback sees the latest value
  // without needing to restart the loop.
  frozenRef.current = frozen;

  // ----- rAF loop -----
  useEffect(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    function tick(now: number) {
      if (!frozenRef.current && lastTimeRef.current !== null) {
        const dt = (now - lastTimeRef.current) / 1000;
        const dTheta = ((2 * Math.PI) / ORBIT_PERIOD_SEC) * dt;
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        orbitersRef.current.forEach((o) => {
          o.angle += dTheta;
          o.el.style.left = cx + Math.cos(o.angle) * o.radius + 'px';
          o.el.style.top = cy + Math.sin(o.angle) * o.radius + 'px';
        });
      }
      lastTimeRef.current = now;
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // ----- Sync DOM spans with the words prop -----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const existingIds = new Set(orbitersRef.current.keys());
    const incomingIds = new Set(words.map((w) => w.id));

    // Remove words that were deleted
    existingIds.forEach((id) => {
      if (!incomingIds.has(id)) {
        orbitersRef.current.get(id)?.el.remove();
        orbitersRef.current.delete(id);
      }
    });

    // Add new words
    words.forEach((w, i) => {
      if (orbitersRef.current.has(w.id)) return; // already in DOM

      const span = document.createElement('span');
      span.className = styles.word;
      span.textContent = w.text;
      span.style.fontSize = w.fontSize + 'rem';

      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      if (w.createdAt && Date.now() - w.createdAt < 5000) {
        // Brand-new word: fly in from input center
        // The caller sets startX/startY via data attrs, but we default to
        // viewport center as a safe fallback.
        const startX = Number(span.dataset.startX ?? cx);
        const startY = Number(span.dataset.startY ?? cy);

        span.style.left = startX + 'px';
        span.style.top = startY + 'px';
        span.style.opacity = '0';
        span.style.transform = 'translate(-50%, -50%) scale(0.6)';
        container.appendChild(span);

        // Force reflow so transition fires
        void span.offsetWidth;

        const endX = cx + Math.cos(w.angle) * w.radius;
        const endY = cy + Math.sin(w.angle) * w.radius;

        requestAnimationFrame(() => {
          span.style.left = endX + 'px';
          span.style.top = endY + 'px';
          span.style.opacity = String(w.opacity);
          span.style.transform = 'translate(-50%, -50%) scale(1)';
        });

        span.addEventListener(
          'transitionend',
          (e) => {
            if ((e as TransitionEvent).propertyName !== 'transform') return;
            span.classList.add(styles.orbiting);
            orbitersRef.current.set(w.id, { el: span, radius: w.radius, angle: w.angle });
          },
          { once: true }
        );
      } else {
        // Restored from localStorage: place directly on orbit, staggered fade-in
        const x = cx + Math.cos(w.angle) * w.radius;
        const y = cy + Math.sin(w.angle) * w.radius;
        span.style.left = x + 'px';
        span.style.top = y + 'px';
        span.style.opacity = '0';
        span.style.transform = 'translate(-50%, -50%) scale(1)';
        span.classList.add(styles.orbiting);
        container.appendChild(span);

        setTimeout(() => {
          span.style.opacity = String(w.opacity);
        }, Math.random() * 600 + i * 30);

        orbitersRef.current.set(w.id, { el: span, radius: w.radius, angle: w.angle });
      }
    });
  }, [words]);

  return <div ref={containerRef} className={styles.background} aria-hidden="true" />;
}
