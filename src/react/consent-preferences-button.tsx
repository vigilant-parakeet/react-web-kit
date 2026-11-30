'use client';

import type { ReactNode } from 'react';

import { ClassNames } from './class-names.js';
import { useConsent } from './consent-context.js';

export interface ConsentPreferencesButtonProps {
  readonly className?: string;
  readonly children?: ReactNode;
}

export function ConsentPreferencesButton({ className, children }: ConsentPreferencesButtonProps) {
  const { messages, openPreferences } = useConsent();
  return (
    <button
      type="button"
      className={ClassNames.join('wk-consent-link', className)}
      aria-haspopup="dialog"
      onClick={openPreferences}
    >
      {children ?? messages.openPreferences}
    </button>
  );
}
