import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface PromptAnalysis {
  id: string;
  user_id: string;
  prompt_text: string;
  risk_score: number;
  risk_category: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
  threats: ThreatDetail[];
  recommendations: string;
  created_at: string;
}

export interface ThreatDetail {
  type: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  indicators: string[];
}
