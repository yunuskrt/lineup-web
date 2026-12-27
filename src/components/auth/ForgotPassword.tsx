import React from 'react';
import { CONTACT_URL } from '@/lib/site';
import { TEXT_LINK } from '@/styles/classes';

type Props = {};

// No password reset yet; W33b1 D3 says what happens
const ForgotPassword = ({}: Props) => {
  return (
    <p className="text-14 leading-5 text-fg-muted">
      Forgot your password? It can&apos;t be reset yet.{' '}
      <a
        href={CONTACT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={TEXT_LINK}
      >
        Contact us<span className="sr-only"> (opens in a new tab)</span>
      </a>
      , and we can delete the account so you can start again.
    </p>
  );
};

export default ForgotPassword;
