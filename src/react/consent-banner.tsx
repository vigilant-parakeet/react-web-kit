'use client';

import { useId } from 'react';

import { ClassNames } from './class-names.js';
import { useConsent } from './consent-context.js';
import { ConsentPolicyLinks } from './consent-policy-links.js';
import { useServerHtml } from './use-server-html.js';

export interface ConsentBannerProps {
  readonly className?: string;
}

export function ConsentBanner({ className }: ConsentBannerProps) {
  const consent = useConsent();
  const { state, messages, preferencesOpen, acceptAll, rejectAll, openPreferences } = consent;
  const titleId = useId();
  const descriptionId = useId();
  const serverHtml = useServerHtml();

  // Server HTML, where the choice is still `unknown`, holds the banner as a first visit sees it; the provider's
  // inline script hides it before the first paint when a choice is already stored. A client-only render waits
  // for the provider to read the choice.
  if (state.status !== 'required' && !(state.status === 'unknown' && serverHtml)) {
    return null;
  }

  return (
    <section
      className={ClassNames.join('wk-consent-banner', className)}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      inert={preferencesOpen}
      data-consent-status={state.status}
    >
      <h2 id={titleId} className="wk-consent-banner__title">
        {messages.bannerTitle}
      </h2>
      <p id={descriptionId} className="wk-consent-banner__description">
        {messages.bannerDescription}
        <ConsentPolicyLinks consent={consent} className="wk-consent-banner__policy" />
      </p>
      <div className="wk-consent-actions">
        <button type="button" className="wk-consent-button" onClick={openPreferences}>
          {messages.customize}
        </button>
        <button type="button" className="wk-consent-button" onClick={rejectAll}>
          {messages.rejectAll}
        </button>
        <button type="button" className="wk-consent-button" onClick={acceptAll}>
          {messages.acceptAll}
        </button>
      </div>
    </section>
  );
}
