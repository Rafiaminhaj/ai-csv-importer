export type CRMStatus = 
  | 'GOOD_LEAD_FOLLOW_UP' 
  | 'DID_NOT_CONNECT' 
  | 'BAD_LEAD' 
  | 'SALE_DONE';

export type DataSource = 
  | 'leads_on_demand' 
  | 'meridian_tower' 
  | 'eden_park' 
  | 'varah_swamy' 
  | 'sarjapur_plots' 
  | '';

export interface CRMLead {
  created_at: string; // Parseable by new Date()
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CRMStatus | '';
  crm_note: string;
  data_source: DataSource;
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  record: any;
  reason: string;
}

export interface CSVImporterResponse {
  success: boolean;
  message: string;
  imported: CRMLead[];
  skipped: SkippedRecord[];
  total_imported: number;
  total_skipped: number;
}
