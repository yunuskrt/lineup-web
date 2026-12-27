import React, { type ReactNode } from 'react';
import { TEXT_LINK } from '@/styles/classes';

type Props = { href: string; children: ReactNode };

const NewTabLink = ({ href, children }: Props) => {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={TEXT_LINK}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
};

export default NewTabLink;
