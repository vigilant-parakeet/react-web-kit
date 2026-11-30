export type ConsentStatus = 'decided' | 'required' | 'unknown';

export interface ConsentState {
  readonly status: ConsentStatus;
  readonly granted: readonly string[];
}

export interface ConsentRecord {
  readonly version: string;
  readonly granted: readonly string[];
  readonly updatedAt: string;
}
