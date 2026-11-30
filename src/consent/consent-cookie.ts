import type { ConsentCookieOptions, ConsentCookieSameSite } from './consent-configuration.js';
import type { ConsentRecord } from './consent-state.js';

export class ConsentCookie {
  static readonly defaultName = 'consent';
  static readonly defaultMaxAgeDays = 180;
  private static readonly secondsPerDay = 86400;

  private readonly name: string;
  private readonly domain?: string;
  private readonly path: string;
  private readonly maxAgeSeconds: number;
  private readonly sameSite: ConsentCookieSameSite;
  private readonly secure: boolean;

  constructor(
    private readonly document: Document,
    options: ConsentCookieOptions = {}
  ) {
    this.name = options.name ?? ConsentCookie.defaultName;
    this.domain = ConsentCookie.domainFor(options.domain, document.location.hostname);
    this.path = options.path ?? '/';
    this.maxAgeSeconds = (options.maxAgeDays ?? ConsentCookie.defaultMaxAgeDays) * ConsentCookie.secondsPerDay;
    this.sameSite = options.sameSite ?? 'Lax';
    this.secure = options.secure ?? document.location.protocol === 'https:';
  }

  read(): ConsentRecord | undefined {
    const value = this.rawValue();
    return value === undefined ? undefined : ConsentCookie.parse(value);
  }

  write(record: ConsentRecord): void {
    this.document.cookie = this.serialize(record);
  }

  serialize(record: ConsentRecord): string {
    const value = encodeURIComponent(JSON.stringify(record));
    const attributes = [`${this.name}=${value}`, `Path=${this.path}`, `Max-Age=${this.maxAgeSeconds}`];
    if (this.domain !== undefined) {
      attributes.push(`Domain=${this.domain}`);
    }
    attributes.push(`SameSite=${this.sameSite}`);
    if (this.secure) {
      attributes.push('Secure');
    }
    return attributes.join('; ');
  }

  private rawValue(): string | undefined {
    const prefix = `${this.name}=`;
    const entry = this.document.cookie
      .split(';')
      .map(ConsentCookie.trim)
      .find(candidate => candidate.startsWith(prefix));
    return entry?.slice(prefix.length);
  }

  private static domainFor(domain: string | undefined, hostname: string): string | undefined {
    if (domain === undefined) {
      return undefined;
    }
    const root = domain.replace(/^\./, '').toLowerCase();
    const host = hostname.toLowerCase();
    return host === root || host.endsWith(`.${root}`) ? domain : undefined;
  }

  private static trim(value: string): string {
    return value.trim();
  }

  private static parse(value: string): ConsentRecord | undefined {
    try {
      const candidate: unknown = JSON.parse(decodeURIComponent(value));
      return ConsentCookie.isRecord(candidate) ? candidate : undefined;
    } catch {
      return undefined;
    }
  }

  private static isRecord(candidate: unknown): candidate is ConsentRecord {
    if (typeof candidate !== 'object' || candidate === null) {
      return false;
    }
    const record = candidate as Record<string, unknown>;
    return (
      typeof record.version === 'string' &&
      typeof record.updatedAt === 'string' &&
      Array.isArray(record.granted) &&
      record.granted.every(ConsentCookie.isString)
    );
  }

  private static isString(value: unknown): value is string {
    return typeof value === 'string';
  }
}
