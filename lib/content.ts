// All the words on the site live here.
// Text in [square brackets] is a placeholder: replace it before the site goes live.

import type { Tint } from '@/components/fire/tints';

/** The site's public address. Link previews load their picture from here, so change it when the address changes. */
export const address = 'https://justinphilipmartinez.vercel.app';

export const name = 'Justin Philip Martinez';
export const tagline = 'Looking for my first software engineering role';

export const story =
  'I spent about ten months starting two businesses. Neither took off the way I hoped, and both taught me a lot. Now I am starting from scratch as a software engineer.';

/**
 * A screenshot (.webp) or silent recording (.mp4), 8 wide by 5 high. Phones crop it to 4 by 5.
 * `focus` is the part of a screenshot they keep, as in CSS object-position. It must be two percentages.
 * `phone` is a recording already cropped for them.
 */
export type Picture = { src: string; label: string; alt: string; focus?: string; phone?: string };

/** A project with pictures shows them in place of the flame. */
export type Project = { name: string; tint: Tint; summary: string; about: string; detail?: string; pictures?: Picture[]; note?: string };

export const projects: Project[] = [
  {
    name: 'beyond.ink',
    tint: 'teal',
    summary: 'A printing shop I started with a friend',
    about: 'It was meant to be our way into tech, so we offered web development and custom systems next to the printing. It taught me that business is about knowing your numbers, because then you can play around with them.',
  },
  {
    name: 'Prometheus',
    tint: 'red',
    summary: 'A software business',
    about: 'For one client, we built a furniture system around their exact workflow. It taught me a lot about development work, and about building with AI agents.',
  },
  {
    name: 'Beacon',
    tint: 'blue',
    summary: 'Onboarding for other web apps',
    about: 'Built to help our clients onboard new users. You write a guide once, and it appears inside the connected app without redeploying it. A step can wait until the user has really done the task.',
    detail: 'Next.js, TypeScript, Supabase',
    note: 'The plant shop is made up for the demo.',
    pictures: [
      { src: '/beacon/make.mp4', phone: '/beacon/make-phone.mp4', label: 'Editor', alt: 'A recording of the Beacon dashboard. Someone writes a new guide while the live preview updates, saves it as a draft and publishes it.' },
      { src: '/beacon/demo.mp4', phone: '/beacon/demo-phone.mp4', label: 'In an app', alt: 'A recording of a Beacon guide inside a demo plant shop. It welcomes a new user, points at each button in turn, and finishes once the first plant is saved.' },
    ],
  },
];

export const about = {
  school: 'Mapúa University, Computer Science',
  /** UOx is Mapúa's Ubiquitous Online Experience: https://mapua.edu.ph/uox/. Change the year when it changes. */
  year: '3rd year UOx student, fully online',
  words:
    'Why software? Working with clients showed me how easy it has become to build things. But building is not enough. It has to fit the way people really work, and the numbers behind it have to make sense. That is the kind of engineer I want to become.',
};

/** Without an `href`, the label shows as plain text, so the site never has a link that goes nowhere. */
export type SiteLink = { label: string; href?: string };

/** To update the résumé, replace this file in public. Use the copy without a phone number, because anyone can read it. */
const resume = '/Justin-Philip-Martinez-Resume.pdf';

export const menu: SiteLink[] = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
  { label: 'Résumé', href: resume },
];

export const contact: SiteLink[] = [
  { label: 'justinphilipmartinez@gmail.com', href: 'mailto:justinphilipmartinez@gmail.com' },
  { label: 'GitHub', href: 'https://github.com/jstnphlp' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/justin-philip-martinez/' },
  { label: 'Résumé PDF', href: resume },
];
