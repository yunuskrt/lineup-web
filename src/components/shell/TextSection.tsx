import React, { type ReactNode } from 'react';
import { BOARD_SECTION, TYPE_CARD_TITLE } from '@/styles/classes';

type Props = { title: string; children: ReactNode };

// The heading sits beside its text from md up
const TextSection = ({ title, children }: Props) => {
  return (
    <section
      className={`${BOARD_SECTION} md:grid md:grid-cols-[13rem_1fr] md:gap-8`}
    >
      <h2 className={TYPE_CARD_TITLE}>{title}</h2>
      <div className="flex max-w-prose flex-col gap-3 text-16 leading-6 text-fg [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
};

export default TextSection;
