# Justin Philip Martinez, portfolio

One page, in blue and white, with a live fire printed as dots. Built with Next.js, TypeScript, Tailwind CSS and WebGL.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Run `npm run lint` and `npm run build` to check changes.

## Where things are

- `lib/content.ts` holds every word and link on the page. Text in [square brackets] is still to be filled in.
- `components/fire/scenes.ts` sets the shape, size and dots of the three fires.
- `components/fire/engine.ts` and `shaders.ts` run the fire on the graphics card.
- `components/showcase.tsx` shows a project's pictures from `public/beacon`, and `components/fire/burn.ts` prints them in blue and burns one away into the next. Projects without `pictures` in `lib/content.ts` get the flame.
- `components/fire/tints.ts` holds the dot colours for each project. The matching text colours are in `app/globals.css`.
- `lib/sound.ts` plays the fire, typewriter, click and burning sounds in `public/sound`. Sound starts off. The switch is at the bottom of the screen.
- `public/fire` holds still pictures of the fires, for browsers that cannot draw them live.

Nothing moves for visitors who have asked their device to reduce motion.
