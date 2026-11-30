'use client';

import { type ChangeEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

import type { ConsentCategory } from '../consent/consent-category.js';
import { ClassNames } from './class-names.js';
import { type ConsentContextValue, useConsent } from './consent-context.js';
import { ConsentTranslations } from './consent-messages.js';
import { ConsentPolicyLinks } from './consent-policy-links.js';
import { FocusTrap } from './focus-trap.js';

export interface ConsentPreferencesProps {
  readonly className?: string;
}

export function ConsentPreferences({ className }: ConsentPreferencesProps) {
  const consent = useConsent();
  if (!consent.preferencesOpen) {
    return null;
  }
  return <ConsentPreferencesDialog consent={consent} className={className} />;
}

interface ConsentPreferencesDialogProps {
  readonly consent: ConsentContextValue;
  readonly className?: string;
}

function ConsentPreferencesDialog({ consent, className }: ConsentPreferencesDialogProps) {
  const { categories, messages, state } = consent;
  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set(state.granted));
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previous = document.activeElement;
    new FocusTrap(dialogRef.current as HTMLDivElement).focusFirst();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
      consent.closePreferences();
      return;
    }
    new FocusTrap(event.currentTarget).contain(event);
  }

  function handleToggle(event: ChangeEvent<HTMLInputElement>): void {
    const next = new Set(selection);
    if (event.target.checked) {
      next.add(event.target.value);
    } else {
      next.delete(event.target.value);
    }
    setSelection(next);
  }

  function handleSave(): void {
    consent.save([...selection]);
    consent.closePreferences();
  }

  function handleAcceptAll(): void {
    consent.acceptAll();
    consent.closePreferences();
  }

  function handleRejectAll(): void {
    consent.rejectAll();
    consent.closePreferences();
  }

  return (
    <div className="wk-consent-overlay">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={ClassNames.join('wk-consent-dialog', className)}
        onKeyDown={handleKeyDown}
      >
        <div className="wk-consent-dialog__header">
          <h2 id={titleId} className="wk-consent-dialog__title">
            {messages.preferencesTitle}
          </h2>
          <button
            type="button"
            className="wk-consent-dialog__close"
            aria-label={messages.close}
            onClick={consent.closePreferences}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <p id={descriptionId} className="wk-consent-dialog__description">
          {messages.preferencesDescription}
        </p>
        {(consent.privacyPolicyUrl !== undefined || consent.cookiePolicyUrl !== undefined) && (
          <p className="wk-consent-dialog__policies">
            <ConsentPolicyLinks consent={consent} className="wk-consent-dialog__policy" />
          </p>
        )}
        <ul className="wk-consent-categories">
          {categories.map(category => (
            <ConsentCategoryOption
              key={category.id}
              category={category}
              consent={consent}
              checked={category.required || selection.has(category.id)}
              onToggle={handleToggle}
            />
          ))}
        </ul>
        <div className="wk-consent-actions">
          <button type="button" className="wk-consent-button" onClick={handleRejectAll}>
            {messages.rejectAll}
          </button>
          <button type="button" className="wk-consent-button" onClick={handleAcceptAll}>
            {messages.acceptAll}
          </button>
          <button type="button" className="wk-consent-button" onClick={handleSave}>
            {messages.savePreferences}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConsentCategoryOptionProps {
  readonly category: ConsentCategory;
  readonly consent: ConsentContextValue;
  readonly checked: boolean;
  readonly onToggle: (event: ChangeEvent<HTMLInputElement>) => void;
}

function ConsentCategoryOption({ category, consent, checked, onToggle }: ConsentCategoryOptionProps) {
  const inputId = useId();
  const descriptionId = useId();
  const text = ConsentTranslations.category(consent.messages, category.id);
  return (
    <li className="wk-consent-category">
      <div className="wk-consent-category__control">
        <input
          id={inputId}
          type="checkbox"
          role="switch"
          className="wk-consent-category__switch"
          value={category.id}
          checked={checked}
          disabled={category.required}
          aria-describedby={descriptionId}
          onChange={onToggle}
        />
        <label htmlFor={inputId} className="wk-consent-category__title">
          {text.title}
        </label>
        {category.required && <span className="wk-consent-category__badge">{consent.messages.alwaysActive}</span>}
      </div>
      <p id={descriptionId} className="wk-consent-category__description">
        {text.description}
      </p>
    </li>
  );
}
