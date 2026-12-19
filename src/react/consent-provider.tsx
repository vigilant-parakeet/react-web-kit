'use client';

import { type ReactNode, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import type { ConsentConfiguration } from '../consent/consent-configuration.js';
import { ConsentManager } from '../consent/consent-manager.js';
import { ConsentBannerScript } from './consent-banner-script.js';
import { ConsentContext, type ConsentContextValue } from './consent-context.js';
import { type ConsentLocale, type ConsentMessagesOverrides, ConsentTranslations } from './consent-messages.js';
import { useServerHtml } from './use-server-html.js';

export interface ConsentProviderProps {
  readonly configuration: ConsentConfiguration;
  readonly locale: ConsentLocale;
  readonly messages?: ConsentMessagesOverrides;
  /** @deprecated Use `cookiePolicyUrl`. */
  readonly policyUrl?: string;
  readonly privacyPolicyUrl?: string;
  readonly cookiePolicyUrl?: string;
  readonly children?: ReactNode;
}

export function ConsentProvider({
  configuration,
  locale,
  messages,
  policyUrl,
  privacyPolicyUrl,
  cookiePolicyUrl = policyUrl,
  children,
}: ConsentProviderProps) {
  const [manager] = useState(() => new ConsentManager(configuration));
  const state = useSyncExternalStore(manager.subscribe, manager.getState, manager.getState);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const serverHtml = useServerHtml();

  useEffect(() => {
    manager.start(document);
  }, [manager]);

  const openPreferences = useCallback(() => setPreferencesOpen(true), []);
  const closePreferences = useCallback(() => setPreferencesOpen(false), []);
  const isGranted = useCallback((categoryId: string) => state.granted.includes(categoryId), [state]);

  const value = useMemo<ConsentContextValue>(
    () => ({
      state,
      categories: manager.categories,
      messages: ConsentTranslations.for(locale, messages),
      policyUrl: cookiePolicyUrl,
      privacyPolicyUrl,
      cookiePolicyUrl,
      preferencesOpen,
      isGranted,
      acceptAll: manager.acceptAll,
      rejectAll: manager.rejectAll,
      save: manager.save,
      openPreferences,
      closePreferences,
    }),
    [
      state,
      manager,
      locale,
      messages,
      privacyPolicyUrl,
      cookiePolicyUrl,
      preferencesOpen,
      isGranted,
      openPreferences,
      closePreferences,
    ]
  );

  return (
    <ConsentContext.Provider value={value}>
      {serverHtml && (
        <script dangerouslySetInnerHTML={{ __html: ConsentBannerScript.source(configuration, manager.version) }} />
      )}
      {children}
    </ConsentContext.Provider>
  );
}
