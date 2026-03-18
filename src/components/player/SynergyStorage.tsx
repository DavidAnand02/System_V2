import React from 'react';
import { PlayerData, Effect, StatKey } from '../../types';
import { ICONS } from '../../constants';

interface SynergyStorageProps {
  player: PlayerData;
  effectSearchTerm: string;
  setEffectSearchTerm: (term: string) => void;
  effectTypeFilter: 'all' | 'active' | 'passive';
  setEffectTypeFilter: (filter: 'all' | 'active' | 'passive') => void;
  showAddEffectForm: boolean;
  setShowAddEffectForm: (show: boolean) => void;
  newName: string;
  setNewName: (name: string) => void;
  newDesc: string;
  setNewDesc: (desc: string) => void;
  newType: 'active' | 'passive';
  setNewType: (type: 'active' | 'passive') => void;
  newStatBoosts: { stat: StatKey; amount: number }[];
  setNewStatBoosts: (boosts: { stat: StatKey; amount: number }[]) => void;
  addGeneralEffect: (e: React.FormEvent) => void;
  filteredEffects: any[];
  isEffectActive: (eff: any) => boolean;
  setEditingEffectIndex: (index: { type: 'global' | 'job' | 'title' | 'belief', index: number, sourceId?: string } | null) => void;
  StatBoostEditor: React.FC<{
    boosts: { stat: StatKey; amount: number }[];
    onChange: (newBoosts: { stat: StatKey; amount: number }[]) => void;
  }>;
}

const SynergyStorage: React.FC<SynergyStorageProps> = ({
  player,
  effectSearchTerm,
  setEffectSearchTerm,
  effectTypeFilter,
  setEffectTypeFilter,
  showAddEffectForm,
  setShowAddEffectForm,
  newName,
  setNewName,
  newDesc,
  setNewDesc,
  newType,
  setNewType,
  newStatBoosts,
  setNewStatBoosts,
  addGeneralEffect,
  filteredEffects,
  isEffectActive,
  setEditingEffectIndex,
  StatBoostEditor
}) => {
  return (
    <section className="bg-system-bg-panel p-6 rounded-2xl border border-system-accent/20 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-system-border pb-2">
          <h2 className="text-xl font-orbitron text-system-text uppercase tracking-tight flex items-center gap-2">
            <ICONS.Zap /> Synergy Storage
          </h2>
          <div className="flex flex-1 max-w-sm relative">
              <input 
                type="text" 
                placeholder="SEARCH EFFECTS..."
                value={effectSearchTerm}
                onChange={(e) => setEffectSearchTerm(e.target.value)}
                className="w-full bg-system-bg-panel border border-system-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
              />
              <ICONS.Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-system-text-muted" />
          </div>
          <div className="flex items-center gap-2">
            <select 
              value={effectTypeFilter}
              onChange={(e) => setEffectTypeFilter(e.target.value as any)}
              className="bg-system-bg-panel border border-system-border rounded-lg px-3 py-1.5 text-xs text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
            >
              <option value="all">ALL TYPES</option>
              <option value="active">ACTIVE</option>
              <option value="passive">PASSIVE</option>
            </select>
            <button 
              onClick={() => setShowAddEffectForm(true)}
              className="px-4 py-1.5 bg-system-accent/10 hover:bg-system-accent/20 text-system-accent border border-system-accent/30 rounded-lg text-xs font-orbitron transition-all uppercase"
            >
              + New Protocol
            </button>
          </div>
      </div>

      {showAddEffectForm && (
        <form onSubmit={addGeneralEffect} className="bg-system-bg-panel p-4 rounded-xl border border-system-accent/30 space-y-4 animate-in fade-in zoom-in duration-200">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-orbitron text-system-accent uppercase tracking-widest">Initialize New Protocol</h3>
            <button type="button" onClick={() => setShowAddEffectForm(false)} className="text-system-text-muted hover:text-system-text">
              <ICONS.X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3">
            <input 
              type="text"
              placeholder="PROTOCOL NAME"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
              autoFocus
            />
            <textarea 
              placeholder="PROTOCOL DESCRIPTION"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron h-20 resize-none"
            />
            <div className="flex items-center gap-4">
              <label className="text-[10px] text-system-text-muted uppercase tracking-widest font-orbitron">Protocol Type:</label>
              <div className="flex gap-2">
                {['active', 'passive'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setNewType(t as any)}
                    className={`px-3 py-1 rounded border text-[10px] font-orbitron uppercase transition-all ${newType === t ? 'bg-system-accent text-system-bg-base border-system-accent' : 'bg-system-bg-panel text-system-text-muted border-system-border hover:border-system-accent/50'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            
            <StatBoostEditor boosts={newStatBoosts} onChange={setNewStatBoosts} />

            <button type="submit" className="w-full py-2 bg-system-accent text-system-bg-base rounded-lg font-orbitron text-xs uppercase tracking-widest hover:bg-system-accent/90 transition-all">
              Initialize Protocol
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
        {filteredEffects.map((eff, idx) => {
          const active = isEffectActive(eff);
          return (
            <div 
              key={`${eff.origin}-${eff.sourceId || 'global'}-${eff.index}`} 
              className={`bg-system-bg-panel/50 border rounded-xl p-4 transition-all group relative ${active ? 'border-system-accent/30 shadow-[0_0_15px_rgba(var(--system-accent-rgb),0.05)]' : 'border-system-border opacity-60 grayscale'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex flex-col">
                  <h3 className={`text-sm font-orbitron uppercase tracking-tight ${active ? 'text-system-accent system-glow' : 'text-system-text-muted'}`}>
                    {eff.name}
                  </h3>
                  <span className="text-[8px] font-orbitron text-system-text-muted uppercase opacity-50">
                    Origin: {eff.origin} {eff.sourceJob && `(${eff.sourceJob})`} {eff.sourceTitle && `(${eff.sourceTitle})`} {eff.sourceBelief && `(${eff.sourceBelief})`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[8px] font-orbitron px-1.5 py-0.5 rounded border ${eff.type === 'active' ? 'text-amber-400 border-amber-400/20 bg-amber-400/5' : 'text-blue-400 border-blue-400/20 bg-blue-400/5'}`}>
                    {eff.type.toUpperCase()}
                  </span>
                  <button 
                    onClick={() => setEditingEffectIndex({ type: eff.origin, index: eff.index, sourceId: eff.sourceId })}
                    className="p-1 rounded hover:bg-system-accent/10 text-system-text-muted hover:text-system-accent transition-all"
                  >
                    <ICONS.Settings className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-system-text-muted font-orbitron leading-relaxed line-clamp-2 mb-3">
                {eff.description}
              </p>
              {eff.statBoosts && eff.statBoosts.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {eff.statBoosts.map((boost: any, bIdx: number) => (
                    <span key={bIdx} className="text-[8px] font-mono bg-system-bg-panel px-1.5 py-0.5 rounded border border-system-border text-system-text">
                      {boost.stat.substring(0, 3).toUpperCase()} +{boost.amount}
                    </span>
                  ))}
                </div>
              )}
              {active && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-system-accent rounded-full animate-pulse shadow-[0_0_8px_var(--system-accent-glow)]" />
              )}
            </div>
          );
        })}
        {filteredEffects.length === 0 && (
          <div className="col-span-full py-10 text-center border border-dashed border-system-border rounded-xl">
            <p className="text-xs text-system-text-muted font-orbitron uppercase tracking-widest">No protocols found in storage</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default SynergyStorage;
