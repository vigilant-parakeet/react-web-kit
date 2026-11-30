import { afterEach, describe, expect, it } from 'vitest';

import { DataLayer } from '../../src/google/data-layer.js';
import { GoogleTagManager } from '../../src/google/google-tag-manager.js';
import { BrowserState } from '../support/browser-state.js';

describe('GoogleTagManager', () => {
  afterEach(BrowserState.reset);

  function tagManager(options: { auth?: string; preview?: string; nonce?: string } = {}): GoogleTagManager {
    return new GoogleTagManager(document, new DataLayer(window), { containerId: 'GTM-TEST', ...options });
  }

  it('builds the container URL', () => {
    expect(tagManager().scriptUrl()).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST');
  });

  it('builds the container URL of a GTM environment', () => {
    expect(tagManager({ auth: 'secret', preview: 'env-3' }).scriptUrl()).toBe(
      'https://www.googletagmanager.com/gtm.js?id=GTM-TEST&gtm_auth=secret&gtm_preview=env-3&gtm_cookies_win=x'
    );
  });

  it('pushes the gtm.js start event and injects one async script', () => {
    const manager = tagManager({ nonce: 'abc' });

    manager.load();

    const scripts = BrowserState.gtmScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0].async).toBe(true);
    expect(scripts[0].nonce).toBe('abc');
    expect(BrowserState.dataLayer()).toEqual([expect.objectContaining({ event: 'gtm.js' })]);
    expect(manager.isLoaded()).toBe(true);
  });

  it('injects the container only once', () => {
    tagManager().load();
    tagManager().load();

    expect(BrowserState.gtmScripts()).toHaveLength(1);
    expect(BrowserState.dataLayer()).toHaveLength(1);
  });
});
