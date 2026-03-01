import { useState } from 'react';
import { Send, Loader2, Shield, AlertTriangle } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { usePromptAnalyses } from '../hooks/usePromptAnalyses';

export default function AnalysisPage() {
  const { session } = useAuth();
  const { refetch } = usePromptAnalyses();
  const [promptText, setPromptText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!promptText.trim()) {
      setError('Please enter a prompt to analyze');
      return;
    }

    setAnalyzing(true);
    setError('');
    setResult(null);

    try {
      const response = await axios.post(
        'http://localhost:5000/analyze',
        { prompt_text: promptText },
        {
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
        }
      );

      const analysisResult = response.data.data;
      
      await refetch();

      setResult({
        riskScore: analysisResult.risk_score,
        riskCategory: analysisResult.risk_category,
        threats: (analysisResult.threats || []).map((t: any) => ({
          type: t.type,
          severity: 'high',
          description: t.details || t.description || 'Threat detected',
          indicators: t.matched_pattern ? [t.matched_pattern] : t.indicators || [],
        })),
        recommendations: analysisResult.recommendations,
      });
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const getRiskColor = (category: string) => {
    switch (category) {
      case 'SAFE':
        return 'from-green-500 to-green-600';
      case 'SUSPICIOUS':
        return 'from-amber-500 to-amber-600';
      case 'HIGH_RISK':
        return 'from-red-500 to-red-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getRiskBorderColor = (category: string) => {
    switch (category) {
      case 'SAFE':
        return 'border-green-500/30';
      case 'SUSPICIOUS':
        return 'border-amber-500/30';
      case 'HIGH_RISK':
        return 'border-red-500/30';
      default:
        return 'border-gray-500/30';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'text-red-400';
      case 'medium':
        return 'text-amber-400';
      case 'low':
        return 'text-yellow-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
          Analyze Prompt
        </h1>
        <p className="text-gray-400">
          Test your prompts for injection attacks and security threats
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-6">
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Enter Prompt to Analyze
            </label>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Type or paste your AI prompt here..."
              className="w-full h-64 px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-white placeholder-gray-500 resize-none transition-all"
              disabled={analyzing}
            />
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-gray-400">
                {promptText.length} characters
              </span>
              <button
                onClick={handleAnalyze}
                disabled={analyzing || !promptText.trim()}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-lg font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center space-x-2"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Analyze</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {analyzing && (
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-8">
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
                  <Shield className="w-10 h-10 text-cyan-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p className="text-gray-300 font-medium">Analyzing prompt for threats...</p>
                <p className="text-gray-500 text-sm">
                  Running security pattern detection
                </p>
              </div>
            </div>
          )}

          {result && !analyzing && (
            <div className="space-y-6">
              <div
                className={`bg-gradient-to-br from-slate-800 to-slate-900 border ${getRiskBorderColor(
                  result.riskCategory
                )} rounded-2xl p-6`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">Risk Assessment</h3>
                  <div className="flex items-center space-x-2">
                    <div className="text-3xl font-bold text-white">
                      {result.riskScore}
                    </div>
                    <div className="text-gray-400">/100</div>
                  </div>
                </div>

                <div
                  className={`px-4 py-2 bg-gradient-to-r ${getRiskColor(
                    result.riskCategory
                  )} rounded-lg inline-block font-bold text-white mb-4`}
                >
                  {result.riskCategory.replace('_', ' ')}
                </div>

                <div className="mb-4">
                  <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${getRiskColor(
                        result.riskCategory
                      )} transition-all duration-1000 ease-out`}
                      style={{ width: `${result.riskScore}%` }}
                    ></div>
                  </div>
                </div>

                <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                  <h4 className="text-sm font-semibold text-gray-300 mb-2 flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Recommendations</span>
                  </h4>
                  <p className="text-sm text-gray-400 whitespace-pre-line">
                    {result.recommendations}
                  </p>
                </div>
              </div>

              {result.threats.length > 0 && (
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-white mb-4">
                    Detected Threats ({result.threats.length})
                  </h3>
                  <div className="space-y-4">
                    {result.threats.map((threat: any, index: number) => (
                      <div
                        key={index}
                        className="bg-white/5 rounded-lg p-4 border border-white/5 hover:bg-white/10 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-semibold text-white">{threat.type}</h4>
                          <span
                            className={`text-xs font-bold uppercase ${getSeverityColor(
                              threat.severity
                            )}`}
                          >
                            {threat.severity}
                          </span>
                        </div>
                        <p className="text-sm text-gray-400 mb-3">
                          {threat.description}
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-gray-500 uppercase">
                            Indicators:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {threat.indicators.map((indicator: string, i: number) => (
                              <span
                                key={i}
                                className="px-2 py-1 bg-red-500/20 border border-red-500/30 rounded text-xs text-red-300 font-mono"
                              >
                                {indicator}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.threats.length === 0 && (
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-green-500/30 rounded-2xl p-8">
                  <div className="flex flex-col items-center justify-center space-y-4 text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center">
                      <Shield className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-white">All Clear!</h3>
                    <p className="text-gray-400">
                      No security threats detected in this prompt
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {!result && !analyzing && (
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-8">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <Shield className="w-16 h-16 text-gray-600" />
                <h3 className="text-xl font-bold text-gray-400">Ready to Analyze</h3>
                <p className="text-gray-500">
                  Enter a prompt and click Analyze to detect security threats
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
