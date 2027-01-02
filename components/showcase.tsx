'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Picture } from '@/lib/content';
import { burnUp } from '@/lib/sound';
import { createBurner, LENGTH, type Burner } from './fire/burn';
import type { Tint } from './fire/tints';

type Props = {
  /** Every picture this can show. They wait in the page so that a burn never has to load one. */
  pictures: Picture[];
  /** The one to show now, or null for none. When it changes, fire burns the old one away and the new one sharpens out of dots behind it. */
  picture: Picture | null;
  tint: Tint;
  onNext: () => void;
};

export function Showcase({ pictures, picture, tint, onNext }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const burner = useRef<Burner | null>(null);
  const last = useRef(picture);
  const [shown, setShown] = useState(picture);

  useEffect(() => {
    if (canvas.current && frame.current) burner.current = createBurner(canvas.current, frame.current);
    return () => burner.current?.stop();
  }, []);

  useEffect(() => {
    const host = frame.current;
    if (!host || last.current === picture) return;
    const find = (wanted: Picture | null) => (wanted ? host.querySelector<HTMLImageElement | HTMLVideoElement>(`[data-src="${wanted.src}"]`) : null);
    const before = find(last.current);
    const after = find(picture);
    let current = true;
    if (before instanceof HTMLVideoElement) before.pause();

    const finish = () => {
      if (!current) return;
      last.current = picture;
      setShown(picture);
      // Recordings play by themselves, unless the visitor asked for less movement. Then the controls show.
      if (after instanceof HTMLVideoElement && !after.controls) after.play().catch(() => {});
      // From here the canvas keeps printing the picture. With nothing to show, it leaves.
      if (!picture) delete host.dataset.printed;
    };
    const start = () => {
      if (!current) return;
      if (!burner.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
      burner.current.burn(before, after, tint, finish);
      burnUp(LENGTH / 1000);
      last.current = picture;
      host.dataset.printed = '';
    };
    const ready = async () => {
      if (after instanceof HTMLImageElement) await after.decode();
      if (!(after instanceof HTMLVideoElement)) return;
      after.controls = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (after.readyState < 2) {
        after.preload = 'auto';
        // Some phones only load a recording once it plays.
        after.play().catch(() => {});
        await new Promise((resolve, reject) => {
          after.addEventListener('loadeddata', resolve, { once: true });
          window.setTimeout(reject, 2500);
        });
        after.pause();
      }
      after.currentTime = 0;
    };
    ready().then(start, finish);
    return () => {
      current = false;
    };
  }, [picture, tint]);

  return (
    <div ref={frame} className="showcase">
      {pictures.map((each) => {
        const on = each === shown || undefined;
        return each.src.endsWith('.mp4') ? (
          <video key={each.src} data-src={each.src} aria-label={each.alt} muted loop playsInline preload="metadata" data-on={on}>
            {/* 899px is just under the desk breakpoint in globals.css. */}
            {each.phone && <source src={each.phone} media="(max-width: 899px)" type="video/mp4" />}
            <source src={each.src} type="video/mp4" />
          </video>
        ) : (
          <Image key={each.src} data-src={each.src} src={each.src} alt={each.alt} width={2000} height={1250} unoptimized data-on={on} style={{ objectPosition: each.focus }} />
        );
      })}
      <canvas ref={canvas} aria-hidden="true" />
      {picture && !picture.src.endsWith('.mp4') && <button type="button" aria-label="Next picture" onClick={onNext} className="absolute inset-0 cursor-pointer" />}
    </div>
  );
}
