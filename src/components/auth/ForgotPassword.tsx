import React from 'react';
import NewTabLink from '@/components/shell/NewTabLink';
import { CONTACT_URL } from '@/lib/site';

type Props = {};

// No password reset yet; W33b1 D3 says what happens
const ForgotPassword = ({}: Props) => {
  return (
    <p className="text-14 leading-5 text-fg-muted">
      Forgot your password? It can&apos;t be reset yet.{' '}
      <NewTabLink href={CONTACT_URL}>Contact us</NewTabLink>, and we can delete
      the account so you can start again.
    </p>
  );
};

export default ForgotPassword;
