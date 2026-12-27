'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { UserRoundX } from 'lucide-react';
import StateNotice from '@/components/shell/StateNotice';
import { deleteAccountCopy } from '@/lib/delete-account';
import { PRIMARY_BUTTON_LARGE, SECONDARY_BUTTON_LARGE } from '@/styles/classes';

type Props = { wasGuest: boolean };

const DeletedNotice = ({ wasGuest }: Props) => {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The dialog and its button are gone, so focus lands here
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <StateNotice
      tone="info"
      icon={UserRoundX}
      title={deleteAccountCopy(wasGuest).deletedTitle}
      titleLevel={1}
      titleRef={titleRef}
      message="You can still play. A new game starts a new guest profile."
    >
      <Link href="/play" className={PRIMARY_BUTTON_LARGE}>
        Play
      </Link>
      <Link href="/" className={SECONDARY_BUTTON_LARGE}>
        Home
      </Link>
    </StateNotice>
  );
};

export default DeletedNotice;
