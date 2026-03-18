import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { dbService } from '../services/db';
import { 
  PlayerData, 
  Skill, 
  Job, 
  Title, 
  Belief, 
  Quest, 
  TimelogData, 
  TagConfig,
  StatKey
} from '../types';
import { 
  INITIAL_PLAYER_DATA, 
  INITIAL_SKILLS, 
  INITIAL_JOBS, 
  INITIAL_TITLES, 
  INITIAL_BELIEFS, 
  INITIAL_QUESTS, 
  INITIAL_TAG_CONFIGS 
} from '../constants';

interface PlayerContextType {
  player: PlayerData;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerData>>;
  skills: Skill[];
  setSkills: React.Dispatch<React.SetStateAction<Skill[]>>;
  jobs: Job[];
  setJobs: React.Dispatch<React.SetStateAction<Job[]>>;
  titles: Title[];
  setTitles: React.Dispatch<React.SetStateAction<Title[]>>;
  beliefs: Belief[];
  setBeliefs: React.Dispatch<React.SetStateAction<Belief[]>>;
  quests: Quest[];
  setQuests: React.Dispatch<React.SetStateAction<Quest[]>>;
  timelog: TimelogData;
  setTimelog: React.Dispatch<React.SetStateAction<TimelogData>>;
  tagConfigs: TagConfig[];
  setTagConfigs: React.Dispatch<React.SetStateAction<TagConfig[]>>;
  isDirty: boolean;
  setIsDirty: React.Dispatch<React.SetStateAction<boolean>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  loadData: (userId: string, isOffline: boolean) => Promise<void>;
  saveData: (userId: string) => Promise<void>;
  updateStat: (stat: StatKey, points: number) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [player, setPlayer] = useState<PlayerData>(INITIAL_PLAYER_DATA);
  const [skills, setSkills] = useState<Skill[]>(INITIAL_SKILLS);
  const [jobs, setJobs] = useState<Job[]>(INITIAL_JOBS);
  const [titles, setTitles] = useState<Title[]>(INITIAL_TITLES);
  const [beliefs, setBeliefs] = useState<Belief[]>(INITIAL_BELIEFS);
  const [quests, setQuests] = useState<Quest[]>(INITIAL_QUESTS);
  const [timelog, setTimelog] = useState<TimelogData>({});
  const [tagConfigs, setTagConfigs] = useState<TagConfig[]>(INITIAL_TAG_CONFIGS);
  const [isDirty, setIsDirty] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (userId: string, isOffline: boolean) => {
    setLoading(true);
    try {
      const data = await dbService.fetchData(userId, isOffline);
      if (data) {
        applyDataToState(data);
      }
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const applyDataToState = useCallback((data: any) => {
    if (data.player_data) setPlayer(data.player_data);
    if (data.skills) setSkills(data.skills);
    if (data.jobs) setJobs(data.jobs);
    if (data.titles) setTitles(data.titles);
    if (data.player_data?.beliefArchive) setBeliefs(data.player_data.beliefArchive);
    if (data.quests) setQuests(data.quests);
    if (data.timelog) setTimelog(data.timelog);
    if (data.tag_configs) setTagConfigs(data.tag_configs);
  }, []);

  const saveData = useCallback(async (userId: string) => {
    if (!userId) return;
    await dbService.saveUserData(userId, {
      player_data: { ...player, beliefArchive: beliefs },
      skills,
      jobs,
      titles,
      quests,
      timelog,
      tag_configs: tagConfigs,
    });
    setIsDirty(false);
  }, [player, skills, jobs, titles, quests, timelog, tagConfigs, beliefs]);

  const updateStat = useCallback((stat: StatKey, points: number) => {
    setPlayer(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        [stat]: prev.stats[stat] + points
      },
      lastStatIncrease: {
        ...prev.lastStatIncrease,
        [stat]: new Date().toISOString()
      }
    }));
    setIsDirty(true);
  }, []);

  const value = {
    player, setPlayer,
    skills, setSkills,
    jobs, setJobs,
    titles, setTitles,
    beliefs, setBeliefs,
    quests, setQuests,
    timelog, setTimelog,
    tagConfigs, setTagConfigs,
    isDirty, setIsDirty,
    loading, setLoading, loadData, saveData,
    updateStat
  };

  return (
    <PlayerContext.Provider value={value}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
