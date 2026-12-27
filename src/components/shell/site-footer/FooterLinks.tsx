import React from 'react';
import Link from 'next/link';
import { TEXT_LINK } from '@/styles/classes';

type Props = {};

const FooterLinks = ({}: Props) => {
  return (
    <nav aria-label="About Lineup">
      <ul className="flex gap-6 text-14 leading-6">
        <li>
          <Link href="/privacy" className={`inline-block ${TEXT_LINK}`}>
            Privacy
          </Link>
        </li>
        <li>
          <Link href="/credits" className={`inline-block ${TEXT_LINK}`}>
            Credits
          </Link>
        </li>
      </ul>
    </nav>
  );
};

export default FooterLinks;
