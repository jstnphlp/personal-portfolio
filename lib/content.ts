// All the words on the site live here.
// Text in [square brackets] is a placeholder: replace it before the site goes live.

export const name = 'Justin Philip Martinez';
export const tagline = 'Looking for my first software engineering role';

export const story =
  'I spent about eight months starting two businesses. Neither took off the way I hoped, and both taught me a lot. Now I am starting from scratch as a software engineer.';

export type Project = { name: string; summary: string; about: string; detail?: string };

export const projects: Project[] = [
  {
    name: 'beyond.ink',
    summary: 'A printing shop I started with a friend',
    about: 'It was meant to be our way into tech, so we offered web development and custom systems next to the printing. It taught me that business is about knowing your numbers, because then you can play around with them.',
  },
  {
    name: 'Prometheus',
    summary: 'A software business',
    about: 'For one client, we built a furniture system around their exact workflow. It taught me a lot about development work, and about building with AI agents.',
  },
  {
    name: 'This portfolio',
    summary: 'The site you are looking at, built with Claude Code',
    about: 'The fire is a small simulation, printed again as dots on every frame.',
    detail: 'Next.js, TypeScript, Tailwind CSS, WebGL',
  },
];

export const about = {
  school: 'Mapúa University, Computer Science',
  words:
    'Why software? Working with clients showed me how easy it has become to build things. But building is not enough. It has to fit the way people really work, and the numbers behind it have to make sense. That is the kind of engineer I want to become.',
  tools: [
    { label: 'This site', value: 'Next.js, TypeScript, Tailwind CSS, WebGL' },
    { label: 'Before', value: '[Tools you used at beyond.ink and Prometheus]' },
    { label: 'Learning', value: '[What you are studying now]' },
  ],
};

/** Without an `href`, the label shows as plain text, so the site never has a link that goes nowhere. */
export type SiteLink = { label: string; href?: string };

// Put the résumé at public/resume.pdf, then add href: '/resume.pdf' to both résumé lines.
export const menu: SiteLink[] = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
  { label: '[Résumé]' },
];

export const contact: SiteLink[] = [
  { label: 'justinphilipmartinez@gmail.com', href: 'mailto:justinphilipmartinez@gmail.com' },
  { label: 'GitHub', href: 'https://github.com/jstnphlp' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/justin-philip-martinez/' },
  { label: '[Résumé PDF]' },
];
