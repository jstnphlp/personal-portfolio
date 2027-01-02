'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type Props = { as?: 'div' | 'header' | 'section'; id?: string; className?: string; 'aria-label'?: string; 'data-tint'?: string; children: ReactNode };

/** When this comes into view, everything inside with the `rise` class appears one after another. */
export function Reveal({ as = 'div', children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.shown = '';
      watch.disconnect();
    }, { threshold: 0.2 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const Tag = as as 'div';
  return <Tag ref={ref} data-reveal="" {...rest}>{children}</Tag>;
}
