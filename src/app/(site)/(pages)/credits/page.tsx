import React from 'react';
import type { Metadata } from 'next';
import NewTabLink from '@/components/shell/NewTabLink';
import TextPage from '@/components/shell/TextPage';
import TextSection from '@/components/shell/TextSection';
import { CONTACT_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Credits',
  description: 'Who made Lineup, what with, and who owns the pictures.',
};

type Props = {};

const CreditsPage = ({}: Props) => {
  return (
    <TextPage
      title="Credits"
      intro="Who made Lineup, what with, and who owns the pictures."
    >
      <TextSection title="Who made it">
        <p>
          Lineup is a personal project by{' '}
          <NewTabLink href={CONTACT_URL}>yunuskrt on GitHub</NewTabLink>.
        </p>
      </TextSection>
      <TextSection title="Crests, logos and photos">
        <p>
          Club crests, competition logos and player photos belong to their
          owners. Lineup isn&apos;t connected to any club, league or player.
        </p>
        <p>
          Is something yours?{' '}
          <NewTabLink href={CONTACT_URL}>Contact us</NewTabLink> and we take it
          down.
        </p>
      </TextSection>
      <TextSection title="Made with">
        <ul>
          <li>
            <NewTabLink href="https://github.com/rsms/inter">Inter</NewTabLink>{' '}
            and{' '}
            <NewTabLink href="https://github.com/Omnibus-Type/Archivo">
              Archivo
            </NewTabLink>
            , the typefaces (SIL Open Font License)
          </li>
          <li>
            <NewTabLink href="https://lucide.dev">Lucide</NewTabLink>, the icons
            (ISC License)
          </li>
          <li>
            <NewTabLink href="https://www.neobrutalism.dev">
              neobrutalism.dev
            </NewTabLink>{' '}
            and <NewTabLink href="https://base-ui.com">Base UI</NewTabLink>,
            parts of the interface (MIT License)
          </li>
        </ul>
      </TextSection>
    </TextPage>
  );
};

export default CreditsPage;
