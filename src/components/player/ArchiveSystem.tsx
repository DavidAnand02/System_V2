import React from 'react';
import { PlayerData, Title, Belief, StatKey } from '../../types';
import { ICONS } from '../../constants';

interface ArchiveSystemProps {
  player: PlayerData;
  titles: Title[];
  beliefs: Belief[];
  titleSearchTerm: string;
  setTitleSearchTerm: (term: string) => void;
  beliefSearchTerm: string;
  setBeliefSearchTerm: (term: string) => void;
  showAddTitleForm: boolean;
  setShowAddTitleForm: (show: boolean) => void;
  showAddBeliefForm: boolean;
  setShowAddBeliefForm: (show: boolean) => void;
  newTitleName: string;
  setNewTitleName: (name: string) => void;
  newTitleDesc: string;
  setNewTitleDesc: (desc: string) => void;
  newBeliefName: string;
  setNewBeliefName: (name: string) => void;
  newBeliefDesc: string;
  setNewBeliefDesc: (desc: string) => void;
  addTitle: (e: React.FormEvent) => void;
  addBelief: (e: React.FormEvent) => void;
  handleUpdateTitleField: (id: string, field: keyof Title, value: string) => void;
  handleUpdateBeliefField: (id: string, field: keyof Belief, value: string) => void;
  setTitleEffectCreator: (creator: { titleId: string } | null) => void;
  setBeliefEffectCreator: (creator: { beliefId: string } | null) => void;
  filteredTitles: Title[];
  filteredBeliefs: Belief[];
}

const ArchiveSystem: React.FC<ArchiveSystemProps> = ({
  player,
  titles,
  beliefs,
  titleSearchTerm,
  setTitleSearchTerm,
  beliefSearchTerm,
  setBeliefSearchTerm,
  showAddTitleForm,
  setShowAddTitleForm,
  showAddBeliefForm,
  setShowAddBeliefForm,
  newTitleName,
  setNewTitleName,
  newTitleDesc,
  setNewTitleDesc,
  newBeliefName,
  setNewBeliefName,
  newBeliefDesc,
  setNewBeliefDesc,
  addTitle,
  addBelief,
  handleUpdateTitleField,
  handleUpdateBeliefField,
  setTitleEffectCreator,
  setBeliefEffectCreator,
  filteredTitles,
  filteredBeliefs
}) => {
  return (
    <div className="space-y-6">
      {/* Title Archive Section */}
      <section className="bg-system-bg-panel p-6 rounded-2xl border border-system-accent/20 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-system-border pb-2">
            <h2 className="text-xl font-orbitron text-system-text uppercase tracking-tight flex items-center gap-2">
              <ICONS.Star /> Title Archive
            </h2>
            <div className="flex flex-1 max-w-sm relative">
                <input 
                  type="text" 
                  placeholder="SEARCH TITLES..."
                  value={titleSearchTerm}
                  onChange={(e) => setTitleSearchTerm(e.target.value)}
                  className="w-full bg-system-bg-panel border border-system-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
                />
                <ICONS.Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-system-text-muted" />
            </div>
            <button 
              onClick={() => setShowAddTitleForm(true)}
              className="px-4 py-1.5 bg-system-accent/10 hover:bg-system-accent/20 text-system-accent border border-system-accent/30 rounded-lg text-xs font-orbitron transition-all uppercase"
            >
              + New Title
            </button>
        </div>

        {showAddTitleForm && (
          <form onSubmit={addTitle} className="bg-system-bg-panel p-4 rounded-xl border border-system-accent/30 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-orbitron text-system-accent uppercase tracking-widest">Forge New Title</h3>
              <button type="button" onClick={() => setShowAddTitleForm(false)} className="text-system-text-muted hover:text-system-text">
                <ICONS.X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <input 
                type="text"
                placeholder="TITLE NAME"
                value={newTitleName}
                onChange={(e) => setNewTitleName(e.target.value)}
                className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
                autoFocus
              />
              <textarea 
                placeholder="TITLE DESCRIPTION"
                value={newTitleDesc}
                onChange={(e) => setNewTitleDesc(e.target.value)}
                className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron h-20 resize-none"
              />
              <button type="submit" className="w-full py-2 bg-system-accent text-system-bg-base rounded-lg font-orbitron text-xs uppercase tracking-widest hover:bg-system-accent/90 transition-all">
                Forge Title
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredTitles.map(title => (
            <div key={title.id} className="bg-system-bg-panel/50 border border-system-border rounded-xl p-4 hover:border-system-accent/30 transition-all group">
              <div className="flex justify-between items-start mb-2">
                <input 
                  type="text"
                  value={title.name}
                  onChange={(e) => handleUpdateTitleField(title.id, 'name', e.target.value)}
                  className="bg-transparent border-none outline-none focus:ring-0 text-sm font-orbitron text-system-accent uppercase tracking-tight w-full"
                />
                <div className="flex items-center gap-2">
                  {(player.equippedTitles || [player.title]).includes(title.name) && (
                    <span className="text-[8px] font-orbitron text-system-accent bg-system-accent/10 px-1.5 py-0.5 rounded border border-system-accent/20">EQUIPPED</span>
                  )}
                </div>
              </div>
              <textarea 
                value={title.description}
                onChange={(e) => handleUpdateTitleField(title.id, 'description', e.target.value)}
                className="w-full bg-transparent border-none outline-none focus:ring-0 text-[10px] text-system-text-muted font-orbitron h-12 resize-none leading-relaxed"
              />
              <div className="mt-3 pt-3 border-t border-system-border/30 flex justify-between items-center">
                <div className="text-[8px] font-orbitron text-system-text-muted uppercase">
                  Effects: <span className="text-system-accent">{(title.effects || []).length}</span>
                </div>
                <button 
                  onClick={() => setTitleEffectCreator({ titleId: title.id })}
                  className="text-[8px] font-orbitron text-system-accent hover:underline uppercase"
                >
                  + Add Effect
                </button>
              </div>
            </div>
          ))}
          {filteredTitles.length === 0 && (
            <div className="col-span-full py-10 text-center border border-dashed border-system-border rounded-xl">
              <p className="text-xs text-system-text-muted font-orbitron uppercase tracking-widest">No titles found in the archive</p>
            </div>
          )}
        </div>
      </section>

      {/* Belief System Section */}
      <section className="bg-system-bg-panel p-6 rounded-2xl border border-system-accent/20 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-system-border pb-2">
            <h2 className="text-xl font-orbitron text-system-text uppercase tracking-tight flex items-center gap-2">
              <ICONS.Shield /> Core Beliefs
            </h2>
            <div className="flex flex-1 max-w-sm relative">
                <input 
                  type="text" 
                  placeholder="SEARCH BELIEFS..."
                  value={beliefSearchTerm}
                  onChange={(e) => setBeliefSearchTerm(e.target.value)}
                  className="w-full bg-system-bg-panel border border-system-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
                />
                <ICONS.Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-system-text-muted" />
            </div>
            <button 
              onClick={() => setShowAddBeliefForm(true)}
              className="px-4 py-1.5 bg-system-accent/10 hover:bg-system-accent/20 text-system-accent border border-system-accent/30 rounded-lg text-xs font-orbitron transition-all uppercase"
            >
              + New Belief
            </button>
        </div>

        {showAddBeliefForm && (
          <form onSubmit={addBelief} className="bg-system-bg-panel p-4 rounded-xl border border-system-accent/30 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-orbitron text-system-accent uppercase tracking-widest">Inscribe New Belief</h3>
              <button type="button" onClick={() => setShowAddBeliefForm(false)} className="text-system-text-muted hover:text-system-text">
                <ICONS.X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <input 
                type="text"
                placeholder="BELIEF NAME"
                value={newBeliefName}
                onChange={(e) => setNewBeliefName(e.target.value)}
                className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron"
                autoFocus
              />
              <textarea 
                placeholder="BELIEF DESCRIPTION"
                value={newBeliefDesc}
                onChange={(e) => setNewBeliefDesc(e.target.value)}
                className="w-full bg-system-bg-base border border-system-border rounded-lg px-3 py-2 text-sm text-system-text focus:outline-none focus:border-system-accent/50 font-orbitron h-20 resize-none"
              />
              <button type="submit" className="w-full py-2 bg-system-accent text-system-bg-base rounded-lg font-orbitron text-xs uppercase tracking-widest hover:bg-system-accent/90 transition-all">
                Inscribe Belief
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredBeliefs.map(belief => (
            <div key={belief.id} className="bg-system-bg-panel/50 border border-system-border rounded-xl p-4 hover:border-system-accent/30 transition-all group">
              <div className="flex justify-between items-start mb-2">
                <input 
                  type="text"
                  value={belief.name}
                  onChange={(e) => handleUpdateBeliefField(belief.id, 'name', e.target.value)}
                  className="bg-transparent border-none outline-none focus:ring-0 text-sm font-orbitron text-system-accent uppercase tracking-tight w-full"
                />
                <div className="flex items-center gap-2">
                  {(player.equippedBeliefs || [player.belief]).includes(belief.name) && (
                    <span className="text-[8px] font-orbitron text-system-accent bg-system-accent/10 px-1.5 py-0.5 rounded border border-system-accent/20">EQUIPPED</span>
                  )}
                </div>
              </div>
              <textarea 
                value={belief.description}
                onChange={(e) => handleUpdateBeliefField(belief.id, 'description', e.target.value)}
                className="w-full bg-transparent border-none outline-none focus:ring-0 text-[10px] text-system-text-muted font-orbitron h-12 resize-none leading-relaxed"
              />
              <div className="mt-3 pt-3 border-t border-system-border/30 flex justify-between items-center">
                <div className="text-[8px] font-orbitron text-system-text-muted uppercase">
                  Effects: <span className="text-system-accent">{(belief.effects || []).length}</span>
                </div>
                <button 
                  onClick={() => setBeliefEffectCreator({ beliefId: belief.id })}
                  className="text-[8px] font-orbitron text-system-accent hover:underline uppercase"
                >
                  + Add Effect
                </button>
              </div>
            </div>
          ))}
          {filteredBeliefs.length === 0 && (
            <div className="col-span-full py-10 text-center border border-dashed border-system-border rounded-xl">
              <p className="text-xs text-system-text-muted font-orbitron uppercase tracking-widest">No beliefs found in the system</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default ArchiveSystem;
