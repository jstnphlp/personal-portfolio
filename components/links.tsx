import type { SiteLink } from '@/lib/content';
import { turn } from '@/lib/turn';

export function Links({ links, after, className = '' }: { links: SiteLink[]; after: number; className?: string }) {
  return (
    <ul className={`flex flex-wrap ${className}`}>
      {links.map(({ label, href }, i) => (
        <li key={label} className="rise" style={turn(after + i)}>
          {href ? (
            <a href={href} className="inline-block rounded-sm py-[11px] underline-offset-[6px] hover:underline">{label}</a>
          ) : (
            <span className="inline-block py-[11px]">{label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
