import type { ReactNode } from 'react';

import { ClassNames } from '../class-names.js';
import type { ConsentLocale } from '../consent-messages.js';
import { LegalFormats } from './legal-formats.js';
import { type LegalMessagesOverrides, LegalTranslations } from './legal-messages.js';

export interface LegalPageProps {
  readonly locale: ConsentLocale;
  readonly title: string;
  readonly lastUpdated: string;
  readonly placeholder?: boolean;
  readonly messages?: LegalMessagesOverrides;
  readonly className?: string;
  readonly children?: ReactNode;
}

export function LegalPage({
  locale,
  title,
  lastUpdated,
  placeholder = true,
  messages,
  className,
  children,
}: LegalPageProps) {
  const texts = LegalTranslations.for(locale, messages);
  const formats = new LegalFormats(locale, texts);
  return (
    <article className={ClassNames.join('wk-legal-page', className)}>
      <header className="wk-legal-page__header">
        <h1 className="wk-legal-page__title">{title}</h1>
        <p className="wk-legal-page__updated">
          {texts.lastUpdated} <time dateTime={lastUpdated}>{formats.date(lastUpdated)}</time>
        </p>
      </header>
      {placeholder && (
        <p role="note" className="wk-legal-page__notice">
          {texts.placeholderNotice}
        </p>
      )}
      <div className="wk-legal-page__content">{children}</div>
    </article>
  );
}
