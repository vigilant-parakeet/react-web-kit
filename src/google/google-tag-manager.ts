import type { GoogleTagManagerOptions } from '../consent/consent-configuration.js';
import { DataLayer } from './data-layer.js';

export class GoogleTagManager {
  private static readonly scriptOrigin = 'https://www.googletagmanager.com/gtm.js';
  private static readonly containerAttribute = 'data-gtm-container';

  constructor(
    private readonly document: Document,
    private readonly dataLayer: DataLayer,
    private readonly options: GoogleTagManagerOptions
  ) {}

  isLoaded(): boolean {
    return (
      this.document.querySelector(`script[${GoogleTagManager.containerAttribute}="${this.options.containerId}"]`) !==
      null
    );
  }

  load(): void {
    if (this.isLoaded()) {
      return;
    }
    this.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    this.document.head.appendChild(this.createScript());
  }

  scriptUrl(): string {
    const parameters = new URLSearchParams({ id: this.options.containerId });
    if (this.options.auth !== undefined && this.options.preview !== undefined) {
      parameters.set('gtm_auth', this.options.auth);
      parameters.set('gtm_preview', this.options.preview);
      parameters.set('gtm_cookies_win', 'x');
    }
    return `${GoogleTagManager.scriptOrigin}?${parameters.toString()}`;
  }

  private createScript(): HTMLScriptElement {
    const script = this.document.createElement('script');
    script.async = true;
    script.src = this.scriptUrl();
    script.setAttribute(GoogleTagManager.containerAttribute, this.options.containerId);
    if (this.options.nonce !== undefined) {
      script.nonce = this.options.nonce;
    }
    return script;
  }
}
