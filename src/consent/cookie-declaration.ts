export type CookieParty = 'first-party' | 'third-party';

export type CookieDurationUnit = 'day' | 'month' | 'year';

export type CookieDuration =
  { readonly unit: 'session' } | { readonly unit: CookieDurationUnit; readonly amount: number };

export type LocalizedText = string | Readonly<Record<string, string>>;

export interface CookieDeclaration {
  readonly name: string;
  readonly categoryId: string;
  readonly party: CookieParty;
  readonly provider?: string;
  readonly purpose: LocalizedText;
  readonly duration: CookieDuration;
}

export class LocalizedTexts {
  static resolve(text: LocalizedText, locale: string): string {
    if (typeof text === 'string') {
      return text;
    }
    return text[locale] ?? Object.values(text)[0] ?? '';
  }
}
