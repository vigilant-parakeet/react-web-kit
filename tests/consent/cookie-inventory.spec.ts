import { describe, expect, it } from 'vitest';

import { ConsentCategories } from '../../src/consent/consent-category.js';
import { type CookieDeclaration, LocalizedTexts } from '../../src/consent/cookie-declaration.js';
import { CookieDeclarations } from '../../src/consent/cookie-declarations.js';
import { CookieInventory } from '../../src/consent/cookie-inventory.js';

const preferences: CookieDeclaration = {
  name: 'theme',
  categoryId: 'preferences',
  party: 'first-party',
  purpose: 'Remembers the colour theme.',
  duration: { unit: 'month', amount: 6 },
};

const analyticsCookies: readonly CookieDeclaration[] = [
  {
    name: '_ga',
    categoryId: 'analytics',
    party: 'first-party',
    provider: 'Google Analytics',
    purpose: { en: 'Used to distinguish users.', es: 'Se usa para distinguir a los usuarios.' },
    duration: { unit: 'year', amount: 2 },
  },
  {
    name: '_ga_ABC123',
    categoryId: 'analytics',
    party: 'first-party',
    provider: 'Google Analytics',
    purpose: { en: 'Used to persist session state.', es: 'Se usa para conservar el estado de la sesión.' },
    duration: { unit: 'year', amount: 2 },
  },
];

describe('CookieInventory', () => {
  it('groups the declared cookies by category, in the order of the categories', () => {
    const cookies = [CookieDeclarations.consent(), ...analyticsCookies];

    const groups = new CookieInventory(ConsentCategories.defaults(), cookies).groups();

    expect(groups.map(group => [group.category.id, group.cookies.map(cookie => cookie.name)])).toEqual([
      ['necessary', ['consent']],
      ['analytics', ['_ga', '_ga_ABC123']],
      ['marketing', []],
    ]);
  });

  it('lists the cookies of one category', () => {
    const inventory = new CookieInventory(ConsentCategories.defaults(), analyticsCookies);

    expect(inventory.cookiesOf('analytics').map(cookie => cookie.name)).toEqual(['_ga', '_ga_ABC123']);
    expect(inventory.cookiesOf('necessary')).toEqual([]);
  });

  it('rejects a cookie declared under a category that is not configured', () => {
    expect(() => new CookieInventory(ConsentCategories.defaults(), [preferences])).toThrow(
      'Cookie "theme" declares an unknown consent category "preferences"'
    );
  });

  it('accepts a cookie under a custom category', () => {
    const categories = [
      ...ConsentCategories.defaults(),
      { id: 'preferences', required: false, signals: ['personalization_storage' as const] },
    ];

    expect(new CookieInventory(categories, [preferences]).cookiesOf('preferences')).toEqual([preferences]);
  });

  it('rejects a cookie declared twice', () => {
    const consent = CookieDeclarations.consent();

    expect(() => new CookieInventory(ConsentCategories.defaults(), [consent, consent])).toThrow(
      'Cookie "consent" is declared more than once'
    );
  });
});

describe('CookieDeclarations', () => {
  it('describes the consent cookie with the configured name and lifetime', () => {
    expect(CookieDeclarations.consent({ name: 'choice', maxAgeDays: 90 })).toMatchObject({
      name: 'choice',
      categoryId: 'necessary',
      party: 'first-party',
      duration: { unit: 'day', amount: 90 },
    });
  });

  it('describes the consent cookie with the default name and lifetime', () => {
    expect(CookieDeclarations.consent()).toMatchObject({ name: 'consent', duration: { unit: 'day', amount: 180 } });
  });
});

describe('LocalizedTexts', () => {
  it('returns a plain text as is', () => {
    expect(LocalizedTexts.resolve('Text', 'es')).toBe('Text');
  });

  it('returns the text of the locale', () => {
    expect(LocalizedTexts.resolve({ en: 'Text', es: 'Texto' }, 'es')).toBe('Texto');
  });

  it('falls back to the first text when the locale has none', () => {
    expect(LocalizedTexts.resolve({ en: 'Text' }, 'es')).toBe('Text');
  });

  it('returns an empty text when there is none', () => {
    expect(LocalizedTexts.resolve({}, 'es')).toBe('');
  });
});
