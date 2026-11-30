export class BrowserState {
  static reset(): void {
    for (const entry of document.cookie.split(';')) {
      const name = entry.split('=')[0].trim();
      if (name !== '') {
        document.cookie = `${name}=; Path=/; Max-Age=0`;
        document.cookie = `${name}=; Path=/; Domain=example.com; Max-Age=0`;
      }
    }
    for (const script of document.querySelectorAll('script')) {
      script.remove();
    }
    delete (window as Window & { dataLayer?: unknown[] }).dataLayer;
  }

  static dataLayer(): unknown[] {
    return (window as Window & { dataLayer?: unknown[] }).dataLayer ?? [];
  }

  static consentCommands(): unknown[][] {
    return BrowserState.dataLayer()
      .filter(BrowserState.isArguments)
      .map(BrowserState.toArray)
      .filter(BrowserState.isConsentCommand);
  }

  static newPageView(): void {
    for (const script of BrowserState.gtmScripts()) {
      script.remove();
    }
    delete (window as Window & { dataLayer?: unknown[] }).dataLayer;
  }

  static gtmScripts(): HTMLScriptElement[] {
    return [...document.querySelectorAll<HTMLScriptElement>('script[src^="https://www.googletagmanager.com/gtm.js"]')];
  }

  private static isArguments(entry: unknown): entry is IArguments {
    return Object.prototype.toString.call(entry) === '[object Arguments]';
  }

  private static toArray(entry: IArguments): unknown[] {
    return Array.from(entry);
  }

  private static isConsentCommand(command: unknown[]): boolean {
    return command[0] === 'consent';
  }
}
