'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { lightFire, type Fire as Lit } from './engine';
import type { SceneName } from './scenes';
import type { Tint } from './tints';

type Props = {
  scene: SceneName;
  className?: string;
  /** When this changes, the dots shrink away and the flame prints again in the new colour. With null, it stays out. */
  tint?: Tint | null;
};

/** A live fire printed in dots. Browsers that cannot draw it show a picture instead. */
export function Fire({ scene, className = '', tint = 'blue' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const fire = useRef<Lit | null>(null);
  const printed = useRef(tint);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const showPicture = () => {
      fire.current = null;
      el.dataset.picture = '';
    };
    fire.current = lightFire(el, scene, printed.current, showPicture);
    if (!fire.current) showPicture();
    return () => fire.current?.stop();
  }, [scene]);

  useEffect(() => {
    if (printed.current === tint) return;
    printed.current = tint;
    fire.current?.reprint(tint);
  }, [tint]);

  const pictures = { '--desk': `url(/fire/${scene}-desktop.webp)`, '--phone': `url(/fire/${scene}-phone.webp)` } as CSSProperties;
  return <div ref={host} aria-hidden="true" data-scene={scene} data-out={tint === null || undefined} className={`fire ${className}`} style={pictures} />;
}
