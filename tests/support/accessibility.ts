import axe from 'axe-core';

export class Accessibility {
  static async violations(container: Element): Promise<string[]> {
    const results = await axe.run(container, { rules: { region: { enabled: false } } });
    return results.violations.map(Accessibility.describe);
  }

  private static describe(violation: axe.Result): string {
    return `${violation.id}: ${violation.help}`;
  }
}
