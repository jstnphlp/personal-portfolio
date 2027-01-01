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
      className="fixed top-[15px] right-2.5 z-10 cursor-pointer rounded-full bg-white px-3 py-2 underline-offset-[6px] hover:underline desk:top-[31px] desk:right-7"
    >
      Sound {on ? 'on' : 'off'}
    </button>
  );
}
