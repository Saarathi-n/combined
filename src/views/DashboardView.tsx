import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Card } from '../components/Allentire/ui/Card';
import { LeetCodeCard } from '../components/Allentire/dashboard/LeetCodeCard';
import { FitnessCard } from '../components/Allentire/dashboard/FitnessCard';
import { GoalsCard, Goal } from '../components/Allentire/dashboard/GoalsCard';
import { NewsCard } from '../components/Allentire/dashboard/NewsCard';
import { ProjectsCard } from '../components/Allentire/dashboard/ProjectsCard';
import { GraduationCap, HardDrive, Mail, CheckCircle, AlertTriangle, CalendarClock, Loader2, MessageCircle, X, RefreshCw } from 'lucide-react';
import { GoalsManager } from '../components/Allentire/dashboard/GoalsManager';
import { NewsManager } from '../components/Allentire/dashboard/NewsManager';
import { TaskAlerter } from '../components/Allentire/dashboard/TaskAlerter';
import { getDashboardOverview, refreshDashboardOverview, summarizeContact } from '../services/tauri';
import type { DashboardTask, ContactOverview } from '../types';

type ContactDetailPopup = {
  title: string;
  summary: string;
  detail?: string;
  when?: string;
  loading?: boolean;
};

type ViewMode = 'grid' | 'goals' | 'news';

export const DashboardView: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showAlerter, setShowAlerter] = useState(false);

  // Lifted Goals State
  const [goals, setGoals] = useState<Goal[]>([
    { id: 1, text: "Solve 2 Hard Problems", completed: false },
    { id: 2, text: "Read System Design Ch.4", completed: true },
    { id: 3, text: "Submit Lab Assignment", completed: false },
  ]);

  const toggleGoal = (id: number) => {
    setGoals(goals.map(g => 
      g.id === id ? { ...g, completed: !g.completed } : g
    ));
  };

  const addGoal = (text: string) => {
    const newId = Math.max(0, ...goals.map(g => g.id)) + 1;
    setGoals([...goals, { id: newId, text, completed: false }]);
  };

  const deleteGoal = (id: number) => {
    setGoals(goals.filter(g => g.id !== id));
  };

  // Handle migration (simulating moving to next day by removing from today)
  const handleMigrate = (goalIds: number[]) => {
    setGoals(goals.filter(g => !goalIds.includes(g.id)));
    // In a real app, you would add these to a 'tomorrow' store or date-based DB
  };

  // Deadlines + contacts from automation (PersonalDashboard data source)
  const [deadlines, setDeadlines] = useState<DashboardTask[]>([]);
  const [deadlinesLoading, setDeadlinesLoading] = useState(true);
  const [contacts, setContacts] = useState<ContactOverview[]>([]);
  const [contactPopup, setContactPopup] = useState<ContactDetailPopup | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const fetchDashboardData = async (force = false) => {
    if (force) setRefreshing(true);
    else setDeadlinesLoading(true);
    try {
      const data = force
        ? await refreshDashboardOverview()
        : await getDashboardOverview(false);
      setDeadlines(data.deadlines.slice(0, 4));
      setContacts(data.contacts.slice(0, 8));
      setLastRefreshed(new Date(data.updated_at * 1000));
    } catch {
      setDeadlines([]);
      setContacts([]);
    } finally {
      setDeadlinesLoading(false);
      setRefreshing(false);
    }
  };

  const openContactDetail = async (contact: ContactOverview) => {
    const when = contact.last_seen
      ? new Date(contact.last_seen * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Unknown time';
    setContactPopup({
      title: contact.name,
      summary: 'Generating AI summary...',
      detail: contact.context || 'Fetching recent interactions...',
      when,
      loading: true,
    });
    try {
      const summary = await summarizeContact(contact.name);
      setContactPopup({
        title: contact.name,
        summary,
        detail: 'AI generated summary based on recent interactions.',
        when,
        loading: false,
      });
    } catch (e) {
      setContactPopup({
        title: contact.name,
        summary: contact.context || 'Communication activity detected.',
        detail: `Could not fetch AI summary: ${e instanceof Error ? e.message : String(e)}`,
        when,
        loading: false,
      });
    }
  };

  useEffect(() => {
    fetchDashboardData(false);
  }, []);

  // --- View Render Logic ---

  if (viewMode === 'goals') {
    return (
      <GoalsManager 
        goals={goals} 
        onAdd={addGoal} 
        onDelete={deleteGoal} 
        onBack={() => setViewMode('grid')} 
      />
    );
  }

  if (viewMode === 'news') {
    return (
      <NewsManager onBack={() => setViewMode('grid')} />
    );
  }

  // Default Grid View
  return (
    <div className="flex flex-col h-full">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between px-4 md:px-8 pt-2 pb-6">
        <div>
           <h1 className="text-2xl font-bold text-white tracking-tight">Home</h1>
           <p className="text-xs text-gray-500">
             {lastRefreshed
               ? `Last updated ${lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
               : 'System Nominal. Welcome back.'}
           </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#161616] border border-[#262626] text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-all text-xs font-bold uppercase tracking-wider shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button 
            onClick={() => setShowAlerter(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#161616] border border-[#262626] text-amber-500 hover:bg-amber-500/10 hover:border-amber-500/30 transition-all text-xs font-bold uppercase tracking-wider shadow-sm"
          >
            <AlertTriangle size={14} />
            System Check
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 px-4 md:px-8 pb-8 animate-in fade-in zoom-in duration-500">
        
        {/* --- TOP ROW --- */}
        
        {/* 1. LeetCode Card (1 col) */}
        <LeetCodeCard />

        {/* 2. Fitness Card (1 col) */}
        <FitnessCard />

        {/* 3. Daily Focus / Goals (2 cols) */}
        <GoalsCard 
          goals={goals} 
          onToggle={toggleGoal} 
          onEdit={() => setViewMode('goals')}
        />


        {/* --- MIDDLE ROW --- */}

        {/* 4. Smart Briefing / News (2 cols) */}
        <NewsCard onEdit={() => setViewMode('news')} />

        {/* 5. Assignments from Automation deadlines (1 col) */}
        <Card title="Assignments" icon={GraduationCap} className="col-span-1">
          <div className="flex flex-col justify-center h-full gap-3">
            {deadlinesLoading ? (
              <div className="flex items-center gap-2 text-gray-500 text-xs">
                <Loader2 size={14} className="animate-spin" />
                Loading...
              </div>
            ) : deadlines.length === 0 ? (
              <p className="text-xs text-gray-600">No active deadlines detected.</p>
            ) : (
              deadlines.map((task, i) => {
                const isUrgent = task.status?.toLowerCase().includes('urgent') ||
                  task.due_date?.toLowerCase().includes('tomorrow') ||
                  task.due_date?.toLowerCase().includes('today');
                return (
                  <div
                    key={`${task.title}-${i}`}
                    className={`flex flex-col p-3 bg-[#0a0a0a] rounded-lg border transition-colors gap-2 ${
                      isUrgent ? 'border-[#262626] hover:border-red-500/30' : 'border-[#262626] hover:border-blue-500/20'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isUrgent ? (
                        <>
                          <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)] flex-shrink-0" />
                          <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Urgent</span>
                        </>
                      ) : (
                        <CalendarClock size={12} className="text-amber-400 flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-gray-200 leading-tight line-clamp-2">{task.title}</span>
                      <span className="text-[11px] text-gray-500 mt-1">
                        {task.due_date || 'No due date'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* 6. Desktop Cleaner (1 col) */}
        <Card title="Cleaner" icon={HardDrive} className="col-span-1">
          <div 
            className="h-full border-2 border-dashed border-[#333] rounded-lg flex flex-col items-center justify-center p-2 transition-colors hover:border-gray-500 hover:bg-[#262626]/30 cursor-pointer group text-center"
          >
              <div className="p-2 bg-[#262626] rounded-full mb-2 group-hover:scale-110 transition-transform shadow-lg">
                  <HardDrive size={18} className="text-gray-400 group-hover:text-white" />
              </div>
              <p className="text-xs font-medium text-gray-300">Drag Files</p>
              <p className="text-[10px] text-gray-500 mt-0.5">Auto-sort</p>
          </div>
        </Card>


        {/* --- BOTTOM ROW --- */}

        {/* 7. Email Gatekeeper (2 cols) */}
        <Card title="Gatekeeper" icon={Mail} className="col-span-1 md:col-span-2">
          <div className="flex flex-col items-center justify-center h-full py-2">
            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center mb-2">
              <CheckCircle size={24} className="text-blue-500 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
            </div>
            <h2 className="text-lg font-bold text-white mb-0.5">Inbox Zero</h2>
            <p className="text-xs text-gray-500">You are all caught up.</p>
          </div>
        </Card>

        {/* 8. Projects Hub (2 cols) */}
        <ProjectsCard />

        {/* --- BOTTOM ROW 2 --- */}

        {/* 9. Who You Texted (4 cols) */}
        <Card 
          title="Who You Texted" 
          icon={MessageCircle} 
          className="col-span-1 md:col-span-4"
          action={
            <div className="flex items-center gap-3">
              {lastRefreshed && (
                <span className="text-[10px] text-gray-600">
                  last synced {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              <button
                onClick={() => fetchDashboardData(true)}
                disabled={refreshing}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#1a1a1a] border border-[#333] text-gray-400 hover:text-white hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all text-[10px] font-medium disabled:opacity-50"
              >
                <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
                Sync
              </button>
            </div>
          }
        >
          {contacts.length === 0 ? (
            <p className="text-xs text-gray-600 px-1">No communication contacts detected yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {contacts.map((contact, i) => (
                <button
                  key={`${contact.name}-${i}`}
                  onClick={() => openContactDetail(contact)}
                  className="flex items-start gap-3 p-3 bg-[#0a0a0a] rounded-lg border border-[#262626] hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all text-left cursor-pointer group"
                >
                  <div className="mt-0.5 flex-shrink-0">
                    <MessageCircle size={14} className="text-emerald-400 group-hover:text-emerald-300" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-gray-200 truncate group-hover:text-white">{contact.name}</span>
                    <span className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">
                      {contact.context || 'No message context'}
                      {contact.last_seen ? ` - ${new Date(contact.last_seen * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                    </span>
                    <span className="text-[10px] text-emerald-500/60 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Click to view details</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Task Alerter Modal */}
      <TaskAlerter 
        isOpen={showAlerter} 
        onClose={() => setShowAlerter(false)} 
        pendingGoals={goals.filter(g => !g.completed)}
        onMigrate={handleMigrate}
      />

      {/* Contact Detail Modal */}
      <AnimatePresence>
        {contactPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4"
            onClick={() => setContactPopup(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 16 }}
              transition={{ type: 'spring', duration: 0.35 }}
              className="w-full max-w-md bg-[#0f0f0f] border border-[#2a2a2a] rounded-2xl p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <MessageCircle size={16} className="text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{contactPopup.title}</h3>
                    {contactPopup.when && (
                      <p className="text-[10px] text-gray-500">Last seen: {contactPopup.when}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setContactPopup(null)}
                  className="p-1.5 rounded-lg hover:bg-[#1f1f1f] text-gray-500 hover:text-white transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Summary */}
              <div className="bg-[#161616] border border-[#222] rounded-xl p-4 max-h-[55vh] overflow-y-auto">
                {contactPopup.loading ? (
                  <div className="flex items-center gap-2 text-gray-500 text-xs">
                    <Loader2 size={14} className="animate-spin text-emerald-400" />
                    <span>Generating AI summary...</span>
                  </div>
                ) : (
                  <div className="text-sm text-gray-300 leading-relaxed [&>p]:mb-3 [&>h3]:text-white [&>h3]:font-semibold [&>h3]:mb-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3 [&_strong]:text-white">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {contactPopup.summary}
                    </ReactMarkdown>
                  </div>
                )}
              </div>

              {/* Footer detail */}
              {contactPopup.detail && !contactPopup.loading && (
                <p className="mt-3 text-[11px] text-gray-500 leading-relaxed">{contactPopup.detail}</p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
