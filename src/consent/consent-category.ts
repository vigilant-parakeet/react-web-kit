export type ConsentSignal =
  | 'ad_personalization'
  | 'ad_storage'
  | 'ad_user_data'
  | 'analytics_storage'
  | 'functionality_storage'
  | 'personalization_storage'
  | 'security_storage';

export interface ConsentCategory {
  readonly id: string;
  readonly required: boolean;
  readonly signals: readonly ConsentSignal[];
}

export class ConsentCategories {
  static readonly necessary: ConsentCategory = { id: 'necessary', required: true, signals: [] };
  static readonly analytics: ConsentCategory = { id: 'analytics', required: false, signals: ['analytics_storage'] };
  static readonly marketing: ConsentCategory = {
    id: 'marketing',
    required: false,
    signals: ['ad_storage', 'ad_user_data', 'ad_personalization'],
  };

  static defaults(): readonly ConsentCategory[] {
    return [ConsentCategories.necessary, ConsentCategories.analytics, ConsentCategories.marketing];
  }
}
