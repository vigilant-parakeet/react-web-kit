'use client';

import { createContext, useContext } from 'react';

import type { ConsentCategory } from '../consent/consent-category.js';
import type { ConsentState } from '../consent/consent-state.js';
import type { ConsentMessages } from './consent-messages.js';

export interface ConsentContextValue {
  readonly state: ConsentState;
  readonly categories: readonly ConsentCategory[];
  readonly messages: ConsentMessages;
  readonly policyUrl?: string;
  readonly privacyPolicyUrl?: string;
  readonly cookiePolicyUrl?: string;
  readonly preferencesOpen: boolean;
  readonly isGranted: (categoryId: string) => boolean;
  readonly acceptAll: () => void;
  readonly rejectAll: () => void;
  readonly save: (categoryIds: readonly string[]) => void;
  readonly openPreferences: () => void;
  readonly closePreferences: () => void;
}

export const ConsentContext = createContext<ConsentContextValue | undefined>(undefined);

export function useConsent(): ConsentContextValue {
  const value = useContext(ConsentContext);
  if (value === undefined) {
    throw new Error('useConsent must be used inside a ConsentProvider');
  }
  return value;
}
