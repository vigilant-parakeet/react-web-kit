import { ConsentCategories } from './consent-category.js';
import type { ConsentCookieOptions } from './consent-configuration.js';
import { ConsentCookie } from './consent-cookie.js';
import type { CookieDeclaration } from './cookie-declaration.js';

export class CookieDeclarations {
  static consent(options: ConsentCookieOptions = {}): CookieDeclaration {
    return {
      name: options.name ?? ConsentCookie.defaultName,
      categoryId: ConsentCategories.necessary.id,
      party: 'first-party',
      purpose: {
        en: 'Stores the cookie consent choice so it is not asked again on every page.',
        es: 'Guarda la elección de consentimiento de cookies para no volver a preguntarla en cada página.',
      },
      duration: { unit: 'day', amount: options.maxAgeDays ?? ConsentCookie.defaultMaxAgeDays },
    };
  }
}
