import type { ConsentCategory } from '../../consent/consent-category.js';
import { type CookieDeclaration, LocalizedTexts } from '../../consent/cookie-declaration.js';
import { CookieInventory, type CookieInventoryGroup } from '../../consent/cookie-inventory.js';
import { ClassNames } from '../class-names.js';
import { type ConsentLocale, ConsentTranslations } from '../consent-messages.js';
import { LegalFormats } from './legal-formats.js';
import { type LegalMessages, type LegalMessagesOverrides, LegalTranslations } from './legal-messages.js';

export interface CookieInventoryTableProps {
  readonly locale: ConsentLocale;
  readonly categories: readonly ConsentCategory[];
  readonly cookies: readonly CookieDeclaration[];
  readonly messages?: LegalMessagesOverrides;
  readonly className?: string;
}

export function CookieInventoryTable({ locale, categories, cookies, messages, className }: CookieInventoryTableProps) {
  const texts = LegalTranslations.for(locale, messages);
  const groups = new CookieInventory(categories, cookies).groups().filter(CookieInventoryTables.hasCookies);
  return (
    <div className={ClassNames.join('wk-cookie-inventory', className)}>
      {groups.map(group => (
        <CookieCategoryTable key={group.category.id} group={group} locale={locale} texts={texts} />
      ))}
    </div>
  );
}

class CookieInventoryTables {
  static hasCookies(group: CookieInventoryGroup): boolean {
    return group.cookies.length > 0;
  }
}

interface CookieCategoryTableProps {
  readonly group: CookieInventoryGroup;
  readonly locale: ConsentLocale;
  readonly texts: LegalMessages;
}

function CookieCategoryTable({ group, locale, texts }: CookieCategoryTableProps) {
  const category = ConsentTranslations.category(texts, group.category.id);
  const formats = new LegalFormats(locale, texts);
  return (
    <table className="wk-cookie-inventory__table">
      <caption className="wk-cookie-inventory__caption">
        <span className="wk-cookie-inventory__title">{category.title}</span>
        {category.description !== '' && (
          <>
            {' '}
            <span className="wk-cookie-inventory__description">{category.description}</span>
          </>
        )}
      </caption>
      <thead>
        <tr>
          <th scope="col">{texts.cookieName}</th>
          <th scope="col">{texts.cookieProvider}</th>
          <th scope="col">{texts.cookiePurpose}</th>
          <th scope="col">{texts.cookieDuration}</th>
          <th scope="col">{texts.cookieType}</th>
        </tr>
      </thead>
      <tbody>
        {group.cookies.map(cookie => (
          <tr key={cookie.name}>
            <th scope="row">
              <code>{cookie.name}</code>
            </th>
            <td>{cookie.provider ?? texts.thisSite}</td>
            <td>{LocalizedTexts.resolve(cookie.purpose, locale)}</td>
            <td>{formats.duration(cookie.duration)}</td>
            <td>{cookie.party === 'first-party' ? texts.firstParty : texts.thirdParty}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
