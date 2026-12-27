import React from 'react';
import SiteNav from '@/components/shell/SiteNav';
import WakeNotice from '@/components/shell/WakeNotice';

type Props = LayoutProps<'/'>;

const SiteLayout = ({ children }: Props) => {
  return (
    <>
      <SiteNav />
      <WakeNotice />
      {children}
    </>
  );
};

export default SiteLayout;
