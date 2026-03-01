import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { PromptAnalysis } from '../lib/firebase';

const API_BASE = 'http://localhost:5000';

export function usePromptAnalyses() {
  const { token, refreshToken } = useAuth();
  const [analyses, setAnalyses] = useState<PromptAnalysis[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const freshToken = await refreshToken();
    if (!freshToken) throw new Error('User not authenticated');
    return {
      'Content-Type': 'application/json',
      Authorization:  `Bearer ${freshToken}`,
    };
  }, [refreshToken]);

  const fetchAnalyses = useCallback(async () => {
    if (!token) {
      setAnalyses([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const headers = await getAuthHeaders();
      const res     = await fetch(`${API_BASE}/history`, { method: 'GET', headers });
      const json    = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || `Request failed ${res.status}`);
      setAnalyses(json.data?.records ?? json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analyses');
    } finally {
      setLoading(false);
    }
  }, [token, getAuthHeaders]);

  useEffect(() => { fetchAnalyses(); }, [fetchAnalyses]);

  const analyzePrompt = useCallback(async (promptText: string): Promise<PromptAnalysis> => {
    const headers = await getAuthHeaders();
    const res     = await fetch(`${API_BASE}/analyze`, {
      method: 'POST', headers, body: JSON.stringify({ prompt_text: promptText }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || `Analysis failed ${res.status}`);
    await fetchAnalyses();
    return json.data as PromptAnalysis;
  }, [getAuthHeaders, fetchAnalyses]);

  const deleteAnalysis = useCallback(async (id: string): Promise<void> => {
    const headers = await getAuthHeaders();
    const res     = await fetch(`${API_BASE}/history/${id}`, { method: 'DELETE', headers });
    const json    = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || `Delete failed ${res.status}`);
    setAnalyses((prev) => prev.filter((a) => a.id !== id));
  }, [getAuthHeaders]);

  const getAnalysis = useCallback(async (id: string): Promise<PromptAnalysis> => {
    const headers = await getAuthHeaders();
    const res     = await fetch(`${API_BASE}/history/${id}`, { method: 'GET', headers });
    const json    = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || `Fetch failed ${res.status}`);
    return json.data as PromptAnalysis;
  }, [getAuthHeaders]);

  return { analyses, loading, error, analyzePrompt, deleteAnalysis, getAnalysis, refetch: fetchAnalyses };
}