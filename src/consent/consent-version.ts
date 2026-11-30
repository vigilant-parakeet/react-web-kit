import type { ConsentCategory } from './consent-category.js';

export class ConsentVersion {
  private static readonly offsetBasis = 0x811c9dc5;
  private static readonly prime = 0x01000193;

  static of(categories: readonly ConsentCategory[], revision = ''): string {
    return ConsentVersion.hash(`${ConsentVersion.canonical(categories)}#${revision}`);
  }

  private static canonical(categories: readonly ConsentCategory[]): string {
    return [...categories].sort(ConsentVersion.byId).map(ConsentVersion.describe).join('|');
  }

  private static byId(left: ConsentCategory, right: ConsentCategory): number {
    return left.id.localeCompare(right.id);
  }

  private static describe(category: ConsentCategory): string {
    return `${category.id}:${category.required ? 1 : 0}:${[...category.signals].sort().join(',')}`;
  }

  private static hash(value: string): string {
    let hash = ConsentVersion.offsetBasis;
    for (let index = 0; index < value.length; index++) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, ConsentVersion.prime);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
}
