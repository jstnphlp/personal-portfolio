import { Fire } from '@/components/fire/fire';
import { Links } from '@/components/links';
import { Projects } from '@/components/projects';
import { about, contact, menu, name, story, tagline } from '@/lib/content';

export default function Home() {
  return (
    <>
      <header className="relative h-[max(640px,100svh)] overflow-hidden">
        <Fire scene="hero" className="absolute inset-x-0 top-[170px] bottom-0 desk:-top-[260px]" />
        <h1 className="absolute top-6 left-5 desk:top-10 desk:left-10">{name}</h1>
        <div className="absolute inset-x-5 top-[54px] desk:inset-x-auto desk:top-auto desk:bottom-[30px] desk:left-10">
          <p className="mb-3.5 text-soft desk:mb-[22px] desk:max-w-[215px]">{tagline}</p>
          <nav aria-label="Main">
            <Links links={menu} className="gap-x-6 desk:gap-x-[34px]" />
          </nav>
        </div>
      </header>
      <main>
        <section aria-label="Introduction" className="px-5 pt-[100px] pb-[90px] desk:px-10 desk:pt-[180px] desk:pb-[170px]">
          <p className="display max-w-[19em] text-pretty">{story}</p>
        </section>
        <Projects />
        <section id="about" aria-label="About" className="grid gap-x-10 gap-y-12 px-5 py-[90px] desk:grid-cols-[400px_1fr] desk:px-10 desk:pt-[170px] desk:pb-[150px]">
          <div className="max-w-[330px]">
            <h2>{about.school}</h2>
            <p className="text-soft">{about.words}</p>
          </div>
          <dl className="grid max-w-[520px] grid-cols-[7em_1fr] content-start gap-x-5 gap-y-2.5">
            {about.tools.map(({ label, value }) => (
              <div key={label} className="contents">
                <dt>{label}</dt>
                <dd className="text-soft">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <footer id="contact" className="relative h-[640px] overflow-hidden desk:h-[800px]">
        <Fire scene="footer" className="absolute inset-x-0 top-[130px] bottom-0 desk:top-0" />
        <div className="absolute inset-x-5 top-0 desk:inset-x-10">
          <h2 className="display">Say hello</h2>
          <Links links={contact} className="mt-[18px] gap-x-[26px]" />
        </div>
      </footer>
    </>
  );
}
