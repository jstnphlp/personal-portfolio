'use client';

import { useEffect, useRef, useState } from 'react';
import { projects, type Project } from '@/lib/content';
import { turn } from '@/lib/turn';
import { Fire } from './fire/fire';
import { createSwoosh, type Swoosh } from './fire/swoosh';
import { Reveal } from './reveal';

export function Projects() {
  // The name lights up at once. The rest changes while the flames cover the screen.
  const [picked, setPicked] = useState(projects[0]);
  const [open, setOpen] = useState(projects[0]);
  const swoosh = useRef<Swoosh | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Waits until the page has settled, so it does not slow the first view.
    const timer = window.setTimeout(() => {
      swoosh.current = createSwoosh();
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      swoosh.current?.stop();
      swoosh.current = null;
    };
  }, []);

  function pick(project: Project) {
    if (project === picked) return;
    setPicked(project);
    if (swoosh.current) swoosh.current.play(project.tint, () => setOpen(project));
    else setOpen(project);
  }

  // On phones the order is names, flame, details. On larger screens the flame stands to the right of both.
  return (
    <Reveal as="section" id="work" data-tint={open.tint} aria-label="Work" className="grid gap-x-10 gap-y-6 px-5 desk:grid-cols-[400px_1fr] desk:grid-rows-[1fr_auto_auto_1fr] desk:px-10">
      <ul className="flex flex-col items-start desk:row-start-2 desk:mb-5 desk:gap-1.5">
        {projects.map((project, i) => (
          <li key={project.name} className="rise" style={turn(i)}>
            <button
              type="button"
              aria-pressed={project === picked}
              onClick={() => pick(project)}
              className="line display cursor-pointer rounded-sm py-[5px] whitespace-nowrap text-faint hover:text-soft aria-pressed:text-ink desk:py-1"
            >
              {project.name}
            </button>
          </li>
        ))}
      </ul>
      <Fire scene="projects" tint={open.tint} className="-mx-5 h-[540px] desk:col-start-2 desk:row-span-4 desk:row-start-1 desk:mx-0 desk:h-[clamp(600px,100svh,800px)]" />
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
