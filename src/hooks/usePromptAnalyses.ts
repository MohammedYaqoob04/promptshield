import { useState, useEffect } from 'react';
import { supabase, PromptAnalysis } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function usePromptAnalyses() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<PromptAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalyses = async () => {
    if (!user) {
      setAnalyses([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('prompt_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAnalyses(data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analyses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyses();
  }, [user]);

  const createAnalysis = async (
    promptText: string,
    riskScore: number,
    riskCategory: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK',
    threats: unknown[],
    recommendations: string
  ) => {
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('prompt_analyses')
      .insert({
        user_id: user.id,
        prompt_text: promptText,
        risk_score: riskScore,
        risk_category: riskCategory,
        threats,
        recommendations,
      })
      .select()
      .single();

    if (error) throw error;

    await fetchAnalyses();
    return data;
  };

  const deleteAnalysis = async (id: string) => {
    const { error } = await supabase
      .from('prompt_analyses')
      .delete()
      .eq('id', id);

    if (error) throw error;
    await fetchAnalyses();
  };

  return {
    analyses,
    loading,
    error,
    createAnalysis,
    deleteAnalysis,
    refetch: fetchAnalyses,
  };
}

