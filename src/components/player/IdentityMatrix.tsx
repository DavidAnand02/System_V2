import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { PlayerData, Job, Title, Belief } from '../../types';
import { ICONS } from '../../constants';

interface IdentityMatrixProps {
  player: PlayerData;
  jobs: Job[];
  titles: Title[];
  beliefs: Belief[];
  isIdentityMatrixCollapsed: boolean;
  setIsIdentityMatrixCollapsed: (collapsed: boolean) => void;
  handleInfoChange: (field: keyof PlayerData, value: string, index?: number) => void;
}

const IdentityMatrix: React.FC<IdentityMatrixProps> = ({
  player,
  jobs,
  titles,
  beliefs,
  isIdentityMatrixCollapsed,
  setIsIdentityMatrixCollapsed,
  handleInfoChange
}) => {
  const slotCount = player.level >= 60 ? 3 : player.level >= 30 ? 2 : 1;

  return (
    <section className="bg-system-bg-panel rounded-2xl border border-system-accent/20 overflow-hidden">
      <div 
        className="flex justify-between items-center border-b border-system-border p-6 pb-2 cursor-pointer hover:bg-system-accent/5 transition-colors"
        onClick={() => setIsIdentityMatrixCollapsed(!isIdentityMatrixCollapsed)}
      >
        <h2 className="text-xl font-orbitron text-system-text flex items-center gap-2">
          <ICONS.Calendar /> Identity Matrix
          {isIdentityMatrixCollapsed ? <ChevronDown className="w-4 h-4 text-system-text-muted" /> : <ChevronUp className="w-4 h-4 text-system-text-muted" />}
        </h2>
        <div className="text-[10px] font-orbitron text-system-text-muted uppercase tracking-widest">
          Slots: <span className="text-system-accent">{slotCount}</span>
        </div>
      </div>
      {!isIdentityMatrixCollapsed && (
        <div id="status-equipped" className="p-6 pt-2 space-y-6 animate-in slide-in-from-top-2 duration-200">
          {/* Jobs */}
          <div className="space-y-2">
            <label className="text-[10px] text-system-text-muted uppercase tracking-widest block font-orbitron">Equipped Job Classes</label>
            <div className="space-y-2">
              {Array.from({ length: slotCount }).map((_, i) => (
                <select 
                  key={`equipped-job-slot-${i}`}
                  value={(player.equippedJobs || [player.jobClass])[i] || ''} 
                  onChange={(e) => handleInfoChange('equippedJobs', e.target.value, i)}
                  className="w-full bg-system-bg-panel border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 transition-all font-orbitron"
                >
                  <option value="">Empty Slot</option>
                  <option value="Novice">Novice</option>
                  {jobs.map(job => (
                    <option key={job.id} value={job.title}>{job.title} (LV {job.level})</option>
                  ))}
                </select>
              ))}
            </div>
          </div>

          {/* Titles */}
          <div className="space-y-2">
            <label className="text-[10px] text-system-text-muted uppercase tracking-widest block font-orbitron">Equipped Active Titles</label>
            <div className="space-y-2">
              {Array.from({ length: slotCount }).map((_, i) => (
                <select 
                  key={`equipped-title-slot-${i}`}
                  value={(player.equippedTitles || [player.title])[i] || ''}
                  onChange={(e) => handleInfoChange('equippedTitles', e.target.value, i)}
                  className="w-full bg-system-bg-panel border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 transition-all font-orbitron"
                >
                  <option value="">Empty Slot</option>
                  {titles.map(title => (
                    <option key={title.id} value={title.name}>{title.name}</option>
                  ))}
                </select>
              ))}
            </div>
          </div>

          {/* Beliefs */}
          <div className="space-y-2">
            <label className="text-[10px] text-system-text-muted uppercase tracking-widest block font-orbitron">Equipped Core Beliefs</label>
            <div className="space-y-2">
              {Array.from({ length: slotCount }).map((_, i) => (
                <select 
                  key={`equipped-belief-slot-${i}`}
                  value={(player.equippedBeliefs || [player.belief])[i] || ''}
                  onChange={(e) => handleInfoChange('equippedBeliefs', e.target.value, i)}
                  className="w-full bg-system-bg-panel border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 transition-all font-orbitron"
                >
                  <option value="">Empty Slot</option>
                  {beliefs.map(belief => (
                    <option key={belief.id} value={belief.name}>{belief.name}</option>
                  ))}
                </select>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default IdentityMatrix;
