import React, { useState, useMemo } from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  X, 
  Plus, 
  Trash2,
  Save,
  RefreshCw
} from 'lucide-react';
import { 
  PlayerData, 
  StatKey, 
  Job, 
  Title, 
  Belief, 
  Effect, 
  StatBoost
} from '../types';
import { 
  ICONS, 
  STAT_DESCRIPTIONS, 
  getLevelThreshold, 
  getLevelFromStats, 
  getRankDetails, 
  RecalibrateIcon 
} from '../constants';
import { usePlayerStats } from '../hooks/usePlayerStats';
import { useSystemSynergy } from '../hooks/useSystemSynergy';
import StatMatrix from './player/StatMatrix';
import IdentityMatrix from './player/IdentityMatrix';
import ArchiveSystem from './player/ArchiveSystem';
import SynergyStorage from './player/SynergyStorage';
import StatBoostEditor from './StatBoostEditor';

import { usePlayer } from '../contexts/PlayerContext';

interface PlayerStatusProps {
  onBack: () => void;
}

export const PlayerStatus: React.FC<PlayerStatusProps> = ({ 
  onBack
}) => {
  const { 
    player, setPlayer, 
    jobs, setJobs, 
    titles, setTitles, 
    beliefs, setBeliefs 
  } = usePlayer();

  // Hooks
  const { 
    actualTotalStats, 
    updateStat, 
    applyProjection 
  } = usePlayerStats(player, setPlayer);

  const { 
    effectiveStats, 
    effectiveTotalStats,
    allEffects, 
    isEffectActive 
  } = useSystemSynergy(player, jobs, titles, beliefs);

  // UI State
  const [isIdentificationCollapsed, setIsIdentificationCollapsed] = useState(false);
  const [isIdentityMatrixCollapsed, setIsIdentityMatrixCollapsed] = useState(false);
  const [isAbilitiesCollapsed, setIsAbilitiesCollapsed] = useState(false);
  const [showSyncConfirm, setShowSyncConfirm] = useState(false);
  const [isProjecting, setIsProjecting] = useState(false);
  const [simulatedTotal, setSimulatedTotal] = useState(actualTotalStats);

  // Archive Search State
  const [titleSearchTerm, setTitleSearchTerm] = useState('');
  const [beliefSearchTerm, setBeliefSearchTerm] = useState('');
  const [effectSearchTerm, setEffectSearchTerm] = useState('');
  const [effectTypeFilter, setEffectTypeFilter] = useState<'all' | 'passive' | 'active'>('all');

  // Form States
  const [showAddTitleForm, setShowAddTitleForm] = useState(false);
  const [newTitleName, setNewTitleName] = useState('');
  const [newTitleDesc, setNewTitleDesc] = useState('');

  const [showAddBeliefForm, setShowAddBeliefForm] = useState(false);
  const [newBeliefName, setNewBeliefName] = useState('');
  const [newBeliefDesc, setNewBeliefDesc] = useState('');

  const [showAddEffectForm, setShowAddEffectForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'passive' | 'active'>('passive');
  const [newStatBoosts, setNewStatBoosts] = useState<StatBoost[]>([]);

  // Effect Creator States
  const [titleEffectCreator, setTitleEffectCreator] = useState<{ titleId: string } | null>(null);
  const [teName, setTeName] = useState('');
  const [teDesc, setTeDesc] = useState('');
  const [teType, setTeType] = useState<'passive' | 'active'>('passive');
  const [teStatBoosts, setTeStatBoosts] = useState<StatBoost[]>([]);

  const [beliefEffectCreator, setBeliefEffectCreator] = useState<{ beliefId: string } | null>(null);
  const [beName, setBeName] = useState('');
  const [beDesc, setBeDesc] = useState('');
  const [beType, setBeType] = useState<'passive' | 'active'>('passive');
  const [beStatBoosts, setBeStatBoosts] = useState<StatBoost[]>([]);

  // Editing States
  const [editingEffectIndex, setEditingEffectIndex] = useState<{ type: 'global' | 'job' | 'title' | 'belief'; index: number; sourceId?: string } | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editType, setEditType] = useState<'passive' | 'active'>('passive');
  const [editStatBoosts, setEditStatBoosts] = useState<StatBoost[]>([]);

  // Filtering Logic
  const filteredTitles = useMemo(() => {
    if (!titleSearchTerm.trim()) return titles;
    const lowSearch = titleSearchTerm.toLowerCase();
    return titles.filter(t => (t.name || '').toLowerCase().includes(lowSearch) || (t.description || '').toLowerCase().includes(lowSearch));
  }, [titles, titleSearchTerm]);

  const filteredBeliefs = useMemo(() => {
    if (!beliefSearchTerm.trim()) return beliefs;
    const lowSearch = beliefSearchTerm.toLowerCase();
    return beliefs.filter(b => (b.name || '').toLowerCase().includes(lowSearch) || (b.description || '').toLowerCase().includes(lowSearch));
  }, [beliefs, beliefSearchTerm]);

  const filteredEffects = useMemo(() => {
    const filtered = allEffects.filter(eff => {
      const matchesSearch = !effectSearchTerm.trim() || 
        (eff.name || '').toLowerCase().includes(effectSearchTerm.toLowerCase()) || 
        (eff.description || '').toLowerCase().includes(effectSearchTerm.toLowerCase());
      const matchesType = effectTypeFilter === 'all' || eff.type === effectTypeFilter;
      return matchesSearch && matchesType;
    });

    return [...filtered].sort((a, b) => {
      const aActive = isEffectActive(a, a.sourceTitle, a.sourceJob, a.sourceBelief);
      const bActive = isEffectActive(b, b.sourceTitle, b.sourceJob, b.sourceBelief);
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      return 0;
    });
  }, [allEffects, effectSearchTerm, effectTypeFilter, isEffectActive]);

  // Handlers
  const handleApplyProjection = () => {
    applyProjection(simulatedTotal);
    setIsProjecting(false);
    setShowSyncConfirm(false);
  };

  const handleSliderChange = (val: number) => {
    setSimulatedTotal(val);
    setIsProjecting(true);
  };

  const handleInfoChange = (field: keyof PlayerData, value: string, index: number = 0) => {
    if (field === 'equippedJobs' || field === 'equippedTitles' || field === 'equippedBeliefs') {
      setPlayer(prev => {
        const currentArray = (prev[field] as string[]) || [];
        const newArray = [...currentArray];
        newArray[index] = value;
        return { ...prev, [field]: newArray };
      });
    } else {
      setPlayer(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleUpdateTitleField = (id: string, field: keyof Title, value: string) => {
    if (field === 'name') {
      const oldTitle = titles.find(t => t.id === id);
      if (oldTitle && player.title === oldTitle.name) {
        setPlayer(prev => ({ ...prev, title: value }));
      }
    }
    setTitles(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleUpdateBeliefField = (id: string, field: keyof Belief, value: string) => {
    if (field === 'name') {
      const oldBelief = beliefs.find(b => b.id === id);
      if (oldBelief && player.belief === oldBelief.name) {
        setPlayer(prev => ({ ...prev, belief: value }));
      }
    }
    setBeliefs(prev => prev.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  const addTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitleName.trim()) {
      const newTitle: Title = {
        id: Date.now().toString(),
        name: newTitleName.trim(),
        description: newTitleDesc.trim() || 'A title earned through unknown deeds.',
        effects: []
      };
      setTitles(prev => [...prev, newTitle]);
      setNewTitleName('');
      setNewTitleDesc('');
      setShowAddTitleForm(false);
    }
  };

  const addBelief = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBeliefName.trim()) {
      const newBelief: Belief = {
        id: Date.now().toString(),
        name: newBeliefName.trim(),
        description: newBeliefDesc.trim() || 'A core belief that shapes the player\'s reality.',
        effects: []
      };
      setBeliefs(prev => [...prev, newBelief]);
      setNewBeliefName('');
      setNewBeliefDesc('');
      setShowAddBeliefForm(false);
    }
  };

  const addGeneralEffect = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      setPlayer(prev => ({
        ...prev,
        effects: [...prev.effects, { 
          name: newName.trim(), 
          description: newDesc.trim() || 'No description provided.', 
          type: newType,
          statBoosts: newStatBoosts.length > 0 ? newStatBoosts : undefined
        }]
      }));
      setNewName('');
      setNewDesc('');
      setNewStatBoosts([]);
      setShowAddEffectForm(false);
    }
  };

  const addEffectToTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (teName.trim() && titleEffectCreator) {
      setTitles(prev => prev.map(t => {
        if (t.id !== titleEffectCreator.titleId) return t;
        return {
          ...t,
          effects: [...(t.effects || []), { 
            name: teName.trim(), 
            description: teDesc.trim() || 'No description provided.', 
            type: teType,
            statBoosts: teStatBoosts.length > 0 ? teStatBoosts : undefined
          }]
        };
      }));
      setTeName('');
      setTeDesc('');
      setTeStatBoosts([]);
      setTitleEffectCreator(null);
    }
  };

  const addEffectToBelief = (e: React.FormEvent) => {
    e.preventDefault();
    if (beName.trim() && beliefEffectCreator) {
      setBeliefs(prev => prev.map(b => {
        if (b.id !== beliefEffectCreator.beliefId) return b;
        return {
          ...b,
          effects: [...(b.effects || []), { 
            name: beName.trim(), 
            description: beDesc.trim() || 'No description provided.', 
            type: beType,
            statBoosts: beStatBoosts.length > 0 ? beStatBoosts : undefined
          }]
        };
      }));
      setBeName('');
      setBeDesc('');
      setBeStatBoosts([]);
      setBeliefEffectCreator(null);
    }
  };

  const removeEffect = (type: 'global' | 'job' | 'title' | 'belief', index: number, sourceId?: string) => {
    if (type === 'global') {
      setPlayer(prev => ({
        ...prev,
        effects: prev.effects.filter((_, i) => i !== index)
      }));
    } else if (type === 'title' && sourceId) {
      setTitles(prev => prev.map(t => t.id === sourceId ? { ...t, effects: t.effects.filter((_, i) => i !== index) } : t));
    } else if (type === 'belief' && sourceId) {
      setBeliefs(prev => prev.map(b => b.id === sourceId ? { ...b, effects: b.effects.filter((_, i) => i !== index) } : b));
    } else if (type === 'job' && sourceId) {
      setJobs(prev => prev.map(j => j.id === sourceId ? { ...j, effects: (j.effects || []).filter((_, i) => i !== index) } : j));
    }
    setEditingEffectIndex(null);
  };

  const updateEffectDetail = (index: number, updates: Partial<Effect>) => {
    if (!editingEffectIndex) return;
    const { type, sourceId } = editingEffectIndex;
    if (type === 'global') {
      setPlayer(prev => ({
        ...prev,
        effects: prev.effects.map((e, i) => (i === index ? { ...e, ...updates } : e))
      }));
    } else if (type === 'title' && sourceId) {
      setTitles(prev => prev.map(t => (t.id === sourceId ? {
        ...t,
        effects: t.effects.map((e, i) => (i === index ? { ...e, ...updates } : e))
      } : t)));
    } else if (type === 'belief' && sourceId) {
      setBeliefs(prev => prev.map(b => (b.id === sourceId ? {
        ...b,
        effects: b.effects.map((e, i) => (i === index ? { ...e, ...updates } : e))
      } : b)));
    } else if (type === 'job' && sourceId) {
      setJobs(prev => prev.map(j => (j.id === sourceId ? {
        ...j,
        effects: (j.effects || []).map((e, i) => (i === index ? { ...e, ...updates } : e))
      } : j)));
    }
  };

  const isEffectActiveWrapper = (eff: any) => {
    return isEffectActive(eff, eff.sourceTitle, eff.sourceJob, eff.sourceBelief);
  };

  const currentDisplayTotal = Number.isNaN(isProjecting ? simulatedTotal : effectiveTotalStats) ? 0 : (isProjecting ? simulatedTotal : effectiveTotalStats);
  const L = getLevelFromStats(currentDisplayTotal);
  const start = getLevelThreshold(L);
  const next = getLevelThreshold(L + 1);
  const range = Math.max(1, next - start);
  const currentProgress = Math.max(0, currentDisplayTotal - start);
  const currentDisplayLevel = L;
  const progressPercent = L >= 100 ? 100 : Math.min(100, (currentProgress / range) * 100);
  const rank = getRankDetails(currentDisplayLevel);

  // Load editing data
  React.useEffect(() => {
    if (editingEffectIndex) {
      let eff: Effect | undefined;
      if (editingEffectIndex.type === 'global') {
        eff = player.effects[editingEffectIndex.index];
      } else if (editingEffectIndex.type === 'title') {
        eff = titles.find(t => t.id === editingEffectIndex.sourceId)?.effects?.[editingEffectIndex.index];
      } else if (editingEffectIndex.type === 'belief') {
        eff = beliefs.find(b => b.id === editingEffectIndex.sourceId)?.effects?.[editingEffectIndex.index];
      } else if (editingEffectIndex.type === 'job') {
        eff = jobs.find(j => j.id === editingEffectIndex.sourceId)?.effects?.[editingEffectIndex.index];
      }

      if (eff) {
        setEditName(eff.name);
        setEditDesc(eff.description);
        setEditType(eff.type);
        setEditStatBoosts(eff.statBoosts || []);
      }
    }
  }, [editingEffectIndex, player.effects, titles, beliefs, jobs]);

  return (
    <div className="max-w-2xl w-full space-y-8 animate-in slide-in-from-bottom duration-500 pb-20">
      <div className="flex items-center space-x-4">
        <button onClick={onBack} className="p-2 rounded-lg bg-system-bg-panel hover:bg-system-accent/10 transition-colors border border-system-border">
          <ICONS.ChevronLeft />
        </button>
        <h1 className="text-3xl font-orbitron system-glow text-system-accent uppercase tracking-tighter">PLAYER STATUS</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <section id="status-rank-card" className="bg-system-bg-panel rounded-2xl border border-system-accent/20 overflow-hidden">
            <div 
              className="flex flex-wrap items-center justify-between gap-2 border-b border-system-border p-6 pb-2 cursor-pointer hover:bg-system-accent/5 transition-colors"
              onClick={() => setIsIdentificationCollapsed(!isIdentificationCollapsed)}
            >
              <div className="flex items-center gap-2 group/username">
                <h2 className="text-xl font-orbitron text-system-text flex items-center gap-2">
                  <ICONS.Star className="text-system-accent" /> 
                  <input 
                    type="text"
                    value={player.username || 'PLAYER'}
                    onChange={(e) => handleInfoChange('username', e.target.value)}
                    className="bg-transparent border-none outline-none focus:ring-0 w-32 sm:w-48 text-system-accent system-glow font-bold uppercase tracking-tighter"
                    onClick={(e) => e.stopPropagation()}
                  />
                </h2>
                {isIdentificationCollapsed ? <ChevronDown className="w-4 h-4 text-system-text-muted" /> : <ChevronUp className="w-4 h-4 text-system-text-muted" />}
              </div>
              <div className={`text-xs font-orbitron tracking-[0.2em] font-bold ${rank.color} ${rank.glow} bg-system-bg-panel px-3 py-1 rounded-full border border-system-border flex items-center gap-2`}>
                RANK: {rank.label}
              </div>
            </div>
            
            {!isIdentificationCollapsed && (
              <div className="p-6 pt-2 space-y-6 animate-in slide-in-from-top-2 duration-200">
                <div>
                  <div className="flex justify-between items-end mb-1">
                    <div>
                      <label className="text-xs text-system-text-muted uppercase tracking-widest block font-orbitron">
                        {isProjecting ? 'Projected Level' : 'Current Level'}
                      </label>
                      {isProjecting && <span className="text-[8px] text-amber-500 font-orbitron uppercase animate-pulse">System Simulation Active</span>}
                    </div>
                    <div className={`text-5xl font-orbitron ${rank.color} ${rank.glow} leading-none transition-all duration-300`}>{currentDisplayLevel}</div>
                  </div>
                  
                  <div className="relative h-4 mt-4">
                    <div className="absolute inset-0 bg-system-bg-panel rounded-full overflow-hidden border border-system-border">
                      <div 
                        className={`h-full transition-all duration-300 shadow-[0_0_10px_var(--system-accent-glow)] ${rank.label === 'S' ? 'bg-system-accent' : 'bg-system-accent'}`} 
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-system-border/30">
                  <div className="flex justify-between items-center text-[10px] text-system-text-muted uppercase tracking-widest font-orbitron">
                    <div className="flex items-center gap-2">
                      <span>System Total Visualization</span>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowSyncConfirm(true);
                        }}
                        title="Sync Projected Total to Stat Matrix"
                        className={`p-1 rounded-md transition-all ${isProjecting ? 'text-amber-500 hover:bg-amber-500/10 bg-amber-500/5 border border-amber-500/20 shadow-[0_0_8px_rgba(245,158,11,0.3)]' : 'text-system-text-muted cursor-default grayscale opacity-30'}`}
                      >
                        <RecalibrateIcon />
                      </button>
                    </div>
                    <span className={isProjecting ? 'text-amber-500' : 'text-system-accent'}>{currentDisplayTotal} Points {!isProjecting && effectiveTotalStats > actualTotalStats && <span className="text-[8px] text-green-400">(+{effectiveTotalStats - actualTotalStats} Boost)</span>}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 relative h-2 bg-system-bg-panel rounded-full border border-system-border overflow-hidden">
                      <div 
                        className={`absolute top-0 left-0 h-full transition-all duration-300 ${isProjecting ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'bg-system-accent shadow-[0_0_10px_var(--system-accent-glow)]'}`} 
                        style={{ width: `${Math.min(100, ((currentDisplayTotal || 0) / 10000) * 100)}%` }}
                      />
                      <input 
                        type="range"
                        min="10"
                        max="10000"
                        step="1"
                        value={currentDisplayTotal || 10}
                        onChange={(e) => handleSliderChange(parseInt(e.target.value) || 10)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                    </div>
                    <div className="flex items-center space-x-1">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSliderChange(Math.max(10, currentDisplayTotal - 1));
                        }}
                        className="p-1 rounded bg-system-bg-panel border border-system-border text-system-text-muted hover:text-system-accent transition-colors"
                      >
                        <ICONS.Minus />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSliderChange(Math.min(10000, currentDisplayTotal + 1));
                        }}
                        className="p-1 rounded bg-system-bg-panel border border-system-border text-system-text-muted hover:text-system-accent transition-colors"
                      >
                        <ICONS.Plus />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between text-[8px] text-slate-600 uppercase tracking-tighter font-orbitron opacity-50">
                    <span>Baseline (10)</span>
                    <span>Peak (10000)</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          <IdentityMatrix 
            player={player}
            jobs={jobs}
            titles={titles}
            beliefs={beliefs}
            isIdentityMatrixCollapsed={isIdentityMatrixCollapsed}
            setIsIdentityMatrixCollapsed={setIsIdentityMatrixCollapsed}
            handleInfoChange={handleInfoChange}
          />
        </div>

        <div className="space-y-6">
          <StatMatrix 
            player={player}
            effectiveStats={effectiveStats}
            actualTotalStats={actualTotalStats}
            isAbilitiesCollapsed={isAbilitiesCollapsed}
            setIsAbilitiesCollapsed={setIsAbilitiesCollapsed}
            updateStat={updateStat}
          />
        </div>
      </div>

      <ArchiveSystem 
        player={player}
        titles={titles}
        beliefs={beliefs}
        titleSearchTerm={titleSearchTerm}
        setTitleSearchTerm={setTitleSearchTerm}
        beliefSearchTerm={beliefSearchTerm}
        setBeliefSearchTerm={setBeliefSearchTerm}
        showAddTitleForm={showAddTitleForm}
        setShowAddTitleForm={setShowAddTitleForm}
        showAddBeliefForm={showAddBeliefForm}
        setShowAddBeliefForm={setShowAddBeliefForm}
        newTitleName={newTitleName}
        setNewTitleName={setNewTitleName}
        newTitleDesc={newTitleDesc}
        setNewTitleDesc={setNewTitleDesc}
        newBeliefName={newBeliefName}
        setNewBeliefName={setNewBeliefName}
        newBeliefDesc={newBeliefDesc}
        setNewBeliefDesc={setNewBeliefDesc}
        addTitle={addTitle}
        addBelief={addBelief}
        handleUpdateTitleField={handleUpdateTitleField}
        handleUpdateBeliefField={handleUpdateBeliefField}
        setTitleEffectCreator={setTitleEffectCreator}
        setBeliefEffectCreator={setBeliefEffectCreator}
        filteredTitles={filteredTitles}
        filteredBeliefs={filteredBeliefs}
      />

      <SynergyStorage 
        player={player}
        effectSearchTerm={effectSearchTerm}
        setEffectSearchTerm={setEffectSearchTerm}
        effectTypeFilter={effectTypeFilter}
        setEffectTypeFilter={setEffectTypeFilter}
        showAddEffectForm={showAddEffectForm}
        setShowAddEffectForm={setShowAddEffectForm}
        newName={newName}
        setNewName={setNewName}
        newDesc={newDesc}
        setNewDesc={setNewDesc}
        newType={newType}
        setNewType={setNewType}
        newStatBoosts={newStatBoosts}
        setNewStatBoosts={setNewStatBoosts}
        addGeneralEffect={addGeneralEffect}
        filteredEffects={filteredEffects}
        isEffectActive={isEffectActiveWrapper}
        setEditingEffectIndex={setEditingEffectIndex}
        StatBoostEditor={StatBoostEditor}
      />


      {/* Sync Confirmation Modal */}
      {showSyncConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-system-bg-panel border border-system-accent/50 p-8 rounded-3xl max-w-sm w-full shadow-[0_0_50px_var(--system-accent-glow)] space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-system-accent animate-pulse"></div>
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest text-center">System Directive</h3>
            <div className="space-y-4">
              <p className="text-xs text-system-text leading-relaxed text-center font-light uppercase tracking-tighter">
                <span className="text-amber-500 font-bold">Warning:</span> Synchronizing your mastery projection will redistribute all attribute points across the core matrix.
              </p>
              <div className="bg-system-bg-panel/50 p-4 rounded-xl border border-system-border text-center">
                <div className="text-[10px] text-system-text-muted uppercase font-orbitron mb-1">Projected Total Mastery</div>
                <div className="text-2xl font-orbitron text-system-accent">{simulatedTotal} <span className="text-xs text-system-text-muted">pts</span></div>
              </div>
            </div>
            <div className="flex flex-col space-y-3">
              <button 
                onClick={handleApplyProjection} 
                className="w-full py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-sm hover:bg-system-accent/80 transition-all shadow-[0_0_15px_var(--system-accent-glow)]"
              >
                AUTHORIZE SYNC
              </button>
              <button 
                onClick={() => setShowSyncConfirm(false)} 
                className="w-full py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all border border-system-border"
              >
                ABORT PROTOCOL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Title Creator Modal */}
      {showAddTitleForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-md animate-in fade-in duration-200">
          <form onSubmit={addTitle} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest text-center">Register Protocol: Title</h3>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Title Designation" 
                value={newTitleName} 
                onChange={(e) => setNewTitleName(e.target.value)} 
                className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none font-orbitron" 
                required 
              />
              <textarea 
                placeholder="Narrative: How was this title earned?" 
                value={newTitleDesc} 
                onChange={(e) => setNewTitleDesc(e.target.value)} 
                className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none h-24 resize-none leading-relaxed" 
              />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-sm hover:bg-system-accent/80 transition-all shadow-lg shadow-system-accent/20">AUTHORIZE</button>
              <button type="button" onClick={() => setShowAddTitleForm(false)} className="px-6 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-sm hover:text-system-text transition-all border border-system-border">CANCEL</button>
            </div>
          </form>
        </div>
      )}

      {/* Title Effect Modal */}
      {titleEffectCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-md animate-in fade-in duration-200">
          <form onSubmit={addEffectToTitle} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest">Embed Title Synergy</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 uppercase block mb-1">Effect Type</label>
                <div className="flex bg-system-bg-panel p-1 rounded-xl border border-system-border">
                  <button type="button" onClick={() => setTeType('passive')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${teType === 'passive' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Passive Trait</button>
                  <button type="button" onClick={() => setTeType('active')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${teType === 'active' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Active Skill</button>
                </div>
              </div>
              <input type="text" placeholder="Effect Name" value={teName} onChange={(e) => setTeName(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none" required />
              <textarea placeholder="Effect Logic..." value={teDesc} onChange={(e) => setTeDesc(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none h-24 resize-none" />
              <StatBoostEditor boosts={teStatBoosts} onChange={setTeStatBoosts} />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-xs hover:bg-system-accent/80 transition-all">INSCRIBE</button>
              <button type="button" onClick={() => setTitleEffectCreator(null)} className="px-6 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all border border-system-border">ABORT</button>
            </div>
          </form>
        </div>
      )}

      {/* Belief Creator Modal */}
      {showAddBeliefForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-md animate-in fade-in duration-200">
          <form onSubmit={addBelief} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest text-center">Register Protocol: Belief</h3>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Belief Designation" 
                value={newBeliefName} 
                onChange={(e) => setNewBeliefName(e.target.value)} 
                className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none font-orbitron" 
                required 
              />
              <textarea 
                placeholder="Core Tenet: What is the essence of this belief?" 
                value={newBeliefDesc} 
                onChange={(e) => setNewBeliefDesc(e.target.value)} 
                className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none h-24 resize-none leading-relaxed" 
              />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-sm hover:bg-system-accent/80 transition-all shadow-lg shadow-system-accent/20">AUTHORIZE</button>
              <button type="button" onClick={() => setShowAddBeliefForm(false)} className="px-6 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-sm hover:text-system-text transition-all border border-system-border">CANCEL</button>
            </div>
          </form>
        </div>
      )}

      {/* Belief Effect Modal */}
      {beliefEffectCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-md animate-in fade-in duration-200">
          <form onSubmit={addEffectToBelief} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest">Embed Belief Synergy</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 uppercase block mb-1">Effect Type</label>
                <div className="flex bg-system-bg-panel p-1 rounded-xl border border-system-border">
                  <button type="button" onClick={() => setBeType('passive')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${beType === 'passive' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Passive Trait</button>
                  <button type="button" onClick={() => setBeType('active')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${beType === 'active' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Active Skill</button>
                </div>
              </div>
              <input type="text" placeholder="Effect Name" value={beName} onChange={(e) => setBeName(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none" required />
              <textarea placeholder="Effect Logic..." value={beDesc} onChange={(e) => setBeDesc(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none h-24 resize-none" />
              <StatBoostEditor boosts={beStatBoosts} onChange={setBeStatBoosts} />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-xs hover:bg-system-accent/80 transition-all">INSCRIBE</button>
              <button type="button" onClick={() => setBeliefEffectCreator(null)} className="px-6 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all border border-system-border">ABORT</button>
            </div>
          </form>
        </div>
      )}

      {/* Effect Detail Overlay */}
      {editingEffectIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-orbitron text-system-accent uppercase">Effect Overview</h3>
              <button onClick={() => setEditingEffectIndex(null)} className="text-system-text-muted hover:text-system-text transition-colors">×</button>
            </div>
            {(() => {
              const eff = editingEffectIndex.type === 'global' 
                ? player.effects[editingEffectIndex.index] 
                : editingEffectIndex.type === 'job'
                  ? jobs.find(j => j.id === editingEffectIndex.sourceId)?.effects[editingEffectIndex.index]
                  : editingEffectIndex.type === 'title'
                    ? titles.find(t => t.id === editingEffectIndex.sourceId)?.effects[editingEffectIndex.index]
                    : beliefs.find(b => b.id === editingEffectIndex.sourceId)?.effects[editingEffectIndex.index];
              
              if (!eff) return null;

              const sourceLabel = editingEffectIndex.type === 'global' ? 'General Protocol' : 
                                 editingEffectIndex.type === 'job' ? `[Class] ${jobs.find(j => j.id === editingEffectIndex.sourceId)?.title}` :
                                 editingEffectIndex.type === 'title' ? `[Title] ${titles.find(t => t.id === editingEffectIndex.sourceId)?.name}` :
                                 `[Belief] ${beliefs.find(b => b.id === editingEffectIndex.sourceId)?.name}`;

              return (
                <div className="space-y-4">
                  <div className="p-3 bg-system-bg-panel/50 border border-system-border rounded-xl">
                    <label className="text-[8px] text-system-text-muted uppercase tracking-widest block mb-1 font-orbitron">Origin Source</label>
                    <span className="text-xs text-system-accent font-orbitron">{sourceLabel}</span>
                  </div>
                  <div>
                    <label className="text-[10px] text-system-text-muted uppercase tracking-widest block mb-1">Effect Name</label>
                    <input 
                      type="text" 
                      value={eff.name ?? ''}
                      onChange={(e) => updateEffectDetail(editingEffectIndex.index, { name: e.target.value })}
                      className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none font-orbitron"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-system-text-muted uppercase tracking-widest block mb-1">Effect Description</label>
                    <textarea 
                      value={eff.description ?? ''}
                      onChange={(e) => updateEffectDetail(editingEffectIndex.index, { description: e.target.value })}
                      className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none h-24 resize-none leading-relaxed"
                    />
                  </div>
                  
                  <StatBoostEditor 
                    boosts={eff.statBoosts || []} 
                    onChange={(newBoosts) => updateEffectDetail(editingEffectIndex.index, { statBoosts: newBoosts.length > 0 ? newBoosts : undefined })} 
                  />

                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[10px] text-system-text-muted uppercase font-orbitron">Protocol Type:</span>
                    <span className={`text-[10px] font-orbitron font-bold uppercase ${eff.type === 'active' ? 'text-amber-500' : 'text-system-text-muted'}`}>
                      {eff.type === 'active' ? 'Active Skill' : 'Passive Trait'}
                    </span>
                  </div>
                </div>
              );
            })()}
            <div className="flex space-x-3">
              <button onClick={() => setEditingEffectIndex(null)} className="flex-1 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-xs hover:text-system-text border border-system-border transition-all">DISMISS</button>
              <button 
                onClick={() => removeEffect(editingEffectIndex.type, editingEffectIndex.index, editingEffectIndex.sourceId)} 
                className="px-6 py-3 rounded-xl bg-system-error/20 border border-system-error/30 text-system-error font-orbitron text-xs hover:bg-system-error hover:text-system-bg-base transition-all"
              >
                TERMINATE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* General Effect Modal */}
      {showAddEffectForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-system-bg-base/80 backdrop-blur-sm animate-in fade-in duration-200">
          <form onSubmit={addGeneralEffect} className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
            <h3 className="text-2xl font-orbitron text-system-accent uppercase tracking-widest text-center">Register Protocol</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 uppercase block mb-1">Effect Type</label>
                <div className="flex bg-system-bg-panel p-1 rounded-xl border border-system-border">
                  <button type="button" onClick={() => setNewType('passive')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${newType === 'passive' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Passive Trait</button>
                  <button type="button" onClick={() => setNewType('active')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-orbitron uppercase transition-all ${newType === 'active' ? 'bg-system-accent text-slate-900' : 'text-slate-500'}`}>Active Skill</button>
                </div>
              </div>
              <input type="text" placeholder="Protocol Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none font-orbitron" required />
              <textarea placeholder="Protocol Logic..." value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="w-full bg-system-bg-panel border border-system-border rounded-xl px-4 py-2 text-sm text-white focus:border-system-accent/50 outline-none h-24 resize-none leading-relaxed" />
              <StatBoostEditor boosts={newStatBoosts} onChange={setNewStatBoosts} />
            </div>
            <div className="flex space-x-3">
              <button type="submit" className="flex-1 py-3 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-xs hover:bg-system-accent/80 transition-all shadow-lg shadow-system-accent/20">AUTHORIZE</button>
              <button type="button" onClick={() => setShowAddEffectForm(false)} className="px-6 py-3 rounded-xl bg-system-bg-panel text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all border border-system-border">ABORT</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PlayerStatus;
