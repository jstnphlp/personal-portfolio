'use client';

import { useState } from 'react';
import { projects, type Picture, type Project } from '@/lib/content';
import { click } from '@/lib/sound';
import { turn } from '@/lib/turn';
import { Fire } from './fire/fire';
import { Reveal } from './reveal';
import { Showcase } from './showcase';

const allPictures = projects.flatMap((project) => project.pictures ?? []);

export function Projects() {
  const [open, setOpen] = useState(projects[0]);
  const [picture, setPicture] = useState(projects[0].pictures?.[0] ?? null);

  function pick(project: Project) {
    if (project === open) return;
    click();
    setOpen(project);
    setPicture(project.pictures?.[0] ?? null);
  }
  function show(wanted: Picture) {
    if (wanted === picture) return;
    click();
    setPicture(wanted);
  }
  function next() {
    const all = open.pictures;
    if (all && picture) show(all[(all.indexOf(picture) + 1) % all.length]);
  }

  // On phones the order is names, flame, details. On larger screens the flame stands to the right of both.
  return (
    <Reveal as="section" id="work" data-tint={open.tint} aria-label="Work" className="grid gap-x-10 gap-y-6 px-5 desk:grid-cols-[400px_1fr] desk:grid-rows-[1fr_auto_auto_1fr] desk:px-10">
      <ul className="flex flex-col items-start desk:row-start-2 desk:mb-5 desk:gap-1.5">
        {projects.map((project, i) => (
          <li key={project.name} className="rise" style={turn(i)}>
            <button
              type="button"
              aria-pressed={project === open}
              onClick={() => pick(project)}
              className="line display cursor-pointer rounded-sm py-[5px] whitespace-nowrap text-faint hover:text-soft aria-pressed:text-ink desk:py-1"
            >
              {project.name}
            </button>
          </li>
        ))}
      </ul>
      <div className="relative -mx-5 flex h-[540px] flex-col items-center justify-center px-5 [--stage:540px] desk:col-start-2 desk:row-span-4 desk:row-start-1 desk:mx-0 desk:h-(--stage) desk:px-0 desk:[--stage:clamp(600px,100svh,800px)]">
        <Fire scene="projects" tint={open.pictures ? null : open.tint} className="absolute inset-0" />
        {allPictures.length > 0 && <Showcase pictures={allPictures} picture={picture} tint={open.tint} onNext={next} />}
        {/* Always takes the same space, so a burning picture never jumps. On larger screens it also keeps the labels above the sound switch. */}
        <div className="flex h-[100px] flex-col desk:h-[120px] items-center pt-3">
          {open.pictures && (
            <ul className="flex flex-wrap justify-center gap-x-4 desk:gap-x-6">
              {open.pictures.map((each, i) => (
                <li key={each.src} className="rise" style={turn(4 + i)}>
                  <button type="button" aria-pressed={each === picture} onClick={() => show(each)} className="line cursor-pointer rounded-sm py-1.5 text-soft aria-pressed:text-ink">{each.label}</button>
                </li>
              ))}
            </ul>
          )}
          {open.note && <p className="rise text-center text-sm text-soft" style={turn(7)}>{open.note}</p>}
        </div>
      </div>
      <div aria-live="polite" className="min-h-[215px] max-w-[330px] desk:col-start-1 desk:row-start-3">
        <div key={open.name}>
          <h2 className="rise" style={turn(2)}>{open.summary}</h2>
          <p className="rise text-soft" style={turn(3)}>{open.about}</p>
          {open.detail && <p className="rise text-soft" style={turn(4)}>{open.detail}</p>}
        </div>
      </div>
    </Reveal>
  );
}
