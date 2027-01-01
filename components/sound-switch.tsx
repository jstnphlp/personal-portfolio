'use client';

import { useSyncExternalStore } from 'react';
import { isSoundOn, onSoundChange, toggleSound } from '@/lib/sound';

export function SoundSwitch() {
  const on = useSyncExternalStore(onSoundChange, isSoundOn, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Sound"
      onClick={toggleSound}
      className="fixed top-[15px] right-2.5 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-white hover:text-soft desk:top-[31px] desk:right-7"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]">
        <path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500Z" className="fill-current" />
        {on ? <path d="M15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.500a7.800 7.800 0 0 1 0 11" /> : <path d="m16 9.500 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
