import React, { useState, useCallback } from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getDashboardOverview, refreshDashboardOverview } from '../services/tauri';
import type { DashboardOverview } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles } from 'lucide-react';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function formatFullDate(date: Date) {
  return `${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatTime(ts?: number): string {
  if (!ts) return '';
  return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const DiaryView: React.FC = () => {
  const today = new Date();
  const [viewDate] = useState<Date>(today);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isToday = viewDate.toDateString() === today.toDateString();

  const load = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const result = forceRefresh
        ? await refreshDashboardOverview()
        : await getDashboardOverview(false);
      setData(result);
      setLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load entry');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  // Auto-load on first view
  React.useEffect(() => {
    load(false);
  }, [load]);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Diary Header */}
      <div className="flex-shrink-0 px-6 pt-5 pb-4 border-b border-[#1a1a1a]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <BookOpen size={18} className="text-indigo-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Daily Diary</h1>
              <p className="text-xs text-gray-500 mt-0.5">AI-powered daily reflection</p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161616] border border-[#262626] text-gray-400 hover:text-white hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Date strip */}
        <div className="flex items-center gap-3 mt-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d0d0d] border border-[#222]">
            <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-widest">
              {isToday ? 'TODAY' : 'ENTRY'}
            </span>
            <span className="text-xs text-gray-300 font-medium">{formatFullDate(viewDate)}</span>
          </div>
          {data?.updated_at && (
            <span className="text-[11px] text-gray-600">
              last synced {formatTime(data.updated_at)}
            </span>
          )}
        </div>
      </div>

      {/* Diary Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        <AnimatePresence mode="wait">
          {loading && !loaded ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-24 gap-3"
            >
              <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-400 animate-spin" />
              <p className="text-xs text-gray-600">Reading today's activity...</p>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 text-sm text-red-400"
            >
              {error}
            </motion.div>
          ) : data ? (
            <motion.div
              key="entry"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* AI Narrative */}
              <div className="rounded-xl bg-[#0b0b0b] border border-[#1e1e1e] p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-widest">Entry</span>
                </div>
                <div className="text-sm text-gray-300 leading-relaxed [&>p]:mb-3 [&>h3]:text-white [&>h3]:font-semibold [&>h3]:mb-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3 [&_strong]:text-white">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {data.summary || 'Nothing captured yet for today.'}
                  </ReactMarkdown>
                </div>
                {data.focus_points && data.focus_points.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[#1e1e1e] space-y-2">
                    {data.focus_points.slice(0, 5).map((point) => (
                      <div key={point} className="flex items-start gap-2 text-xs text-gray-500">
                        <Sparkles className="w-3 h-3 text-indigo-500/60 mt-0.5 flex-shrink-0" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};
