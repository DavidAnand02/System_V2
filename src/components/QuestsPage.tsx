
import React, { useState, useEffect, useMemo } from 'react';
import { Quest, SubQuest, StatKey, PlayerData } from '../types';
import { ICONS } from '../constants';

import { usePlayer } from '../contexts/PlayerContext';

interface QuestsPageProps {
  onBack: () => void;
  onQuestOutcome?: (quest: Quest, outcome: 'completed' | 'failed') => void;
}

type TabType = 'recurring' | 'one-off' | 'recent-history' | 'log';
type SortOption = 'deadline' | 'streak' | 'title';

const QuestsPage: React.FC<QuestsPageProps> = ({ onBack, onQuestOutcome }) => {
  const { quests, setQuests, player, setPlayer } = usePlayer();
  const [activeTab, setActiveTab] = useState<TabType>('recurring');
  const [showAddForm, setShowAddForm] = useState(false);
  const [now, setNow] = useState(new Date());

  // Search & Sort State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('deadline');

  // Manual Form State
  const [mType, setMType] = useState<'recurring' | 'one-off'>('recurring');
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mReward, setMReward] = useState('');
  const [mPenalty, setMPenalty] = useState('');
  const [mRewardStat, setMRewardStat] = useState<StatKey | ''>('');
  const [mRewardPoints, setMRewardPoints] = useState<number>(0);
  const [mPenaltyStat, setMPenaltyStat] = useState<StatKey | ''>('');
  const [mPenaltyPoints, setMPenaltyPoints] = useState<number>(0);
  const [mDeadline, setMDeadline] = useState('');
  const [mAutoRefresh, setMAutoRefresh] = useState(true);
  const [mRefreshDays, setMRefreshDays] = useState(1);
  const [mRefreshUnit, setMRefreshUnit] = useState<'minutes' | 'hours' | 'days'>('days');
  const [mRefreshTime, setMRefreshTime] = useState('00:00');
  
  // Editing State
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSubQuests, setEditSubQuests] = useState<SubQuest[]>([]);

  // Sub-Quest Form State
  const [subQuests, setSubQuests] = useState<Partial<SubQuest>[]>([]);
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');
  const [newSubDeadline, setNewSubDeadline] = useState('');

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const calculateNextRefresh = (interval: number, unit: 'minutes' | 'hours' | 'days', timeStr: string) => {
    const target = new Date();
    if (unit === 'days') {
      const [h, m] = timeStr.split(':').map(Number);
      target.setHours(h, m, 0, 0);
      while (target <= new Date()) {
        target.setDate(target.getDate() + interval);
      }
    } else if (unit === 'hours') {
      target.setHours(target.getHours() + interval);
    } else if (unit === 'minutes') {
      target.setMinutes(target.getMinutes() + interval);
    }
    return target.toISOString();
  };

  useEffect(() => {
    const todayStr = now.toISOString().split('T')[0];
    const outcomesToTrigger: { quest: Quest, type: 'completed' | 'failed' }[] = [];

    setQuests(prev => {
      let changed = false;
      const nextQuests: Quest[] = prev.map((q): Quest => {
        if (q.autoRefresh && q.nextRefreshDate && q.status !== 'in-progress') {
          if (now >= new Date(q.nextRefreshDate)) {
            changed = true;
            // Reset subquests on refresh
            const resetSubQuests = (q.subQuests || []).map(sq => ({ ...sq, completed: false }));
            return { ...q, status: 'in-progress', nextRefreshDate: undefined, subQuests: resetSubQuests, progress: 0 };
          }
        }
        if (q.status !== 'in-progress' || !q.deadline) return q;
        let isExpired = false;
        if (q.type === 'recurring') {
          if (q.refreshUnit !== 'days') return q; // Sub-day quests don't use daily deadlines
          const [hours, minutes] = q.deadline.split(':').map(Number);
          const deadlineDate = new Date(now);
          deadlineDate.setHours(hours, minutes, 0, 0);
          if (now > deadlineDate && q.lastCompletedDate !== todayStr && q.lastResetDate !== todayStr) {
            isExpired = true;
          }
        } else {
          if (now > new Date(q.deadline)) isExpired = true;
        }
        if (isExpired) {
          changed = true;
          const nextRef = q.autoRefresh ? calculateNextRefresh(q.refreshIntervalDays, q.refreshUnit || 'days', q.refreshTime) : undefined;
          outcomesToTrigger.push({ quest: q, type: 'failed' });
          return { ...q, status: 'failed', streakCount: 0, lastResetDate: todayStr, nextRefreshDate: nextRef };
        }
        return q;
      });
      return changed ? nextQuests : prev;
    });

    if (outcomesToTrigger.length > 0 && onQuestOutcome) {
      outcomesToTrigger.forEach(o => onQuestOutcome(o.quest, o.type));
    }
  }, [now.getMinutes()]);

  const addSubQuestToForm = () => {
    if (!newSubTitle.trim()) return;
    setSubQuests(prev => [...prev, {
      id: Date.now().toString(),
      title: newSubTitle,
      description: newSubDesc,
      deadline: newSubDeadline,
      completed: false
    }]);
    setNewSubTitle('');
    setNewSubDesc('');
    setNewSubDeadline('');
  };

  const removeSubQuestFromForm = (id: string) => {
    setSubQuests(prev => prev.filter(sq => sq.id !== id));
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSubQuests = subQuests as SubQuest[];
    const newQuest: Quest = {
      id: Date.now().toString(),
      type: mType,
      title: mTitle || "Manual Quest",
      description: mDesc,
      reward: mReward || "Experience",
      classTag: "Manual",
      punishment: mPenalty || "Regret",
      status: 'in-progress',
      streakCount: 0,
      maxStreak: 0,
      deadline: mDeadline,
      autoRefresh: mType === 'recurring' ? mAutoRefresh : false,
      refreshIntervalDays: mRefreshDays,
      refreshUnit: mRefreshUnit,
      refreshTime: mRefreshTime,
      subQuests: finalSubQuests,
      progress: 0,
      rewardStat: mRewardStat || undefined,
      rewardPoints: mRewardPoints || undefined,
      penaltyStat: mPenaltyStat || undefined,
      penaltyPoints: mPenaltyPoints || undefined
    };
    setQuests(prev => [newQuest, ...prev]);
    setShowAddForm(false);
    setMTitle('');
    setMDesc('');
    setSubQuests([]);
  };

  const toggleSubQuest = (questId: string, subQuestId: string) => {
    let outcomeToTrigger: { quest: Quest, type: 'completed' | 'failed' } | null = null;

    setQuests(prev => prev.map(q => {
      if (q.id !== questId) return q;
      const newSubQuests = (q.subQuests || []).map(sq => 
        sq.id === subQuestId ? { ...sq, completed: !sq.completed } : sq
      );
      
      const completedCount = newSubQuests.filter(sq => sq.completed).length;
      const totalCount = newSubQuests.length;
      const newProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      
      let newStatus = q.status;
      let newStreak = q.streakCount;
      let newMaxStreak = q.maxStreak || 0;
      const todayStr = now.toISOString().split('T')[0];
      let lastComp = q.lastCompletedDate;
      let nextRef = q.nextRefreshDate;

      if (totalCount > 0 && completedCount === totalCount && q.status === 'in-progress') {
        newStatus = 'completed';
        newStreak += 1;
        newMaxStreak = Math.max(newMaxStreak, newStreak);
        lastComp = todayStr;
        nextRef = q.autoRefresh ? calculateNextRefresh(q.refreshIntervalDays, q.refreshUnit || 'days', q.refreshTime) : undefined;
        outcomeToTrigger = { quest: q, type: 'completed' };
      }

      return { 
        ...q, 
        subQuests: newSubQuests, 
        progress: newProgress,
        status: newStatus,
        streakCount: newStreak,
        maxStreak: newMaxStreak,
        lastCompletedDate: lastComp,
        nextRefreshDate: nextRef
      };
    }));

    if (outcomeToTrigger && onQuestOutcome) {
      onQuestOutcome(outcomeToTrigger.quest, outcomeToTrigger.type);
    }
  };

  const updateQuestStatus = (id: string, status: Quest['status']) => {
    const todayStr = now.toISOString().split('T')[0];
    let outcomeToTrigger: { quest: Quest, type: 'completed' | 'failed' } | null = null;

    setQuests(prev => prev.map(q => {
      if (q.id !== id) return q;
      let newStreak = q.streakCount;
      let newMaxStreak = q.maxStreak || 0;
      if (status === 'completed') {
        newStreak += 1;
        newMaxStreak = Math.max(newMaxStreak, newStreak);
        outcomeToTrigger = { quest: q, type: 'completed' };
      }
      else if (status === 'failed') {
        newStreak = 0;
        outcomeToTrigger = { quest: q, type: 'failed' };
      }
      const nextRef = q.autoRefresh ? calculateNextRefresh(q.refreshIntervalDays, q.refreshUnit || 'days', q.refreshTime) : undefined;
      
      // If manually completing, mark all subquests as complete
      const newSubQuests = status === 'completed' 
        ? (q.subQuests || []).map(sq => ({ ...sq, completed: true }))
        : (q.subQuests || []);

      return { 
        ...q, 
        status, 
        streakCount: newStreak, 
        maxStreak: newMaxStreak,
        lastCompletedDate: status === 'completed' ? todayStr : q.lastCompletedDate,
        lastResetDate: status === 'failed' ? todayStr : q.lastResetDate,
        nextRefreshDate: nextRef,
        subQuests: newSubQuests,
        progress: status === 'completed' ? 100 : q.progress
      };
    }));

    if (outcomeToTrigger && onQuestOutcome) {
      onQuestOutcome(outcomeToTrigger.quest, outcomeToTrigger.type);
    }
  };

  const refreshRecurring = (id: string) => {
    setQuests(prev => prev.map(q => q.id === id ? { ...q, status: 'in-progress', nextRefreshDate: undefined } : q));
  };

  const startEditing = (q: Quest) => {
    setEditingQuestId(q.id);
    setEditTitle(q.title);
    setEditDesc(q.description);
    setEditSubQuests(q.subQuests || []);
  };

  const saveEdit = () => {
    if (!editingQuestId) return;
    setQuests(prev => prev.map(q => {
      if (q.id === editingQuestId) {
        const completedCount = editSubQuests.filter(sq => sq.completed).length;
        const totalCount = editSubQuests.length;
        const newProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
        
        return { 
          ...q, 
          title: editTitle, 
          description: editDesc, 
          subQuests: editSubQuests,
          progress: newProgress
        };
      }
      return q;
    }));
    setEditingQuestId(null);
  };

  const deleteLogEntry = (logId: string) => {
    setPlayer(prev => ({
      ...prev,
      questLog: (prev.questLog || []).filter(entry => entry.id !== logId)
    }));
  };

  const startEditingLog = (entry: any) => {
    setEditingLogId(entry.id);
    setEditTitle(entry.questTitle);
  };

  const saveEditLog = () => {
    if (!editingLogId) return;
    setPlayer(prev => ({
      ...prev,
      questLog: (prev.questLog || []).map(e => e.id === editingLogId ? { ...e, questTitle: editTitle } : e)
    }));
    setEditingLogId(null);
  };

  // Advanced Filtering and Sorting Logic
  const processedQuests = useMemo(() => {
    let result = [...quests];

    // 1. Filter by Tab
    if (activeTab === 'recent-history') {
      result = result.filter(q => q.status !== 'in-progress');
    } else {
      result = result.filter(q => q.type === activeTab && q.status === 'in-progress');
    }

    // 2. Filter by Search
    if (searchTerm.trim()) {
      const lowSearch = searchTerm.toLowerCase();
      result = result.filter(q => 
        q.title.toLowerCase().includes(lowSearch) || 
        q.description.toLowerCase().includes(lowSearch)
      );
    }

    // 3. Apply Sorting
    result.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'streak') {
        return b.streakCount - a.streakCount;
      }
      if (sortBy === 'deadline') {
        // Compare urgency
        const getTimeValue = (q: Quest) => {
          if (!q.deadline) return Infinity;
          if (q.type === 'recurring') {
            const [h, m] = q.deadline.split(':').map(Number);
            const d = new Date(now); d.setHours(h, m, 0, 0);
            return d.getTime();
          }
          return new Date(q.deadline).getTime();
        };
        return getTimeValue(a) - getTimeValue(b);
      }
      return 0;
    });

    return result;
  }, [quests, activeTab, searchTerm, sortBy, now.getMinutes()]);

  return (
    <div className="max-w-3xl w-full space-y-6 animate-in slide-in-from-top duration-500 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="p-2 rounded-lg bg-system-bg-panel border border-system-accent/20 hover:bg-system-accent/10 transition-colors"><ICONS.ChevronLeft /></button>
          <h1 className="text-3xl font-orbitron system-glow text-system-accent uppercase tracking-tighter">Quest Nexus</h1>
        </div>
        <button 
          id="quests-add-btn"
          onClick={() => setShowAddForm(!showAddForm)}
          className={`p-2 rounded-lg transition-all ${showAddForm ? 'bg-red-500 text-white' : 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20'}`}
        >
          {showAddForm ? <div className="rotate-45"><ICONS.Plus /></div> : <ICONS.Plus />}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-system-bg-panel border border-system-accent/30 p-6 rounded-2xl space-y-4 animate-in zoom-in-95 backdrop-blur-md shadow-2xl">
          <div className="flex bg-system-bg-panel/40 p-1 rounded-xl border border-system-accent/10">
            <div className="flex-1 py-2 text-center text-xs font-orbitron uppercase text-system-accent">Manual Quest Registration</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMType('recurring')} className={`py-2 rounded-lg text-[10px] font-orbitron border transition-all ${mType === 'recurring' ? 'border-system-accent text-system-accent bg-system-accent/10' : 'border-system-border text-system-text-muted'}`}>RECURRING</button>
            <button onClick={() => setMType('one-off')} className={`py-2 rounded-lg text-[10px] font-orbitron border transition-all ${mType === 'one-off' ? 'border-system-accent text-system-accent bg-system-accent/10' : 'border-system-border text-system-text-muted'}`}>ONE-OFF</button>
          </div>

          {mType === 'recurring' && (
            <div className="space-y-4 p-4 bg-system-bg-panel/20 rounded-xl border border-system-accent/10">
               <div className="flex items-center justify-between">
                  <span className="text-[10px] font-orbitron text-system-text-muted uppercase tracking-widest">Auto Rejuvenation</span>
                  <button onClick={() => setMAutoRefresh(!mAutoRefresh)} className={`w-10 h-5 rounded-full transition-all relative ${mAutoRefresh ? 'bg-system-accent' : 'bg-system-bg-panel'}`}>
                     <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${mAutoRefresh ? 'left-6' : 'left-1'}`} />
                  </button>
               </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2">
                   <div>
                     <label className="text-[9px] text-system-text-muted uppercase block mb-1">Interval Value</label>
                     <input 
                       type="number" 
                       min="1"
                       value={mRefreshDays} 
                       onChange={(e) => setMRefreshDays(Number(e.target.value))} 
                       className="w-full bg-system-bg-panel/40 border border-system-border rounded-lg p-2 text-xs text-system-accent outline-none focus:border-system-accent/50"
                     />
                   </div>
                   <div>
                     <label className="text-[9px] text-system-text-muted uppercase block mb-1">Interval Unit</label>
                     <select 
                       value={mRefreshUnit} 
                       onChange={(e) => setMRefreshUnit(e.target.value as any)} 
                       className="w-full bg-system-bg-base border border-system-border rounded-lg p-2 text-xs text-system-accent outline-none focus:border-system-accent/50 appearance-none"
                     >
                       <option value="minutes" className="bg-system-bg-base">Minutes</option>
                       <option value="hours" className="bg-system-bg-base">Hours</option>
                       <option value="days" className="bg-system-bg-base">Days</option>
                     </select>
                   </div>
                   {mRefreshUnit === 'days' && (
                     <div>
                       <label className="text-[9px] text-system-text-muted uppercase block mb-1">Daily Refresh Time (24h Format)</label>
                       <input type="time" value={mRefreshTime} onChange={(e) => setMRefreshTime(e.target.value)} className="w-full bg-system-bg-panel/40 border border-system-border rounded-lg p-2 text-xs text-system-accent outline-none focus:border-system-accent/50" />
                     </div>
                   )}
                 </div>
            </div>
          )}

          <form onSubmit={handleManualAdd} className="space-y-3">
            <input type="text" placeholder="Quest Title" value={mTitle} onChange={(e) => setMTitle(e.target.value)} className="w-full bg-system-bg-panel/40 border border-system-border rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none transition-all" required />
            <textarea placeholder="Description" value={mDesc} onChange={(e) => setMDesc(e.target.value)} className="w-full bg-system-bg-panel/40 border border-system-border rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none h-20 resize-none transition-all" />
            
            {/* Sub-Quests Section */}
            <div className="space-y-2 p-4 bg-system-bg-panel/20 rounded-xl border border-system-accent/10">
              <h4 className="text-[10px] font-orbitron text-system-accent uppercase tracking-widest mb-2">Sub-Quests</h4>
              
              {subQuests.map((sq) => (
                <div key={sq.id} className="flex items-center justify-between bg-system-bg-panel/40 p-2 rounded-lg border border-slate-800">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-200">{sq.title}</span>
                    {sq.description && <span className="text-[8px] text-slate-500 italic">{sq.description}</span>}
                    {sq.deadline && <span className="text-[8px] text-slate-500 uppercase">Deadline: {sq.deadline}</span>}
                  </div>
                  <button type="button" onClick={() => removeSubQuestFromForm(sq.id!)} className="text-red-400 hover:text-red-300 p-1">
                    <ICONS.Trash />
                  </button>
                </div>
              ))}

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <input 
                  type="text" 
                  placeholder="Sub-Quest Title (Optional)" 
                  value={newSubTitle} 
                  onChange={(e) => setNewSubTitle(e.target.value)} 
                  className="w-full bg-system-bg-panel/40 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 outline-none focus:border-system-accent/30"
                />
                <textarea 
                  placeholder="Optional Description" 
                  value={newSubDesc} 
                  onChange={(e) => setNewSubDesc(e.target.value)} 
                  className="w-full bg-system-bg-panel/40 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 outline-none focus:border-system-accent/30 h-12 resize-none"
                />
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Optional Deadline" 
                    value={newSubDeadline} 
                    onChange={(e) => setNewSubDeadline(e.target.value)} 
                    className="flex-1 bg-system-bg-panel/40 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 outline-none"
                  />
                  <button 
                    type="button" 
                    onClick={addSubQuestToForm}
                    className="bg-system-accent/20 text-system-accent border border-system-accent/30 px-3 py-1.5 rounded-lg text-[10px] font-orbitron hover:bg-system-accent hover:text-slate-900 transition-all"
                  >
                    ADD SUB
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] text-slate-500 uppercase block">Reward Configuration</label>
                <input type="text" placeholder="Reward Text" value={mReward} onChange={(e) => setMReward(e.target.value)} className="w-full bg-system-bg-panel/40 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-system-accent/30" />
                <div className="flex gap-2">
                  <select value={mRewardStat} onChange={(e) => setMRewardStat(e.target.value as StatKey)} className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-[10px] text-system-accent outline-none focus:border-system-accent/30 appearance-none">
                    <option value="" className="bg-slate-900">No Stat Reward</option>
                    {Object.values(StatKey).map(s => <option key={s} value={s} className="bg-slate-900">{s.toUpperCase()}</option>)}
                  </select>
                  <input type="number" placeholder="Pts" value={mRewardPoints ?? 0} onChange={(e) => setMRewardPoints(Number(e.target.value) || 0)} className="w-16 bg-system-bg-panel/40 border border-slate-700 rounded-lg p-2 text-[10px] text-white outline-none focus:border-system-accent/30" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] text-slate-500 uppercase block">Penalty Configuration</label>
                <input type="text" placeholder="Penalty Text" value={mPenalty} onChange={(e) => setMPenalty(e.target.value)} className="w-full bg-system-bg-panel/40 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-system-accent/30" />
                <div className="flex gap-2">
                  <select value={mPenaltyStat} onChange={(e) => setMPenaltyStat(e.target.value as StatKey)} className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-[10px] text-red-400 outline-none focus:border-red-500/30 appearance-none">
                    <option value="" className="bg-slate-900">No Stat Penalty</option>
                    {Object.values(StatKey).map(s => <option key={s} value={s} className="bg-slate-900">{s.toUpperCase()}</option>)}
                  </select>
                  <input type="number" placeholder="Pts" value={mPenaltyPoints ?? 0} onChange={(e) => setMPenaltyPoints(Number(e.target.value) || 0)} className="w-16 bg-system-bg-panel/40 border border-slate-700 rounded-lg p-2 text-[10px] text-white outline-none focus:border-system-accent/30" />
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] text-slate-500 font-orbitron uppercase">
                {mType === 'recurring' ? 'Daily Deadline (24h Format):' : 'Deadline (24h Format):'}
              </span>
              <input 
                type={mType === 'recurring' ? 'time' : 'datetime-local'} 
                value={mDeadline} 
                onChange={(e) => setMDeadline(e.target.value)} 
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-system-accent/30 [color-scheme:dark]" 
              />
            </div>
            <button type="submit" className="w-full py-2 bg-system-accent text-slate-900 font-orbitron text-sm rounded-xl hover:bg-system-accent/80 shadow-lg shadow-system-accent/20 transition-all uppercase tracking-widest">REGISTER QUEST</button>
          </form>
        </div>
      )}

      {/* Search and Sort Interface */}
      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full" id="quests-search">
          <input 
            type="text" 
            placeholder="Search Quest Data..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-system-bg-panel border border-system-accent/20 rounded-xl px-10 py-2.5 text-sm text-slate-100 focus:border-system-accent/50 outline-none transition-all"
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-system-accent/50">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
        </div>
        <div className="flex items-center space-x-2 bg-system-bg-panel border border-system-accent/20 px-3 py-2 rounded-xl">
          <span className="text-[9px] font-orbitron text-system-text-muted uppercase tracking-widest">Sort:</span>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-system-bg-base text-xs text-system-accent font-orbitron outline-none cursor-pointer rounded"
          >
            <option value="deadline" className="bg-system-bg-base">Deadline</option>
            <option value="streak" className="bg-system-bg-base">Streak</option>
            <option value="title" className="bg-system-bg-base">A-Z Title</option>
          </select>
        </div>
      </div>

      <div id="quests-tabs" className="flex bg-system-bg-panel p-1 rounded-xl border border-system-accent/20 backdrop-blur-md">
        <button onClick={() => setActiveTab('recurring')} className={`flex-1 py-2 rounded-lg text-xs font-orbitron uppercase transition-all ${activeTab === 'recurring' ? 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20' : 'text-system-text-muted hover:text-system-text'}`}>Active Recurring</button>
        <button onClick={() => setActiveTab('one-off')} className={`flex-1 py-2 rounded-lg text-xs font-orbitron uppercase transition-all ${activeTab === 'one-off' ? 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20' : 'text-system-text-muted hover:text-system-text'}`}>Active One-Off</button>
        <button onClick={() => setActiveTab('recent-history')} className={`flex-1 py-2 rounded-lg text-xs font-orbitron uppercase transition-all ${activeTab === 'recent-history' ? 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20' : 'text-system-text-muted hover:text-system-text'}`}>Recent History</button>
        <button onClick={() => setActiveTab('log')} className={`flex-1 py-2 rounded-lg text-xs font-orbitron uppercase transition-all ${activeTab === 'log' ? 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20' : 'text-system-text-muted hover:text-system-text'}`}>System Log</button>
      </div>

      {activeTab === 'log' ? (
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[10px] font-orbitron text-system-accent uppercase tracking-[0.2em]">Permanent Directive History</h3>
            <span className="text-[8px] text-slate-500 uppercase">Last 100 Entries</span>
          </div>
          
          <div className="bg-system-bg-panel/40 border border-system-accent/10 rounded-2xl overflow-hidden">
            {player.questLog && player.questLog.length > 0 ? (
              <div className="divide-y divide-slate-800/50">
                {player.questLog.map((entry) => (
                  <div key={entry.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors group">
                    <div className="flex flex-col gap-1 flex-1 mr-4">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${entry.outcome === 'completed' ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`} />
                        {editingLogId === entry.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input 
                              type="text" 
                              value={editTitle} 
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="flex-1 bg-slate-900 border border-system-accent/30 rounded px-2 py-0.5 text-xs text-white outline-none focus:border-system-accent"
                              autoFocus
                            />
                            <button onClick={saveEditLog} className="text-[10px] text-system-accent hover:text-white uppercase font-orbitron">Save</button>
                            <button onClick={() => setEditingLogId(null)} className="text-[10px] text-slate-500 hover:text-white uppercase font-orbitron">Cancel</button>
                          </div>
                        ) : (
                          <span className="text-xs font-orbitron text-slate-200">{entry.questTitle}</span>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-500 uppercase tracking-tighter">
                        {new Date(entry.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className={`text-[10px] font-orbitron uppercase ${entry.outcome === 'completed' ? 'text-green-400' : 'text-red-400'}`}>
                          {entry.outcome}
                        </div>
                        {entry.outcome === 'completed' && entry.rewardStat && (
                          <div className="text-[8px] text-system-accent font-orbitron">+{entry.rewardPoints} {entry.rewardStat.toUpperCase()}</div>
                        )}
                        {entry.outcome === 'failed' && entry.penaltyStat && (
                          <div className="text-[8px] text-red-500 font-orbitron">-{entry.penaltyPoints} {entry.penaltyStat.toUpperCase()}</div>
                        )}
                      </div>
                      {!editingLogId && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          <button 
                            onClick={() => startEditingLog(entry)}
                            className="p-1.5 rounded-lg bg-slate-950/50 text-slate-500 border border-slate-800 hover:text-system-accent hover:border-system-accent/30 transition-all"
                            title="Edit Log Entry"
                          >
                            <ICONS.Edit className="w-3 h-3" />
                          </button>
                          <button 
                            onClick={() => deleteLogEntry(entry.id)}
                            className="p-1.5 rounded-lg bg-slate-950/50 text-slate-500 border border-slate-800 hover:text-red-400 hover:border-red-400/30 transition-all"
                            title="Delete Log Entry"
                          >
                            <ICONS.Trash className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-slate-600 font-orbitron text-[10px] uppercase tracking-widest italic">
                No permanent logs recorded in the matrix yet.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {processedQuests.length > 0 ? (
            processedQuests.map(quest => (
              <QuestCard 
                key={quest.id} 
                quest={quest} 
                now={now}
                player={player}
                onComplete={() => updateQuestStatus(quest.id, 'completed')} 
                onFail={() => updateQuestStatus(quest.id, 'failed')}
                onRefresh={() => refreshRecurring(quest.id)}
                onDelete={() => setQuests(prev => prev.filter(q => q.id !== quest.id))}
                onToggleSubQuest={(sqId) => toggleSubQuest(quest.id, sqId)}
                onEdit={() => startEditing(quest)}
                isEditing={editingQuestId === quest.id}
                editTitle={editTitle}
                setEditTitle={setEditTitle}
                editDesc={editDesc}
                setEditDesc={setEditDesc}
                editSubQuests={editSubQuests}
                setEditSubQuests={setEditSubQuests}
                onSaveEdit={saveEdit}
                onCancelEdit={() => setEditingQuestId(null)}
              />
            ))
          ) : (
            <div className="col-span-full p-12 text-center text-slate-600 border-2 border-dashed border-slate-800 rounded-3xl font-orbitron text-xs uppercase tracking-widest italic">
              {searchTerm ? 'No results found for your search.' : 'No active directives in this archive.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const QuestCard: React.FC<{ 
  quest: Quest; 
  now: Date;
  player: PlayerData;
  onComplete: () => void; 
  onFail: () => void; 
  onRefresh: () => void; 
  onDelete: () => void;
  onToggleSubQuest: (subQuestId: string) => void;
  onEdit: () => void;
  isEditing: boolean;
  editTitle: string;
  setEditTitle: (val: string) => void;
  editDesc: string;
  setEditDesc: (val: string) => void;
  editSubQuests: SubQuest[];
  setEditSubQuests: React.Dispatch<React.SetStateAction<SubQuest[]>>;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
}> = ({ 
  quest, now, player, onComplete, onFail, onRefresh, onDelete, onToggleSubQuest,
  onEdit, isEditing, editTitle, setEditTitle, editDesc, setEditDesc, 
  editSubQuests, setEditSubQuests, onSaveEdit, onCancelEdit
}) => {
  const isExpired = quest.status === 'failed';
  const isDone = quest.status === 'completed';
  const [streakPage, setStreakPage] = useState(0);
  const [hasManuallyNavigated, setHasManuallyNavigated] = useState(false);

  // Get outcomes for this quest from the log
  const history = useMemo(() => {
    if (!player.questLog) return [];
    
    // Filter log for this quest
    const questEntries = player.questLog
      .filter(e => e.questId === quest.id); // [Newest, ..., Oldest]
      
    // Reverse to get [Oldest, ..., Newest]
    const allOutcomes = [...questEntries].reverse().map(e => e.outcome);
    
    return allOutcomes;
  }, [player.questLog, quest.id]);

  const maxPages = Math.floor(history.length / 7) + 1;

  // Automatically move to the last page when history changes (e.g. quest completed)
  // unless the user has manually navigated away.
  useEffect(() => {
    if (!hasManuallyNavigated) {
      setStreakPage(maxPages - 1);
    }
  }, [history.length, maxPages, hasManuallyNavigated]);

  // Paginated history for display (7 dots per page)
  // Page 0 is the first 7 items, Page 1 is the next 7, etc.
  const paginatedHistory = useMemo(() => {
    const pageSize = 7;
    const start = streakPage * pageSize;
    const end = start + pageSize;
    
    const pageItems = history.slice(start, end);
    
    // Fill with 'none' to always have 7 dots
    const results: ('completed' | 'failed' | 'none')[] = [...pageItems];
    while (results.length < 7) {
      results.push('none');
    }
    return results;
  }, [history, streakPage]);

  const streakColor = useMemo(() => {
    if (quest.streakCount >= 30) return 'text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]';
    if (quest.streakCount >= 14) return 'text-orange-500 drop-shadow-[0_0_5px_rgba(249,115,22,0.6)]';
    if (quest.streakCount >= 7) return 'text-amber-400 drop-shadow-[0_0_3px_rgba(251,191,36,0.4)]';
    if (quest.streakCount >= 3) return 'text-system-accent';
    return 'text-slate-600';
  }, [quest.streakCount]);

  const cardGlow = useMemo(() => {
    if (quest.streakCount >= 30) return 'shadow-[0_0_20px_rgba(244,63,94,0.15)] border-rose-500/30';
    if (quest.streakCount >= 14) return 'shadow-[0_0_15px_rgba(249,115,22,0.1)] border-orange-500/20';
    if (quest.streakCount >= 7) return 'shadow-[0_0_10px_rgba(251,191,36,0.05)] border-amber-500/20';
    return '';
  }, [quest.streakCount]);

  const countdown = useMemo(() => {
    let targetDate: Date | null = null;
    
    if (quest.status === 'in-progress') {
       if (!quest.deadline || (quest.type === 'recurring' && quest.refreshUnit !== 'days')) return null;
       if (quest.type === 'recurring') {
         const [hours, minutes] = quest.deadline.split(':').map(Number);
         targetDate = new Date(now);
         targetDate.setHours(hours, minutes, 0, 0);
         if (now > targetDate) targetDate.setDate(targetDate.getDate() + 1);
       } else {
         targetDate = new Date(quest.deadline);
       }
    } else if (quest.nextRefreshDate) {
       targetDate = new Date(quest.nextRefreshDate);
     }

    if (!targetDate) return null;
    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return "00:00:00";

    const h = Math.floor(diff / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, [now, quest.deadline, quest.status, quest.nextRefreshDate]);

  const isClose = useMemo(() => {
    if (quest.status !== 'in-progress' || !quest.deadline || (quest.type === 'recurring' && quest.refreshUnit !== 'days')) return false;
    let targetDate: Date;
    if (quest.type === 'recurring') {
      const [h, m] = quest.deadline.split(':').map(Number);
      targetDate = new Date(now); targetDate.setHours(h, m, 0, 0);
      if (now > targetDate) targetDate.setDate(targetDate.getDate() + 1);
    } else { targetDate = new Date(quest.deadline); }
    return targetDate.getTime() - now.getTime() < 3600000;
  }, [now, quest.deadline, quest.status]);

  return (
    <div className={`p-6 rounded-2xl border transition-all duration-300 relative group overflow-hidden ${isDone ? 'bg-green-500/5 border-green-500/20' : isExpired ? 'bg-red-500/5 border-red-500/20' : `bg-system-bg-panel border-system-accent/20 hover:border-system-accent/50 shadow-lg shadow-black/20 ${cardGlow}`}`}>
      <div className="absolute top-0 right-0 p-4 flex space-x-2">
        {!isEditing && (
          <>
            <button onClick={onEdit} title="Edit Quest" className="p-1.5 rounded-lg bg-slate-950/50 text-slate-400 border border-slate-800 hover:text-system-accent hover:border-system-accent/30 transition-all opacity-0 group-hover:opacity-100">
              <ICONS.Edit className="w-3 h-3" />
            </button>
            {quest.type === 'recurring' && quest.status !== 'in-progress' && (
              <button onClick={onRefresh} title="Manual Refresh" className="p-1.5 rounded-lg bg-slate-950/50 text-system-accent border border-system-accent/30 hover:bg-system-accent hover:text-slate-900 transition-all shadow-md">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
              </button>
            )}
            <button onClick={onDelete} className="p-1.5 rounded-lg bg-slate-950/50 text-slate-500 border border-slate-800 hover:text-red-400 hover:border-red-400/30 transition-all opacity-0 group-hover:opacity-100"><ICONS.Trash /></button>
          </>
        )}
      </div>

      <div className="mb-4">
        <div className="flex items-center flex-wrap gap-2">
          <span className="text-[9px] font-orbitron px-2 py-0.5 rounded bg-system-accent/10 border border-system-accent/20 text-system-accent uppercase tracking-widest">{quest.classTag}</span>
          {quest.type === 'recurring' && (
            <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/40 border border-slate-800/50 transition-all ${streakColor}`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3 2.5.5 4.5 2.5 4.5 5.5a4.5 4.5 0 0 1-9 0c0-1.15.3-2.1.8-2.9.1.8.4 1.9.7 2.9Z"/><path d="M13 3.5c.5 1.5 1 3 1 5.5 0 1.5-.5 3-1 4.5 1.5-1.5 3-3.5 3-6.5 0-2-1-3.5-3-3.5Z"/></svg>
              <span className="text-[9px] font-orbitron uppercase tracking-widest font-bold">{quest.streakCount} CURRENT</span>
              <span className="text-[7px] text-slate-500 ml-1">MAX: {quest.maxStreak || 0}</span>
            </div>
          )}
          {quest.status === 'in-progress' && quest.autoRefresh && <span className="text-[9px] font-orbitron px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 uppercase tracking-widest">AUTO REFRESH</span>}
        </div>
        {isEditing ? (
          <input 
            type="text" 
            value={editTitle} 
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full bg-slate-900 border border-system-accent/30 rounded-lg px-3 py-2 text-lg font-orbitron text-white mt-2 outline-none focus:border-system-accent"
          />
        ) : (
          <h3 className={`text-lg font-orbitron mt-2 ${isDone ? 'text-green-400 line-through opacity-50' : isExpired ? 'text-red-400 opacity-70' : 'text-slate-100'}`}>{quest.title}</h3>
        )}
      </div>

      {/* Streak History */}
      {quest.type === 'recurring' && (
        <div className="mb-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[7px] font-orbitron text-slate-600 uppercase tracking-tighter">Streak:</span>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => {
                  setStreakPage(p => Math.max(0, p - 1));
                  setHasManuallyNavigated(true);
                }}
                disabled={streakPage === 0}
                className="text-slate-600 hover:text-system-accent disabled:opacity-30 transition-colors"
                title="Previous Batch"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              <span className="text-[6px] font-orbitron text-slate-700 uppercase">{streakPage + 1}/{maxPages}</span>
              <button 
                onClick={() => {
                  setStreakPage(p => Math.min(maxPages - 1, p + 1));
                  setHasManuallyNavigated(true);
                }}
                disabled={streakPage >= maxPages - 1}
                className="text-slate-600 hover:text-system-accent disabled:opacity-30 transition-colors"
                title="Next Batch"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
              </button>
              {hasManuallyNavigated && (
                <button 
                  onClick={() => {
                    setHasManuallyNavigated(false);
                    setStreakPage(maxPages - 1);
                  }}
                  className="text-[6px] font-orbitron text-system-accent hover:underline uppercase ml-1"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <div className="flex gap-1.5">
            {paginatedHistory.map((status, i) => (
              <div 
                key={i} 
                className={`w-2 h-2 rounded-full transition-all ${
                  status === 'completed' ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 
                  status === 'failed' ? 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]' : 
                  'bg-slate-800'
                }`}
                title={status === 'none' ? "Empty Slot" : status.toUpperCase()}
              />
            ))}
          </div>
        </div>
      )}

      {isEditing ? (
        <textarea 
          value={editDesc} 
          onChange={(e) => setEditDesc(e.target.value)}
          className="w-full bg-slate-900 border border-system-accent/30 rounded-lg px-3 py-2 text-xs text-slate-300 mb-4 outline-none focus:border-system-accent h-20 resize-none"
        />
      ) : (
        <p className="text-xs text-slate-400 mb-4 font-light leading-relaxed line-clamp-3 italic">"{quest.description}"</p>
      )}

      {isEditing && (
        <div className="space-y-4 mb-4">
          <div className="space-y-2 p-4 bg-system-bg-panel/20 rounded-xl border border-system-accent/10">
            <h4 className="text-[10px] font-orbitron text-system-accent uppercase tracking-widest mb-2">Edit Sub-Quests</h4>
            
            {editSubQuests.map((sq) => (
              <div key={sq.id} className="space-y-2 bg-system-bg-panel/40 p-3 rounded-lg border border-slate-800">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={sq.title} 
                    onChange={(e) => setEditSubQuests(prev => prev.map(s => s.id === sq.id ? { ...s, title: e.target.value } : s))}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-system-accent"
                    placeholder="Sub-Quest Title"
                  />
                  <button 
                    type="button" 
                    onClick={() => setEditSubQuests(prev => prev.filter(s => s.id !== sq.id))}
                    className="text-red-400 hover:text-red-300 p-1"
                  >
                    <ICONS.Trash className="w-3 h-3" />
                  </button>
                </div>
                <textarea 
                  value={sq.description || ''} 
                  onChange={(e) => setEditSubQuests(prev => prev.map(s => s.id === sq.id ? { ...s, description: e.target.value } : s))}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-300 outline-none focus:border-system-accent h-12 resize-none"
                  placeholder="Optional Description"
                />
                <input 
                  type="text" 
                  value={sq.deadline || ''} 
                  onChange={(e) => setEditSubQuests(prev => prev.map(s => s.id === sq.id ? { ...s, deadline: e.target.value } : s))}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-400 outline-none focus:border-system-accent"
                  placeholder="Optional Deadline"
                />
              </div>
            ))}

            <button 
              type="button"
              onClick={() => setEditSubQuests(prev => [...prev, { id: Date.now().toString(), title: '', completed: false }])}
              className="w-full py-1.5 border border-dashed border-system-accent/30 rounded-lg text-[10px] font-orbitron text-system-accent hover:bg-system-accent/10 transition-all uppercase"
            >
              + Add Sub-Quest
            </button>
          </div>

          <div className="flex gap-2">
            <button onClick={onSaveEdit} className="flex-1 py-2 bg-system-accent text-slate-900 font-orbitron text-[10px] rounded-lg uppercase tracking-widest hover:bg-system-accent/80 transition-all">Save Changes</button>
            <button onClick={onCancelEdit} className="flex-1 py-2 bg-slate-800 text-slate-400 font-orbitron text-[10px] rounded-lg uppercase tracking-widest hover:text-white transition-all">Cancel</button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {!isEditing && (
        <div className="mb-4 space-y-1.5">
          <div className="flex justify-between items-center text-[9px] font-orbitron uppercase tracking-widest text-slate-500">
            <span>Progress</span>
            <span className="text-system-accent">{Number.isNaN(quest.progress) ? 0 : quest.progress}%</span>
          </div>
          <div className="w-full h-1.5 bg-system-bg-panel/40 rounded-full overflow-hidden border border-slate-800">
            <div 
              className="h-full bg-system-accent transition-all duration-500 shadow-[0_0_10px_var(--system-accent-glow)]" 
              style={{ width: `${Number.isNaN(quest.progress) ? 0 : quest.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Sub-Quests List */}
      {!isEditing && (quest.subQuests || []).length > 0 && (
        <div className="mb-4 space-y-2">
          <h4 className="text-[9px] font-orbitron text-slate-500 uppercase tracking-widest">Sub-Objectives</h4>
          <div className="space-y-1.5">
            {(quest.subQuests || []).map((sq) => (
              <div 
                key={sq.id} 
                className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${sq.completed ? 'bg-green-500/5 border-green-500/20 opacity-60' : 'bg-system-bg-panel/40 border-slate-800/50'}`}
              >
                <button 
                  onClick={() => onToggleSubQuest(sq.id)}
                  disabled={isDone || isExpired}
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${sq.completed ? 'bg-green-500 border-green-500' : 'border-slate-700 hover:border-system-accent'}`}
                >
                  {sq.completed && <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                </button>
                <div className="flex-1 min-w-0">
                  <div className={`text-[10px] truncate ${sq.completed ? 'text-green-400 line-through' : 'text-slate-300'}`}>{sq.title}</div>
                  {sq.description && <div className="text-[8px] text-slate-500 italic mt-0.5">{sq.description}</div>}
                  {sq.deadline && <div className="text-[7px] text-slate-500 uppercase">Deadline: {sq.deadline}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {countdown && (
        <div className={`mb-6 p-3 rounded-xl bg-system-bg-panel/40 border flex flex-col font-orbitron transition-all ${isClose ? 'border-red-500/50 animate-pulse bg-red-500/5' : (quest.status !== 'in-progress' ? 'border-indigo-500/30' : 'border-system-accent/10')}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[9px] uppercase tracking-widest ${quest.status !== 'in-progress' ? 'text-indigo-400' : 'text-slate-500'}`}>
              {quest.status === 'in-progress' ? 'System Window' : 'Next Rejuvenation'}
            </span>
            <span className={`text-xs font-bold ${isClose ? 'text-red-500' : (quest.status !== 'in-progress' ? 'text-indigo-400' : 'text-system-accent')}`}>{countdown}</span>
          </div>
          <div className="text-[8px] text-slate-600 mt-1 uppercase flex justify-between">
            <span>{quest.status === 'in-progress' ? `Target: ${quest.deadline}` : `Scheduled: ${new Date(quest.nextRefreshDate!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}</span>
            {quest.status !== 'in-progress' && (
              <span>
                {quest.refreshUnit === 'days' 
                  ? new Date(quest.nextRefreshDate!).toLocaleDateString([], { month: 'short', day: 'numeric' })
                  : 'Today'}
              </span>
            )}
          </div>
        </div>
      )}

      {!isEditing && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-2 bg-system-bg-panel/40 rounded-xl border border-slate-800/50 text-center">
            <div className="text-[8px] uppercase text-slate-500 font-bold mb-1 tracking-widest">Reward</div>
            <div className="text-[10px] text-green-400 font-orbitron truncate px-1">{quest.reward}</div>
            {quest.rewardStat && quest.rewardPoints && (
              <div className="text-[8px] text-system-accent font-orbitron mt-1">+{quest.rewardPoints} {quest.rewardStat.toUpperCase()}</div>
            )}
          </div>
          <div className="p-2 bg-system-bg-panel/40 rounded-xl border border-slate-800/50 text-center">
            <div className="text-[8px] uppercase text-slate-500 font-bold mb-1 tracking-widest">Penalty</div>
            <div className="text-[10px] text-red-400 font-orbitron truncate px-1">{quest.punishment}</div>
            {quest.penaltyStat && quest.penaltyPoints && (
              <div className="text-[8px] text-red-500 font-orbitron mt-1">-{quest.penaltyPoints} {quest.penaltyStat.toUpperCase()}</div>
            )}
          </div>
        </div>
      )}

      {!isEditing && (
        quest.status === 'in-progress' ? (
          <div className="flex space-x-2">
            <button onClick={onComplete} className="flex-1 py-2 bg-green-500/10 border border-green-500/30 text-green-400 text-[10px] font-orbitron rounded-xl hover:bg-green-500 hover:text-white transition-all uppercase tracking-widest">Confirm Clear</button>
            <button onClick={onFail} className="flex-1 py-2 bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-orbitron rounded-xl hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest">Accept Fail</button>
          </div>
        ) : (
          <div className={`text-center py-2 rounded-xl border border-dashed font-orbitron text-[10px] uppercase tracking-widest ${isDone ? 'border-green-500/30 text-green-500 shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 'border-red-500/30 text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.1)]'}`}>
            {isDone ? 'DIRECTIVE COMPLETE' : 'SYSTEM PENALTY LOGGED'}
          </div>
        )
      )}
    </div>
  );
};

export default QuestsPage;
