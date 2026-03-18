
import React, { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import { ICONS } from '../constants';
import { INSPIRATIONAL_QUOTES } from '../constants';
import { usePlayer } from '../contexts/PlayerContext';

interface DashboardProps {
  navigateTo: (page: any) => void;
  isPlaying: boolean;
  onToggleMusic: () => void;
  volume: number;
  onVolumeChange: (v: number) => void;
  onStartWalkthrough: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  navigateTo, 
  isPlaying, 
  onToggleMusic, 
  volume, 
  onVolumeChange,
  onStartWalkthrough
}) => {
  const { player, setPlayer } = usePlayer();
  const [advice, setAdvice] = useState<string>("");
  const [showThemePanel, setShowThemePanel] = useState(false);

  useEffect(() => {
    const randomQuote = INSPIRATIONAL_QUOTES[Math.floor(Math.random() * INSPIRATIONAL_QUOTES.length)];
    setAdvice(randomQuote);
  }, [player.level]);

  return (
    <div className="max-w-xl w-full flex flex-col items-center space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row justify-between w-full items-center sm:items-start gap-6 mb-2">
        <div className="flex flex-col gap-3 items-center sm:items-start">
          <div className="flex gap-3" id="nav-dashboard">
            <button 
              onClick={() => navigateTo('instructions')}
              className="p-2.5 rounded-full border border-system-accent/30 text-system-accent hover:bg-system-accent/10 transition-all w-fit shadow-lg shadow-system-accent/5"
              title="Instructions"
            >
              <ICONS.Info className="w-5 h-5" />
            </button>
            <button 
              onClick={onStartWalkthrough}
              className="p-2.5 rounded-full border border-system-accent/30 text-system-accent hover:bg-system-accent/10 transition-all w-fit shadow-lg shadow-system-accent/5"
              title="Guided Walkthrough"
            >
              <Play className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setShowThemePanel(!showThemePanel)}
              className={`p-2.5 rounded-full border transition-all w-fit shadow-lg ${showThemePanel ? 'bg-system-accent text-system-bg-base border-system-accent shadow-system-accent/20' : 'border-system-accent/30 text-system-accent hover:bg-system-accent/10 shadow-system-accent/5'}`}
              title="System Theme"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.39 2.3-1 .43-.44.49-1.01.29-1.5-.31-.75-.1-1.56.51-2.09.56-.49 1.34-.69 2.05-.51.55.15 1.07.12 1.55-.29.61-.51 1-1.28 1-2.1 0-5.5-4.5-10-10-10Z"/></svg>
            </button>
          </div>
          
          {/* Theme Selection Panel */}
          {showThemePanel && (
            <div className="mt-2 p-4 bg-system-bg-panel border border-system-accent/30 rounded-2xl backdrop-blur-2xl animate-in slide-in-from-top-2 duration-300 z-50 shadow-2xl ring-1 ring-white/5">
              <div className="text-[10px] font-orbitron text-system-accent uppercase tracking-widest mb-3 text-center sm:text-left">Neural Interface Theme</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cyan', name: 'Cyan', color: 'bg-[#22d3ee]' },
                  { id: 'emerald', name: 'Emerald', color: 'bg-[#34d399]' },
                  { id: 'amber', name: 'Amber', color: 'bg-[#fbbf24]' },
                  { id: 'rose', name: 'Rose', color: 'bg-[#fb7185]' },
                  { id: 'violet', name: 'Violet', color: 'bg-[#a78bfa]' },
                  { id: 'blue', name: 'Blue', color: 'bg-[#60a5fa]' },
                ].map((theme) => (
                  <button
                    key={theme.id}
                    onClick={() => setPlayer(prev => ({ ...prev, themeColor: theme.id === 'cyan' ? undefined : theme.id }))}
                    className={`
                      flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-all
                      ${(player.themeColor === theme.id || (!player.themeColor && theme.id === 'cyan'))
                        ? 'bg-system-accent/20 border-system-accent'
                        : 'bg-system-bg-panel border-system-border hover:border-system-accent/50'}
                    `}
                  >
                    <div className={`w-4 h-4 rounded-full ${theme.color} shadow-sm`} />
                    <span className={`text-[8px] font-orbitron text-system-text-muted uppercase tracking-tighter`}>
                      {theme.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col items-center sm:items-end group/music">
          <div className="text-[10px] text-system-accent font-orbitron uppercase tracking-widest opacity-60">Atmospheric Background</div>
          
          <div className="flex items-center space-x-3 mt-2">
            <div className="flex items-center space-x-2 bg-system-bg-panel/40 px-3 py-1.5 rounded-full border border-system-border sm:opacity-0 sm:group-hover/music:opacity-100 transition-all duration-300 backdrop-blur-sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-system-text-muted"><path d="M11 5L6 9H2v6h4l5 4V5z"></path></svg>
              <input 
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="w-16 h-1 accent-system-accent bg-system-bg-panel rounded-lg cursor-pointer appearance-none"
              />
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-system-text-muted"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            </div>
            
            <button 
              onClick={onToggleMusic}
              className={`text-[10px] px-4 py-1.5 rounded-full border transition-all duration-300 font-orbitron tracking-tight ${isPlaying ? 'bg-system-accent/20 border-system-accent/50 text-system-accent shadow-[0_0_15px_var(--system-accent-glow)]' : 'bg-system-bg-panel/40 border-system-border text-system-text-muted hover:text-system-text'}`}
            >
              {isPlaying ? 'PAUSE PHONK' : 'PLAY PHONK'}
            </button>
          </div>
        </div>
      </div>

      <header className="text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-orbitron font-bold system-glow text-system-accent tracking-tighter uppercase">
          WELCOME {player.username || 'PLAYER'}
        </h1>
        <p className="text-system-text-muted text-sm md:text-base font-light italic">
          "You now have the qualifications to begin."
        </p>
      </header>

      <div id="dashboard-advice" className="w-full bg-system-bg-panel p-6 rounded-2xl border border-system-accent/20 backdrop-blur-md relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-system-accent/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-system-accent/10 transition-all duration-1000"></div>
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-orbitron text-system-text">System Notification</h2>
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 rounded-full bg-system-accent animate-pulse"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-system-accent/50 animate-pulse delay-75"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-system-accent/20 animate-pulse delay-150"></div>
            </div>
          </div>
          <p className="text-sm text-system-accent/80 leading-relaxed font-light">
            {advice}
          </p>
        </div>
      </div>

      <nav id="dashboard-nav" className="grid grid-cols-2 gap-4 w-full">
        <MenuButton id="nav-status" label="Status" onClick={() => navigateTo('status')} icon={<ICONS.Star />} />
        <MenuButton id="nav-jobs" label="Jobs" onClick={() => navigateTo('jobs')} icon={<ICONS.Sword />} />
        <MenuButton id="nav-skills" label="Skills" onClick={() => navigateTo('skills')} icon={<ICONS.Brain />} />
        <MenuButton id="nav-quests" label="Quests" onClick={() => navigateTo('quests')} icon={<ICONS.Plus />} />
        <MenuButton id="nav-timelog" label="Timelog" onClick={() => navigateTo('timelog')} icon={<ICONS.Calendar />} fullWidth />
      </nav>

      <footer className="pt-10 text-system-text-muted text-[10px] uppercase tracking-[0.3em] font-orbitron opacity-50">
        System Protocol v2.5.0-Preview
      </footer>
    </div>
  );
};

const MenuButton: React.FC<{ id?: string; label: string; onClick: () => void; icon: React.ReactNode; fullWidth?: boolean }> = ({ id, label, onClick, icon, fullWidth }) => (
  <button 
    id={id}
    onClick={onClick}
    className={`
      flex items-center justify-center space-x-3 
      bg-system-bg-panel border border-system-border p-4 rounded-xl 
      text-system-text font-orbitron text-sm uppercase tracking-wider
      hover:border-system-accent/50 hover:bg-system-accent/5 hover:text-system-accent
      transition-all duration-300 group
      ${fullWidth ? 'col-span-2' : ''}
    `}
  >
    <span className="opacity-50 group-hover:opacity-100 transition-opacity">{icon}</span>
    <span>{label}</span>
  </button>
);

export default Dashboard;
