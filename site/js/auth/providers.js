/**
 * Every way to sign in that was considered, and what is honestly true about each today.
 * SWARTHH works completely without an account, so nothing in the app depends on this file.
 * To add one later, give it `signIn()` and change its status to 'ready'. See docs/ARCHITECTURE.md.
 */
export const PROVIDERS = [
  { id: 'google', name: 'Google', status: 'setup', note: 'Free, but needs a hosted site and your own free project.' },
  { id: 'email', name: 'Verified email', status: 'setup', note: 'Free within daily limits, with the same setup.' },
  { id: 'passkey', name: 'Passkey', status: 'setup', note: 'Free, but needs a small server to check it.' },
  { id: 'phone', name: 'Phone code', status: 'unavailable', note: 'Every SMS costs money, so it is off.' },
];
export const STATUS = { ready: 'Ready', setup: 'Not set up', unavailable: 'Unavailable' };
/** Refuses anything that isn't really connected, so the app can never pretend that somebody signed in. */
export async function signIn(id) {
  const p = PROVIDERS.find((x) => x.id === id);
  if (p?.status !== 'ready' || !p.signIn) throw new Error(`Sign-in is not available: ${id}`);
  return p.signIn();
}
