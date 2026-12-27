type WithUrl = { url: string };

// `/play/duel?room=K7QM2X` lets anyone join, so only the path stays
export function withoutParams<T extends WithUrl>(event: T): T {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: `${origin}${pathname}` };
}
