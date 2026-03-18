import React, { useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { PlayerData, StatKey, PlayerStats } from '../../types';
import { ICONS, STAT_DESCRIPTIONS } from '../../constants';

interface StatMatrixProps {
  player: PlayerData;
  effectiveStats: PlayerStats;
  actualTotalStats: number;
  isAbilitiesCollapsed: boolean;
  setIsAbilitiesCollapsed: (collapsed: boolean) => void;
  updateStat: (key: StatKey, delta: number) => void;
}

const StatMatrix: React.FC<StatMatrixProps> = ({
  player,
  effectiveStats,
  actualTotalStats,
  isAbilitiesCollapsed,
  setIsAbilitiesCollapsed,
  updateStat
}) => {
  const radarData = useMemo(() => {
    return Object.values(StatKey).map(key => ({
      subject: key,
      value: effectiveStats[key as StatKey],
    }));
  }, [effectiveStats]);

  return (
    <div className="space-y-6">
      <section className="bg-system-bg-panel rounded-2xl border border-system-accent/20 overflow-hidden">
        <div className="p-6 border-b border-system-border">
          <h2 className="text-xl font-orbitron text-system-text flex items-center gap-2">
            <ICONS.Activity className="w-5 h-5 text-system-accent" /> Stat Distribution
          </h2>
        </div>
        <div className="h-64 w-full p-4" id="status-radar">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
              <PolarGrid stroke="var(--system-border)" />
              <PolarAngleAxis 
                dataKey="subject" 
                tick={{ fill: 'var(--system-text-muted)', fontSize: 8, fontVariant: 'small-caps' }}
              />
              <Radar
                name="Stats"
                dataKey="value"
                stroke="var(--system-accent)"
                fill="var(--system-accent)"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-system-bg-panel rounded-2xl border border-system-accent/20 overflow-hidden">
        <div 
          className="flex justify-between items-center border-b border-system-border p-6 pb-2 cursor-pointer hover:bg-system-accent/5 transition-colors"
          onClick={() => setIsAbilitiesCollapsed(!isAbilitiesCollapsed)}
        >
          <h2 className="text-xl font-orbitron text-system-text flex items-center gap-2">
            <ICONS.Sword /> Abilities
            {isAbilitiesCollapsed ? <ChevronDown className="w-4 h-4 text-system-text-muted" /> : <ChevronUp className="w-4 h-4 text-system-text-muted" />}
          </h2>
          <div className="text-[10px] font-orbitron text-system-text-muted uppercase tracking-widest">
            Total Points: <span className="text-system-accent font-bold">{actualTotalStats}</span>
          </div>
        </div>
        {!isAbilitiesCollapsed && (
          <div className="p-6 pt-2 space-y-3 animate-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(StatKey).map(key => {
                const baseValue = player.stats[key as StatKey];
                const effectiveValue = effectiveStats[key as StatKey];
                const boost = effectiveValue - baseValue;
                
                return (
                  <div key={key} className="relative">
                    <div className="grid grid-cols-[1fr_auto] items-center bg-system-bg-panel/30 p-2 rounded-lg hover:bg-system-bg-panel/50 border border-system-border/10 transition-all gap-3">
                      <div className="flex flex-col relative group/stat min-w-0">
                        <span className="text-[10px] font-orbitron text-system-text-muted uppercase group-hover/stat:text-system-accent transition-colors cursor-default truncate">
                          {key}
                        </span>
                        <div className="absolute left-0 top-full mt-1 w-48 bg-system-bg-panel border border-system-accent/50 p-2 rounded text-[8px] text-system-text opacity-0 group-hover/stat:opacity-100 transition-opacity z-50 pointer-events-none backdrop-blur-sm shadow-2xl">
                          {STAT_DESCRIPTIONS[key as StatKey]}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col items-end min-w-[2.5rem]">
                          <div className="text-sm font-orbitron text-system-text leading-none">
                            {effectiveValue}
                          </div>
                          {boost > 0 && (
                            <div className="text-[7px] font-orbitron text-green-400 mt-0.5">+{boost}</div>
                          )}
                        </div>
                        
                        <div className="flex flex-col space-y-0.5">
                          <button 
                            onClick={() => updateStat(key as StatKey, 1)} 
                            className="w-5 h-4 flex items-center justify-center rounded bg-system-bg-panel hover:bg-system-accent/20 text-system-text-muted hover:text-system-accent border border-system-border/20 transition-all"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button 
                            onClick={() => updateStat(key as StatKey, -1)} 
                            className="w-5 h-4 flex items-center justify-center rounded bg-system-bg-panel hover:bg-red-500/20 text-system-text-muted hover:text-red-400 border border-system-border/20 transition-all"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default StatMatrix;
