export type DataLayerWindow = Window & { dataLayer?: unknown[] };

export class DataLayer {
  constructor(private readonly window: DataLayerWindow) {}

  push(entry: unknown): void {
    this.entries().push(entry);
  }

  entries(): unknown[] {
    this.window.dataLayer ??= [];
    return this.window.dataLayer;
  }
}
