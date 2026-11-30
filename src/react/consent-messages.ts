export type ConsentLocale = 'en' | 'es';

export interface ConsentCategoryMessages {
  readonly title: string;
  readonly description: string;
}

export interface ConsentMessages {
  readonly bannerTitle: string;
  readonly bannerDescription: string;
  readonly policyLink: string;
  readonly privacyPolicyLink: string;
  readonly acceptAll: string;
  readonly rejectAll: string;
  readonly customize: string;
  readonly preferencesTitle: string;
  readonly preferencesDescription: string;
  readonly savePreferences: string;
  readonly close: string;
  readonly alwaysActive: string;
  readonly openPreferences: string;
  readonly categories: Readonly<Record<string, ConsentCategoryMessages>>;
}

export type ConsentMessagesOverrides = Partial<Omit<ConsentMessages, 'categories'>> & {
  readonly categories?: Readonly<Record<string, Partial<ConsentCategoryMessages>>>;
};

export class ConsentTranslations {
  private static readonly catalog: Readonly<Record<ConsentLocale, ConsentMessages>> = {
    en: {
      bannerTitle: 'Your privacy choices',
      bannerDescription:
        'We use cookies that are necessary for this site to work. With your consent, we also use analytics and marketing cookies. You can accept all, reject all or choose by category, and change your choice at any time.',
      policyLink: 'Cookie policy',
      privacyPolicyLink: 'Privacy policy',
      acceptAll: 'Accept all',
      rejectAll: 'Reject all',
      customize: 'Customize',
      preferencesTitle: 'Cookie preferences',
      preferencesDescription: 'Choose which categories of cookies and tags this site may use.',
      savePreferences: 'Save choices',
      close: 'Close',
      alwaysActive: 'Always active',
      openPreferences: 'Cookie preferences',
      categories: {
        necessary: {
          title: 'Necessary',
          description: 'Required for the site to work, such as keeping you signed in and remembering this choice.',
        },
        analytics: {
          title: 'Analytics',
          description: 'Help us understand how the site is used so we can improve it.',
        },
        marketing: {
          title: 'Marketing',
          description: 'Used to measure advertising and show you relevant ads.',
        },
      },
    },
    es: {
      bannerTitle: 'Tus opciones de privacidad',
      bannerDescription:
        'Usamos cookies necesarias para que este sitio funcione. Con tu consentimiento, también usamos cookies de analítica y de marketing. Puedes aceptarlas todas, rechazarlas todas o elegir por categoría, y cambiar tu elección en cualquier momento.',
      policyLink: 'Política de cookies',
      privacyPolicyLink: 'Política de privacidad',
      acceptAll: 'Aceptar todas',
      rejectAll: 'Rechazar todas',
      customize: 'Personalizar',
      preferencesTitle: 'Preferencias de cookies',
      preferencesDescription: 'Elige qué categorías de cookies y etiquetas puede usar este sitio.',
      savePreferences: 'Guardar selección',
      close: 'Cerrar',
      alwaysActive: 'Siempre activas',
      openPreferences: 'Preferencias de cookies',
      categories: {
        necessary: {
          title: 'Necesarias',
          description: 'Imprescindibles para que el sitio funcione, como mantener tu sesión y recordar esta elección.',
        },
        analytics: {
          title: 'Analítica',
          description: 'Nos ayudan a entender cómo se usa el sitio para mejorarlo.',
        },
        marketing: {
          title: 'Marketing',
          description: 'Sirven para medir la publicidad y mostrarte anuncios relevantes.',
        },
      },
    },
  };

  static for(locale: ConsentLocale, overrides: ConsentMessagesOverrides = {}): ConsentMessages {
    const base = ConsentTranslations.catalog[locale];
    const categories: Record<string, ConsentCategoryMessages> = { ...base.categories };
    for (const [id, category] of Object.entries(overrides.categories ?? {})) {
      categories[id] = { ...ConsentTranslations.fallbackCategory(id, base), ...category };
    }
    return { ...base, ...overrides, categories };
  }

  static category(messages: Pick<ConsentMessages, 'categories'>, id: string): ConsentCategoryMessages {
    return messages.categories[id] ?? { title: id, description: '' };
  }

  private static fallbackCategory(id: string, base: Pick<ConsentMessages, 'categories'>): ConsentCategoryMessages {
    return ConsentTranslations.category(base, id);
  }
}
