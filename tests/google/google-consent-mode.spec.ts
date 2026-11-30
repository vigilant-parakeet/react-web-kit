import { afterEach, describe, expect, it } from 'vitest';

import { DataLayer } from '../../src/google/data-layer.js';
import { GoogleConsentMode } from '../../src/google/google-consent-mode.js';
import { BrowserState } from '../support/browser-state.js';

describe('GoogleConsentMode', () => {
  afterEach(BrowserState.reset);

  it('pushes gtag consent commands as arguments objects', () => {
    const consentMode = new GoogleConsentMode(new DataLayer(window));

    consentMode.setDefault({ analytics_storage: 'denied' });
    consentMode.update({ analytics_storage: 'granted' });

    expect(BrowserState.consentCommands()).toEqual([
      ['consent', 'default', { analytics_storage: 'denied' }],
      ['consent', 'update', { analytics_storage: 'granted' }],
    ]);
  });

  it('keeps entries already queued in the data layer', () => {
    (window as Window & { dataLayer?: unknown[] }).dataLayer = [{ event: 'queued' }];

    new GoogleConsentMode(new DataLayer(window)).update({ ad_storage: 'granted' });

    expect(BrowserState.dataLayer()[0]).toEqual({ event: 'queued' });
    expect(BrowserState.dataLayer()).toHaveLength(2);
  });
});
