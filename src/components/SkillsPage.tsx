
import React, { useState, useMemo } from 'react';
import { Skill, PlayerData, StatKey, Folder } from '../types';
import { ICONS, MAX_SKILL_HOURS } from '../constants';
import { Search, Folder as FolderIcon, LayoutList, LayoutGrid, ChevronRight, ChevronDown, ChevronUp, Trophy, Settings2, Plus, X, Activity, Edit2, Check, Trash2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as RechartsTooltip } from 'recharts';

import { usePlayer } from '../contexts/PlayerContext';

interface SkillsPageProps {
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

const SkillsPage: React.FC<SkillsPageProps> = ({ onBack }) => {
  const { skills, setSkills, player, setPlayer } = usePlayer();
  const [activeTab, setActiveTab] = useState<'mental' | 'physical'>('mental');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'folder'>('list');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [showRewardConfig, setShowRewardConfig] = useState(false);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isRewardsCollapsed, setIsRewardsCollapsed] = useState(true);
  const [isGrowthCollapsed, setIsGrowthCollapsed] = useState(true);
  const [isAnalyticsCollapsed, setIsAnalyticsCollapsed] = useState(true);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);

  const selectedSkill = skills.find(s => s.id === selectedSkillId);

  const getLevelInfo = (skill: Skill) => {
    const rawHours = typeof skill.hours === 'number' ? skill.hours : 0;
    const hours = isNaN(rawHours) ? 0 : rawHours;
    const L = Math.max(1, Math.floor(Math.sqrt(hours)));
    const start = L === 1 ? 0 : L * L;
    const next = (L + 1) * (L + 1);
    const range = Math.max(1, next - start);
    const currentProgress = Math.max(0, hours - start);
    return { L, start, next, range, currentProgress };
  };

  const setHours = (id: string, value: number) => {
    const skill = skills.find(s => s.id === id);
    if (!skill) return;

    const safeValue = isNaN(value) ? 0 : value;
    const newHours = Math.min(MAX_SKILL_HOURS, Math.max(0, safeValue));
    const newLevel = Math.max(1, Math.floor(Math.sqrt(newHours)));
    
    // Handle Player Stats (Increase or Decrease)
    if (newLevel !== skill.level && skill.rewardConfig) {
      const levelDiff = newLevel - skill.level;
      setPlayer(prev => {
        const newStats = { ...prev.stats };
        const newLastStatIncrease = { ...(prev.lastStatIncrease || {}) };
        skill.rewardConfig!.stats.forEach(rs => {
          newStats[rs.stat] = Math.max(0, newStats[rs.stat] + (rs.points * levelDiff));
          if (levelDiff > 0) {
            newLastStatIncrease[rs.stat] = new Date().toISOString();
          }
        });
        return { ...prev, stats: newStats, lastStatIncrease: newLastStatIncrease };
      });
    }

    setSkills(prev => prev.map(s => {
      if (s.id !== id) return s;
      
      const levelDiff = newLevel - s.level;
      let newTotals = { ...(s.totalPointsEarned || {}) };
      let newHistory = [...(s.growthHistory || [])];
      
      if (levelDiff > 0 && s.rewardConfig) {
        // Level Up
        s.rewardConfig.stats.forEach(rs => {
          newTotals[rs.stat] = (newTotals[rs.stat] || 0) + (rs.points * levelDiff);
        });
        
        for (let i = 1; i <= levelDiff; i++) {
          newHistory.push({
            level: s.level + i,
            timestamp: new Date().toISOString(),
            statsGained: s.rewardConfig.stats.map(rs => ({ stat: rs.stat, points: rs.points }))
          });
        }
      } else if (levelDiff < 0 && s.rewardConfig) {
        // Level Down
        s.rewardConfig.stats.forEach(rs => {
          newTotals[rs.stat] = Math.max(0, (newTotals[rs.stat] || 0) + (rs.points * levelDiff));
        });
        
        newHistory = newHistory.filter(h => h.level <= newLevel);
      }
      
      return { 
        ...s, 
        hours: newHours, 
        level: newLevel, 
        lastWorkedAt: new Date().toISOString(),
        totalPointsEarned: newTotals,
        growthHistory: newHistory.slice(-20) // Keep last 20 entries
      };
    }));
  };

  const trainSkill = (id: string, hours: number) => {
    const s = skills.find(sk => sk.id === id);
    if (s) setHours(id, s.hours + hours);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    
    const newSkill: Skill = {
      id: Date.now().toString(),
      name: newName.trim(),
      type: activeTab,
      hours: 0,
      level: 1,
      description: newDesc.trim() || 'Newly discovered potential.',
      rewardConfig: { stats: [{ stat: activeTab === 'mental' ? StatKey.Intelligence : StatKey.Strength, points: 2 }] }
    };
    
    setSkills(prev => [...prev, newSkill]);
    setNewName('');
    setNewDesc('');
    setShowAddForm(false);
    setSelectedSkillId(newSkill.id);
  };

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    
    const newFolder: Folder = {
      id: Date.now().toString(),
      name: newFolderName.trim(),
      type: activeTab
    };
    
    setPlayer(prev => ({
      ...prev,
      skillFolders: [...(prev.skillFolders || []), newFolder]
    }));
    setNewFolderName('');
    setShowFolderForm(false);
  };

  const handleRenameFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFolderName.trim() || !editingFolderId) return;

    setPlayer(prev => ({
      ...prev,
      skillFolders: (prev.skillFolders || []).map(f => 
        f.id === editingFolderId ? { ...f, name: editingFolderName.trim() } : f
      )
    }));
    setEditingFolderId(null);
    setEditingFolderName('');
  };

  const confirmDeleteFolder = () => {
    if (!folderToDelete) return;
    setPlayer(prev => ({
      ...prev,
      skillFolders: (prev.skillFolders || []).filter(f => f.id !== folderToDelete.id)
    }));
    setSkills(prev => prev.map(s => s.folderId === folderToDelete.id ? { ...s, folderId: undefined } : s));
    setFolderToDelete(null);
  };

  const filteredSkills = useMemo(() => {
    return skills.filter(s => 
      s.type === activeTab && 
      (s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
       s.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [skills, activeTab, searchQuery]);

  const folders = useMemo(() => {
    return (player.skillFolders || []).filter(f => f.type === activeTab);
  }, [player.skillFolders, activeTab]);

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const updateRewardConfig = (skillId: string, config: { stat: StatKey, points: number }[]) => {
    setSkills(prev => prev.map(s => s.id === skillId ? { ...s, rewardConfig: { stats: config } } : s));
  };

  const addStatToReward = (skillId: string) => {
    const skill = skills.find(s => s.id === skillId);
    if (!skill) return;
    const currentStats = skill.rewardConfig?.stats || [];
    updateRewardConfig(skillId, [...currentStats, { stat: StatKey.Intelligence, points: 1 }]);
  };

  const removeStatFromReward = (skillId: string, index: number) => {
    const skill = skills.find(s => s.id === skillId);
    if (!skill) return;
    const currentStats = [...(skill.rewardConfig?.stats || [])];
    currentStats.splice(index, 1);
    updateRewardConfig(skillId, currentStats);
  };

  const moveSkillToFolder = (skillId: string, folderId: string | undefined) => {
    setSkills(prev => prev.map(s => s.id === skillId ? { ...s, folderId } : s));
  };

  const timeAllocationData = useMemo(() => {
    const mentalHours = skills.filter(s => s.type === 'mental').reduce((acc, s) => acc + (s.hours || 0), 0);
    const physicalHours = skills.filter(s => s.type === 'physical').reduce((acc, s) => acc + (s.hours || 0), 0);
    
    return [
      { name: 'Mental', value: mentalHours, color: 'var(--system-accent)' },
      { name: 'Physical', value: physicalHours, color: '#f59e0b' }
    ].filter(d => d.value > 0);
  }, [skills]);

  const folderAllocationData = useMemo(() => {
    const folderMap: Record<string, number> = {};
    const uncategorized = skills.filter(s => !s.folderId).reduce((acc, s) => acc + (s.hours || 0), 0);
    
    skills.forEach(s => {
      if (s.folderId) {
        const folder = player.skillFolders?.find(f => f.id === s.folderId);
        const folderName = folder ? folder.name : 'Unknown';
        folderMap[folderName] = (folderMap[folderName] || 0) + (s.hours || 0);
      }
    });

    const data = Object.entries(folderMap).map(([name, value]) => ({ name, value }));
    if (uncategorized > 0) {
      data.push({ name: 'Uncategorized', value: uncategorized });
    }
    return data.sort((a, b) => b.value - a.value);
  }, [skills, player.skillFolders]);

  const COLORS = ['var(--system-accent)', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

  return (
    <div className="max-w-4xl w-full space-y-6 animate-in slide-in-from-left duration-500 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="p-2 rounded-lg bg-system-bg-panel hover:bg-system-accent/10 transition-colors"><ICONS.ChevronLeft /></button>
          <h1 className="text-3xl font-orbitron system-glow text-system-accent uppercase tracking-tighter">Skill Log</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-system-text-muted" />
            <input 
              type="text"
              placeholder="Search skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-system-bg-panel border border-system-accent/20 rounded-xl pl-10 pr-4 py-2 text-sm text-system-text focus:border-system-accent/50 outline-none transition-all"
            />
          </div>
          <button 
            id="skills-folder-btn"
            onClick={() => setViewMode(viewMode === 'list' ? 'folder' : 'list')}
            className="p-2 rounded-xl bg-system-bg-panel border border-system-accent/20 text-system-text-muted hover:text-system-accent transition-all"
            title={viewMode === 'list' ? 'Switch to Folder View' : 'Switch to List View'}
          >
            {viewMode === 'list' ? <LayoutGrid className="w-5 h-5" /> : <LayoutList className="w-5 h-5" />}
          </button>
          <button 
            id="skills-add-btn"
            onClick={() => setShowAddForm(!showAddForm)}
            className={`p-2 rounded-xl transition-all shadow-lg ${showAddForm ? 'bg-red-500 text-white' : 'bg-system-accent text-slate-900 shadow-system-accent/20 hover:opacity-90'}`}
          >
            {showAddForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddSkill} className="bg-system-bg-panel p-6 rounded-2xl border border-system-accent/30 animate-in zoom-in-95 duration-200 space-y-4 shadow-xl shadow-system-accent/5">
          <h2 className="text-lg font-orbitron text-system-accent uppercase tracking-wider">Register New Skill</h2>
          <div className="space-y-3">
            <input 
              type="text" 
              placeholder="Skill Name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-black/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm focus:border-system-accent/50 text-system-text outline-none"
              required
            />
            <textarea 
              placeholder="Description..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-black/20 border border-system-accent/20 rounded-xl px-4 py-2 text-sm focus:border-system-accent/50 text-system-text outline-none h-20 resize-none"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-system-accent text-system-bg-base font-orbitron text-sm hover:opacity-90 transition-all shadow-lg shadow-system-accent/20">
            INITIALIZE POTENTIAL
          </button>
        </form>
      )}

      {folderToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-system-bg-panel border border-system-accent/30 p-8 rounded-3xl max-w-sm w-full shadow-2xl space-y-6">
            <h3 className="text-xl font-orbitron text-system-accent uppercase tracking-widest">Confirm Deletion</h3>
            <p className="text-sm text-system-text-muted leading-relaxed">
              Are you sure you want to delete the folder <span className="text-system-text font-bold">"{folderToDelete.name}"</span>? 
              All skills within will be moved to <span className="text-system-accent">Uncategorized</span>.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={confirmDeleteFolder}
                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-orbitron text-xs hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
              >
                DELETE FOLDER
              </button>
              <button 
                onClick={() => setFolderToDelete(null)}
                className="flex-1 py-3 rounded-xl bg-black/20 text-system-text-muted font-orbitron text-xs hover:text-system-text transition-all"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex bg-system-bg-panel p-1 rounded-xl border border-system-accent/20 backdrop-blur-sm">
        <TabButton active={activeTab === 'mental'} onClick={() => setActiveTab('mental')} label="Mental" icon={<ICONS.Brain />} />
        <TabButton active={activeTab === 'physical'} onClick={() => setActiveTab('physical')} label="Physical" icon={<ICONS.Dumbbell />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-hide">
          {viewMode === 'folder' && (
            <button 
              onClick={() => setShowFolderForm(true)}
              className="w-full py-2 border border-dashed border-system-accent/20 rounded-xl text-slate-500 text-xs font-orbitron uppercase hover:border-system-accent/50 hover:text-system-accent transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-3 h-3" /> Create Folder
            </button>
          )}

          {showFolderForm && (
            <form onSubmit={handleAddFolder} className="bg-system-bg-panel p-4 rounded-xl border border-system-accent/20 space-y-3">
              <input 
                type="text"
                placeholder="Folder Name..."
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="w-full bg-black/20 border border-system-accent/20 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-system-accent/30"
                autoFocus
              />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-1.5 bg-system-accent text-slate-900 rounded-lg text-[10px] font-orbitron uppercase">Create</button>
                <button type="button" onClick={() => setShowFolderForm(false)} className="flex-1 py-1.5 bg-black/20 text-slate-400 rounded-lg text-[10px] font-orbitron uppercase">Cancel</button>
              </div>
            </form>
          )}

          {viewMode === 'list' ? (
            <div className="space-y-3">
              {filteredSkills.length > 0 ? (
                filteredSkills.map(skill => (
                  <SkillCard 
                    key={skill.id} 
                    skill={skill} 
                    isSelected={selectedSkillId === skill.id} 
                    onClick={() => setSelectedSkillId(selectedSkillId === skill.id ? null : skill.id)} 
                  />
                ))
              ) : (
                <div className="p-12 text-center text-slate-600 border border-slate-800 border-dashed rounded-xl italic text-xs">No matching skills detected.</div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Render Folders */}
              {folders.map(folder => (
                <div key={folder.id} className="space-y-2">
                  <div 
                    onClick={() => toggleFolder(folder.id)}
                    className="w-full flex items-center justify-between p-3 bg-system-bg-panel border border-system-accent/20 rounded-xl hover:bg-system-accent/5 transition-all group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <FolderIcon className={`w-4 h-4 flex-shrink-0 ${expandedFolders[folder.id] ? 'text-system-accent' : 'text-system-text-muted'}`} />
                      {editingFolderId === folder.id ? (
                        <form onSubmit={handleRenameFolder} className="flex items-center gap-2 flex-1" onClick={e => e.stopPropagation()}>
                          <input 
                            type="text"
                            value={editingFolderName}
                            onChange={(e) => setEditingFolderName(e.target.value)}
                            className="bg-black/40 border border-system-accent/30 rounded px-2 py-0.5 text-xs text-system-text outline-none w-full"
                            autoFocus
                            onBlur={() => {
                              if (!editingFolderName.trim()) setEditingFolderId(null);
                            }}
                          />
                          <button type="submit" className="p-1 text-system-accent hover:text-system-text">
                            <Check className="w-3 h-3" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <span className="text-sm font-orbitron text-system-text uppercase tracking-wider truncate">{folder.name}</span>
                          <span className="text-[10px] text-system-text-muted font-mono">({skills.filter(s => s.folderId === folder.id).length})</span>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingFolderId(folder.id);
                              setEditingFolderName(folder.name);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-system-text-muted hover:text-system-accent transition-all"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-4 ml-2">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderToDelete(folder);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-system-text-muted hover:text-red-400 transition-all"
                        title="Delete Folder"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      {expandedFolders[folder.id] ? <ChevronDown className="w-4 h-4 text-system-text-muted" /> : <ChevronRight className="w-4 h-4 text-system-text-muted" />}
                    </div>
                  </div>
                  
                  {expandedFolders[folder.id] && (
                    <div className="pl-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
                      {skills.filter(s => s.folderId === folder.id && s.type === activeTab).map(skill => (
                        <SkillCard 
                          key={skill.id} 
                          skill={skill} 
                          isSelected={selectedSkillId === skill.id} 
                          onClick={() => setSelectedSkillId(selectedSkillId === skill.id ? null : skill.id)} 
                        />
                      ))}
                      {skills.filter(s => s.folderId === folder.id && s.type === activeTab).length === 0 && (
                        <div className="py-4 text-center text-[10px] text-system-text-muted italic">Folder is empty.</div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* Uncategorized */}
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 text-system-text-muted">
                  <LayoutList className="w-4 h-4" />
                  <span className="text-[10px] font-orbitron uppercase tracking-widest">Uncategorized</span>
                </div>
                <div className="space-y-2">
                  {filteredSkills.filter(s => !s.folderId).map(skill => (
                    <SkillCard 
                      key={skill.id} 
                      skill={skill} 
                      isSelected={selectedSkillId === skill.id} 
                      onClick={() => setSelectedSkillId(selectedSkillId === skill.id ? null : skill.id)} 
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

          <div className="lg:col-span-7 bg-system-bg-panel p-6 rounded-2xl border border-system-accent/10 h-fit space-y-6 backdrop-blur-sm">
          {selectedSkill ? (
            <div className="animate-in fade-in duration-300 space-y-6 relative">
              <button 
                onClick={() => setSelectedSkillId(null)}
                className="absolute top-0 right-0 p-2 bg-black/40 border border-system-accent/20 rounded-full text-system-text-muted hover:text-system-text hover:border-system-accent/50 transition-all z-10 translate-x-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex justify-between items-start pt-2">
                <div className="flex-1 mr-8">
                  <input 
                    className="bg-transparent border-none text-2xl font-orbitron text-system-accent outline-none w-full border-b border-transparent focus:border-system-accent/20 transition-all"
                    value={selectedSkill.name ?? ''}
                    onChange={(e) => setSkills(prev => prev.map(s => s.id === selectedSkill.id ? { ...s, name: e.target.value } : s))}
                  />
                  <div className="flex items-center gap-2 mt-1">
                    <select 
                      value={selectedSkill.folderId || ''}
                      onChange={(e) => moveSkillToFolder(selectedSkill.id, e.target.value || undefined)}
                      className="bg-black/20 border border-system-accent/20 rounded-lg px-2 py-0.5 text-[10px] text-system-text-muted outline-none focus:border-system-accent/30 font-orbitron uppercase"
                    >
                      <option value="">Uncategorized</option>
                      {folders.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {(() => {
                  const info = getLevelInfo(selectedSkill);
                  const rank = getRankDetails(info.L);
                  return <div className={`text-4xl font-orbitron ${rank.color} ${rank.glow}`}>{rank.label}</div>;
                })()}
              </div>

              <textarea 
                className="bg-transparent border-none text-sm text-system-text-muted italic font-light w-full outline-none h-20 resize-none leading-relaxed"
                value={selectedSkill.description ?? ''}
                placeholder="Describe this skill's essence..."
                onChange={(e) => setSkills(prev => prev.map(s => s.id === selectedSkill.id ? { ...s, description: e.target.value } : s))}
              />

              {(() => {
                const info = getLevelInfo(selectedSkill);
                const percent = Math.max(0, Math.min(100, (info.currentProgress / info.range) * 100));
                const totalPercent = Math.max(0, Math.min(100, (selectedSkill.hours / MAX_SKILL_HOURS) * 100));

                return (
                  <div className="space-y-6 mb-8 p-6 bg-black/20 rounded-3xl border border-system-accent/10">
                    {/* Level Progress Slider (Lap) */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-xs text-system-text-muted uppercase tracking-widest font-orbitron">
                        <span>Level Progress (LV {info.L})</span>
                        <span className="text-system-accent">{Math.round(percent)}%</span>
                      </div>
                      <div className="relative h-2 bg-black/40 rounded-full border border-system-accent/20 overflow-hidden">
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
                          onChange={(e) => setHours(selectedSkill.id, info.start + parseInt(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-system-text-muted uppercase tracking-tighter">
                        <span>LV {info.L} START ({info.start}H)</span>
                        <span>NEXT ({info.next}H)</span>
                      </div>
                    </div>

                    {/* Total Experience Slider */}
                    <div className="space-y-4 pt-4 border-t border-system-accent/10">
                      <div className="flex justify-between items-center text-xs text-system-text-muted uppercase tracking-widest font-orbitron">
                        <span>Mastery Progress</span>
                        <span className="text-system-accent">{Math.round(selectedSkill.hours)} H</span>
                      </div>
                      <div className="relative h-2 bg-black/40 rounded-full border border-system-accent/20 overflow-hidden">
                        <div 
                          className="absolute top-0 left-0 h-full bg-system-accent shadow-[0_0_10px_var(--system-accent)] transition-all duration-300" 
                          style={{ width: `${totalPercent}%` }}
                        />
                        <input 
                          type="range"
                          min="0"
                          max={MAX_SKILL_HOURS || 10000}
                          step="1"
                          value={selectedSkill.hours || 0}
                          onChange={(e) => setHours(selectedSkill.id, parseInt(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 mt-4">
                        <TrainingButton label="+ 1 Hr" onClick={() => trainSkill(selectedSkill.id, 1)} />
                        <TrainingButton label="+ 4 Hrs" onClick={() => trainSkill(selectedSkill.id, 4)} />
                        <TrainingButton label="- 1 Hr" onClick={() => trainSkill(selectedSkill.id, -1)} />
                        <TrainingButton label="- 4 Hrs" onClick={() => trainSkill(selectedSkill.id, -4)} />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Reward Section */}
              <div className="bg-black/20 rounded-2xl border border-system-accent/10 overflow-hidden">
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-system-accent/5 transition-colors"
                  onClick={() => setIsRewardsCollapsed(!isRewardsCollapsed)}
                >
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-orbitron text-slate-300 uppercase tracking-wider">Level-Up Rewards</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowRewardConfig(!showRewardConfig);
                      }}
                      className="p-1.5 rounded-lg bg-black/20 text-slate-400 hover:text-system-accent transition-all"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                    {isRewardsCollapsed ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
                  </div>
                </div>

                {!isRewardsCollapsed && (
                  <div className="px-4 pb-4 animate-in slide-in-from-top-2 duration-200">
                    <div className="flex flex-col items-center space-y-3 py-2">
                      <div className="text-[10px] text-slate-500 italic text-center">Stats are automatically applied upon level up.</div>
                      {selectedSkill.totalPointsEarned && Object.keys(selectedSkill.totalPointsEarned).length > 0 && (
                        <div className="flex flex-wrap justify-center gap-4 mt-2 p-3 bg-black/40 rounded-xl border border-system-accent/10 w-full">
                          {Object.entries(selectedSkill.totalPointsEarned).map(([stat, points]) => (
                            <div key={stat} className="flex flex-col items-center min-w-[60px]">
                              <div className="text-[8px] text-slate-500 uppercase font-orbitron tracking-tighter mb-1">{stat}</div>
                              <div className="text-sm font-orbitron text-system-accent font-bold">+{points}</div>
                              <div className="w-8 h-0.5 bg-system-accent/20 rounded-full mt-1" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {showRewardConfig && (
                      <div className="space-y-3 pt-3 border-t border-system-accent/10 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 uppercase font-orbitron">Reward Configuration</span>
                          <button 
                            onClick={() => addStatToReward(selectedSkill.id)}
                            className="text-[9px] text-system-accent hover:opacity-80 font-orbitron uppercase"
                          >
                            + Add Stat
                          </button>
                        </div>
                        
                        <div className="space-y-2">
                          {selectedSkill.rewardConfig?.stats.map((rs, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <select 
                                value={rs.stat}
                                onChange={(e) => {
                                  const newStats = [...(selectedSkill.rewardConfig?.stats || [])];
                                  newStats[idx].stat = e.target.value as StatKey;
                                  updateRewardConfig(selectedSkill.id, newStats);
                                }}
                                className="flex-1 bg-black/40 border border-system-accent/20 rounded-lg px-2 py-1 text-[10px] text-slate-300 outline-none focus:border-system-accent/50 font-orbitron uppercase"
                              >
                                {Object.values(StatKey).map(sk => (
                                  <option key={sk} value={sk}>{sk}</option>
                                ))}
                              </select>
                              <input 
                                type="number"
                                value={rs.points}
                                onChange={(e) => {
                                  const newStats = [...(selectedSkill.rewardConfig?.stats || [])];
                                  newStats[idx].points = parseInt(e.target.value) || 0;
                                  updateRewardConfig(selectedSkill.id, newStats);
                                }}
                                className="w-16 bg-black/40 border border-system-accent/20 rounded-lg px-2 py-1 text-[10px] text-system-accent outline-none focus:border-system-accent/50 text-center font-mono"
                              />
                              <button 
                                onClick={() => removeStatFromReward(selectedSkill.id, idx)}
                                className="p-1 text-slate-600 hover:text-red-400 transition-all"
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
              <div className="bg-black/20 rounded-2xl border border-system-accent/10 overflow-hidden">
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-system-accent/5 transition-colors"
                  onClick={() => setIsGrowthCollapsed(!isGrowthCollapsed)}
                >
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-system-accent" />
                    <h4 className="text-xs font-orbitron text-slate-300 uppercase tracking-wider">Growth Analysis</h4>
                  </div>
                  {isGrowthCollapsed ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
                </div>
                
                {!isGrowthCollapsed && (
                  <div className="px-4 pb-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
                    <div className="grid grid-cols-2 gap-4">
                      <div 
                        className="bg-black/20 p-3 rounded-xl border border-system-accent/10 group/eff relative cursor-help"
                        title="Total stat points earned divided by total hours invested. Higher is better."
                      >
                        <div className="text-[8px] text-slate-500 uppercase font-orbitron mb-1">Efficiency</div>
                        <div className="text-lg font-orbitron text-system-accent">
                          {(() => {
                            let total = 0;
                            if (selectedSkill.totalPointsEarned) {
                              Object.values(selectedSkill.totalPointsEarned).forEach(v => {
                                if (typeof v === 'number') total += v;
                              });
                            }
                            return selectedSkill.hours > 0 ? (total / selectedSkill.hours).toFixed(2) : '0.00';
                          })()}
                        </div>
                        <div className="text-[8px] text-slate-600 uppercase font-orbitron">Pts / Hour</div>
                      </div>
                      <div className="bg-black/20 p-3 rounded-xl border border-system-accent/10">
                        <div className="text-[8px] text-slate-500 uppercase font-orbitron mb-1">Last Level Up</div>
                        <div className="text-xs font-orbitron text-slate-300">
                          {selectedSkill.growthHistory?.length 
                            ? new Date(selectedSkill.growthHistory[selectedSkill.growthHistory.length - 1].timestamp).toLocaleDateString()
                            : 'No Data'}
                        </div>
                        <div className="text-[8px] text-slate-600 uppercase font-orbitron">Timeline Entry</div>
                      </div>
                    </div>

                    {selectedSkill.growthHistory && selectedSkill.growthHistory.length > 1 && (
                      <div className="h-40 w-full bg-black/20 rounded-xl border border-system-accent/10 p-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={selectedSkill.growthHistory}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                            <XAxis 
                              dataKey="timestamp" 
                              hide 
                            />
                            <YAxis 
                              stroke="#64748b" 
                              fontSize={10} 
                              tickLine={false} 
                              axisLine={false}
                              domain={['auto', 'auto']}
                            />
                            <Tooltip 
                              contentStyle={{ backgroundColor: 'var(--system-bg-panel)', border: '1px solid var(--system-border)', borderRadius: '8px', fontSize: '10px' }}
                              labelStyle={{ display: 'none' }}
                              formatter={(value: any) => [`Level ${value}`, 'Evolution']}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="level" 
                              stroke="var(--system-accent)" 
                              strokeWidth={2} 
                              dot={{ fill: 'var(--system-accent)', r: 2 }} 
                              activeDot={{ r: 4, strokeWidth: 0 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {selectedSkill.growthHistory && selectedSkill.growthHistory.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[9px] text-slate-500 uppercase font-orbitron tracking-widest">Recent Evolution Log</div>
                        <div className="space-y-1 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                          {selectedSkill.growthHistory.slice().reverse().map((entry, idx) => (
                            <div key={idx} className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-orbitron text-system-accent">LV.{entry.level}</span>
                                <span className="text-[8px] text-slate-500">{new Date(entry.timestamp).toLocaleDateString()}</span>
                              </div>
                              <div className="flex gap-1">
                                {entry.statsGained.map((sg, sidx) => (
                                  <span key={sidx} className="text-[9px] text-emerald-400 font-mono">+{sg.points}{sg.stat[0].toUpperCase()}</span>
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

              <div className="pt-4 border-t border-system-accent/10">
                <button 
                  onClick={() => { setSkills(prev => prev.filter(s => s.id !== selectedSkill.id)); setSelectedSkillId(null); }}
                  className="w-full py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-orbitron hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest"
                >
                  Terminate Skill
                </button>
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in duration-500 space-y-8">
            <div id="skills-analytics" className="bg-system-bg-panel rounded-2xl border border-system-accent/10 overflow-hidden">
                <div 
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-system-accent/5 transition-colors"
                  onClick={() => setIsAnalyticsCollapsed(!isAnalyticsCollapsed)}
                >
                  <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-system-accent" />
                    <h2 className="text-lg font-orbitron text-slate-300 uppercase tracking-tight">System Analytics</h2>
                  </div>
                  {isAnalyticsCollapsed ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronUp className="w-5 h-5 text-slate-500" />}
                </div>

                {!isAnalyticsCollapsed && (
                  <div className="p-4 pt-0 animate-in slide-in-from-top-4 duration-300 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="text-[10px] font-orbitron text-slate-500 uppercase tracking-[0.2em]">Category Allocation</h3>
                        <div className="h-48 w-full bg-black/20 rounded-2xl border border-system-accent/5 p-2">
                          {timeAllocationData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={timeAllocationData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={40}
                                  outerRadius={60}
                                  paddingAngle={5}
                                  dataKey="value"
                                >
                                  {timeAllocationData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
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
                            <div className="h-full flex items-center justify-center text-[10px] text-system-text-muted uppercase font-orbitron">No Data Detected</div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h3 className="text-[10px] font-orbitron text-system-text-muted uppercase tracking-[0.2em]">Folder Distribution</h3>
                        <div className="h-48 w-full bg-black/20 rounded-2xl border border-system-accent/5 p-2">
                          {folderAllocationData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={folderAllocationData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={40}
                                  outerRadius={60}
                                  paddingAngle={5}
                                  dataKey="value"
                                >
                                  {folderAllocationData.map((entry, index) => (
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
                            <div className="h-full flex items-center justify-center text-[10px] text-system-text-muted uppercase font-orbitron">No Data Detected</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const SkillCard: React.FC<{ skill: Skill; isSelected: boolean; onClick: () => void }> = ({ skill, isSelected, onClick }) => {
  const rawHours = typeof skill.hours === 'number' ? skill.hours : 0;
  const hours = isNaN(rawHours) ? 0 : rawHours;
  const L = Math.max(1, Math.floor(Math.sqrt(hours)));
  const start = L === 1 ? 0 : L * L;
  const next = (L + 1) * (L + 1);
  const range = Math.max(1, next - start);
  const currentProgress = Math.max(0, hours - start);
  const rank = getRankDetails(L);
  const percent = Number.isNaN(currentProgress / range) ? 0 : Math.min(100, (currentProgress / range) * 100);

  return (
    <button 
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border transition-all duration-300 group relative overflow-hidden ${isSelected ? 'bg-system-accent/10 border-system-accent/50 text-system-accent' : 'bg-system-bg-panel border-system-accent/20 hover:border-system-accent/50 text-system-text-muted'}`}
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-orbitron text-sm">{skill.name}</h3>
          <div className={`text-[9px] uppercase mt-1 tracking-widest font-bold ${rank.color}`}>RANK: {rank.label} | LV. {L}</div>
        </div>
        <div className="text-[10px] bg-black/40 px-2 py-0.5 rounded border border-system-accent/20 font-orbitron">
          {Math.round(hours)} H
        </div>
      </div>
      <div className="w-full bg-black/40 h-1 rounded-full mt-3 overflow-hidden">
        <div className="bg-system-accent h-full transition-all duration-500 shadow-[0_0_5px_var(--system-accent)]" style={{ width: `${percent}%` }} />
      </div>
    </button>
  );
};


const TabButton: React.FC<{ active: boolean; onClick: () => void; label: string; icon: React.ReactNode }> = ({ active, onClick, label, icon }) => (
  <button onClick={onClick} className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-sm font-orbitron uppercase transition-all ${active ? 'bg-system-accent text-system-bg-base shadow-lg shadow-system-accent/20' : 'text-system-text-muted hover:text-system-text'}`}>{icon}<span>{label}</span></button>
);

const TrainingButton: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button onClick={onClick} className="py-2 px-4 rounded-lg bg-black/40 border border-system-accent/20 text-system-text-muted text-[10px] font-orbitron uppercase hover:border-system-accent hover:text-system-accent transition-all active:scale-95">{label}</button>
);

export default SkillsPage;
