// A normal slow answer is over by then
export const SLOW_AFTER_MS = 4_000;

const listeners = new Set<() => void>();
let slowCount = 0;

function change(by: 1 | -1) {
  slowCount += by;
  for (const listener of [...listeners]) listener();
}

// Counts work as slow until it settles, however it settles
export async function trackSlow<T>(work: Promise<T>): Promise<T> {
  let isCounted = false;
  const timer = setTimeout(() => {
    isCounted = true;
    change(1);
  }, SLOW_AFTER_MS);

  try {
    return await work;
  } finally {
    clearTimeout(timer);
    if (isCounted) change(-1);
  }
}

export function isSlow(): boolean {
  return slowCount > 0;
}

export function subscribeSlow(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
