import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConsentCategories } from '../../src/consent/consent-category.js';
import type { CookieDeclaration } from '../../src/consent/cookie-declaration.js';
import { CookieDeclarations } from '../../src/consent/cookie-declarations.js';
import { CookieInventoryTable, LegalLinks, LegalPage } from '../../src/react/legal/index.js';
import { Accessibility } from '../support/accessibility.js';

const categories = ConsentCategories.defaults();
const analyticsCookies: readonly CookieDeclaration[] = [
  {
    name: '_ga',
    categoryId: 'analytics',
    party: 'first-party',
    provider: 'Google Analytics',
    purpose: { en: 'Used to distinguish users.', es: 'Se usa para distinguir a los usuarios.' },
    duration: { unit: 'year', amount: 2 },
  },
  {
    name: '_ga_<measurement-id>',
    categoryId: 'analytics',
    party: 'first-party',
    provider: 'Google Analytics',
    purpose: { en: 'Used to persist session state.', es: 'Se usa para conservar el estado de la sesión.' },
    duration: { unit: 'year', amount: 2 },
  },
];
const cookies = [CookieDeclarations.consent({ maxAgeDays: 90 }), ...analyticsCookies];
const hrefs = {
  legalNotice: '/en/legal-notice',
  termsOfUse: '/en/terms',
  privacyPolicy: 'https://www.example.com/en/privacy',
  cookiePolicy: 'https://www.example.com/en/cookies',
};

function cellText(cell: Element): string {
  return cell.textContent ?? '';
}

function rowText(row: HTMLElement): string[] {
  return [...row.querySelectorAll('th, td')].map(cellText);
}

function rowsOf(table: HTMLElement): string[][] {
  return within(table).getAllByRole('row').slice(1).map(rowText);
}

describe('LegalPage', () => {
  it('shows the title, the last update and the placeholder notice before the content', () => {
    render(
      <LegalPage locale="en" title="Privacy policy" lastUpdated="2026-09-30">
        <p>Content</p>
      </LegalPage>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument();
    expect(screen.getByText('September 30, 2026')).toHaveAttribute('datetime', '2026-09-30');
    expect(screen.getByRole('note')).toHaveTextContent(
      "Placeholder text: replace it with the product's own legal text before publishing."
    );
    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('hides the placeholder notice when the consumer turns it off', () => {
    render(<LegalPage locale="en" title="Terms of use" lastUpdated="2026-09-30" placeholder={false} />);

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('is translated to Spanish', () => {
    render(<LegalPage locale="es" title="Aviso legal" lastUpdated="2026-09-30" />);

    expect(screen.getByText('Última actualización:', { exact: false })).toHaveTextContent(
      'Última actualización: 30 de septiembre de 2026'
    );
    expect(screen.getByRole('note')).toHaveTextContent('Texto provisional');
  });

  it('lets the consumer override texts and add a class', () => {
    const { container } = render(
      <LegalPage
        locale="en"
        title="Legal notice"
        lastUpdated="2026-09-30"
        className="page"
        messages={{ placeholderNotice: 'Draft' }}
      />
    );

    expect(screen.getByRole('note')).toHaveTextContent('Draft');
    expect(container.firstElementChild).toHaveClass('wk-legal-page', 'page');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <LegalPage locale="en" title="Cookie policy" lastUpdated="2026-09-30">
        <CookieInventoryTable locale="en" categories={categories} cookies={cookies} />
      </LegalPage>
    );

    expect(await Accessibility.violations(container)).toEqual([]);
  });
});

describe('LegalLinks', () => {
  it('links the four legal documents in order', () => {
    render(<LegalLinks locale="en" hrefs={hrefs} />);

    const navigation = screen.getByRole('navigation', { name: 'Legal' });
    const links = within(navigation).getAllByRole('link');
    expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Legal notice', '/en/legal-notice'],
      ['Terms of use', '/en/terms'],
      ['Privacy policy', 'https://www.example.com/en/privacy'],
      ['Cookie policy', 'https://www.example.com/en/cookies'],
    ]);
  });

  it('links only the documents with an href', () => {
    render(<LegalLinks locale="en" hrefs={{ privacyPolicy: '/privacy' }} />);

    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual(['Privacy policy']);
  });

  it('is translated to Spanish', () => {
    render(<LegalLinks locale="es" hrefs={hrefs} />);

    expect(screen.getAllByRole('link').map(link => link.textContent)).toEqual([
      'Aviso legal',
      'Condiciones de uso',
      'Política de privacidad',
      'Política de cookies',
    ]);
  });

  it('lets the consumer override labels', () => {
    render(<LegalLinks locale="en" hrefs={hrefs} messages={{ legalLinks: 'Policies', termsOfUse: 'Terms' }} />);

    expect(
      within(screen.getByRole('navigation', { name: 'Policies' })).getByRole('link', { name: 'Terms' })
    ).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<LegalLinks locale="es" hrefs={hrefs} className="footer-links" />);

    expect(container.firstElementChild).toHaveClass('wk-legal-links', 'footer-links');
    expect(await Accessibility.violations(container)).toEqual([]);
  });
});

describe('CookieInventoryTable', () => {
  it('renders one table per category with cookies', () => {
    render(<CookieInventoryTable locale="en" categories={categories} cookies={cookies} />);

    const tables = screen.getAllByRole('table');
    expect(tables).toHaveLength(2);
    expect(tables[0]).toHaveAccessibleName(
      'Necessary Required for the site to work, such as keeping you signed in and remembering this choice.'
    );
    expect(
      within(tables[0])
        .getAllByRole('columnheader')
        .map(header => header.textContent)
    ).toEqual(['Cookie', 'Provider', 'Purpose', 'Duration', 'Type']);
    expect(rowsOf(tables[0])).toEqual([
      [
        'consent',
        'This site',
        'Stores the cookie consent choice so it is not asked again on every page.',
        '90 days',
        'First-party',
      ],
    ]);
    expect(rowsOf(tables[1])).toEqual([
      ['_ga', 'Google Analytics', 'Used to distinguish users.', '2 years', 'First-party'],
      ['_ga_<measurement-id>', 'Google Analytics', 'Used to persist session state.', '2 years', 'First-party'],
    ]);
  });

  it('is translated to Spanish', () => {
    render(<CookieInventoryTable locale="es" categories={categories} cookies={cookies} />);

    const table = screen.getByRole('table', { name: /^Analítica/ });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map(header => header.textContent)
    ).toEqual(['Cookie', 'Proveedor', 'Finalidad', 'Duración', 'Tipo']);
    expect(rowsOf(table)[0]).toEqual([
      '_ga',
      'Google Analytics',
      'Se usa para distinguir a los usuarios.',
      '2 años',
      'Propia',
    ]);
  });

  it('shows session and third-party cookies, and categories the consumer adds', () => {
    const custom: CookieDeclaration = {
      name: 'ads',
      categoryId: 'ads',
      party: 'third-party',
      provider: 'Ads Network',
      purpose: 'Measures ads.',
      duration: { unit: 'session' },
    };

    render(
      <CookieInventoryTable
        locale="en"
        categories={[{ id: 'ads', required: false, signals: ['ad_storage'] }]}
        cookies={[custom]}
        messages={{ categories: { ads: { title: 'Advertising' } } }}
        className="inventory"
      />
    );

    const table = screen.getByRole('table', { name: 'Advertising' });
    expect(rowsOf(table)).toEqual([['ads', 'Ads Network', 'Measures ads.', 'Session', 'Third-party']]);
    expect(table.parentElement).toHaveClass('wk-cookie-inventory', 'inventory');
  });

  it('names a category without messages by its id', () => {
    render(
      <CookieInventoryTable
        locale="en"
        categories={[{ id: 'custom', required: false, signals: [] }]}
        cookies={[{ ...CookieDeclarations.consent(), categoryId: 'custom' }]}
      />
    );

    expect(screen.getByRole('table', { name: 'custom' })).toBeInTheDocument();
  });

  it('fails clearly for a cookie under an unknown category', () => {
    expect(() =>
      render(<CookieInventoryTable locale="en" categories={[ConsentCategories.necessary]} cookies={cookies} />)
    ).toThrow('Cookie "_ga" declares an unknown consent category "analytics"');
  });
});
