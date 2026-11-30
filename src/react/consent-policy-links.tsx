'use client';

import type { ConsentContextValue } from './consent-context.js';

export interface ConsentPolicyLinksProps {
  readonly consent: ConsentContextValue;
  readonly className: string;
}

export function ConsentPolicyLinks({ consent, className }: ConsentPolicyLinksProps) {
  const { messages, privacyPolicyUrl, cookiePolicyUrl } = consent;
  return (
    <>
      {privacyPolicyUrl !== undefined && (
        <>
          {' '}
          <a className={className} href={privacyPolicyUrl}>
            {messages.privacyPolicyLink}
          </a>
        </>
      )}
      {cookiePolicyUrl !== undefined && (
        <>
          {' '}
          <a className={className} href={cookiePolicyUrl}>
            {messages.policyLink}
          </a>
        </>
      )}
    </>
  );
}
