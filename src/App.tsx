import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { ChatPage } from './components/Chat/ChatPage';
import { Timeline } from './components/Timeline/Timeline';
import { SettingsModal } from './components/Settings/SettingsModal';
import { AppShell } from './components/Layout/AppShell';

// Allentire
import { GlobalWidgets } from './components/Allentire/GlobalWidgets';
import { useNavStore } from './store/useNavStore';

// Allentire Views
import { DashboardView as HomeView } from './views/DashboardView';
import { CodeView as LeetQuest } from './views/CodeView';
import { BrainView as BrainFlow } from './views/BrainView';
import { ScheduleView as FocusSchedule } from './views/ScheduleView';
import { ZenView as ZenSpace } from './views/ZenView';
import { DiaryView } from './views/DiaryView';

export type PageType = 'chat' | 'timeline' | 'diary' | 'settings' | 'command-center' | 'leet-quest' | 'brain-flow' | 'schedule' | 'zen';
const PAGE_STORAGE_KEY = 'intentflow_active_page';

function loadInitialPage(): PageType {
  try {
    const raw = localStorage.getItem(PAGE_STORAGE_KEY);
    const validPages: PageType[] = ['chat', 'timeline', 'diary', 'command-center', 'leet-quest', 'brain-flow', 'schedule', 'zen'];
    if (validPages.includes(raw as PageType)) {
      return raw as PageType;
    }
  } catch {
    // ignore storage errors
  }
  return 'chat';
}

function App() {
  const [activePage, setActivePage] = useState<PageType>(loadInitialPage);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatPrompt, setChatPrompt] = useState<string | undefined>();

  const handleNavigate = (page: PageType) => {
    if (page === 'settings') {
      setSettingsOpen(true);
    } else {
      setActivePage(page);
      if (page !== 'chat') {
        setChatPrompt(undefined);
      }
    }
  };

  const handleChatWithPrompt = (prompt: string) => {
    setChatPrompt(prompt);
    setActivePage('chat');
  };

  // Sync Allentire Navigation State
  const activeTab = useNavStore((state) => state.activeTab);
  useEffect(() => {
    const pageMapping: Record<string, PageType> = {
      'dashboard': 'command-center',
      'code': 'leet-quest',
      'brain': 'brain-flow',
      'schedule': 'schedule',
      'zen': 'zen'
    };
    if (pageMapping[activeTab]) {
      setActivePage(pageMapping[activeTab]);
    }
  }, [activeTab]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    const setup = async () => {
      unlisten = await listen<string>('tray:navigate', (event) => {
        const page = event.payload;
        if (page === 'chat') {
          setActivePage('chat');
          return;
        }
        if (page === 'home') {
          setActivePage('chat');
          return;
        }
      });
    };
    setup();
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  useEffect(() => {
    if (activePage === 'settings') return;
    try {
      localStorage.setItem(PAGE_STORAGE_KEY, activePage);
    } catch {
      // ignore storage errors
    }
  }, [activePage]);

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={handleNavigate}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      >
        {activePage === 'chat' && (
          <ChatPage initialPrompt={chatPrompt} />
        )}
        {activePage === 'timeline' && (
          <div className="max-w-5xl mx-auto px-6 py-8">
            <Timeline />
          </div>
        )}
        {activePage === 'diary' && (
          <DiaryView />
        )}
        {activePage === 'command-center' && <HomeView />}
        {activePage === 'leet-quest' && <LeetQuest />}
        {activePage === 'brain-flow' && <BrainFlow />}
        {activePage === 'schedule' && <FocusSchedule />}
        {activePage === 'zen' && <ZenSpace />}
      </AppShell>

      <GlobalWidgets />

      {/* Settings Overlay */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}

export default App;
