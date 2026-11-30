import type { ConsentCategory } from './consent-category.js';

export type ConsentCookieSameSite = 'Lax' | 'None' | 'Strict';

export interface ConsentCookieOptions {
  readonly name?: string;
  readonly domain?: string;
  readonly path?: string;
  readonly maxAgeDays?: number;
  readonly sameSite?: ConsentCookieSameSite;
  readonly secure?: boolean;
}

export interface GoogleTagManagerOptions {
  readonly containerId: string;
  readonly auth?: string;
  readonly preview?: string;
  readonly nonce?: string;
}

export interface ConsentConfiguration {
  readonly categories: readonly ConsentCategory[];
  readonly revision?: string;
  readonly cookie?: ConsentCookieOptions;
  readonly googleTagManager?: GoogleTagManagerOptions;
}
