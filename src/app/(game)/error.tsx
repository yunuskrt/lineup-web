'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import ErrorView from '@/components/shell/ErrorView';

const DUEL_HINT =
  'Reload now: your place in the duel is held for a few seconds.';

type Props = { error: Error };

// The game layout has the frame and the main element
const GameError = ({ error }: Props) => {
  const isDuel = usePathname() === '/play/duel';

  return <ErrorView error={error} hint={isDuel ? DUEL_HINT : undefined} />;
};

export default GameError;
