import type { ConsentCategory } from './consent-category.js';
import type { CookieDeclaration } from './cookie-declaration.js';

export interface CookieInventoryGroup {
  readonly category: ConsentCategory;
  readonly cookies: readonly CookieDeclaration[];
}

export class CookieInventory {
  constructor(
    readonly categories: readonly ConsentCategory[],
    readonly cookies: readonly CookieDeclaration[]
  ) {
    this.validateCategories();
    this.validateNames();
  }

  cookiesOf(categoryId: string): readonly CookieDeclaration[] {
    return this.cookies.filter(CookieInventory.belongsTo, categoryId);
  }

  groups(): readonly CookieInventoryGroup[] {
    return this.categories.map(this.groupOf, this);
  }

  private groupOf(category: ConsentCategory): CookieInventoryGroup {
    return { category, cookies: this.cookiesOf(category.id) };
  }

  private validateCategories(): void {
    const known = new Set(this.categories.map(CookieInventory.idOf));
    for (const cookie of this.cookies) {
      if (!known.has(cookie.categoryId)) {
        throw new Error(`Cookie "${cookie.name}" declares an unknown consent category "${cookie.categoryId}"`);
      }
    }
  }

  private validateNames(): void {
    const names = new Set<string>();
    for (const cookie of this.cookies) {
      if (names.has(cookie.name)) {
        throw new Error(`Cookie "${cookie.name}" is declared more than once`);
      }
      names.add(cookie.name);
    }
  }

  private static belongsTo(this: string, cookie: CookieDeclaration): boolean {
    return cookie.categoryId === this;
  }

  private static idOf(category: ConsentCategory): string {
    return category.id;
  }
}
