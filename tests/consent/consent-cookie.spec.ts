import { afterEach, describe, expect, it } from 'vitest';

import { ConsentCookie } from '../../src/consent/consent-cookie.js';
import type { ConsentRecord } from '../../src/consent/consent-state.js';
import { BrowserState } from '../support/browser-state.js';

describe('ConsentCookie', () => {
  const record: ConsentRecord = {
    version: 'abcdef01',
    granted: ['necessary', 'analytics'],
    updatedAt: '2026-09-30T10:00:00.000Z',
  };

  afterEach(BrowserState.reset);

  it('reads back the record it writes', () => {
    const cookie = new ConsentCookie(document);

    cookie.write(record);

    expect(cookie.read()).toEqual(record);
  });

  it('returns undefined when no cookie is stored', () => {
    expect(new ConsentCookie(document).read()).toBeUndefined();
  });

  it('returns undefined for a malformed value', () => {
    document.cookie = 'consent=not-json; Path=/';

    expect(new ConsentCookie(document).read()).toBeUndefined();
  });

  it('returns undefined for a value with an unexpected shape', () => {
    document.cookie = `consent=${encodeURIComponent(JSON.stringify({ version: 1, granted: 'all' }))}; Path=/`;

    expect(new ConsentCookie(document).read()).toBeUndefined();
  });

  it('uses the configured cookie name', () => {
    new ConsentCookie(document, { name: 'privacy' }).write(record);

    expect(new ConsentCookie(document).read()).toBeUndefined();
    expect(new ConsentCookie(document, { name: 'privacy' }).read()).toEqual(record);
  });

  it('is host-only when no domain is configured', () => {
    expect(new ConsentCookie(document).serialize(record)).not.toContain('Domain=');
  });

  it('shares the cookie with every subdomain of the configured domain', () => {
    const cookie = new ConsentCookie(document, { domain: 'example.com' });

    expect(cookie.serialize(record)).toContain('; Domain=example.com');
    cookie.write(record);
    expect(cookie.read()).toEqual(record);
  });

  it('keeps the configured domain on a page served from that exact host', () => {
    expect(new ConsentCookie(document, { domain: 'www.example.com' }).serialize(record)).toContain(
      '; Domain=www.example.com'
    );
  });

  it('keeps a configured domain written with a leading dot', () => {
    expect(new ConsentCookie(document, { domain: '.example.com' }).serialize(record)).toContain(
      '; Domain=.example.com'
    );
  });

  it('is host-only on a page served outside the configured domain, so the choice is still kept', () => {
    const cookie = new ConsentCookie(document, { domain: 'example.org' });

    expect(cookie.serialize(record)).not.toContain('Domain=');
    cookie.write(record);
    expect(cookie.read()).toEqual(record);
  });

  it('is host-only when the host only ends with the configured domain as text', () => {
    expect(new ConsentCookie(document, { domain: 'ample.com' }).serialize(record)).not.toContain('Domain=');
  });

  it('serializes the default path, lifetime, same-site policy and secure flag', () => {
    const serialized = new ConsentCookie(document).serialize(record);

    expect(serialized).toContain('; Path=/');
    expect(serialized).toContain(`; Max-Age=${180 * 86400}`);
    expect(serialized).toContain('; SameSite=Lax');
    expect(serialized).toContain('; Secure');
  });

  it('serializes the configured lifetime, same-site policy and secure flag', () => {
    const serialized = new ConsentCookie(document, { maxAgeDays: 30, sameSite: 'Strict', secure: false }).serialize(
      record
    );

    expect(serialized).toContain(`; Max-Age=${30 * 86400}`);
    expect(serialized).toContain('; SameSite=Strict');
    expect(serialized).not.toContain('Secure');
  });
});
