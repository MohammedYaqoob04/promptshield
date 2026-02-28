import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Missing Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY). ' +
      'Auth and history features will be disabled until these are configured.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://example.supabase.co',
  supabaseAnonKey || 'public-anon-key'
);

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
