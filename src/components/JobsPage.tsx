
import React, { useState, useMemo } from 'react';
import { Job, Effect, PlayerData, StatKey } from '../types';
import { ICONS, MAX_SKILL_HOURS } from '../constants';
import { Search, Trophy, Settings2, X, Plus, Activity, ChevronDown, ChevronUp, Sword } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as RechartsTooltip } from 'recharts';

import { usePlayer } from '../contexts/PlayerContext';

interface JobsPageProps {
  onBack: () => void;
}

const getRankDetails = (level: number) => {
  if (level >= 95) return { label: 'S', color: 'text-cyan-400', glow: 'system-glow' };
  if (level >= 85) return { label: 'A', color: 'text-amber-500', glow: '' };
  if (level >= 75) return { label: 'B', color: 'text-purple-400', glow: '' };
  if (level >= 60) return { label: 'C', color: 'text-blue-400', glow: '' };
  if (level >= 40) return { label: 'D', color: 'text-cyan-300', glow: '' };
  if (level >= 20) return { label: 'E', color: 'text-slate-300', glow: '' };
  return { label: 'F', color: 'text-slate-500', glow: '' };
};

const JobsPage: React.FC<JobsPageProps> = ({ onBack }) => {
  const { jobs, setJobs, player, setPlayer } = usePlayer();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [showRewardConfigId, setShowRewardConfigId] = useState<string | null>(null);
  const [expandedRewards, setExpandedRewards] = useState<Record<string, boolean>>({});
  const [expandedGrowth, setExpandedGrowth] = useState<Record<string, boolean>>({});
  const [expandedSynergy, setExpandedSynergy] = useState<Record<string, boolean>>({});
  const [isAnalyticsCollapsed, setIsAnalyticsCollapsed] = useState(true);

  // Effect Creator Modal state
  const [effectCreator, setEffectCreator] = useState<{ jobId: string } | null>(null);
  const [effName, setEffName] = useState('');
  const [effDesc, setEffDesc] = useState('');
  const [effType, setEffType] = useState<'active' | 'passive'>('passive');

  const getLevelInfo = (job: Job) => {
    const hours = Number.isNaN(job.hours) ? 0 : (job.hours || 0);
    const L = Math.max(1, Math.floor(Math.sqrt(hours)));
    const start = L === 1 ? 0 : L * L;
    const next = (L + 1) * (L + 1);
    const range = Math.max(1, next - start);
    const currentProgress = Math.max(0, hours - start);
    return { L, start, next, range, currentProgress };
  };

  const setHours = (id: string, value: number) => {
    const job = jobs.find(j => j.id === id);
    if (!job) return;

    const newHours = Math.min(MAX_SKILL_HOURS, Math.max(0, value));
    const newLevel = Math.max(1, Math.floor(Math.sqrt(newHours)));
    
    // Handle Player Stats (Increase or Decrease)
    if (newLevel !== job.level && job.rewardConfig) {
      const levelDiff = newLevel - job.level;
      setPlayer(prev => {
        const newStats = { ...prev.stats };
        const newLastStatIncrease = { ...(prev.lastStatIncrease || {}) };
        job.rewardConfig!.stats.forEach(rs => {
          newStats[rs.stat] = Math.max(0, newStats[rs.stat] + (rs.points * levelDiff));
          if (levelDiff > 0) {
            newLastStatIncrease[rs.stat] = new Date().toISOString();
          }
        });
        return { ...prev, stats: newStats, lastStatIncrease: newLastStatIncrease };
      });
    }

    setJobs(prev => prev.map(j => {
      if (j.id !== id) return j;
      
      const levelDiff = newLevel - j.level;
      let newTotals = { ...(j.totalPointsEarned || {}) };
      let newHistory = [...(j.growthHistory || [])];
      
      if (levelDiff > 0 && j.rewardConfig) {
        // Level Up
        j.rewardConfig.stats.forEach(rs => {
          newTotals[rs.stat] = (newTotals[rs.stat] || 0) + (rs.points * levelDiff);
        });
        
        for (let i = 1; i <= levelDiff; i++) {
          newHistory.push({
            level: j.level + i,
            timestamp: new Date().toISOString(),
            statsGained: j.rewardConfig.stats.map(rs => ({ stat: rs.stat, points: rs.points }))
          });
        }
      } else if (levelDiff < 0 && j.rewardConfig) {
        // Level Down
        j.rewardConfig.stats.forEach(rs => {
          newTotals[rs.stat] = Math.max(0, (newTotals[rs.stat] || 0) + (rs.points * levelDiff));
        });
        
        newHistory = newHistory.filter(h => h.level <= newLevel);
      }
      
      return { 
        ...j, 
        hours: newHours, 
        level: newLevel, 
        lastWorkedAt: new Date().toISOString(),
        totalPointsEarned: newTotals,
        growthHistory: newHistory.slice(-20) // Keep last 20 entries
      };
    }));
  };

  const addHours = (id: string, amount: number) => {
    const j = jobs.find(job => job.id === id);
    if (j) setHours(id, j.hours + amount);
  };

  const handleUpdateJobField = (id: string, field: keyof Job, value: any) => {
    if (field === 'title') {
      const oldJob = jobs.find(j => j.id === id);
      if (oldJob && player.jobClass === oldJob.title) {
        setPlayer(prev => ({ ...prev, jobClass: value }));
      }
    }
    setJobs(prev => prev.map(j => j.id === id ? { ...j, [field]: value } : j));
  };

  const handleAddJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newJob: Job = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      description: newDesc.trim() || 'A newly unlocked path for professional evolution.',
      hours: 0,
      level: 1,
      effects: [],
      rewardConfig: { stats: [{ stat: StatKey.Intelligence, points: 5 }] }
    };
    setJobs(prev => [newJob, ...prev]);
    setNewTitle('');
    setNewDesc('');
    setShowAddForm(false);
  };

  const submitEffect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effName.trim() || !effectCreator) return;
    
    setJobs(prev => prev.map(j => {
      if (j.id !== effectCreator.jobId) return j;
      const newEffect: Effect = { 
        name: effName.trim(), 
        description: effDesc.trim() || 'No description provided.',
        type: effType
      };
      return { ...j, effects: [...(j.effects || []), newEffect] };
    }));

    setEffName('');
    setEffDesc('');
    setEffectCreator(null);
  };

  const removeEffectFromJob = (jobId: string, effectIndex: number) => {
    setJobs(prev => prev.map(j => {
      if (j.id !== jobId) return j;
      return { ...j, effects: (j.effects || []).filter((_, i) => i !== effectIndex) };
    }));
  };

  const filteredJobs = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return jobs
      .filter(j => 
        j.title.toLowerCase().includes(query) || 
        j.description.toLowerCase().includes(query) ||
        (j.effects || []).some(e => 
          e.name.toLowerCase().includes(query) || 
          (e.description || '').toLowerCase().includes(query)
        )
      )
      .sort((a, b) => {
        if (sortOrder === 'desc') {
          return (b.hours || 0) - (a.hours || 0);
        }
        return (a.hours || 0) - (b.hours || 0);
      });
  }, [jobs, searchQuery, sortOrder]);

  const jobAllocationData = useMemo(() => {
    return jobs
      .map(j => ({ name: j.title, value: j.hours || 0 }))
      .filter(d => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [jobs]);

  const COLORS = ['var(--system-accent)', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

  const updateRewardConfig = (jobId: string, config: { stat: StatKey, points: number }[]) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, rewardConfig: { stats: config } } : j));
  };

  const addStatToReward = (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;
    const currentStats = job.rewardConfig?.stats || [];
    updateRewardConfig(jobId, [...currentStats, { stat: StatKey.Intelligence, points: 1 }]);
  };

  const removeStatFromReward = (jobId: string, index: number) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;
    const currentStats = [...(job.rewardConfig?.stats || [])];
    currentStats.splice(index, 1);
    updateRewardConfig(jobId, currentStats);
  };

  return (
    <div className="max-w-2xl w-full space-y-8 animate-in slide-in-from-right duration-500 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="p-2 rounded-lg bg-system-bg-panel hover:bg-system-accent/10 transition-colors"><ICONS.ChevronLeft /></button>
          <h1 className="text-3xl font-orbitron system-glow text-system-accent uppercase tracking-tighter">Class Log</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-system-text-muted" />
            <input 
              type="text"
              placeholder="Search classes or effects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-system-bg-panel border border-system-accent/20 rounded-xl pl-10 pr-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none transition-all"
            />
          </div>
          <button 
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="p-2 rounded-xl bg-system-bg-panel border border-system-accent/20 text-system-text-muted hover:text-system-accent transition-all"
            title={sortOrder === 'desc' ? "Sort Ascending" : "Sort Descending"}
          >
            {sortOrder === 'desc' ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
          </button>
          <button id="jobs-add-btn" onClick={() => setShowAddForm(!showAddForm)} className={`p-2 rounded-xl transition-all ${showAddForm ? 'bg-red-500 text-white' : 'bg-system-accent text-system-bg-base hover:opacity-90 shadow-lg shadow-system-accent/20'}`}>
            {showAddForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddJob} className="bg-system-bg-panel p-6 rounded-2xl border border-system-accent/30 animate-in zoom-in-95 duration-200 space-y-4 shadow-xl shadow-system-accent/5 backdrop-blur-md">
          <h2 className="text-lg font-orbitron text-system-accent uppercase tracking-widest">Initialize New Class</h2>
          <div className="space-y-3">
            <input 
              type="text" 
              placeholder="Job Title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full bg-system-bg-panel/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm focus:border-system-accent/50 text-system-text outline-none"
              required
            />
            <textarea 
              placeholder="Class Description..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-system-bg-panel/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm focus:border-system-accent/50 text-system-text outline-none h-20 resize-none"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-sm hover:opacity-90 transition-all shadow-lg shadow-system-accent/20">
            REGISTER CLASS
          </button>
        </form>
      )}

      <div id="jobs-analytics" className="bg-system-bg-panel rounded-2xl border border-system-accent/10 overflow-hidden">
        <div 
          className="flex items-center justify-between p-4 cursor-pointer hover:bg-system-accent/5 transition-colors"
          onClick={() => setIsAnalyticsCollapsed(!isAnalyticsCollapsed)}
        >
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-system-accent" />
            <h2 className="text-lg font-orbitron text-system-text uppercase tracking-tight">Class Analytics</h2>
          </div>
          {isAnalyticsCollapsed ? <ChevronDown className="w-5 h-5 text-system-text-muted" /> : <ChevronUp className="w-5 h-5 text-system-text-muted" />}
        </div>

        {!isAnalyticsCollapsed && (
          <div className="p-4 pt-0 animate-in slide-in-from-top-4 duration-300">
            <div className="h-64 w-full bg-black/20 rounded-2xl border border-system-accent/5 p-4">
              {jobAllocationData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={jobAllocationData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {jobAllocationData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'var(--system-bg-panel)', border: '1px solid var(--system-border)', borderRadius: '8px', fontSize: '10px' }}
                      itemStyle={{ color: 'var(--system-accent)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontFamily: 'Orbitron' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-system-text-muted uppercase font-orbitron">No Data Detected</div>
              )}
            </div>
          </div>
        )}
      </div>

      {effectCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-panel/60 backdrop-blur-md animate-in fade-in duration-200">
          <form onSubmit={submitEffect} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest">Add Class Effect</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-system-text-muted uppercase block mb-1">Effect Type</label>
                <div className="flex bg-system-bg-panel/20 p-1 rounded-xl">
                  <button type="button" onClick={() => setEffType('passive')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${effType === 'passive' ? 'bg-system-accent text-system-bg-base' : 'text-system-text-muted'}`}>Passive Trait</button>
                  <button type="button" onClick={() => setEffType('active')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${effType === 'active' ? 'bg-system-accent text-system-bg-base' : 'text-system-text-muted'}`}>Active Skill</button>
                </div>
              </div>
              <input 
                type="text" 
                placeholder="Effect Name..."
                value={effName}
                onChange={(e) => setEffName(e.target.value)}
                className="w-full bg-system-bg-panel/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none"
                required
              />
              <textarea 
                placeholder="Effect Description..."
                value={effDesc}
                onChange={(e) => setEffDesc(e.target.value)}
                className="w-full bg-system-bg-panel/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none h-24 resize-none"
              />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-xs hover:opacity-90 transition-all">AUTHORIZE EFFECT</button>
              <button type="button" onClick={() => setEffectCreator(null)} className="px-6 py-3 rounded-xl bg-system-bg-panel/20 text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all">CANCEL</button>
            </div>
          </form>
        </div>
      )}

      <div id="jobs-list" className="grid grid-cols-1 gap-6">
        {filteredJobs.length > 0 ? (
            filteredJobs.map(job => {
              const info = getLevelInfo(job);
              const rank = getRankDetails(info.L);
              const percentRaw = (info.currentProgress / info.range) * 100;
              const percent = Number.isNaN(percentRaw) ? 0 : Math.max(0, Math.min(100, percentRaw));
              const totalPercentRaw = (job.hours / MAX_SKILL_HOURS) * 100;
              const totalPercent = Number.isNaN(totalPercentRaw) ? 0 : Math.max(0, Math.min(100, totalPercentRaw));

              return (
                <div id="job-progress-card" key={job.id} className="bg-system-bg-panel border border-system-accent/20 p-6 rounded-2xl relative overflow-hidden group backdrop-blur-md">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity text-system-accent"><ICONS.Sword /></div>
                  
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
                    <div className="flex-1 mr-4">
                      <input 
                          className="bg-transparent border-none text-2xl font-orbitron text-system-text outline-none w-full mb-1 border-b border-transparent focus:border-system-accent/20 transition-all"
                          value={job.title ?? ''}
                          onChange={(e) => handleUpdateJobField(job.id, 'title', e.target.value)}
                      />
                      <div className={`text-xs font-orbitron tracking-widest font-bold ${rank.color} ${rank.glow}`}>RANK: {rank.label} CLASS</div>
                    </div>
                    <div className="text-right mt-4 md:mt-0">
                      <div className={`text-4xl font-orbitron ${rank.color} ${rank.glow}`}>{info.L}</div>
                      <div className="text-[10px] text-system-text-muted uppercase tracking-widest font-orbitron">Class Level</div>
                    </div>
                  </div>

                  <textarea 
                    className="bg-transparent border-none text-sm text-system-text-muted mb-6 font-light italic leading-relaxed outline-none w-full h-12 resize-none"
                    value={job.description ?? ''}
                    onChange={(e) => handleUpdateJobField(job.id, 'description', e.target.value)}
                    placeholder="Class description here..."
                  />

                  <div className="space-y-6 mb-8 p-4 bg-system-bg-panel/20 rounded-2xl border border-system-accent/10">
                    {/* Level Progress Slider (Lap) */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] uppercase text-system-text-muted tracking-tighter font-orbitron">
                        <span>Level Progress</span>
                        <span className="text-system-accent">{Math.round(percent)}%</span>
                      </div>
                      <div className="relative h-2 bg-system-bg-panel/40 rounded-full border border-system-accent/20 overflow-hidden">
                        <div 
                          className="absolute top-0 left-0 h-full bg-system-accent shadow-[0_0_10px_var(--system-accent)] transition-all duration-300" 
                          style={{ width: `${percent}%` }}
                        />
                        <input 
                          type="range"
                          min="0"
                          max={info.range || 1}
                          step="1"
                          value={info.currentProgress || 0}
                          onChange={(e) => setHours(job.id, info.start + (parseInt(e.target.value) || 0))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>
                    </div>

                    {/* Total Mastery Slider */}
                    <div className="space-y-2 pt-4 border-t border-system-accent/10">
                      <div className="flex justify-between text-[10px] uppercase text-system-text-muted tracking-tighter font-orbitron">
                        <span>Mastery Progress</span>
                        <span className="text-system-accent">{Math.round(job.hours || 0)} H</span>
                      </div>
                      <div className="relative h-2 bg-system-bg-panel/40 rounded-full border border-system-accent/20 overflow-hidden">
                        <div 
                          className="absolute top-0 left-0 h-full bg-system-accent shadow-[0_0_10px_var(--system-accent)] transition-all duration-300" 
                          style={{ width: `${totalPercent}%` }}
                        />
                        <input 
                          type="range"
                          min="0"
                          max={MAX_SKILL_HOURS || 10000}
                          step="1"
                          value={job.hours || 0}
                          onChange={(e) => setHours(job.id, parseInt(e.target.value) || 0)}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button onClick={() => addHours(job.id, 1)} className="px-3 py-1.5 bg-system-bg-panel/20 border border-system-accent/20 rounded-lg text-[10px] font-orbitron hover:border-system-accent hover:text-system-accent transition-all uppercase">+ 1H</button>
                      <button onClick={() => addHours(job.id, -1)} className="px-3 py-1.5 bg-system-bg-panel/20 border border-system-accent/20 rounded-lg text-[10px] font-orbitron hover:border-red-500 hover:text-red-400 transition-all uppercase">- 1H</button>
                      <button onClick={() => setJobs(prev => prev.filter(j => j.id !== job.id))} className="px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 hover:bg-red-500 hover:text-white transition-all ml-auto uppercase text-[9px] font-orbitron">Discard Class</button>
                    </div>
                  </div>

                  {/* Reward Section */}
                  <div className="mb-6 bg-system-bg-panel/20 rounded-2xl border border-system-accent/10 overflow-hidden">
                    <div 
                      className="p-4 flex items-center justify-between cursor-pointer hover:bg-system-accent/5 transition-colors"
                      onClick={() => setExpandedRewards(prev => ({ ...prev, [job.id]: !prev[job.id] }))}
                    >
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-400" />
                        <h4 className="text-[10px] font-orbitron text-system-text uppercase tracking-wider">Class Rewards</h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowRewardConfigId(showRewardConfigId === job.id ? null : job.id);
                          }}
                          className="p-1.5 rounded-lg bg-system-bg-panel/20 text-system-text-muted hover:text-system-accent transition-all"
                        >
                          <Settings2 className="w-4 h-4" />
                        </button>
                        {expandedRewards[job.id] ? <ChevronUp className="w-4 h-4 text-system-text-muted" /> : <ChevronDown className="w-4 h-4 text-system-text-muted" />}
                      </div>
                    </div>

                    {expandedRewards[job.id] && (
                      <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex flex-col items-center space-y-2 py-1">
                          <div className="text-[9px] text-system-text-muted italic text-center">Stats are automatically applied upon level up.</div>
                          {job.totalPointsEarned && Object.keys(job.totalPointsEarned).length > 0 && (
                            <div className="flex flex-wrap justify-center gap-3 mt-1 p-2 bg-system-bg-panel/20 rounded-lg border border-system-accent/10 w-full">
                              {Object.entries(job.totalPointsEarned).map(([stat, points]) => (
                                <div key={stat} className="flex flex-col items-center min-w-[50px]">
                                  <div className="text-[7px] text-system-text-muted uppercase font-orbitron tracking-tighter">{stat}</div>
                                  <div className="text-xs font-orbitron text-system-accent font-bold">+{points}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {showRewardConfigId === job.id && (
                          <div className="space-y-3 pt-3 border-t border-system-accent/10 animate-in slide-in-from-top-2 duration-200">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] text-system-text-muted uppercase font-orbitron">Reward Config</span>
                              <button 
                                onClick={() => addStatToReward(job.id)}
                                className="text-[8px] text-system-accent hover:opacity-80 font-orbitron uppercase"
                              >
                                + Add Stat
                              </button>
                            </div>
                            
                            <div className="space-y-2">
                              {job.rewardConfig?.stats.map((rs, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <select 
                                    value={rs.stat}
                                    onChange={(e) => {
                                      const newStats = [...(job.rewardConfig?.stats || [])];
                                      newStats[idx].stat = e.target.value as StatKey;
                                      updateRewardConfig(job.id, newStats);
                                    }}
                                    className="flex-1 bg-system-bg-panel/40 border border-system-accent/20 rounded-lg px-2 py-1 text-[9px] text-system-text-muted outline-none focus:border-system-accent/50 font-orbitron uppercase"
                                  >
                                    {Object.values(StatKey).map(sk => (
                                      <option key={sk} value={sk}>{sk}</option>
                                    ))}
                                  </select>
                                  <input 
                                    type="number"
                                    value={rs.points ?? 0}
                                    onChange={(e) => {
                                      const newStats = [...(job.rewardConfig?.stats || [])];
                                      newStats[idx].points = parseInt(e.target.value) || 0;
                                      updateRewardConfig(job.id, newStats);
                                    }}
                                    className="w-14 bg-system-bg-panel/40 border border-system-accent/20 rounded-lg px-2 py-1 text-[9px] text-system-accent outline-none focus:border-system-accent/50 text-center font-mono"
                                  />
                                  <button 
                                    onClick={() => removeStatFromReward(job.id, idx)}
                                    className="p-1 text-system-text-muted hover:text-red-400 transition-all"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Growth Analysis */}
                  <div className="mb-6 bg-system-bg-panel/20 rounded-2xl border border-system-accent/10 overflow-hidden">
                    <div 
                      className="p-4 flex items-center justify-between cursor-pointer hover:bg-system-accent/5 transition-colors"
                      onClick={() => setExpandedGrowth(prev => ({ ...prev, [job.id]: !prev[job.id] }))}
                    >
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-system-accent" />
                        <h4 className="text-[10px] font-orbitron text-system-text uppercase tracking-wider">Growth Analysis</h4>
                      </div>
                      {expandedGrowth[job.id] ? <ChevronUp className="w-4 h-4 text-system-text-muted" /> : <ChevronDown className="w-4 h-4 text-system-text-muted" />}
                    </div>
                    
                    {expandedGrowth[job.id] && (
                      <div className="px-4 pb-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="grid grid-cols-2 gap-3">
                          <div 
                            className="bg-system-bg-panel/20 p-2 rounded-lg border border-system-accent/10 group/eff relative cursor-help"
                            title="Total stat points earned divided by total hours invested. Higher is better."
                          >
                            <div className="text-[7px] text-system-text-muted uppercase font-orbitron mb-1">Efficiency</div>
                            <div className="text-sm font-orbitron text-system-accent">
                              {(() => {
                                let total = 0;
                                if (job.totalPointsEarned) {
                                  Object.values(job.totalPointsEarned).forEach(v => {
                                    if (typeof v === 'number') total += v;
                                  });
                                }
                                return job.hours > 0 ? (total / job.hours).toFixed(2) : '0.00';
                              })()}
                            </div>
                            <div className="text-[7px] text-system-text-muted uppercase font-orbitron">Pts / Hour</div>
                          </div>
                          <div className="bg-system-bg-panel/20 p-2 rounded-lg border border-system-accent/10">
                            <div className="text-[7px] text-system-text-muted uppercase font-orbitron mb-1">Last Evolution</div>
                            <div className="text-[10px] font-orbitron text-system-text">
                              {job.growthHistory?.length 
                                ? new Date(job.growthHistory[job.growthHistory.length - 1].timestamp).toLocaleDateString()
                                : 'No Data'}
                            </div>
                            <div className="text-[7px] text-system-text-muted uppercase font-orbitron">Timeline Entry</div>
                          </div>
                        </div>

                        {job.growthHistory && job.growthHistory.length > 1 && (
                          <div className="h-32 w-full bg-system-bg-panel/20 rounded-xl border border-system-accent/10 p-2">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={job.growthHistory}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                <XAxis dataKey="timestamp" hide />
                                <YAxis stroke="var(--system-text-muted)" fontSize={8} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                                <Tooltip 
                                  contentStyle={{ backgroundColor: 'var(--system-bg-panel)', border: '1px solid var(--system-border)', borderRadius: '8px', fontSize: '10px' }}
                                  labelStyle={{ display: 'none' }}
                                  formatter={(value: any) => [`Level ${value}`, 'Evolution']}
                                />
                                <Line type="monotone" dataKey="level" stroke="var(--system-accent)" strokeWidth={2} dot={{ fill: 'var(--system-accent)', r: 2 }} activeDot={{ r: 4, strokeWidth: 0 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        )}

                        {job.growthHistory && job.growthHistory.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-[8px] text-system-text-muted uppercase font-orbitron tracking-widest">Evolution Log</div>
                            <div className="space-y-1 max-h-24 overflow-y-auto pr-2 custom-scrollbar">
                              {job.growthHistory.slice().reverse().map((entry, idx) => (
                                <div key={idx} className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[9px] font-orbitron text-system-accent">LV.{entry.level}</span>
                                    <span className="text-[7px] text-system-text-muted">{new Date(entry.timestamp).toLocaleDateString()}</span>
                                  </div>
                                  <div className="flex gap-1">
                                    {entry.statsGained.map((sg, sidx) => (
                                      <span key={sidx} className="text-[8px] text-emerald-400 font-mono">+{sg.points}{sg.stat[0].toUpperCase()}</span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Effects Section in Job Card */}
                  <div className="mb-6 bg-system-bg-panel/20 rounded-2xl border border-system-accent/10 overflow-hidden">
                    <div 
                      className="p-4 flex items-center justify-between cursor-pointer hover:bg-system-accent/5 transition-colors"
                      onClick={() => setExpandedSynergy(prev => ({ ...prev, [job.id]: !prev[job.id] }))}
                    >
                      <div className="flex items-center gap-2">
                        <Sword className="w-4 h-4 text-system-accent" />
                        <h4 className="text-[10px] font-orbitron text-system-text uppercase tracking-widest">Class Synergy</h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setEffectCreator({ jobId: job.id });
                          }} 
                          className="text-[9px] text-system-accent hover:opacity-80 font-orbitron uppercase transition-colors mr-2"
                        >
                          + Register
                        </button>
                        {expandedSynergy[job.id] ? <ChevronUp className="w-4 h-4 text-system-text-muted" /> : <ChevronDown className="w-4 h-4 text-system-text-muted" />}
                      </div>
                    </div>
                    
                    {expandedSynergy[job.id] && (
                      <div className="px-4 pb-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="space-y-3">
                          {/* Passive Section */}
                          <div>
                            <div className="text-[8px] text-system-text-muted font-bold uppercase tracking-tight mb-1">Passive Traits</div>
                            <div className="flex flex-wrap gap-2">
                              {job.effects && job.effects.filter(e => e.type === 'passive').length > 0 ? (
                                job.effects.filter(e => e.type === 'passive').map((eff, idx) => (
                                  <div key={idx} className="group/eff flex items-center bg-system-bg-panel/20 border border-system-accent/10 px-2 py-1 rounded text-[9px] text-system-text">
                                    <span>✦ {eff.name}</span>
                                    <button onClick={() => removeEffectFromJob(job.id, (job.effects || []).indexOf(eff))} className="ml-2 text-system-text-muted hover:text-red-400 opacity-0 group-hover/eff:opacity-100 transition-opacity">×</button>
                                  </div>
                                ))
                              ) : <div className="text-[9px] text-system-text-muted italic">No traits identified.</div>}
                            </div>
                          </div>

                          {/* Active Section */}
                          <div>
                            <div className="text-[8px] text-system-text-muted font-bold uppercase tracking-tight mb-1">Active Skills</div>
                            <div className="flex flex-wrap gap-2">
                              {job.effects && job.effects.filter(e => e.type === 'active').length > 0 ? (
                                job.effects.filter(e => e.type === 'active').map((eff, idx) => (
                                  <div key={idx} className="group/eff flex items-center bg-system-accent/10 border border-system-accent/20 px-2 py-1 rounded text-[9px] text-system-accent">
                                    <span>⚡ {eff.name}</span>
                                    <button onClick={() => removeEffectFromJob(job.id, (job.effects || []).indexOf(eff))} className="ml-2 text-system-text-muted hover:text-red-400 opacity-0 group-hover/eff:opacity-100 transition-opacity">×</button>
                                  </div>
                                ))
                              ) : <div className="text-[9px] text-system-text-muted italic">No skills developed.</div>}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
        ) : (
            <div className="p-12 text-center text-system-text-muted border-2 border-system-border border-dashed rounded-3xl font-orbitron text-xs opacity-50 uppercase tracking-widest">No matching classes detected.</div>
        )}
      </div>
    </div>
  );
};

export default JobsPage;

