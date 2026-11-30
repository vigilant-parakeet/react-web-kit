import { describe, expect, it } from 'vitest';

import { ConsentCategories, type ConsentCategory } from '../../src/consent/consent-category.js';
import { ConsentVersion } from '../../src/consent/consent-version.js';

describe('ConsentVersion', () => {
  const categories = ConsentCategories.defaults();

  it('is stable for the same categories regardless of their order', () => {
    expect(ConsentVersion.of([...categories].reverse())).toBe(ConsentVersion.of(categories));
  });

  it('changes when a category is added', () => {
    const extended: ConsentCategory[] = [...categories, { id: 'preferences', required: false, signals: [] }];

    expect(ConsentVersion.of(extended)).not.toBe(ConsentVersion.of(categories));
  });

  it('changes when a category signal changes', () => {
    const changed = categories.map(category =>
      category.id === 'analytics' ? { ...category, signals: ['analytics_storage', 'ad_storage'] as const } : category
    );

    expect(ConsentVersion.of(changed)).not.toBe(ConsentVersion.of(categories));
  });

  it('changes when the revision changes', () => {
    expect(ConsentVersion.of(categories, '2')).not.toBe(ConsentVersion.of(categories, '1'));
  });

  it('is an eight character hexadecimal string', () => {
    expect(ConsentVersion.of(categories)).toMatch(/^[0-9a-f]{8}$/);
  });
});
