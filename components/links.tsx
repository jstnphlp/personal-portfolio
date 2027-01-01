import type { SiteLink } from '@/lib/content';

export function Links({ links, className = '' }: { links: SiteLink[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap ${className}`}>
      {links.map(({ label, href }) => (
        <li key={label}>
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
