
export interface JobEntity {
  jobTitle: string;
  companyName: string;
  salary: string;
  location: string;
}

export interface SearchCriteria {
  keyword: string;
  city: string;
  district: string;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  description: string;
  source?: string;
}

export interface ComprehensiveAnalysis {
  safety_score: number; // 0-100
  fit_score: number; // 0-100
  safety_analysis: string;
  fit_analysis: string;
  application_suggestion: string;
  job_evaluation: string;
  verification_recommendation: string;
  faq_handling: string;
  final_summary: string;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface GroundingData {
  searchChunks: GroundingSource[];
  mapChunks: GroundingSource[];
  verificationText: string;
}

export interface AnalysisResult {
  entities: JobEntity;
  analysis: ComprehensiveAnalysis;
  grounding: GroundingData;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  ANALYZING = 'ANALYZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
}