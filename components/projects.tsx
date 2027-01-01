'use client';

import { useState } from 'react';
import { projects } from '@/lib/content';
import { Fire } from './fire/fire';

export function Projects() {
  const [open, setOpen] = useState(projects[0]);

  // On phones the order is names, flame, details. On larger screens the flame stands to the right of both.
  return (
    <section id="work" aria-label="Work" className="grid gap-x-10 gap-y-6 px-5 desk:grid-cols-[400px_1fr] desk:grid-rows-[1fr_auto_auto_1fr] desk:px-10">
      <ul className="flex flex-col items-start desk:row-start-2 desk:mb-5 desk:gap-1.5">
        {projects.map((project) => (
          <li key={project.name}>
            <button
              type="button"
              aria-pressed={project === open}
              onClick={() => setOpen(project)}
              className="display cursor-pointer rounded-sm py-[5px] whitespace-nowrap text-faint hover:text-soft aria-pressed:text-ink desk:py-1"
            >
              {project.name}
            </button>
          </li>
        ))}
      </ul>
      <Fire scene="projects" printKey={open.name} className="-mx-5 h-[540px] desk:col-start-2 desk:row-span-4 desk:row-start-1 desk:mx-0 desk:h-[clamp(600px,100svh,800px)]" />
      <div aria-live="polite" className="min-h-[215px] max-w-[330px] desk:col-start-1 desk:row-start-3">
        <h2>{open.summary}</h2>
        <p className="text-soft">{open.about}</p>
        {open.detail && <p className="text-soft">{open.detail}</p>}
      </div>
    </section>
  );
}
