import { Fragment } from 'react';
import { Fire } from '@/components/fire/fire';
import { Links } from '@/components/links';
import { Projects } from '@/components/projects';
import { Reveal } from '@/components/reveal';
import { Typewriter } from '@/components/typewriter';
import { about, contact, menu, name, story, tagline } from '@/lib/content';
import { turn } from '@/lib/turn';

export default function Home() {
  return (
    <>
      <Reveal as="header" className="relative h-[max(640px,100svh)]">
        {/* The fire runs on below the header, where its dots fade out. */}
        <Fire scene="hero" className="absolute inset-x-0 top-[170px] -bottom-[80px] desk:-top-[260px] desk:-bottom-[160px]" />
        <h1 style={turn(0)} className="rise absolute top-6 left-5 desk:top-10 desk:left-10">{name}</h1>
        <div className="absolute inset-x-5 top-[54px] desk:inset-x-auto desk:top-auto desk:bottom-[30px] desk:left-10">
          <p style={turn(1)} className="rise mb-3.5 text-soft desk:mb-[22px] desk:max-w-[215px]">{tagline}</p>
          <nav aria-label="Main">
            <Links links={menu} after={2} className="gap-x-6 desk:gap-x-[34px]" />
          </nav>
        </div>
      </Reveal>
      <main>
        <section aria-label="Introduction" className="px-5 pt-[100px] pb-[90px] desk:px-10 desk:pt-[180px] desk:pb-[170px]">
          <Typewriter text={story} className="display max-w-[19em] text-pretty" />
        </section>
        <Projects />
        <Reveal as="section" id="about" aria-label="About" className="grid gap-x-10 gap-y-12 px-5 py-[90px] desk:grid-cols-[400px_1fr] desk:px-10 desk:pt-[170px] desk:pb-[150px]">
          <div className="max-w-[330px]">
            <h2 className="rise" style={turn(0)}>{about.school}</h2>
            <p className="rise text-soft" style={turn(1)}>{about.words}</p>
          </div>
          <dl className="display">
            <dt className="rise" style={turn(2)}>{about.tools.label}</dt>
            <dd className="text-soft">
              {about.tools.names.map((tool, i, all) => (
                <Fragment key={tool}>
                  <span className="rise inline-block" style={turn(3 + i)}>{tool}{i < all.length - 1 && ','}</span>{' '}
                </Fragment>
              ))}
            </dd>
          </dl>
        </Reveal>
      </main>
      <footer id="contact" className="relative h-[max(560px,100svh)] overflow-hidden">
        <Fire scene="footer" className="absolute inset-x-0 top-[150px] bottom-0 desk:top-0" />
        <Reveal className="absolute inset-x-5 top-6 desk:inset-x-10 desk:top-10">
          <h2 className="rise display" style={turn(0)}>Say hello</h2>
          <Links links={contact} after={1} className="mt-[18px] gap-x-[26px]" />
        </Reveal>
      </footer>
    </>
  );
}
