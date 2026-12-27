import React from 'react';
import Link from 'next/link';
import FooterLinks from '@/components/shell/site-footer/FooterLinks';
import { TAGLINE } from '@/lib/site';
import {
  PRIMARY_BUTTON_LARGE,
  SITE_CONTAINER,
  TYPE_SECTION,
} from '@/styles/classes';

type Props = {
  variant: 'statement' | 'inline';
};

const SiteFooter = ({ variant }: Props) => {
  if (variant === 'statement') {
    return (
      <footer className="border-t-2 border-line bg-block-butter text-on-accent">
        <div
          className={`${SITE_CONTAINER} flex flex-col items-start gap-4 py-16 sm:flex-row sm:items-center sm:justify-between sm:gap-8`}
        >
          <div className="flex flex-col gap-3">
            <p className={TYPE_SECTION}>Eleven names. Fifteen seconds.</p>
            <FooterLinks />
          </div>
          <Link href="/play" className={`shrink-0 ${PRIMARY_BUTTON_LARGE}`}>
            Play
          </Link>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-rule">
      <div
        className={`${SITE_CONTAINER} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5`}
      >
        <p className="text-12 text-fg-muted">Lineup — {TAGLINE}</p>
        <FooterLinks />
      </div>
    </footer>
  );
};

export default SiteFooter;
