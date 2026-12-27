import { reportError } from '@/lib/observability/reporter';

// Errors that nothing in the app caught
window.addEventListener('error', (event) => {
  reportError('Window', event.error);
});
window.addEventListener('unhandledrejection', (event) => {
  reportError('Window', event.reason);
});
