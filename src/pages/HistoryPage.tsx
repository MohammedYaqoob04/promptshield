import { useState, useMemo } from 'react';
import { Search, Trash2, Filter, Shield } from 'lucide-react';
import { usePromptAnalyses } from '../hooks/usePromptAnalyses';

export default function HistoryPage() {
  const { analyses, loading, deleteAnalysis } = usePromptAnalyses();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [selectedAnalysis, setSelectedAnalysis] = useState<any>(null);

  const filteredAnalyses = useMemo(() => {
    return analyses.filter((analysis) => {
      const matchesSearch =
        analysis.prompt_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        analysis.risk_category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesFilter =
        filterCategory === 'ALL' || analysis.risk_category === filterCategory;

      return matchesSearch && matchesFilter;
    });
  }, [analyses, searchQuery, filterCategory]);

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this analysis?')) {
      try {
        await deleteAnalysis(id);
        if (selectedAnalysis?.id === id) {
          setSelectedAnalysis(null);
        }
      } catch (err) {
        alert('Failed to delete analysis');
      }
    }
  };

  const getRiskColor = (category: string) => {
    switch (category) {
      case 'SAFE':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'SUSPICIOUS':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'HIGH_RISK':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
          Analysis History
        </h1>
        <p className="text-gray-400">View and manage your prompt analysis records</p>
      </div>

      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts or risk categories..."
              className="block w-full pl-10 pr-3 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-white placeholder-gray-500"
            />
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-gray-400" />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="block w-full md:w-48 pl-10 pr-8 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-white appearance-none cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              <option value="SAFE">Safe</option>
              <option value="SUSPICIOUS">Suspicious</option>
              <option value="HIGH_RISK">High Risk</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-400">Loading history...</p>
          </div>
        ) : filteredAnalyses.length === 0 ? (
          <div className="text-center py-12">
            <Shield className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">
              {searchQuery || filterCategory !== 'ALL'
                ? 'No analyses match your search'
                : 'No analysis history yet'}
            </p>
            <p className="text-gray-500 text-sm">
              {searchQuery || filterCategory !== 'ALL'
                ? 'Try adjusting your filters'
                : 'Start analyzing prompts to see them here'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {filteredAnalyses.map((analysis) => (
                <div
                  key={analysis.id}
                  onClick={() => setSelectedAnalysis(analysis)}
                  className={`p-4 rounded-lg cursor-pointer transition-all border ${
                    selectedAnalysis?.id === analysis.id
                      ? 'bg-white/15 border-cyan-500/50'
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${getRiskColor(
                        analysis.risk_category
                      )}`}
                    >
                      {analysis.risk_category.replace('_', ' ')}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-semibold text-gray-300">
                        {analysis.risk_score}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(analysis.id);
                        }}
                        className="p-1 hover:bg-red-500/20 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-300 line-clamp-2 mb-2">
                    {analysis.prompt_text}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(analysis.created_at).toLocaleDateString()} at{' '}
                    {new Date(analysis.created_at).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white/5 rounded-lg border border-white/5 p-6 sticky top-0">
              {selectedAnalysis ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-white">Analysis Details</h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${getRiskColor(
                        selectedAnalysis.risk_category
                      )}`}
                    >
                      {selectedAnalysis.risk_category.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-400">
                        Risk Score
                      </span>
                      <span className="text-2xl font-bold text-white">
                        {selectedAnalysis.risk_score}/100
                      </span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          selectedAnalysis.risk_category === 'SAFE'
                            ? 'bg-green-500'
                            : selectedAnalysis.risk_category === 'SUSPICIOUS'
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${selectedAnalysis.risk_score}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Prompt</h4>
                    <p className="text-sm text-gray-300 whitespace-pre-wrap">
                      {selectedAnalysis.prompt_text}
                    </p>
                  </div>

                  {selectedAnalysis.threats.length > 0 && (
                    <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                      <h4 className="text-sm font-semibold text-gray-400 mb-3">
                        Threats Detected ({selectedAnalysis.threats.length})
                      </h4>
                      <div className="space-y-3">
                        {selectedAnalysis.threats.map((threat: any, index: number) => (
                          <div key={index} className="bg-white/5 rounded p-3 border border-white/5">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-semibold text-white">
                                {threat.type}
                              </span>
                              <span className="text-xs font-bold uppercase text-red-400">
                                {threat.severity}
                              </span>
                            </div>
                            <p className="text-xs text-gray-400 mb-2">
                              {threat.description}
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {threat.indicators.slice(0, 3).map((indicator: string, i: number) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 bg-red-500/20 border border-red-500/30 rounded text-xs text-red-300 font-mono"
                                >
                                  {indicator}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">
                      Recommendations
                    </h4>
                    <p className="text-sm text-gray-300 whitespace-pre-line">
                      {selectedAnalysis.recommendations}
                    </p>
                  </div>

                  <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">
                      Analysis Date
                    </h4>
                    <p className="text-sm text-gray-300">
                      {new Date(selectedAnalysis.created_at).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}{' '}
                      at {new Date(selectedAnalysis.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Shield className="w-16 h-16 text-gray-600 mb-4" />
                  <p className="text-gray-400">Select an analysis to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
