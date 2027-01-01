'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Picture } from '@/lib/content';
import { createBurner, type Burner } from './fire/burn';
import type { Tint } from './fire/tints';

type Props = {
  /** Every picture this can show. They wait in the page so that a burn never has to load one. */
  pictures: Picture[];
  /** The one to show now, or null for none. When it changes, fire burns the old one away. */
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
      // The canvas already looks the same, so it can leave once the real picture is on the page.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (current) delete host.dataset.burning;
      }));
    };
    const start = () => {
      if (!current) return;
      if (!burner.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
      burner.current.burn(before, after, tint, finish);
      last.current = picture;
      host.dataset.burning = '';
    };
    const ready = async () => {
      if (after instanceof HTMLImageElement) await after.decode();
      else if (after && after.readyState < 2) {
        after.preload = 'auto';
        await new Promise((resolve) => after.addEventListener('loadeddata', resolve, { once: true }));
      }
    };
    if (after instanceof HTMLVideoElement) {
      after.controls = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (after.readyState) after.currentTime = 0;
    }
    ready().then(start, finish);
    return () => {
      current = false;
    };
  }, [picture, tint]);

  return (
    <div ref={frame} className="showcase">
      {pictures.map((each) => each.video ? (
        <video key={each.src} data-src={each.src} src={each.video} poster={each.src} aria-label={each.alt} muted loop playsInline preload="metadata" data-on={each === shown || undefined} style={{ objectPosition: each.focus }} />
      ) : (
        <Image key={each.src} data-src={each.src} src={each.src} alt={each === shown ? each.alt : ''} width={each.width} height={each.height} unoptimized data-on={each === shown || undefined} style={{ objectPosition: each.focus }} />
      ))}
      <canvas ref={canvas} aria-hidden="true" />
      {picture && !picture.video && <button type="button" aria-label="Next picture" onClick={onNext} className="absolute inset-0 cursor-pointer" />}
    </div>
  );
}
