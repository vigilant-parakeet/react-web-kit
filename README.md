# @vigilant-parakeet/web-kit

Browser-side building blocks for web applications: a framework-agnostic cookie consent core (consent
categories, a consent cookie that can be shared across subdomains, Google Consent Mode v2 in basic mode
and a Google Tag Manager loader gated by consent), a cookie inventory per consent category, React
bindings for the consent UI (provider, banner, preferences dialog and a button to reopen the preferences)
and React components for legal pages (page layout, footer links and the cookie inventory table).

## Installation

```bash
npm install @vigilant-parakeet/web-kit
```

The package is published to the shared packages registry, an Artifact Registry npm repository, under the
`@vigilant-parakeet` scope. The consumer's `.npmrc` maps the scope to that repository:

```ini
@vigilant-parakeet:registry=https://europe-west1-npm.pkg.dev/vigilant-parakeet-packages/npm/
```

The React bindings need `react` 19 as a peer dependency; the core has no dependencies.

## Entry points

| Import path                              | Contents                                                                                                                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@vigilant-parakeet/web-kit`             | `ConsentManager`, `ConsentCategories`, `ConsentCookie`, `ConsentVersion`, `GoogleConsentMode`, `GoogleTagManager`, `DataLayer`, `CookieInventory`, `CookieDeclarations`, `LocalizedTexts` and their types |
| `@vigilant-parakeet/web-kit/react`       | `ConsentProvider`, `ConsentBanner`, `ConsentPreferences`, `ConsentPreferencesButton`, `useConsent`, `ConsentTranslations` and the message types                                                           |
| `@vigilant-parakeet/web-kit/react/legal` | `LegalPage`, `LegalLinks`, `CookieInventoryTable`, `LegalTranslations` and their types                                                                                                                    |
| `@vigilant-parakeet/web-kit/styles.css`  | Default styles for the React components                                                                                                                                                                   |

The JavaScript entry points are ES modules with type declarations, and no module reads `window` or
`document` when it is imported.

- `@vigilant-parakeet/web-kit/react` is a client entry point (`'use client'`), and so is each of its component
  modules.
- `@vigilant-parakeet/web-kit/react/legal` has no `'use client'` directive: its components hold no state,
  use no hooks and take only serializable props, so they render as React Server Components with no
  client JavaScript, and as ordinary components inside client components or a SPA.

## Configuration

A `ConsentConfiguration` is a plain, serializable object:

| Option                         | Type                          | Default                     | Meaning                                                                        |
| ------------------------------ | ----------------------------- | --------------------------- | ------------------------------------------------------------------------------ |
| `categories`                   | `ConsentCategory[]`           | required                    | The consent categories offered to the visitor                                  |
| `revision`                     | `string`                      | `''`                        | Changing it invalidates every stored choice, e.g. after a cookie policy change |
| `cookie.name`                  | `string`                      | `consent`                   | Name of the consent cookie                                                     |
| `cookie.domain`                | `string`                      | none (host-only cookie)     | `Domain` attribute of the consent cookie                                       |
| `cookie.path`                  | `string`                      | `/`                         | `Path` attribute of the consent cookie                                         |
| `cookie.maxAgeDays`            | `number`                      | `180`                       | Lifetime of the stored choice                                                  |
| `cookie.sameSite`              | `'Lax' \| 'Strict' \| 'None'` | `Lax`                       | `SameSite` attribute of the consent cookie                                     |
| `cookie.secure`                | `boolean`                     | `true` on `https:` pages    | `Secure` attribute of the consent cookie                                       |
| `googleTagManager.containerId` | `string`                      | none (no Google tag at all) | Google Tag Manager container id, e.g. `GTM-XXXXXXX`                            |
| `googleTagManager.auth`        | `string`                      | none                        | `gtm_auth` of a GTM environment; ignored unless `preview` is set too           |
| `googleTagManager.preview`     | `string`                      | none                        | `gtm_preview` of a GTM environment, e.g. `env-3`; ignored unless `auth` is set |
| `googleTagManager.nonce`       | `string`                      | none                        | CSP nonce set on the injected container script                                 |

`containerId` is used as given, so leave `googleTagManager` out when there is no container id.

### Categories

A category has an `id`, a `required` flag and the Consent Mode `signals` it grants. Required categories
are always granted and cannot be switched off. `ConsentCategories.defaults()` returns:

| Id          | Required | Signals                                            |
| ----------- | -------- | -------------------------------------------------- |
| `necessary` | yes      | none                                               |
| `analytics` | no       | `analytics_storage`                                |
| `marketing` | no       | `ad_storage`, `ad_user_data`, `ad_personalization` |

Any other set of categories is valid, e.g.
`[...ConsentCategories.defaults(), { id: 'preferences', required: false, signals: ['personalization_storage'] }]`.
The available signals are `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`,
`functionality_storage`, `personalization_storage` and `security_storage`.

### Versioning

The stored choice carries a version: an 8-character hex hash of the categories (ids, required flags and
signals, in any order) and the `revision`, returned by `ConsentVersion.of(categories, revision?)`. A stored
choice whose version differs from the current configuration is ignored, so adding, removing or changing a
category, or changing `revision`, asks the visitor again.

### Consent cookie and subdomains

The cookie value is the URI-encoded JSON of `{ version, granted, updatedAt }`, where `granted` lists the
granted category ids.

- **Production on a registrable domain** (e.g. `www.example.com`, `app.example.com`): set
  `cookie.domain` to the root domain, `example.com`. Every subdomain then reads and writes the same
  cookie, so a choice made on one of them applies to all the others.
- **Hosts under a public suffix** (e.g. `*.hosted.app`, `*.web.app`, `*.firebaseapp.com`, as used by
  Firebase App Hosting and Hosting staging URLs): leave `cookie.domain` unset. Browsers reject a cookie
  whose `Domain` is a public suffix, so the cookie is host-only and each host asks for its own choice.
- **A host outside `cookie.domain`** (the same build also served from a Hosting default domain such as
  `*.web.app`): the manager leaves out the `Domain` attribute there, so the cookie is host-only on that host;
  the choice is kept there and not shared with the configured domain.
- **Local development** (`localhost`): leave `cookie.domain` unset; `Secure` defaults to off on `http:`
  pages.

## Cookie inventory

A `CookieDeclaration` describes one cookie that a consent category covers:

| Field        | Type                             | Meaning                                                                  |
| ------------ | -------------------------------- | ------------------------------------------------------------------------ |
| `name`       | `string`                         | Cookie name                                                              |
| `categoryId` | `string`                         | Id of the consent category that covers it                                |
| `party`      | `'first-party' \| 'third-party'` | Whether the cookie is set on the site's own domain or on another one     |
| `provider`   | `string`                         | Who sets it, e.g. `Google Analytics`; none means the site itself         |
| `purpose`    | `LocalizedText`                  | What it is used for: a text, or a map of texts by locale (`{ en, es }`)  |
| `duration`   | `CookieDuration`                 | `{ unit: 'session' }`, or `{ unit: 'day' \| 'month' \| 'year', amount }` |

`new CookieInventory(categories, cookies)` checks the declarations against the configured categories: a
cookie under a category id that is not configured, or a cookie name declared twice, throws. `groups()`
returns `{ category, cookies }` for every category in the configured order, and `cookiesOf(categoryId)`
the cookies of one category. `LocalizedTexts.resolve(text, locale)` returns the text for a locale,
falling back to the first one in the map.

`CookieDeclarations.consent(cookieOptions?)` declares the cookie the package itself writes: the consent cookie
under `necessary`, first-party, with the configured `cookie.name` and `cookie.maxAgeDays` days. Every other cookie,
such as those set by the tags loaded through Google Tag Manager, is declared by the consumer, which knows them:

```ts
import { ConsentCategories, CookieDeclarations, CookieInventory } from '@vigilant-parakeet/web-kit';

const configuration = { categories: ConsentCategories.defaults(), cookie: { maxAgeDays: 180 } };
const cookies = [
  CookieDeclarations.consent(configuration.cookie),
  {
    name: '_ga',
    categoryId: 'analytics',
    party: 'first-party',
    provider: 'Google Analytics',
    purpose: { en: 'Used to distinguish users.', es: 'Se usa para distinguir a los usuarios.' },
    duration: { unit: 'year', amount: 2 },
  },
  {
    name: 'example_ads',
    categoryId: 'marketing',
    party: 'third-party',
    provider: 'Example Ads',
    purpose: { en: 'Placeholder purpose.', es: 'Finalidad de ejemplo.' },
    duration: { unit: 'month', amount: 13 },
  },
] as const;

new CookieInventory(configuration.categories, cookies).groups();
```

## Google Consent Mode v2 and Google Tag Manager

With `googleTagManager` configured, the manager implements Consent Mode v2 in basic mode:

- No Google tag loads before the visitor chooses. Nothing is pushed to `window.dataLayer` either.
- When the choice grants at least one non-required category, the manager pushes
  `gtag('consent', 'default', …)` with every known signal `denied`, then
  `gtag('consent', 'update', …)` with the signals of the granted categories `granted`, and only then
  injects the Google Tag Manager container (`https://www.googletagmanager.com/gtm.js?id=…`, `async`)
  after pushing the `gtm.js` start event.
- When the choice grants no non-required category, Google Tag Manager is not loaded and nothing is sent
  to Google.
- When the choice changes after the container has loaded, the manager pushes a
  `gtag('consent', 'update', …)` with the new signal values. The container is injected at most once per
  page.
- A stored choice is applied the same way on every page view.

The signals always include `ad_storage`, `ad_user_data`, `ad_personalization` and `analytics_storage`,
plus any other signal a category declares.

`DataLayer` wraps `window.dataLayer` (created on first use) for pushes of the consumer's own, e.g.
`new DataLayer(window).push({ event: 'sign_up' })`.

### GTM environments

A GTM environment (e.g. staging) is selected with its `gtm_auth` and `gtm_preview` values, found in the
environment's snippet in Google Tag Manager (Admin → Environments → Actions → Get Snippet). With both
`auth` and `preview` set, the container URL becomes
`gtm.js?id=GTM-XXXXXXX&gtm_auth=<auth>&gtm_preview=<preview>&gtm_cookies_win=x`. Without them the live
container version loads.

## Core usage

```ts
import { ConsentCategories, ConsentManager } from '@vigilant-parakeet/web-kit';

const consent = new ConsentManager({
  categories: ConsentCategories.defaults(),
  cookie: { domain: 'example.com' },
  googleTagManager: { containerId: 'GTM-XXXXXXX' },
});

consent.subscribe(render);
consent.start(document);

acceptButton.addEventListener('click', consent.acceptAll);
rejectButton.addEventListener('click', consent.rejectAll);
saveButton.addEventListener('click', () => consent.save(selectedCategoryIds()));
```

| Member                  | Description                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `start(document)`       | Reads the stored choice and applies it; idempotent. Call it in the browser only                                 |
| `getState()`            | `{ status, granted }`; `status` is `unknown` before `start`, `required` without a valid choice, `decided` after |
| `subscribe(listener)`   | Calls `listener(state)` on every change; returns the unsubscribe function                                       |
| `acceptAll()`           | Grants every category                                                                                           |
| `rejectAll()`           | Grants only the required categories                                                                             |
| `save(categoryIds)`     | Grants the given categories plus the required ones; unknown ids are ignored                                     |
| `isGranted(categoryId)` | Whether a category is currently granted                                                                         |
| `categories`            | The configured categories                                                                                       |
| `version`               | The configuration's consent version                                                                             |
| `signals()`             | The current Consent Mode signal values                                                                          |

`getState`, `subscribe`, `acceptAll`, `rejectAll` and `save` are bound to the instance, so they can be
passed as callbacks directly (e.g. to `useSyncExternalStore` or `addEventListener`). Recording a choice
before `start` throws.

## React usage

`ConsentProvider` owns a `ConsentManager`, starts it after mounting, and exposes its state through
`useConsent()`. `ConsentBanner` renders while a choice is required; `ConsentPreferences` renders the
preferences dialog while it is open; `ConsentPreferencesButton` opens it, e.g. from a footer. During
server rendering, and until the provider has mounted in the browser, the state is `unknown`. The provider
reads `configuration` once, on mount; later changes to it are ignored.

### Server rendering

Server HTML holds the banner as a first visit sees it, so it paints with the page instead of after
hydration. The provider renders a small inline `<script>` before its children: while the page is parsed,
it reads the consent cookie (`cookie.name`) and, when it holds a choice for the current consent version,
adds a `<style>` to `<head>` that hides the banner while its `data-consent-status` is `unknown`. A
visitor who already chose never sees it. Once mounted, the provider reads the choice itself: `decided`
removes the banner and `required` keeps it shown.

- The script and the style change no element React hydrates, so there is no hydration mismatch, and
  nothing else needs to change in the consumer.
- The banner's buttons work once the page has hydrated; a click before that does nothing. With JavaScript
  disabled, a first visitor sees the banner but its buttons never work. Nothing loads without consent
  either way.
- A client-only render (a Vite SPA) renders no script: the banner appears once the provider has read
  the choice, as there is no server HTML to paint first.
- Content Security Policy: the script is inline and inserts a `<style>` element, so it needs
  `script-src` and `style-src` to allow inline code (`'unsafe-inline'`). Without that the browser blocks
  it, and a returning visitor sees the banner until the page hydrates.

### Next.js (App Router)

```tsx
import '@vigilant-parakeet/web-kit/styles.css';

import { ConsentCategories } from '@vigilant-parakeet/web-kit';
import {
  ConsentBanner,
  ConsentPreferences,
  ConsentPreferencesButton,
  ConsentProvider,
} from '@vigilant-parakeet/web-kit/react';

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>
        <ConsentProvider
          configuration={{
            categories: ConsentCategories.defaults(),
            cookie: { domain: process.env.NEXT_PUBLIC_CONSENT_COOKIE_DOMAIN },
            googleTagManager: {
              containerId: process.env.NEXT_PUBLIC_GTM_ID!,
              auth: process.env.NEXT_PUBLIC_GTM_AUTH,
              preview: process.env.NEXT_PUBLIC_GTM_PREVIEW,
            },
          }}
          locale={lang === 'es' ? 'es' : 'en'}
          privacyPolicyUrl={`/${lang}/privacy`}
          cookiePolicyUrl={`/${lang}/cookies`}
        >
          {children}
          <footer>
            <ConsentPreferencesButton />
          </footer>
          <ConsentBanner />
          <ConsentPreferences />
        </ConsentProvider>
      </body>
    </html>
  );
}
```

The layout stays a server component: the components are client components and the configuration is a
plain object, so it crosses the server/client boundary as props.

### Vite (React SPA)

```tsx
import '@vigilant-parakeet/web-kit/styles.css';

import { ConsentCategories } from '@vigilant-parakeet/web-kit';
import { ConsentBanner, ConsentPreferences, ConsentProvider } from '@vigilant-parakeet/web-kit/react';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('root')!).render(
  <ConsentProvider
    configuration={{
      categories: ConsentCategories.defaults(),
      cookie: { domain: import.meta.env.VITE_CONSENT_COOKIE_DOMAIN },
      googleTagManager: { containerId: import.meta.env.VITE_GTM_ID },
    }}
    locale="es"
  >
    <App />
    <ConsentBanner />
    <ConsentPreferences />
  </ConsentProvider>
);
```

### Policy links

`privacyPolicyUrl` and `cookiePolicyUrl` link the privacy policy and the cookie policy from the banner
text and from the preferences dialog, below its description; each link renders only when its URL is
set. They are plain `href`s, relative or absolute, so an application can link to policy pages served by
another site. `policyUrl` is deprecated: it is used as `cookiePolicyUrl` when `cookiePolicyUrl` is not
set.

### `useConsent()`

Returns `{ state, categories, messages, policyUrl, privacyPolicyUrl, cookiePolicyUrl, preferencesOpen,
isGranted, acceptAll, rejectAll, save, openPreferences, closePreferences }`, where `policyUrl` equals
`cookiePolicyUrl`. It throws outside a `ConsentProvider`.

### Texts and locales

`locale` is `'es'` or `'en'`. `messages` overrides any text of that locale, including per-category
titles and descriptions; a category without messages is shown by its id. `ConsentTranslations.for(locale,
messages)` returns the resolved texts, and `ConsentPreferencesButton` takes `children` in place of its
default label. For example:

```tsx
<ConsentProvider
  configuration={configuration}
  locale="en"
  messages={{
    bannerDescription: 'We use cookies to…',
    categories: { preferences: { title: 'Preferences', description: 'Remember your settings.' } },
  }}
>
```

| Key                                          | Used by                                      |
| -------------------------------------------- | -------------------------------------------- |
| `bannerTitle`, `bannerDescription`           | Banner heading and text                      |
| `privacyPolicyLink`                          | Banner and dialog link to `privacyPolicyUrl` |
| `policyLink`                                 | Banner and dialog link to `cookiePolicyUrl`  |
| `acceptAll`, `rejectAll`                     | Banner and dialog buttons                    |
| `customize`                                  | Banner button that opens the dialog          |
| `preferencesTitle`, `preferencesDescription` | Dialog heading and text                      |
| `savePreferences`, `close`                   | Dialog save button and close button label    |
| `alwaysActive`                               | Badge on required categories                 |
| `openPreferences`                            | `ConsentPreferencesButton` default label     |
| `categories.<id>.title/description`          | Each category's switch label and description |

### Accessibility

- The policy links are ordinary links; in the dialog they sit outside its description.
- The banner is a labelled, described `region`, the same in server HTML and after hydration. Accept
  all, reject all and customize are the same element with the same class, in one row, one click each.
  A banner hidden before hydration is `display: none`, out of the accessibility tree.
- The preferences dialog has `role="dialog"`, `aria-modal="true"`, a label and a description. Opening
  it moves focus to its first focusable element (the close button), Tab and Shift+Tab stay inside it,
  Escape closes it, and closing it returns focus to the element that opened it. The banner is `inert`
  while the dialog is open. `ConsentPreferencesButton` has `aria-haspopup="dialog"`.
- Each category is a labelled, described `switch`; required categories are checked and disabled.
  Optional categories start unchecked until the visitor grants them.

### Styling

Importing `@vigilant-parakeet/web-kit/styles.css` applies a minimal default look. Every rule uses
`:where()`, so it has zero specificity and any consumer rule on the same class wins. The components
also accept a `className`, added next to their own class.

| Class                                                                                                           | Element                    |
| --------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `wk-consent-banner` (`__title`, `__description`, `__policy`)                                                    | Banner                     |
| `wk-consent-overlay`                                                                                            | Backdrop behind the dialog |
| `wk-consent-dialog` (`__header`, `__title`, `__close`, `__description`, `__policies`, `__policy`)               | Dialog                     |
| `wk-consent-categories`, `wk-consent-category` (`__control`, `__switch`, `__title`, `__badge`, `__description`) | Category list              |
| `wk-consent-actions`, `wk-consent-button`                                                                       | Button row and buttons     |
| `wk-consent-link`                                                                                               | `ConsentPreferencesButton` |

The default look reads these custom properties, which can be set on `:root` or any ancestor:

| Property                         | Default            |
| -------------------------------- | ------------------ |
| `--wk-consent-background`        | `#ffffff`          |
| `--wk-consent-foreground`        | `#1f2328`          |
| `--wk-consent-muted`             | `#57606a`          |
| `--wk-consent-border`            | `#d0d7de`          |
| `--wk-consent-accent`            | `#0a58ca`          |
| `--wk-consent-button-background` | `#1f2328`          |
| `--wk-consent-button-foreground` | `#ffffff`          |
| `--wk-consent-overlay`           | `rgb(0 0 0 / 50%)` |
| `--wk-consent-radius`            | `0.5rem`           |
| `--wk-consent-spacing`           | `1rem`             |
| `--wk-consent-font-family`       | `inherit`          |
| `--wk-consent-z-index`           | `1000`             |
| `--wk-consent-max-width`         | `40rem`            |

Without the stylesheet the components render unstyled, with the same class names. The banner carries
`data-consent-status` with the state's status (`unknown` or `required`).

## Legal pages

`@vigilant-parakeet/web-kit/react/legal` renders the shell of legal pages. The components take `locale`
(`'es'` or `'en'`) and an optional `messages` object that overrides any text of that locale, and accept
a `className` added next to their own class. They render no legal content of their own: the text of each
page is the consumer's `children`.

### `LegalPage`

| Prop          | Type      | Default  | Meaning                                                              |
| ------------- | --------- | -------- | -------------------------------------------------------------------- |
| `title`       | `string`  | required | Page heading, rendered as the `h1`                                   |
| `lastUpdated` | `string`  | required | ISO date (`YYYY-MM-DD`) of the last change, formatted for the locale |
| `placeholder` | `boolean` | `true`   | Shows a notice that the text is a placeholder to be replaced         |
| `children`    | node      | none     | The page's legal text                                                |

It renders an `article` with a header (title and a `time` element with the last update date, formatted
in UTC), the placeholder notice as a `note`, and the content. Turn `placeholder` off once the page holds
the product's own legal text.

### `LegalLinks`

`hrefs` maps `legalNotice`, `termsOfUse`, `privacyPolicy` and `cookiePolicy` to URLs, relative or
absolute. It renders a `nav` labelled `Legal` with a list of links in that order; a document without an
`href` is left out.

### `CookieInventoryTable`

Takes `categories` (the configured `ConsentCategory[]`) and `cookies` (`CookieDeclaration[]`), checks
them with `CookieInventory`, and renders one `table` per category that has cookies. Each table's
caption is the category's title and description, its row header is the cookie name, and its columns are
provider (`This site` when the declaration has none), purpose (resolved for the locale), duration
(e.g. `180 days`, `2 años`, `Session`) and type (first- or third-party). Category titles and
descriptions come from the same translations as the consent dialog and can be overridden through
`messages.categories`.

### Legal texts

| Key                                                                             | Used by                               |
| ------------------------------------------------------------------------------- | ------------------------------------- |
| `lastUpdated`, `placeholderNotice`                                              | `LegalPage` date label and notice     |
| `legalLinks`                                                                    | `LegalLinks` navigation label         |
| `legalNotice`, `termsOfUse`, `privacyPolicy`, `cookiePolicy`                    | `LegalLinks` labels                   |
| `cookieName`, `cookieProvider`, `cookiePurpose`, `cookieDuration`, `cookieType` | `CookieInventoryTable` column headers |
| `firstParty`, `thirdParty`, `thisSite`, `session`                               | `CookieInventoryTable` cell values    |
| `categories.<id>.title/description`                                             | `CookieInventoryTable` captions       |

`LegalTranslations.for(locale, overrides)` returns the resolved texts.

### Legal pages in Next.js (App Router)

The legal components render in Server Components:

```tsx
import { ConsentCategories, CookieDeclarations } from '@vigilant-parakeet/web-kit';
import { CookieInventoryTable, LegalPage } from '@vigilant-parakeet/web-kit/react/legal';

const categories = ConsentCategories.defaults();

export default async function CookiePolicyPage({ params }: PageProps<'/[lang]/cookies'>) {
  const { lang } = await params;
  const locale = lang === 'es' ? 'es' : 'en';
  return (
    <LegalPage locale={locale} title="Cookie policy" lastUpdated="2026-01-01">
      <p>Placeholder text.</p>
      <CookieInventoryTable
        locale={locale}
        categories={categories}
        cookies={[CookieDeclarations.consent()]}
      />
    </LegalPage>
  );
}
```

```tsx
import { LegalLinks } from '@vigilant-parakeet/web-kit/react/legal';

<footer>
  <LegalLinks
    locale={locale}
    hrefs={{
      legalNotice: `/${locale}/legal-notice`,
      termsOfUse: `/${locale}/terms`,
      privacyPolicy: `/${locale}/privacy`,
      cookiePolicy: `/${locale}/cookies`,
    }}
  />
</footer>;
```

### Legal links in Vite (React SPA)

The same components link to the pages of another site with absolute URLs:

```tsx
import { LegalLinks } from '@vigilant-parakeet/web-kit/react/legal';

<LegalLinks
  locale="es"
  hrefs={{
    legalNotice: `${import.meta.env.VITE_WEBSITE_URL}/es/legal-notice`,
    termsOfUse: `${import.meta.env.VITE_WEBSITE_URL}/es/terms`,
    privacyPolicy: `${import.meta.env.VITE_WEBSITE_URL}/es/privacy`,
    cookiePolicy: `${import.meta.env.VITE_WEBSITE_URL}/es/cookies`,
  }}
/>;
```

### Legal pages styling

| Class                                                                         | Element                |
| ----------------------------------------------------------------------------- | ---------------------- |
| `wk-legal-page` (`__header`, `__title`, `__updated`, `__notice`, `__content`) | `LegalPage`            |
| `wk-legal-links` (`__list`, `__item`, `__link`)                               | `LegalLinks`           |
| `wk-cookie-inventory` (`__table`, `__caption`, `__title`, `__description`)    | `CookieInventoryTable` |

| Property                       | Default   |
| ------------------------------ | --------- |
| `--wk-legal-muted`             | `#57606a` |
| `--wk-legal-border`            | `#d0d7de` |
| `--wk-legal-accent`            | `#0a58ca` |
| `--wk-legal-notice-background` | `#fff8c5` |
| `--wk-legal-notice-border`     | `#d4a72c` |
| `--wk-legal-notice-foreground` | `#1f2328` |
| `--wk-legal-radius`            | `0.5rem`  |
| `--wk-legal-spacing`           | `1rem`    |

## Development

```bash
npm ci
npm run lint
npm run type:check
npm run format
npm run build
npm run test
```

Tests run on Vitest with jsdom: `tests/consent` and `tests/google` cover the core, and `tests/react`
covers the consent and legal components with Testing Library, including `axe-core` accessibility
checks, and their server rendering and hydration with `react-dom/server`.
