'use client';

import { useEffect, useRef, useState } from 'react';
import { isSoundOn, onSoundChange, typeKey } from '@/lib/sound';

/** Milliseconds to wait after a character. Sentences end with a short breath. */
function pauseAfter(character: string) {
  if (character === '.') return 420;
  if (character === ',') return 180;
  return 16 + Math.random() * 26;
}

/** Types its text when it comes into view. The full text always holds its space, so nothing moves. */
export function Typewriter({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    let inView = false;
    let state: 'waiting' | 'typing' | 'done' = 'waiting';

    const type = (count: number) => {
      setTyped(count);
      if (count) typeKey(text[count - 1]);
      state = count < text.length ? 'typing' : 'done';
      if (state === 'typing') timer = window.setTimeout(() => type(count + 1), count ? pauseAfter(text[count - 1]) : 250);
    };

    const watch = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && state === 'waiting') type(0);
    }, { threshold: 0.6 });
    watch.observe(el);

    // Turning sound on types the text again, so the visitor gets to hear it.
    const stopListening = onSoundChange(() => {
      if (!isSoundOn() || state !== 'done') return;
      if (inView) return type(0);
      state = 'waiting';
      setTyped(0);
    });

    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      stopListening();
    };
  }, [text]);

  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, typed)}
        <span className="caret" data-done={typed === text.length || undefined} />
        <span className="untyped">{text.slice(typed)}</span>
      </span>
    </p>
  );
}
