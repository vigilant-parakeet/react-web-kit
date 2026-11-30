import { DataLayer, type DataLayerWindow } from '../google/data-layer.js';
import { type ConsentSignals, type ConsentSignalValue, GoogleConsentMode } from '../google/google-consent-mode.js';
import { GoogleTagManager } from '../google/google-tag-manager.js';
import type { ConsentCategory, ConsentSignal } from './consent-category.js';
import type { ConsentConfiguration } from './consent-configuration.js';
import { ConsentCookie } from './consent-cookie.js';
import type { ConsentRecord, ConsentState } from './consent-state.js';
import { ConsentVersion } from './consent-version.js';

export type ConsentListener = (state: ConsentState) => void;

interface GoogleIntegration {
  readonly consentMode: GoogleConsentMode;
  readonly tagManager: GoogleTagManager;
}

export class ConsentManager {
  private static readonly consentModeV2Signals: readonly ConsentSignal[] = [
    'ad_storage',
    'ad_user_data',
    'ad_personalization',
    'analytics_storage',
  ];

  readonly version: string;
  private readonly listeners = new Set<ConsentListener>();
  private state: ConsentState;
  private cookie?: ConsentCookie;
  private google?: GoogleIntegration;

  constructor(private readonly configuration: ConsentConfiguration) {
    this.version = ConsentVersion.of(configuration.categories, configuration.revision);
    this.state = { status: 'unknown', granted: this.requiredIds() };
    this.getState = this.getState.bind(this);
    this.subscribe = this.subscribe.bind(this);
    this.acceptAll = this.acceptAll.bind(this);
    this.rejectAll = this.rejectAll.bind(this);
    this.save = this.save.bind(this);
  }

  get categories(): readonly ConsentCategory[] {
    return this.configuration.categories;
  }

  start(document: Document): void {
    if (this.cookie !== undefined) {
      return;
    }
    this.cookie = new ConsentCookie(document, this.configuration.cookie);
    this.google = this.createGoogleIntegration(document);
    const record = this.cookie.read();
    if (record === undefined || record.version !== this.version) {
      this.setState({ status: 'required', granted: this.requiredIds() });
      return;
    }
    this.setState({ status: 'decided', granted: this.knownIds(record.granted) });
    this.applyToGoogle();
  }

  getState(): ConsentState {
    return this.state;
  }

  isGranted(categoryId: string): boolean {
    return this.state.granted.includes(categoryId);
  }

  subscribe(listener: ConsentListener): () => void {
    this.listeners.add(listener);
    return this.unsubscribe.bind(this, listener);
  }

  acceptAll(): void {
    this.save(this.categories.map(ConsentManager.idOf));
  }

  rejectAll(): void {
    this.save([]);
  }

  save(categoryIds: readonly string[]): void {
    const cookie = this.startedCookie();
    const granted = this.knownIds([...this.requiredIds(), ...categoryIds]);
    const record: ConsentRecord = { version: this.version, granted, updatedAt: new Date().toISOString() };
    cookie.write(record);
    this.setState({ status: 'decided', granted });
    this.applyToGoogle();
  }

  signals(): ConsentSignals {
    const signals: Partial<Record<ConsentSignal, ConsentSignalValue>> = { ...this.deniedSignals() };
    for (const category of this.grantedCategories()) {
      for (const signal of category.signals) {
        signals[signal] = 'granted';
      }
    }
    return signals;
  }

  private applyToGoogle(): void {
    if (this.google === undefined) {
      return;
    }
    const { consentMode, tagManager } = this.google;
    if (tagManager.isLoaded()) {
      consentMode.update(this.signals());
      return;
    }
    if (!this.grantedCategories().some(ConsentManager.isOptional)) {
      return;
    }
    consentMode.setDefault(this.deniedSignals());
    consentMode.update(this.signals());
    tagManager.load();
  }

  private createGoogleIntegration(document: Document): GoogleIntegration | undefined {
    const options = this.configuration.googleTagManager;
    if (options === undefined) {
      return undefined;
    }
    const dataLayer = new DataLayer(document.defaultView as DataLayerWindow);
    return {
      consentMode: new GoogleConsentMode(dataLayer),
      tagManager: new GoogleTagManager(document, dataLayer, options),
    };
  }

  private startedCookie(): ConsentCookie {
    if (this.cookie === undefined) {
      throw new Error('ConsentManager.start() must be called before recording a choice');
    }
    return this.cookie;
  }

  private deniedSignals(): ConsentSignals {
    const signals: Partial<Record<ConsentSignal, 'denied'>> = {};
    for (const signal of this.knownSignals()) {
      signals[signal] = 'denied';
    }
    return signals;
  }

  private knownSignals(): ReadonlySet<ConsentSignal> {
    return new Set([...ConsentManager.consentModeV2Signals, ...this.categories.flatMap(ConsentManager.signalsOf)]);
  }

  private grantedCategories(): readonly ConsentCategory[] {
    return this.categories.filter(this.isGrantedCategory, this);
  }

  private isGrantedCategory(category: ConsentCategory): boolean {
    return this.isGranted(category.id);
  }

  private requiredIds(): readonly string[] {
    return this.categories.filter(ConsentManager.isRequired).map(ConsentManager.idOf);
  }

  private knownIds(categoryIds: readonly string[]): readonly string[] {
    const selected = new Set(categoryIds);
    return this.categories.map(ConsentManager.idOf).filter(selected.has, selected);
  }

  private setState(state: ConsentState): void {
    this.state = state;
    for (const listener of [...this.listeners]) {
      listener(state);
    }
  }

  private unsubscribe(listener: ConsentListener): void {
    this.listeners.delete(listener);
  }

  private static idOf(category: ConsentCategory): string {
    return category.id;
  }

  private static signalsOf(category: ConsentCategory): readonly ConsentSignal[] {
    return category.signals;
  }

  private static isRequired(category: ConsentCategory): boolean {
    return category.required;
  }

  private static isOptional(category: ConsentCategory): boolean {
    return !category.required;
  }
}
