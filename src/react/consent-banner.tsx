'use client';

import { useId } from 'react';

import { ClassNames } from './class-names.js';
import { useConsent } from './consent-context.js';
import { ConsentPolicyLinks } from './consent-policy-links.js';

export interface ConsentBannerProps {
  readonly className?: string;
}

export function ConsentBanner({ className }: ConsentBannerProps) {
  const consent = useConsent();
  const { state, messages, preferencesOpen, acceptAll, rejectAll, openPreferences } = consent;
  const titleId = useId();
  const descriptionId = useId();

  if (state.status !== 'required') {
    return null;
  }

  return (
    <section
      className={ClassNames.join('wk-consent-banner', className)}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      inert={preferencesOpen}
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
