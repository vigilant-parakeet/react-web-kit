---
name: web-kit
description: Use when writing or changing front-end code that imports @vigilant-parakeet/react-web-kit - cookie consent (banner, preferences dialog, consent cookie, versioning), Google Consent Mode v2 and Google Tag Manager, the cookie inventory, or the legal pages and links, in a Next.js (App Router) or Vite React app. Tells you which sections of the package's shipped README to read for the task.
---

# web-kit

The kit's README is its contract and ships with it; read it from there, it matches the installed version:
`node_modules/@vigilant-parakeet/react-web-kit/README.md`.

## What to read for each task

| Task                                         | README sections                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Adding consent to an app                     | "Entry points", "Configuration", "Categories", then "Next.js (App Router)" or "Vite (React SPA)" |
| Changing categories or asking visitors again | "Categories", "Versioning"                                                                       |
| Consent cookie across subdomains or hosts    | "Consent cookie and subdomains"                                                                  |
| Google Tag Manager, Consent Mode, own events | "Google Consent Mode v2 and Google Tag Manager", "GTM environments"                              |
| Reading or changing consent from code        | "Core usage", "`useConsent()`"                                                                   |
| Texts, locales, a11y, styling                | "Texts and locales", "Accessibility", "Styling", "Server rendering"                              |
| Cookie inventory, legal pages and links      | "Cookie inventory", "Legal pages" and its subsections                                            |

## Gotchas

- `@vigilant-parakeet/react-web-kit/react` is a client entry point; `/react/legal` has no `'use client'` and renders in a
  Server Component. Import each from where it belongs.
- `googleTagManager.containerId` is used as given: with an unset environment variable the script URL becomes
  `id=undefined`. Leave `googleTagManager` out when there is no container id.
- Changing the categories or `revision` changes the consent version, so every visitor is asked again.
- `ConsentProvider` renders an inline `<script>` into server HTML to hide the banner of a visitor who already
  chose; under a Content Security Policy it needs inline scripts and styles allowed (README's "Server rendering").
