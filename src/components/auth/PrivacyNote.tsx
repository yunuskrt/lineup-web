import React from 'react';
import NewTabLink from '@/components/shell/NewTabLink';

type Props = {};

// A new tab, so a half-filled form isn't lost
const PrivacyNote = ({}: Props) => {
  return (
    <p className="text-14 leading-5 text-fg-muted">
      What we store, and for how long:{' '}
      <NewTabLink href="/privacy">Privacy</NewTabLink>
    </p>
  );
};

export default PrivacyNote;
