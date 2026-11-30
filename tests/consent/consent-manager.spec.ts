import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConsentCategories } from '../../src/consent/consent-category.js';
import type { ConsentConfiguration } from '../../src/consent/consent-configuration.js';
import { ConsentCookie } from '../../src/consent/consent-cookie.js';
import { ConsentManager } from '../../src/consent/consent-manager.js';
import { BrowserState } from '../support/browser-state.js';

describe('ConsentManager', () => {
  const configuration: ConsentConfiguration = {
    categories: ConsentCategories.defaults(),
    googleTagManager: { containerId: 'GTM-TEST' },
  };
  const allDenied = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  };

  afterEach(BrowserState.reset);

  function started(config: ConsentConfiguration = configuration): ConsentManager {
    const manager = new ConsentManager(config);
    manager.start(document);
    return manager;
  }

  it('is unknown until started', () => {
    expect(new ConsentManager(configuration).getState()).toEqual({ status: 'unknown', granted: ['necessary'] });
  });

  it('requires a choice when nothing is stored', () => {
    expect(started().getState()).toEqual({ status: 'required', granted: ['necessary'] });
  });

  it('does not load any Google tag before a choice is made', () => {
    started();

    expect(BrowserState.gtmScripts()).toHaveLength(0);
    expect(BrowserState.dataLayer()).toHaveLength(0);
  });

  it('refuses to record a choice before being started', () => {
    expect(() => new ConsentManager(configuration).acceptAll()).toThrow();
  });

  it('grants every category on acceptAll and stores the choice', () => {
    const manager = started();

    manager.acceptAll();

    expect(manager.getState()).toEqual({ status: 'decided', granted: ['necessary', 'analytics', 'marketing'] });
    expect(new ConsentCookie(document).read()).toEqual(
      expect.objectContaining({ version: manager.version, granted: ['necessary', 'analytics', 'marketing'] })
    );
  });

  it('grants only the required categories on rejectAll', () => {
    const manager = started();

    manager.rejectAll();

    expect(manager.getState()).toEqual({ status: 'decided', granted: ['necessary'] });
    expect(manager.isGranted('analytics')).toBe(false);
  });

  it('saves a selection, always keeping required categories and ignoring unknown ones', () => {
    const manager = started();

    manager.save(['analytics', 'unknown']);

    expect(manager.getState().granted).toEqual(['necessary', 'analytics']);
  });

  it('restores a stored choice made for the same categories', () => {
    started().save(['marketing']);

    expect(started().getState()).toEqual({ status: 'decided', granted: ['necessary', 'marketing'] });
  });

  it('asks again when the categories change', () => {
    started().acceptAll();

    const changed = started({
      ...configuration,
      categories: [...ConsentCategories.defaults(), { id: 'preferences', required: false, signals: [] }],
    });

    expect(changed.getState().status).toBe('required');
  });

  it('asks again when the revision changes', () => {
    started().acceptAll();

    expect(started({ ...configuration, revision: '2' }).getState().status).toBe('required');
  });

  it('sends the default and the granted update, then loads the container, on accept', () => {
    started().acceptAll();

    expect(BrowserState.consentCommands()).toEqual([
      ['consent', 'default', allDenied],
      [
        'consent',
        'update',
        { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' },
      ],
    ]);
    expect(BrowserState.gtmScripts()).toHaveLength(1);
  });

  it('sends only the signals of the granted categories', () => {
    started().save(['analytics']);

    expect(BrowserState.consentCommands()[1]).toEqual([
      'consent',
      'update',
      { ...allDenied, analytics_storage: 'granted' },
    ]);
  });

  it('neither loads the container nor sends any signal on reject', () => {
    started().rejectAll();

    expect(BrowserState.gtmScripts()).toHaveLength(0);
    expect(BrowserState.dataLayer()).toHaveLength(0);
  });

  it('loads the container for a stored grant on the next page view', () => {
    started().acceptAll();
    BrowserState.newPageView();

    started();

    expect(BrowserState.gtmScripts()).toHaveLength(1);
  });

  it('sends a consent update without loading the container again when the choice changes', () => {
    const manager = started();
    manager.acceptAll();

    manager.rejectAll();
    manager.save(['analytics']);

    expect(BrowserState.gtmScripts()).toHaveLength(1);
    expect(BrowserState.consentCommands()).toEqual([
      ['consent', 'default', allDenied],
      expect.arrayContaining(['update']),
      ['consent', 'update', allDenied],
      ['consent', 'update', { ...allDenied, analytics_storage: 'granted' }],
    ]);
  });

  it('never touches Google when no container is configured', () => {
    started({ categories: ConsentCategories.defaults() }).acceptAll();

    expect(BrowserState.gtmScripts()).toHaveLength(0);
    expect(BrowserState.dataLayer()).toHaveLength(0);
  });

  it('is idempotent when started twice', () => {
    const manager = started();
    manager.acceptAll();

    manager.start(document);

    expect(BrowserState.consentCommands()).toHaveLength(2);
  });

  it('notifies subscribers until they unsubscribe', () => {
    const manager = started();
    const listener = vi.fn();
    const unsubscribe = manager.subscribe(listener);

    manager.acceptAll();
    unsubscribe();
    manager.rejectAll();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ status: 'decided', granted: ['necessary', 'analytics', 'marketing'] });
  });
});
