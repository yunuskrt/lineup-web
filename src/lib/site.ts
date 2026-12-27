// Where people reach the maker; no email on the site
export const CONTACT_URL = 'https://github.com/yunuskrt';

export const TAGLINE = 'Know the XI. Guess the Squad.';

// Vercel gives the host alone; previews name the live site too
export function siteUrl(host: string | undefined): URL {
  return new URL(host ? `https://${host}` : 'http://localhost:3000');
}

// The test site must not turn up in a search
export function isHiddenFromSearch(environment: string | undefined): boolean {
  return environment === 'staging';
}
