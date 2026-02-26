import React, { useEffect, useState, useCallback } from 'react';
import { Terminal, Github, Loader2, RefreshCw } from 'lucide-react';
import { Card } from '../ui/Card';
import { getDashboardOverview, refreshDashboardOverview } from '../../../services/tauri';
import type { ProjectOverview } from '../../../types';

function deriveStatus(filesChanged: number): { label: string; color: string; bar: string } {
  if (filesChanged > 10) return { label: 'Active', color: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20', bar: 'bg-yellow-500' };
  if (filesChanged > 0) return { label: 'Modified', color: 'text-blue-400 bg-blue-400/10 border-blue-400/20', bar: 'bg-blue-500' };
  return { label: 'Idle', color: 'text-gray-500 bg-gray-500/10 border-gray-500/20', bar: 'bg-gray-600' };
}

function formatTime(ts?: number): string {
  if (!ts) return '';
  return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const ProjectsCard: React.FC = () => {
  const [projects, setProjects] = useState<ProjectOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);

  const load = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const result = forceRefresh
        ? await refreshDashboardOverview()
        : await getDashboardOverview(false);
      setProjects(result.projects.slice(0, 4));
      setLastSynced(result.updated_at);
    } catch (e) {
      setProjects([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  useEffect(() => {
    load(false);
  }, [load]);

  const maxFiles = Math.max(1, ...projects.map((p) => p.files_changed));

  return (
    <Card 
      title="Active Builds" 
      icon={Terminal} 
      className="col-span-1 md:col-span-2"
      action={
        <div className="flex items-center gap-3">
          {lastSynced && (
            <span className="text-[10px] text-gray-600">
              last synced {formatTime(lastSynced)}
            </span>
          )}
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#1a1a1a] border border-[#333] text-gray-400 hover:text-white hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all text-[10px] font-medium disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
            Sync
          </button>
        </div>
      }
    >
      <div className="flex flex-col justify-center h-full gap-5">
        {loading ? (
          <div className="flex items-center gap-2 text-gray-500 text-xs">
            <Loader2 size={14} className="animate-spin" />
            Loading builds...
          </div>
        ) : projects.length === 0 ? (
          <p className="text-xs text-gray-600">No active builds detected yet.</p>
        ) : (
          projects.map((project) => {
            const { label, color, bar } = deriveStatus(project.files_changed);
            const progress = Math.round((project.files_changed / maxFiles) * 100);
            return (
              <div key={project.name} className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                    <Github size={14} className="text-gray-500 flex-shrink-0" />
                    <span className="text-sm font-bold text-gray-200 truncate">{project.name}</span>
                  </div>
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border flex-shrink-0 ${color}`}>
                    {label}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#262626] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar} shadow-[0_0_8px_rgba(255,255,255,0.1)] transition-all duration-1000 ease-out`}
                    style={{ width: `${Math.max(8, progress)}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-600 leading-snug line-clamp-1">{project.update}</p>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};
