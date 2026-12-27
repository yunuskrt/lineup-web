import React from 'react';
import type { Metadata } from 'next';
import NewTabLink from '@/components/shell/NewTabLink';
import TextPage from '@/components/shell/TextPage';
import TextSection from '@/components/shell/TextSection';
import { CONTACT_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What Lineup stores about you, for how long, and who sees it.',
};

type Props = {};

// Every line describes the code; change both together
const PrivacyPage = ({}: Props) => {
  return (
    <TextPage
      title="Privacy"
      intro="What Lineup stores about you, for how long, and who sees it. Last changed on 27 December 2026."
    >
      <TextSection title="Who we are">
        <p>
          Lineup is a personal project, not a company. For anything about your
          data, <NewTabLink href={CONTACT_URL}>contact us on GitHub</NewTabLink>
          .
        </p>
      </TextSection>
      <TextSection title="What we store">
        <ul>
          <li>
            <strong>With an account:</strong> your email, your name in the game
            and your password. The password is stored only as a hash, so we
            can&apos;t read it. We don&apos;t send emails.
          </li>
          <li>
            <strong>As a guest:</strong> a made-up name, with no email and no
            password. If you create an account later, your games move to it.
          </li>
          <li>
            <strong>Your games:</strong> the matches, your guesses, times and
            results. Practice runs aren&apos;t saved. People you duel see your
            name, and keep it in their history until you delete your account.
          </li>
          <li>
            <strong>Each sign-in, guests too:</strong> your IP address, browser
            and system.
          </li>
        </ul>
        <p>
          To stop password guessing and spam, the server also remembers IP
          addresses, and the email tried at sign-in, for up to an hour. That is
          never saved to the database.
        </p>
      </TextSection>
      <TextSection title="For how long">
        <ul>
          <li>
            <strong>An account and its games:</strong> until you delete it.
          </li>
          <li>
            <strong>A sign-in:</strong> 30 days, counted again as you keep
            playing. Expired ones are deleted when the server starts, then every
            24 hours.
          </li>
          <li>
            <strong>A guest who never played:</strong> deleted in the same way,
            once the sign-in is gone.
          </li>
          <li>
            <strong>A guest who played:</strong> until you delete it. Once the
            sign-in is gone, only we can. Contact us with the guest name.
          </li>
        </ul>
      </TextSection>
      <TextSection title="Deleting it">
        <p>
          The last section of your profile deletes your account or guest profile
          at once. Your duels stay in the other players&apos; history, without
          your name or what you typed.
        </p>
        <p>
          Traces can remain for up to 6 hours in the database&apos;s restore
          history, and 7 days in the server&apos;s log.
        </p>
      </TextSection>
      <TextSection title="On your device">
        <ul>
          <li>
            <strong>One cookie,</strong> to keep you signed in. There are no
            advertising or tracking cookies.
          </li>
          <li>
            <strong>Your sound setting,</strong> and a mark for an unfinished
            run, which goes when you close the tab.
          </li>
        </ul>
      </TextSection>
      <TextSection title="Errors and visits">
        <p>
          When something breaks, we get a report: the kind of error, the place
          in our code and the page. It never holds names, emails or guesses.
        </p>
        <p>
          We also count visits: the time, the page, the site you came from, your
          rough location (country, region and city), browser, system and type of
          device. This uses no cookies. The code that tells one visitor from
          another is made from the request, and dropped after 24 hours.
        </p>
      </TextSection>
      <TextSection title="Who else sees it">
        <p>
          Lineup runs on these services. Like any host, each one sees the IP
          address of the requests it answers.
        </p>
        <ul>
          <li>
            <strong>Vercel</strong> shows the website, worldwide, and counts the
            visits. Its log keeps each request for 1 hour, with the page and the
            browser. Its firewall page shows us the IP addresses of the past
            day.
          </li>
          <li>
            <strong>Render</strong> runs the game server, in Frankfurt. Its log
            keeps what was asked for, when and the result for 7 days, without
            names, emails, guesses or IP addresses.
          </li>
          <li>
            <strong>Neon</strong> holds the database and the pictures, in
            Frankfurt.
          </li>
          <li>
            <strong>Sentry</strong> receives the error reports, in the EU. It is
            told not to store the IP address.
          </li>
        </ul>
        <p>Nothing is sold, and there are no ads.</p>
      </TextSection>
      <TextSection title="Children">
        <p>Lineup isn&apos;t made for children under 13.</p>
      </TextSection>
    </TextPage>
  );
};

export default PrivacyPage;
