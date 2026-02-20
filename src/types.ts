export interface MedicalCode {
  code: string;
  system: 'ICD-10' | 'ICD-11' | 'CPT' | 'SNOMED CT' | 'LOINC' | 'Other';
  description: string;
  details?: string;
  country?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface CodeAnalysis {
  explanation: string;
  clinicalSignificance: string;
  relatedCodes: MedicalCode[];
  billingNotes?: string;
}
