'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { isSoundOn, onSoundChange, toggleSound } from '@/lib/sound';

export function SoundSwitch() {
  const on = useSyncExternalStore(onSoundChange, isSoundOn, () => false);
  const pill = useRef<HTMLDivElement>(null);

  // While the work section is behind the switch, the switch takes the colour of the open project. See globals.css.
  useEffect(() => {
    const work = document.querySelector('#work');
    if (!work) return;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => pill.current?.toggleAttribute('data-over-work', isIntersecting), { rootMargin: '-93% 0px -6%' });
    watch.observe(work);
    return () => watch.disconnect();
  }, []);

  return (
    <div
      ref={pill}
      role="group"
      aria-label="Sound"
      className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full border border-ink/10 bg-white p-[3px] text-base leading-none text-soft shadow-[0_8px_24px] shadow-ink/15 transition-colors duration-300"
    >
      <span aria-hidden="true" className="flex items-center gap-1.5 pr-2 pl-3.5">
        <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
          <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" className="fill-current" />
          {on ? <path d="M15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.500a7.800 7.800 0 0 1 0 11" /> : <path d="m16 9.500 5 5m0-5-5 5" />}
        </svg>
        Sound
      </span>
      <div className="relative grid grid-cols-2">
        {/* The dark pill slides under the choice that is active. */}
        <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1/2 rounded-full bg-ink transition-[translate,background-color] duration-300 ease-out motion-reduce:transition-none ${on ? '' : 'translate-x-full'}`} />
        {[true, false].map((choice) => (
          <button
            key={String(choice)}
            type="button"
            aria-pressed={on === choice}
            aria-label={choice ? 'Sound on' : 'Sound off'}
            onClick={() => on !== choice && toggleSound()}
            className="relative h-10 w-[50px] cursor-pointer rounded-full transition-colors duration-300 hover:text-ink aria-pressed:text-white"
          >
            {choice ? 'On' : 'Off'}
          </button>
        ))}
      </div>
    </div>
  );
}
