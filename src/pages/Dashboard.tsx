import { useEffect, useRef } from 'react';
import { Shield, AlertTriangle, CheckCircle, Activity } from 'lucide-react';
import { usePromptAnalyses } from '../hooks/usePromptAnalyses';

export default function Dashboard() {
  const { analyses, loading } = usePromptAnalyses();
  const chartRef = useRef<HTMLCanvasElement>(null);

  const stats = {
    total: analyses.length,
    highRisk: analyses.filter((a) => a.risk_category === 'HIGH_RISK').length,
    suspicious: analyses.filter((a) => a.risk_category === 'SUSPICIOUS').length,
    safe: analyses.filter((a) => a.risk_category === 'SAFE').length,
  };

  useEffect(() => {
    if (!chartRef.current || loading) return;

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    const width = chartRef.current.width;
    const height = chartRef.current.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 20;

    ctx.clearRect(0, 0, width, height);

    const total = stats.total || 1;
    const data = [
      { value: stats.safe, color: '#10b981', label: 'Safe' },
      { value: stats.suspicious, color: '#f59e0b', label: 'Suspicious' },
      { value: stats.highRisk, color: '#ef4444', label: 'High Risk' },
    ];

    let currentAngle = -Math.PI / 2;

    data.forEach((segment) => {
      const sliceAngle = (segment.value / total) * 2 * Math.PI;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = segment.color;
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();

      currentAngle += sliceAngle;
    });

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.6, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgb(15, 23, 42)';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stats.total.toString(), centerX, centerY - 10);

    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Total', centerX, centerY + 15);
  }, [analyses, loading, stats.total, stats.safe, stats.suspicious, stats.highRisk]);

  const recentAnalyses = analyses.slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
          Dashboard
        </h1>
        <p className="text-gray-400">Overview of your prompt security analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-cyan-500/30 rounded-2xl p-6 hover:border-cyan-500/50 transition-all duration-300 hover:scale-105 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-cyan-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">{stats.total}</span>
          </div>
          <h3 className="text-gray-400 font-medium">Total Analyzed</h3>
          <div className="mt-2 h-1 bg-cyan-500/20 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 animate-pulse"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-red-500/30 rounded-2xl p-6 hover:border-red-500/50 transition-all duration-300 hover:scale-105 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-400 to-red-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">{stats.highRisk}</span>
          </div>
          <h3 className="text-gray-400 font-medium">High Risk</h3>
          <div className="mt-2 h-1 bg-red-500/20 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-red-500 to-red-400 animate-pulse"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-amber-500/30 rounded-2xl p-6 hover:border-amber-500/50 transition-all duration-300 hover:scale-105 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">{stats.suspicious}</span>
          </div>
          <h3 className="text-gray-400 font-medium">Suspicious</h3>
          <div className="mt-2 h-1 bg-amber-500/20 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 to-amber-400 animate-pulse"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-green-500/30 rounded-2xl p-6 hover:border-green-500/50 transition-all duration-300 hover:scale-105 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-white">{stats.safe}</span>
          </div>
          <h3 className="text-gray-400 font-medium">Safe</h3>
          <div className="mt-2 h-1 bg-green-500/20 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-green-500 to-green-400 animate-pulse"></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6">Risk Distribution</h2>
          <div className="flex items-center justify-center">
            <div className="relative">
              <canvas ref={chartRef} width={280} height={280} />
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-green-500 rounded"></div>
                <span className="text-gray-300">Safe</span>
              </div>
              <span className="font-semibold text-white">
                {stats.total > 0 ? ((stats.safe / stats.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-amber-500 rounded"></div>
                <span className="text-gray-300">Suspicious</span>
              </div>
              <span className="font-semibold text-white">
                {stats.total > 0 ? ((stats.suspicious / stats.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-red-500 rounded"></div>
                <span className="text-gray-300">High Risk</span>
              </div>
              <span className="font-semibold text-white">
                {stats.total > 0 ? ((stats.highRisk / stats.total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6">Recent Analysis</h2>
          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-gray-400">Loading...</div>
            ) : recentAnalyses.length === 0 ? (
              <div className="text-center py-8 text-gray-400">No analyses yet</div>
            ) : (
              recentAnalyses.map((analysis) => (
                <div
                  key={analysis.id}
                  className="p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-all border border-white/5"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        analysis.risk_category === 'SAFE'
                          ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                          : analysis.risk_category === 'SUSPICIOUS'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {analysis.risk_category.replace('_', ' ')}
                    </span>
                    <span className="text-sm text-gray-400">
                      Score: {analysis.risk_score}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 truncate">
                    {analysis.prompt_text}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(analysis.created_at).toLocaleDateString()} at{' '}
                    {new Date(analysis.created_at).toLocaleTimeString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
