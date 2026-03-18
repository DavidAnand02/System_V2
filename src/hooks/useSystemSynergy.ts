import { useMemo } from 'react';
import { PlayerData, StatKey, Job, Title, Belief, Effect, PlayerStats } from '../types';

export function useSystemSynergy(
  player: PlayerData,
  jobs: Job[],
  titles: Title[],
  beliefs: Belief[]
) {
  const allEffects = useMemo(() => {
    const global = player.effects.map((e, i) => ({ ...e, origin: 'global' as const, index: i }));
    const jobBased = jobs.flatMap(j => 
      (j.effects || []).map((e, i) => ({ ...e, origin: 'job' as const, index: i, sourceJob: j.title, sourceId: j.id }))
    );
    const titleBased = titles.flatMap(t => 
      (t.effects || []).map((e, i) => ({ ...e, origin: 'title' as const, index: i, sourceTitle: t.name, sourceId: t.id }))
    );
    const beliefBased = beliefs.flatMap(b => 
      (b.effects || []).map((e, i) => ({ ...e, origin: 'belief' as const, index: i, sourceBelief: b.name, sourceId: b.id }))
    );
    return [...global, ...jobBased, ...titleBased, ...beliefBased];
  }, [player.effects, jobs, titles, beliefs]);

  const effectiveStats = useMemo(() => {
    const stats = { ...player.stats };
    const equippedJobs = (player.equippedJobs || [player.jobClass]).map(j => j.toLowerCase());
    const equippedTitles = (player.equippedTitles || [player.title]).map(t => t.toLowerCase());
    const equippedBeliefs = (player.equippedBeliefs || [player.belief]).map(b => b.toLowerCase());

    allEffects.forEach(eff => {
      const isJobEff = eff.origin === 'job' && equippedJobs.includes((eff.sourceJob || '').toLowerCase());
      const isTitleEff = eff.origin === 'title' && equippedTitles.includes((eff.sourceTitle || '').toLowerCase());
      const isBeliefEff = eff.origin === 'belief' && equippedBeliefs.includes((eff.sourceBelief || '').toLowerCase());
      const isGlobalEff = eff.origin === 'global';

      if (isJobEff || isTitleEff || isBeliefEff || isGlobalEff) {
        if (eff.statBoosts) {
          eff.statBoosts.forEach(boost => {
            stats[boost.stat] = (stats[boost.stat] || 0) + boost.amount;
          });
        }
      }
    });

    return stats;
  }, [player.stats, player.equippedJobs, player.jobClass, player.equippedTitles, player.title, player.equippedBeliefs, player.belief, allEffects]);

  const actualTotalStats = useMemo(() => {
    return (Object.values(player.stats) as number[]).reduce((a, b) => (a || 0) + (b || 0), 0);
  }, [player.stats]);

  const effectiveTotalStats = useMemo(() => {
    return (Object.values(effectiveStats) as number[]).reduce((a, b) => (a || 0) + (b || 0), 0);
  }, [effectiveStats]);

  const isEffectActive = (effect: Effect, sourceTitleName?: string, sourceJobTitle?: string, sourceBeliefName?: string) => {
    const equippedJobs = (player.equippedJobs || [player.jobClass]).map(j => j.toLowerCase());
    const equippedTitles = (player.equippedTitles || [player.title]).map(t => t.toLowerCase());
    const equippedBeliefs = (player.equippedBeliefs || [player.belief]).map(b => b.toLowerCase());
    
    if (sourceJobTitle && equippedJobs.includes(sourceJobTitle.toLowerCase())) return true;
    if (sourceTitleName && equippedTitles.includes(sourceTitleName.toLowerCase())) return true;
    if (sourceBeliefName && equippedBeliefs.includes(sourceBeliefName.toLowerCase())) return true;

    const effectNameLower = effect.name.toLowerCase();
    const effectDescLower = (effect.description || '').toLowerCase();

    return (
      equippedJobs.some(j => j !== '' && (effectNameLower.includes(j) || effectDescLower.includes(j))) ||
      equippedTitles.some(t => t !== '' && (effectNameLower.includes(t) || effectDescLower.includes(t))) ||
      equippedBeliefs.some(b => b !== '' && (effectNameLower.includes(b) || effectDescLower.includes(b)))
    );
  };

  return {
    allEffects,
    effectiveStats,
    actualTotalStats,
    effectiveTotalStats,
    isEffectActive
  };
}
