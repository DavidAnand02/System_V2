import React from 'react';
import { StatKey } from '../types';
import { ICONS } from '../constants';

interface StatBoostEditorProps {
  boosts: { stat: StatKey; amount: number }[];
  onChange: (newBoosts: { stat: StatKey; amount: number }[]) => void;
}

const StatBoostEditor: React.FC<StatBoostEditorProps> = ({ boosts, onChange }) => {
  const addBoost = () => {
    onChange([...boosts, { stat: StatKey.Strength, amount: 1 }]);
  };

  const removeBoost = (index: number) => {
    onChange(boosts.filter((_, i) => i !== index));
  };

  const updateBoost = (index: number, updates: Partial<{ stat: StatKey; amount: number }>) => {
    const newBoosts = [...boosts];
    newBoosts[index] = { ...newBoosts[index], ...updates };
    onChange(newBoosts);
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-[10px] text-system-text-muted uppercase tracking-widest font-orbitron">Stat Boosts</label>
        <button type="button" onClick={addBoost} className="text-[10px] text-system-accent hover:text-system-accent/80 font-orbitron uppercase">+ Add Boost</button>
      </div>
      <div className="space-y-2">
        {boosts.map((boost, idx) => (
          <div key={idx} className="flex items-center gap-2 bg-system-bg-panel p-2 rounded-lg border border-system-border">
            <select 
              value={boost.stat ?? StatKey.Strength}
              onChange={(e) => updateBoost(idx, { stat: e.target.value as StatKey })}
              className="bg-transparent text-[10px] text-system-text font-orbitron outline-none flex-1"
            >
              {Object.values(StatKey).map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <input 
              type="number"
              value={boost.amount ?? 0}
              onChange={(e) => updateBoost(idx, { amount: parseInt(e.target.value) || 0 })}
              className="w-12 bg-system-bg-base border border-system-border rounded px-1 py-0.5 text-[10px] text-system-text text-center font-mono"
            />
            <button type="button" onClick={() => removeBoost(idx)} className="text-system-error hover:text-system-error/80">
              <ICONS.Minus className="w-3 h-3" />
            </button>
          </div>
        ))}
        {boosts.length === 0 && (
          <div className="text-[10px] text-system-text-muted italic text-center py-2 border border-dashed border-system-border rounded-lg">No active stat modifications</div>
        )}
      </div>
    </div>
  );
};

export default StatBoostEditor;
