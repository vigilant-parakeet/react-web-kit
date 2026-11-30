import { type ConsentCategoryMessages, type ConsentLocale, ConsentTranslations } from '../consent-messages.js';

export interface LegalMessages {
  readonly lastUpdated: string;
  readonly placeholderNotice: string;
  readonly legalLinks: string;
  readonly legalNotice: string;
  readonly termsOfUse: string;
  readonly privacyPolicy: string;
  readonly cookiePolicy: string;
  readonly cookieName: string;
  readonly cookieProvider: string;
  readonly cookiePurpose: string;
  readonly cookieDuration: string;
  readonly cookieType: string;
  readonly firstParty: string;
  readonly thirdParty: string;
  readonly thisSite: string;
  readonly session: string;
  readonly categories: Readonly<Record<string, ConsentCategoryMessages>>;
}

export type LegalMessagesOverrides = Partial<Omit<LegalMessages, 'categories'>> & {
  readonly categories?: Readonly<Record<string, Partial<ConsentCategoryMessages>>>;
};

export class LegalTranslations {
  private static readonly catalog: Readonly<Record<ConsentLocale, Omit<LegalMessages, 'categories'>>> = {
    en: {
      lastUpdated: 'Last updated:',
      placeholderNotice: "Placeholder text: replace it with the product's own legal text before publishing.",
      legalLinks: 'Legal',
      legalNotice: 'Legal notice',
      termsOfUse: 'Terms of use',
      privacyPolicy: 'Privacy policy',
      cookiePolicy: 'Cookie policy',
      cookieName: 'Cookie',
      cookieProvider: 'Provider',
      cookiePurpose: 'Purpose',
      cookieDuration: 'Duration',
      cookieType: 'Type',
      firstParty: 'First-party',
      thirdParty: 'Third-party',
      thisSite: 'This site',
      session: 'Session',
    },
    es: {
      lastUpdated: 'Última actualización:',
      placeholderNotice: 'Texto provisional: sustitúyelo por el texto legal propio del producto antes de publicarlo.',
      legalLinks: 'Legal',
      legalNotice: 'Aviso legal',
      termsOfUse: 'Condiciones de uso',
      privacyPolicy: 'Política de privacidad',
      cookiePolicy: 'Política de cookies',
      cookieName: 'Cookie',
      cookieProvider: 'Proveedor',
      cookiePurpose: 'Finalidad',
      cookieDuration: 'Duración',
      cookieType: 'Tipo',
      firstParty: 'Propia',
      thirdParty: 'De terceros',
      thisSite: 'Este sitio',
      session: 'Sesión',
    },
  };

  static for(locale: ConsentLocale, overrides: LegalMessagesOverrides = {}): LegalMessages {
    const { categories } = ConsentTranslations.for(locale, { categories: overrides.categories });
    return { ...LegalTranslations.catalog[locale], ...overrides, categories };
  }
}
