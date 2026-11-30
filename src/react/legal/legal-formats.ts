import type { CookieDuration } from '../../consent/cookie-declaration.js';
import type { ConsentLocale } from '../consent-messages.js';
import type { LegalMessages } from './legal-messages.js';

export class LegalFormats {
  constructor(
    private readonly locale: ConsentLocale,
    private readonly messages: LegalMessages
  ) {}

  date(isoDate: string): string {
    return new Intl.DateTimeFormat(this.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(isoDate));
  }

  duration(duration: CookieDuration): string {
    if (duration.unit === 'session') {
      return this.messages.session;
    }
    return new Intl.NumberFormat(this.locale, { style: 'unit', unit: duration.unit, unitDisplay: 'long' }).format(
      duration.amount
    );
  }
}
