import React, { type ReactNode } from 'react';
import {
  BOARD,
  BOARD_SECTION,
  SITE_CONTAINER,
  TYPE_TITLE,
} from '@/styles/classes';

type Props = { title: string; intro: ReactNode; children: ReactNode };

// A page to read: a title, then TextSection rows
const TextPage = ({ title, intro, children }: Props) => {
  return (
    <div className={`${SITE_CONTAINER} py-12`}>
      <article className={BOARD}>
        <header className={BOARD_SECTION}>
          <h1 className={TYPE_TITLE}>{title}</h1>
          <p className="max-w-prose text-16 leading-6 text-fg-muted">{intro}</p>
        </header>
        {children}
      </article>
    </div>
  );
};

export default TextPage;
