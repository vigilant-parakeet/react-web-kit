import { act } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsentCategories } from '../../src/consent/consent-category.js';
import type { ConsentConfiguration } from '../../src/consent/consent-configuration.js';
import { ConsentCookie } from '../../src/consent/consent-cookie.js';
import { ConsentManager } from '../../src/consent/consent-manager.js';
import { ConsentBanner, ConsentPreferences, ConsentProvider } from '../../src/react/index.js';
import { BrowserState } from '../support/browser-state.js';

const configuration: ConsentConfiguration = {
  categories: ConsentCategories.defaults(),
  googleTagManager: { containerId: 'GTM-TEST' },
};
const version = new ConsentManager(configuration).version;
const reactEnvironment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };

beforeAll(() => {
  reactEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

function Page({ consent = configuration }: { readonly consent?: ConsentConfiguration }) {
  return (
    <html lang="en">
      <head>
        <title>Page</title>
      </head>
      <body>
        <ConsentProvider configuration={consent} locale="en" cookiePolicyUrl="/cookies">
          <main>
            <h1>Page</h1>
          </main>
          <ConsentBanner />
          <ConsentPreferences />
        </ConsentProvider>
      </body>
    </html>
  );
}

class ServerPage {
  private root?: Root;

  /** Loads the server HTML as the browser parses it: the document's markup, then its inline scripts in order. */
  static load(consent: ConsentConfiguration = configuration): ServerPage {
    const parsed = new DOMParser().parseFromString(renderToString(<Page consent={consent} />), 'text/html');
    document.replaceChild(document.importNode(parsed.documentElement, true), document.documentElement);
    for (const script of document.querySelectorAll('script')) {
      new Function(script.textContent ?? '')();
    }
    return new ServerPage();
  }

  async hydrate(consent: ConsentConfiguration = configuration): Promise<void> {
    await act(async () => {
      this.root = hydrateRoot(document, <Page consent={consent} />);
    });
  }

  unmount(): void {
    act(() => this.root?.unmount());
  }
}

function banner(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.wk-consent-banner');
}

function isDisplayed(element: HTMLElement): boolean {
  return getComputedStyle(element).display !== 'none';
}

function storeChoice(record: { version: string; granted: readonly string[]; updatedAt: string }): void {
  new ConsentCookie(document).write(record);
}

describe('consent banner in server-rendered HTML', () => {
  let page: ServerPage | undefined;
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error');
  });

  afterEach(() => {
    page?.unmount();
    page = undefined;
    consoleError.mockRestore();
    BrowserState.reset();
    document.head.replaceChildren();
    document.body.replaceChildren();
  });

  it('renders the first-visit banner on the server, with its inline script', () => {
    const html = renderToString(<Page />);
    const parsed = new DOMParser().parseFromString(html, 'text/html');

    const region = parsed.querySelector('section.wk-consent-banner');
    expect(region).not.toBeNull();
    expect(region?.getAttribute('data-consent-status')).toBe('unknown');
    expect(region?.querySelector('h2')?.textContent).toBe('Your privacy choices');
    expect(region?.querySelector('.wk-consent-banner__description')?.textContent).toContain('Cookie policy');
    expect([...(region?.querySelectorAll('button') ?? [])].map(button => button.textContent)).toEqual([
      'Customize',
      'Reject all',
      'Accept all',
    ]);
    expect(parsed.querySelectorAll('body script')).toHaveLength(1);
  });

  it('keeps the banner displayed for a first visit, before and after hydration', async () => {
    page = ServerPage.load();
    expect(isDisplayed(banner()!)).toBe(true);

    await page.hydrate();

    expect(banner()).toHaveAttribute('data-consent-status', 'required');
    expect(isDisplayed(banner()!)).toBe(true);
    expect(document.querySelector('body script')).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('hides the banner of a visitor with a stored choice before hydration, and removes it after', async () => {
    storeChoice({ version, granted: ['necessary'], updatedAt: '2026-01-01T00:00:00.000Z' });

    page = ServerPage.load();
    expect(banner()).not.toBeNull();
    expect(isDisplayed(banner()!)).toBe(false);

    await page.hydrate();

    expect(banner()).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a choice for another consent version',
      `consent=${encodeURIComponent(JSON.stringify({ version: 'stale', granted: [], updatedAt: 'x' }))}`,
    ],
    ['a malformed value', 'consent=%E0%A4%A'],
  ])('keeps the banner displayed for %s', async (_case, cookie) => {
    document.cookie = cookie;

    page = ServerPage.load();
    expect(isDisplayed(banner()!)).toBe(true);

    await page.hydrate();

    expect(isDisplayed(banner()!)).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('shows the banner when the provider finds no valid choice although the script hid it', async () => {
    storeChoice({ version, granted: ['necessary'], updatedAt: '2026-01-01T00:00:00.000Z' });
    page = ServerPage.load();
    expect(isDisplayed(banner()!)).toBe(false);
    document.cookie = 'consent=; Path=/; Max-Age=0';

    await page.hydrate();

    expect(banner()).toHaveAttribute('data-consent-status', 'required');
    expect(isDisplayed(banner()!)).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('reads the configured cookie name', async () => {
    const consent = { ...configuration, cookie: { name: 'site_consent' } };
    new ConsentCookie(document, consent.cookie).write({ version, granted: ['necessary'], updatedAt: 'x' });

    page = ServerPage.load(consent);

    expect(isDisplayed(banner()!)).toBe(false);
  });
});

describe('the inline script decides like ConsentManager.start', () => {
  const valid = encodeURIComponent(JSON.stringify({ version, granted: ['necessary'], updatedAt: 'x' }));
  const cases: readonly (readonly [string, string])[] = [
    ['no cookie', ''],
    ['a valid choice', `consent=${valid}`],
    ['a valid choice among other cookies', `theme=dark; consent=${valid}`],
    [
      'a stale version',
      `consent=${encodeURIComponent(JSON.stringify({ version: 'stale', granted: [], updatedAt: 'x' }))}`,
    ],
    ['a malformed value', 'consent=not-json'],
    ['a record without granted', `consent=${encodeURIComponent(JSON.stringify({ version, updatedAt: 'x' }))}`],
    [
      'granted with a non-string id',
      `consent=${encodeURIComponent(JSON.stringify({ version, granted: [1], updatedAt: 'x' }))}`,
    ],
    ['a null value', `consent=${encodeURIComponent('null')}`],
    ['only a cookie sharing the prefix', `consent_old=${valid}`],
  ];

  afterEach(() => {
    BrowserState.reset();
    document.head.replaceChildren();
    document.body.replaceChildren();
  });

  it.each(cases)('with %s', (_case, cookie) => {
    for (const entry of cookie.split('; ').filter(Boolean)) {
      document.cookie = entry;
    }
    const manager = new ConsentManager(configuration);
    manager.start(document);
    document.body.innerHTML = '<section class="wk-consent-banner" data-consent-status="unknown"></section>';
    const html = renderToString(
      <ConsentProvider configuration={configuration} locale="en">
        {null}
      </ConsentProvider>
    );
    const script = new DOMParser().parseFromString(html, 'text/html').querySelector('script');

    new Function(script?.textContent ?? '')();

    expect(isDisplayed(banner()!)).toBe(manager.getState().status === 'required');
  });
});

describe('consent banner in a client-only render', () => {
  let container: HTMLElement;
  let root: Root;

  beforeEach(() => {
    container = document.body.appendChild(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
    BrowserState.reset();
    document.body.replaceChildren();
  });

  it('renders no script and logs no React warning', () => {
    const consoleError = vi.spyOn(console, 'error');

    act(() => {
      root = createRoot(container);
      root.render(
        <ConsentProvider configuration={configuration} locale="en">
          <ConsentBanner />
        </ConsentProvider>
      );
    });

    expect(container.querySelector('script')).toBeNull();
    expect(banner()).toHaveAttribute('data-consent-status', 'required');
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('never renders the banner of a returning visitor', () => {
    storeChoice({ version, granted: ['necessary'], updatedAt: '2026-01-01T00:00:00.000Z' });
    const inserted: Node[] = [];
    const observer = new MutationObserver(records =>
      inserted.push(...records.flatMap(record => [...record.addedNodes]))
    );
    observer.observe(container, { childList: true, subtree: true });

    act(() => {
      root = createRoot(container);
      root.render(
        <ConsentProvider configuration={configuration} locale="en">
          <ConsentBanner />
        </ConsentProvider>
      );
    });
    inserted.push(...observer.takeRecords().flatMap(record => [...record.addedNodes]));
    observer.disconnect();

    expect(inserted).toEqual([]);
    expect(banner()).toBeNull();
  });
});
