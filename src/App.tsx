import React, { useState, useEffect, useRef } from 'react';
import { 
  PlayerData, 
  Skill, 
  Job, 
  Title,
  Belief,
  Quest, 
  TimelogData,
  TagConfig,
  StatKey
} from './types';
import { 
  INITIAL_STATS, 
  INITIAL_PLAYER_DATA,
  INITIAL_SKILLS,
  INITIAL_JOBS,
  INITIAL_TITLES,
  INITIAL_BELIEFS,
  INITIAL_QUESTS,
  INITIAL_TAG_CONFIGS,
  MAX_SKILL_HOURS,
  getLevelFromStats
} from './constants';
import { dbService } from './services/db';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { usePlayer } from './contexts/PlayerContext';
import Dashboard from './components/Dashboard';
import PlayerStatus from './components/PlayerStatus';
import SkillsPage from './components/SkillsPage';
import QuestsPage from './components/QuestsPage';
import JobsPage from './components/JobsPage';
import TimelogPage from './components/TimelogPage';
import Background from './components/Background';
import Instructions from './components/Instructions';
import Auth from './components/Auth';
import Walkthrough from './components/Walkthrough';
import { Loader2, LogOut, Settings, ExternalLink, AlertTriangle, Download, Upload, WifiOff, Coffee, X } from 'lucide-react';

type Page = 'landing' | 'status' | 'skills' | 'quests' | 'jobs' | 'timelog' | 'instructions';

const App: React.FC = () => {
  const {
    player, setPlayer,
    skills, setSkills,
    jobs, setJobs,
    titles, setTitles,
    beliefs, setBeliefs,
    quests, setQuests,
    timelog, setTimelog,
    tagConfigs, setTagConfigs,
    isDirty, setIsDirty,
    loading, setLoading, loadData, saveData
  } = usePlayer();

  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [prevPage, setPrevPage] = useState<Page | null>(null);
  const [session, setSession] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [isGuest, setIsGuest] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [hasSeenWalkthrough, setHasSeenWalkthrough] = useState(() => {
    return localStorage.getItem('has_seen_walkthrough') === 'true';
  });
  
  // Audio State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem('system_volume');
    return saved ? parseFloat(saved) : 0.5;
  });

  // Auth & Data Sync
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data?.type === 'SUPABASE_AUTH_SUCCESS') {
        const { session: remoteSession } = event.data;
        if (remoteSession) {
          // Manually set the session in the iframe's memory
          const { data, error } = await supabase.auth.setSession({
            access_token: remoteSession.access_token,
            refresh_token: remoteSession.refresh_token
          });
          
          if (!error && data.session) {
            setSession(data.session);
            fetchData(data.session.user.id);
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (session && !hasSeenWalkthrough && !loading) {
      // Check if user is new (e.g., level 1 and no custom data)
      if (player.level === 1 && skills.length <= 4 && quests.length <= 2) {
        setShowWalkthrough(true);
      }
    }
  }, [session, hasSeenWalkthrough, loading]);

  const handleCloseWalkthrough = () => {
    setShowWalkthrough(false);
    setHasSeenWalkthrough(true);
    localStorage.setItem('has_seen_walkthrough', 'true');
  };

  const handleRestartWalkthrough = () => {
    setShowWalkthrough(true);
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        // Handle OAuth popup closure
        if (window.opener && window.opener !== window) {
          // Get the full session to beam it back to the iframe
          supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
              try {
                window.opener.postMessage({ 
                  type: 'SUPABASE_AUTH_SUCCESS', 
                  session: session 
                }, window.location.origin);
              } catch (e) {
                console.error('Failed to post message to opener:', e);
              }
            }
            window.close();
          });
          return;
        }

        // If user exists, we still need the session for the UI state
        supabase.auth.getSession().then(({ data: { session } }) => {
          setSession(session);
          if (session) fetchData(session.user.id);
          else setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchData(session.user.id);
      else {
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const saveTimeoutRef = useRef<any>(null);

  // Auto-sync when coming back online
  useEffect(() => {
    if (!isOffline && isDirty && session) {
      saveUserData(session.user.id);
    }
  }, [isOffline]);

  const fetchData = async (userId: string) => {
    await loadData(userId, isOffline);
    if (userId !== 'guest_user' && !player.username) {
      setShowUsernameModal(true);
    }
  };

  const saveUserData = async (userId: string) => {
    await saveData(userId);
  };

  // Handle tab close / navigation
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && session) {
        // Trigger an immediate save attempt. 
        // Note: Modern browsers may not wait for the async save to finish,
        // but this is the best effort we can make.
        saveUserData(session.user.id);
        
        // Standard warning for unsaved changes
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, session, player, skills, jobs, titles, beliefs, quests, timelog, tagConfigs]);

  // Sync to Supabase on changes with debounce
  useEffect(() => {
    if (session && !loading) {
      setIsDirty(true);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      
      saveTimeoutRef.current = setTimeout(() => {
        saveUserData(session.user.id);
      }, 2000); // 2 second debounce for general changes
      
      return () => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      };
    }
  }, [player, skills, jobs, titles, beliefs, quests, timelog, tagConfigs]);

  // Level Calculation
  useEffect(() => {
    const totalStats = (Object.values(player.stats) as number[]).reduce((a, b) => a + b, 0);
    const newLevel = getLevelFromStats(totalStats);
    if (newLevel !== player.level) {
      setPlayer(prev => ({ ...prev, level: newLevel }));
    }
  }, [player.stats]);

  // Apply Theme
  useEffect(() => {
    if (player.themeColor) {
      document.documentElement.setAttribute('data-theme', player.themeColor);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [player.themeColor]);

  // Audio Control
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Autoplay blocked", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, volume]);

  const toggleMusic = () => setIsPlaying(!isPlaying);
  const handleVolumeChange = (v: number) => setVolume(v);

  const navigateTo = (page: Page) => {
    setPrevPage(currentPage);
    setCurrentPage(page);
  };

  const goBack = () => {
    if (prevPage) {
      setCurrentPage(prevPage);
      setPrevPage(null);
    } else {
      setCurrentPage('landing');
    }
  };

  const handleLogout = async () => {
    if (isGuest) {
      setIsGuest(false);
      setSession(null);
      setCurrentPage('landing');
      return;
    }
    await supabase.auth.signOut();
    setCurrentPage('landing');
  };

  const handleDeleteAccount = async () => {
    if (!session) return;
    setIsDeleting(true);
    try {
      await dbService.deleteAccount(session.user.id);
      setSession(null);
      setCurrentPage('landing');
      setShowDeleteConfirm(false);
    } catch (err) {
      console.error('Error deleting account:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="relative w-full h-screen overflow-hidden text-slate-100 selection:bg-system-accent/30">
        <Background />
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-system-bg-panel/80 backdrop-blur-xl border border-amber-500/30 rounded-2xl p-8 system-border-glow">
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mb-4 border border-amber-500/20">
                <Settings className="w-8 h-8 text-amber-400" />
              </div>
              <h2 className="text-2xl font-orbitron font-bold text-amber-400 system-glow">CONFIGURATION REQUIRED</h2>
              <p className="text-slate-400 text-sm mt-2 text-center">
                The System requires Supabase credentials to synchronize your neural data.
              </p>
            </div>
            
            <div className="space-y-4 bg-system-bg-panel/50 p-4 rounded-lg border border-system-border mb-6">
              <p className="text-xs text-slate-300 leading-relaxed">
                Please set the following environment variables in your project settings:
              </p>
              <ul className="text-[10px] font-mono text-system-accent space-y-1">
                <li>VITE_SUPABASE_URL</li>
                <li>VITE_SUPABASE_ANON_KEY</li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <a 
                href="https://supabase.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full bg-system-bg-panel hover:bg-system-bg-panel/80 text-white font-orbitron py-3 rounded-lg transition-all border border-system-border flex items-center justify-center gap-2 text-sm"
              >
                <ExternalLink className="w-4 h-4" />
                GET SUPABASE KEYS
              </a>
            </div>
            
            <p className="mt-4 text-[10px] text-slate-500 text-center uppercase tracking-widest">
              System Status: Offline / Awaiting Link
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleGuestMode = () => {
    setIsGuest(true);
    setSession({ user: { id: 'guest_user' } });
    fetchData('guest_user');
  };

  const exportData = () => {
    const data = {
      player,
      skills,
      jobs,
      titles,
      beliefs,
      quests,
      timelog,
      tagConfigs,
      exportDate: new Date().toISOString(),
      version: '2.5'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neural_profile_${player.username || 'player'}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.player) setPlayer(data.player);
        if (data.skills) setSkills(data.skills);
        if (data.jobs) setJobs(data.jobs);
        if (data.titles) setTitles(data.titles);
        if (data.beliefs) setBeliefs(data.beliefs);
        if (data.quests) setQuests(data.quests);
        if (data.timelog) setTimelog(data.timelog);
        if (data.tagConfigs) setTagConfigs(data.tagConfigs);
        
        setShowUsernameModal(false);
        setIsDirty(true);
        
        // If not logged in, start a guest session
        if (!session) {
          handleGuestMode();
        }
        
        alert('Neural Profile Synchronized Successfully.');
      } catch (err) {
        console.error('Import failed:', err);
        alert('Failed to parse neural data. File may be corrupted.');
      }
    };
    reader.readAsText(file);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-system-bg-base text-system-accent">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <p className="font-orbitron animate-pulse uppercase tracking-[0.2em]">Synchronizing with System...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="relative w-full h-screen overflow-hidden text-slate-100 selection:bg-system-accent/30">
        <Background themeColor={player.themeColor} />
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-4">
          <Auth 
            onSuccess={() => {}} 
            onGuestMode={handleGuestMode}
            onImport={importData}
          />
        </div>
      </div>
    );
  }

  const handleSetUsername = () => {
    if (tempUsername.trim()) {
      setPlayer(prev => ({ ...prev, username: tempUsername.trim() }));
      setShowUsernameModal(false);
    }
  };

  const handleQuestOutcome = (quest: Quest, outcome: 'completed' | 'failed') => {
    const statToUpdate = outcome === 'completed' ? quest.rewardStat : quest.penaltyStat;
    const points = outcome === 'completed' ? quest.rewardPoints : quest.penaltyPoints;

    const newLogEntry = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      questId: quest.id,
      questTitle: quest.title,
      outcome,
      timestamp: new Date().toISOString(),
      rewardPoints: outcome === 'completed' ? quest.rewardPoints : undefined,
      rewardStat: outcome === 'completed' ? quest.rewardStat : undefined,
      penaltyPoints: outcome === 'failed' ? quest.penaltyPoints : undefined,
      penaltyStat: outcome === 'failed' ? quest.penaltyStat : undefined,
    };

    setPlayer(prev => {
      const nextStats = { ...prev.stats };
      if (statToUpdate && points) {
        nextStats[statToUpdate] = Math.max(1, prev.stats[statToUpdate] + (outcome === 'completed' ? points : -points));
      }

      const updatedPlayer = {
        ...prev,
        stats: nextStats,
        lastStatIncrease: outcome === 'completed' && statToUpdate ? {
          ...(prev.lastStatIncrease || {}),
          [statToUpdate]: new Date().toISOString()
        } : prev.lastStatIncrease,
        questLog: [newLogEntry, ...(prev.questLog || [])].slice(0, 100)
      };

      // Trigger immediate save for critical outcomes
      if (session) {
        saveUserData(session.user.id);
      }

      return updatedPlayer;
    });
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'status': return <PlayerStatus onBack={goBack} />;
      case 'skills': return <SkillsPage onBack={goBack} />;
      case 'quests': return <QuestsPage onBack={goBack} onQuestOutcome={handleQuestOutcome} />;
      case 'jobs': return <JobsPage onBack={goBack} />;
      case 'timelog': return <TimelogPage onBack={goBack} />;
      case 'instructions': return <Instructions onBack={goBack} onSupport={() => setShowSupportModal(true)} />;
      default: return (
        <Dashboard 
          navigateTo={navigateTo} 
          isPlaying={isPlaying}
          onToggleMusic={toggleMusic}
          volume={volume}
          onVolumeChange={handleVolumeChange}
          onStartWalkthrough={handleRestartWalkthrough}
        />
      );
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden text-slate-100 selection:bg-system-accent/30">
      <Background themeColor={player.themeColor} />
      <audio 
        ref={audioRef} 
        src="https://raw.githubusercontent.com/DavidAnand02/System-V19/d15236bf714c2d44685f0d98eb9fa4eae587808a/Atmosphere%20Phonk%20by%20Alexi%20Action%20(No%20Copyright%20Music)Passion.mp3" 
        loop 
      />
      
      {/* Walkthrough Overlay */}
      {showWalkthrough && (
        <Walkthrough 
          onClose={handleCloseWalkthrough} 
          onNavigate={(page) => navigateTo(page as Page)} 
        />
      )}

      {/* Username Setup Modal */}
      {showUsernameModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-system-bg-base/95 backdrop-blur-xl animate-in fade-in zoom-in duration-500">
          <div className="bg-system-bg-panel border border-system-accent/50 p-8 rounded-3xl max-w-sm w-full shadow-2xl space-y-6 text-center system-border-glow">
            <div className="p-3 bg-system-accent/10 rounded-full w-fit mx-auto text-system-accent">
              <Settings className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-orbitron text-slate-100 uppercase tracking-widest">IDENTITY INITIALIZATION</h3>
              <p className="text-xs text-slate-400 font-light leading-relaxed">
                The System requires a unique identifier to synchronize your neural profile. Enter your chosen alias.
              </p>
            </div>
            <div className="space-y-4">
              <input 
                type="text"
                value={tempUsername}
                onChange={(e) => setTempUsername(e.target.value)}
                placeholder="ENTER ALIAS..."
                className="w-full bg-system-bg-panel/50 border border-system-border rounded-xl px-4 py-3 text-center font-orbitron text-sm text-system-accent focus:border-system-accent outline-none transition-all"
                onKeyDown={(e) => e.key === 'Enter' && handleSetUsername()}
              />
              <button 
                onClick={handleSetUsername}
                disabled={!tempUsername.trim()}
                className="w-full py-3 bg-system-accent text-slate-900 font-orbitron text-xs rounded-xl hover:bg-system-accent/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-system-accent/20"
              >
                INITIALIZE LINK
              </button>
              
              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-system-border"></div></div>
                <div className="relative flex justify-center text-[8px] uppercase tracking-[0.3em]"><span className="bg-system-bg-panel px-2 text-slate-500">OR</span></div>
              </div>

              <label className="w-full py-3 bg-system-bg-panel border border-system-border text-slate-300 font-orbitron text-[10px] rounded-xl hover:bg-system-accent/5 hover:text-system-accent transition-all cursor-pointer flex items-center justify-center gap-2">
                <Upload className="w-3 h-3" />
                IMPORT NEURAL DATA (.JSON)
                <input type="file" accept=".json" onChange={importData} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar with Logout & Delete */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className={`w-2 h-2 rounded-full animate-pulse ${isOffline ? 'bg-amber-500' : 'bg-system-accent'}`} />
          <span className="text-[10px] font-orbitron text-slate-500 uppercase tracking-[0.2em] hidden xs:block">
            {isOffline 
              ? (isDirty ? 'Offline: Sync Pending' : 'Offline Mode Active') 
              : 'System Interface v2.5'}
          </span>
          {isOffline && <WifiOff className="w-3 h-3 text-amber-500" />}
        </div>
        <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto">
          <button 
            onClick={() => setShowSupportModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-system-accent/10 border border-system-accent/20 rounded-full text-[9px] sm:text-[10px] font-orbitron text-system-accent hover:bg-system-accent hover:text-white transition-all uppercase tracking-wider"
            title="Support the Developer"
          >
            <Coffee className="w-3 h-3" />
            <span className="hidden xxs:inline">Support</span>
          </button>
          <button 
            onClick={exportData}
            className="flex items-center gap-2 px-3 py-1.5 bg-system-bg-panel/50 border border-system-border rounded-full text-[9px] sm:text-[10px] font-orbitron text-slate-400 hover:text-system-accent hover:border-system-accent/30 transition-all uppercase tracking-wider"
            title="Export Data"
          >
            <Download className="w-3 h-3" />
            <span className="hidden xxs:inline">Export</span>
          </button>
          <button 
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 rounded-full text-[9px] sm:text-[10px] font-orbitron text-rose-400 hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-all uppercase tracking-wider"
            title="Delete Account"
          >
            <AlertTriangle className="w-3 h-3" />
            <span className="hidden xxs:inline">Purge</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 bg-system-bg-panel/50 border border-system-border rounded-full text-[9px] sm:text-[10px] font-orbitron text-slate-400 hover:text-system-accent hover:border-system-accent/30 transition-all uppercase tracking-wider"
          >
            <LogOut className="w-3 h-3" />
            <span className="hidden xxs:inline">Disconnect</span>
          </button>
        </div>
      </div>

      {/* Support Drawer (Neural Support Protocol) */}
      {showSupportModal && (
        <div 
          className="fixed inset-0 z-[100] flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in duration-500"
          onClick={(e) => e.target === e.currentTarget && setShowSupportModal(false)}
        >
          <div className="w-full max-w-[380px] bg-system-bg-panel border-l border-system-accent/30 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] flex flex-col h-full animate-in slide-in-from-right duration-500 ease-out relative">
            {/* System Header */}
            <div className="p-4 border-b border-system-accent/20 flex items-center justify-between bg-black/60">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Coffee className="w-5 h-5 text-system-accent" />
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-system-accent rounded-full animate-pulse shadow-[0_0_8px_#00f2ff]"></div>
                </div>
                <div>
                  <h2 className="text-[10px] font-orbitron text-white tracking-[0.3em] uppercase">Neural Support</h2>
                  <p className="text-[7px] text-system-accent/50 font-mono uppercase tracking-widest">Protocol: AIS-CONTRIB-V1</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSupportModal(false)}
                className="p-2 hover:bg-system-accent/10 rounded-full text-slate-500 hover:text-system-accent transition-all group"
              >
                <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>
            
            {/* Viewport for Ko-fi Widget - Precision Sized & Cropped */}
            <div className="flex-1 bg-white relative overflow-hidden">
              {/* Subtle inner shadow to blend the white iframe into the dark frame */}
              <div className="absolute inset-0 pointer-events-none z-10 shadow-[inset_0_0_20px_rgba(0,0,0,0.1)]"></div>
              
              <iframe 
                id='kofiframe' 
                src='https://ko-fi.com/architect01/?hidefeed=true&widget=true&embed=true&preview=true' 
                style={{ 
                  border: 'none', 
                  width: '140%', 
                  height: '100%',
                  marginLeft: '-18%',
                }} 
                title='architect01'
                className="animate-in fade-in duration-700 delay-200"
              />
            </div>
            
            {/* System Footer */}
            <div className="p-4 bg-black border-t border-system-accent/20 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-emerald-500 shadow-[0_0_5px_#10b981]"></div>
                <p className="text-[8px] text-slate-500 font-orbitron uppercase tracking-[0.4em]">Secure External Handshake Active</p>
              </div>
              <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-system-accent/20 to-transparent"></div>
              <p className="text-[7px] text-slate-700 font-mono uppercase tracking-[0.2em]">System Architecture Support // 2026</p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-system-bg-base/90 backdrop-blur-md animate-in fade-in">
          <div className="bg-system-bg-panel border border-rose-500/50 p-8 rounded-3xl max-w-sm w-full shadow-2xl space-y-6 text-center system-border-glow">
            <div className="p-3 bg-rose-500/10 rounded-full w-fit mx-auto text-rose-400">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-orbitron text-slate-100 uppercase tracking-widest">CRITICAL ACTION</h3>
              <p className="text-xs text-slate-400 font-light leading-relaxed">
                You are about to initiate a full system purge. All progress, stats, and logs will be permanently erased from the matrix.
              </p>
            </div>
            <div className="flex flex-col space-y-3">
              <button 
                onClick={handleDeleteAccount} 
                disabled={isDeleting}
                className="w-full py-3 bg-rose-500 text-white font-orbitron text-xs rounded-xl hover:bg-rose-600 transition-colors flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    PURGING...
                  </>
                ) : (
                  'CONFIRM SYSTEM PURGE'
                )}
              </button>
              <button 
                onClick={() => setShowDeleteConfirm(false)} 
                disabled={isDeleting}
                className="w-full py-3 bg-system-bg-panel text-slate-400 font-orbitron text-xs rounded-xl border border-system-border hover:text-white transition-colors"
              >
                ABORT MISSION
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="main-content" className="relative z-10 w-full h-full flex flex-col items-center p-4 pt-20 md:p-8 md:pt-24 overflow-y-auto scrollbar-hide">
        {renderPage()}
      </div>
    </div>
  );
};

export default App;
