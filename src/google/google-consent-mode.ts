import type { ConsentSignal } from '../consent/consent-category.js';
import { DataLayer } from './data-layer.js';

export type ConsentSignalValue = 'denied' | 'granted';

export type ConsentSignals = Readonly<Partial<Record<ConsentSignal, ConsentSignalValue>>>;

export class GoogleConsentMode {
  constructor(private readonly dataLayer: DataLayer) {}

  setDefault(signals: ConsentSignals): void {
    this.gtag('consent', 'default', signals);
  }

  update(signals: ConsentSignals): void {
    this.gtag('consent', 'update', signals);
  }

  private gtag(command: 'consent', action: 'default' | 'update', signals: ConsentSignals): void {
    this.dataLayer.push(arguments);
  }
}
