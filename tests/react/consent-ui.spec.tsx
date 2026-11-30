import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { ConsentCategories } from '../../src/consent/consent-category.js';
import type { ConsentConfiguration } from '../../src/consent/consent-configuration.js';
import { ConsentCookie } from '../../src/consent/consent-cookie.js';
import {
  ConsentBanner,
  type ConsentLocale,
  type ConsentMessagesOverrides,
  ConsentPreferences,
  ConsentPreferencesButton,
  ConsentProvider,
  useConsent,
} from '../../src/react/index.js';
import { Accessibility } from '../support/accessibility.js';
import { BrowserState } from '../support/browser-state.js';

const configuration: ConsentConfiguration = {
  categories: ConsentCategories.defaults(),
  googleTagManager: { containerId: 'GTM-TEST' },
};

function StateProbe() {
  const { state } = useConsent();
  return <output aria-label="state">{`${state.status}:${state.granted.join(',')}`}</output>;
}

function renderConsent(locale: ConsentLocale = 'en', messages?: ConsentMessagesOverrides) {
  return render(
    <ConsentProvider configuration={configuration} locale={locale} messages={messages} policyUrl="/cookies">
      <main>
        <h1>Page</h1>
        <StateProbe />
      </main>
      <footer>
        <ConsentPreferencesButton />
      </footer>
      <ConsentBanner />
      <ConsentPreferences />
    </ConsentProvider>
  );
}

function stateText(): string | null {
  return screen.getByLabelText('state').textContent;
}

describe('consent UI', () => {
  afterEach(BrowserState.reset);

  it('shows the banner on the first visit, without loading any tag', () => {
    renderConsent();

    expect(screen.getByRole('region', { name: 'Your privacy choices' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cookie policy' })).toHaveAttribute('href', '/cookies');
    expect(BrowserState.gtmScripts()).toHaveLength(0);
  });

  it('offers accept all, reject all and customize with the same element and style', () => {
    renderConsent();

    const banner = screen.getByRole('region', { name: 'Your privacy choices' });
    const buttons = within(banner).getAllByRole('button');
    expect(buttons.map(button => button.textContent)).toEqual(['Customize', 'Reject all', 'Accept all']);
    expect(new Set(buttons.map(button => button.className))).toEqual(new Set(['wk-consent-button']));
  });

  it('accepts all in one click, hides the banner and loads the container', async () => {
    renderConsent();

    await userEvent.click(screen.getByRole('button', { name: 'Accept all' }));

    expect(screen.queryByRole('region', { name: 'Your privacy choices' })).not.toBeInTheDocument();
    expect(stateText()).toBe('decided:necessary,analytics,marketing');
    expect(BrowserState.gtmScripts()).toHaveLength(1);
  });

  it('rejects all in one click, hides the banner and loads nothing', async () => {
    renderConsent();

    await userEvent.click(screen.getByRole('button', { name: 'Reject all' }));

    expect(screen.queryByRole('region', { name: 'Your privacy choices' })).not.toBeInTheDocument();
    expect(stateText()).toBe('decided:necessary');
    expect(BrowserState.gtmScripts()).toHaveLength(0);
  });

  it('does not show the banner again once a choice is stored', async () => {
    const first = renderConsent();
    await userEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    first.unmount();

    renderConsent();

    expect(screen.queryByRole('region', { name: 'Your privacy choices' })).not.toBeInTheDocument();
    expect(stateText()).toBe('decided:necessary');
  });

  it('shows the banner again when the stored choice was made for other categories', () => {
    new ConsentCookie(document).write({
      version: 'stale',
      granted: ['necessary'],
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    renderConsent();

    expect(screen.getByRole('region', { name: 'Your privacy choices' })).toBeInTheDocument();
  });

  it('lets the visitor choose by category from the preferences dialog', async () => {
    renderConsent();

    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));
    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' });
    const necessary = within(dialog).getByRole('switch', { name: 'Necessary' });
    const analytics = within(dialog).getByRole('switch', { name: 'Analytics' });
    const marketing = within(dialog).getByRole('switch', { name: 'Marketing' });
    expect(necessary).toBeChecked();
    expect(necessary).toBeDisabled();
    expect(analytics).not.toBeChecked();
    expect(marketing).not.toBeChecked();

    await userEvent.click(analytics);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save choices' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(stateText()).toBe('decided:necessary,analytics');
  });

  it('reopens the preferences from the footer with the current choice', async () => {
    renderConsent();
    await userEvent.click(screen.getByRole('button', { name: 'Accept all' }));

    await userEvent.click(screen.getByRole('button', { name: 'Cookie preferences' }));

    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' });
    expect(within(dialog).getByRole('switch', { name: 'Marketing' })).toBeChecked();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reject all' }));
    expect(stateText()).toBe('decided:necessary');
  });

  it('moves focus into the dialog, traps it and restores it on Escape', async () => {
    renderConsent();
    await userEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    const opener = screen.getByRole('button', { name: 'Cookie preferences' });

    await userEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' });
    const close = within(dialog).getByRole('button', { name: 'Close' });
    const save = within(dialog).getByRole('button', { name: 'Save choices' });
    expect(close).toHaveFocus();

    await userEvent.tab({ shift: true });
    expect(save).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('returns to the banner, with focus on customize, when the dialog is closed without a choice', async () => {
    renderConsent();
    const customize = screen.getByRole('button', { name: 'Customize' });

    await userEvent.click(customize);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.getByRole('region', { name: 'Your privacy choices' })).not.toHaveAttribute('inert');
    expect(customize).toHaveFocus();
    expect(stateText()).toBe('required:necessary');
  });

  it('declares the dialog as modal and describes it', async () => {
    renderConsent();

    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));

    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('region', { name: 'Your privacy choices', hidden: true })).toHaveAttribute('inert');
    expect(dialog).toHaveAccessibleDescription('Choose which categories of cookies and tags this site may use.');
  });

  it('is translated to Spanish', () => {
    renderConsent('es');

    expect(screen.getByRole('region', { name: 'Tus opciones de privacidad' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aceptar todas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rechazar todas' })).toBeInTheDocument();
  });

  it('lets the consumer override texts, including a category', async () => {
    renderConsent('en', { acceptAll: 'Allow all', categories: { analytics: { title: 'Statistics' } } });

    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));

    const dialog = screen.getByRole('dialog', { name: 'Cookie preferences' });
    expect(within(dialog).getByRole('button', { name: 'Allow all' })).toBeInTheDocument();
    expect(within(dialog).getByRole('switch', { name: 'Statistics' })).toHaveAccessibleDescription(
      'Help us understand how the site is used so we can improve it.'
    );
  });

  it('has no accessibility violations in the banner', async () => {
    const { container } = renderConsent();

    expect(await Accessibility.violations(container)).toEqual([]);
  });

  it('has no accessibility violations in the preferences dialog', async () => {
    const { container } = renderConsent('es');

    await userEvent.click(screen.getByRole('button', { name: 'Personalizar' }));

    expect(await Accessibility.violations(container)).toEqual([]);
  });

  it('links the privacy and cookie policies from the banner and the dialog', async () => {
    render(
      <ConsentProvider
        configuration={configuration}
        locale="es"
        privacyPolicyUrl="https://www.example.com/es/privacidad"
        cookiePolicyUrl="https://www.example.com/es/cookies"
      >
        <ConsentBanner />
        <ConsentPreferences />
      </ConsentProvider>
    );

    const banner = screen.getByRole('region', { name: 'Tus opciones de privacidad' });
    expect(within(banner).getByRole('link', { name: 'Política de privacidad' })).toHaveAttribute(
      'href',
      'https://www.example.com/es/privacidad'
    );
    expect(within(banner).getByRole('link', { name: 'Política de cookies' })).toHaveAttribute(
      'href',
      'https://www.example.com/es/cookies'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Personalizar' }));

    const dialog = screen.getByRole('dialog', { name: 'Preferencias de cookies' });
    expect(
      within(dialog)
        .getAllByRole('link')
        .map(link => link.getAttribute('href'))
    ).toEqual(['https://www.example.com/es/privacidad', 'https://www.example.com/es/cookies']);
    expect(dialog).toHaveAccessibleDescription('Elige qué categorías de cookies y etiquetas puede usar este sitio.');
  });

  it('prefers the cookie policy url over the deprecated policy url', () => {
    render(
      <ConsentProvider configuration={configuration} locale="en" policyUrl="/old" cookiePolicyUrl="/cookies">
        <ConsentBanner />
      </ConsentProvider>
    );

    expect(screen.getByRole('link', { name: 'Cookie policy' })).toHaveAttribute('href', '/cookies');
    expect(screen.queryByRole('link', { name: 'Privacy policy' })).not.toBeInTheDocument();
  });

  it('shows no policy links without urls', async () => {
    render(
      <ConsentProvider configuration={configuration} locale="en">
        <ConsentBanner />
        <ConsentPreferences />
      </ConsentProvider>
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('fails clearly when used outside a provider', () => {
    expect(() => render(<StateProbe />)).toThrow('useConsent must be used inside a ConsentProvider');
  });
});
