import { ClassNames } from '../class-names.js';
import type { ConsentLocale } from '../consent-messages.js';
import { type LegalMessages, type LegalMessagesOverrides, LegalTranslations } from './legal-messages.js';

export type LegalDocument = 'cookiePolicy' | 'legalNotice' | 'privacyPolicy' | 'termsOfUse';

export type LegalLinkHrefs = Readonly<Partial<Record<LegalDocument, string>>>;

export interface LegalLinksProps {
  readonly locale: ConsentLocale;
  readonly hrefs: LegalLinkHrefs;
  readonly messages?: LegalMessagesOverrides;
  readonly className?: string;
}

interface LegalLink {
  readonly document: LegalDocument;
  readonly href: string;
  readonly label: string;
}

class LegalLinkList {
  static readonly order: readonly LegalDocument[] = ['legalNotice', 'termsOfUse', 'privacyPolicy', 'cookiePolicy'];

  static of(hrefs: LegalLinkHrefs, messages: LegalMessages): readonly LegalLink[] {
    const links: LegalLink[] = [];
    for (const document of LegalLinkList.order) {
      const href = hrefs[document];
      if (href !== undefined) {
        links.push({ document, href, label: messages[document] });
      }
    }
    return links;
  }
}

export function LegalLinks({ locale, hrefs, messages, className }: LegalLinksProps) {
  const texts = LegalTranslations.for(locale, messages);
  return (
    <nav className={ClassNames.join('wk-legal-links', className)} aria-label={texts.legalLinks}>
      <ul className="wk-legal-links__list">
        {LegalLinkList.of(hrefs, texts).map(link => (
          <li key={link.document} className="wk-legal-links__item">
            <a className="wk-legal-links__link" href={link.href}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
