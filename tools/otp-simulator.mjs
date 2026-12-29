/**
 * Development only. It stands in for a paid SMS service in tests, and sends nothing.
 * It lives outside site/, so it is never part of what visitors download. A test checks that.
 * The rules match what a real service must do: random codes, a short life, few tries, one use.
 */
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

const LIFE = 5 * 60_000, TRIES = 5, WAIT = 60_000;
const hash = (phone, code) => createHash('sha256').update(`${phone}:${code}`).digest();
export function createOtpSimulator({ now = Date.now } = {}) {
  if (process.env.NODE_ENV === 'production') throw new Error('The OTP simulator is for development only.');
  const open = new Map();
  return {
    /** Returns the code to the test. A real service must never do that. */
    request(phone) {
      if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('Invalid phone number.');
      if (now() - (open.get(phone)?.at ?? -Infinity) < WAIT) throw new Error('Wait a minute before asking again.');
      const code = String(randomInt(1_000_000)).padStart(6, '0');
      open.set(phone, { hash: hash(phone, code), at: now(), tries: 0 });
      return { simulated: true, code };
    },
    verify(phone, code) {
      const o = open.get(phone);
      if (!o || !o.hash || now() - o.at > LIFE || o.tries >= TRIES) return false;
      o.tries++;
      if (!timingSafeEqual(o.hash, hash(phone, String(code)))) return false;
      o.hash = null;
      return true;
    },
  };
}
