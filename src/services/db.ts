import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PlayerData, Skill, Job, Title, Belief, Quest, TimelogData, TagConfig } from '../types';

export interface SystemData {
  player_data: PlayerData & { beliefArchive?: Belief[] };
  skills: Skill[];
  jobs: Job[];
  titles: Title[];
  quests: Quest[];
  timelog: TimelogData;
  tag_configs: TagConfig[];
  updated_at: string;
}

export const dbService = {
  async fetchData(userId: string, isOffline: boolean): Promise<SystemData | null> {
    try {
      // Check local storage first for immediate load if offline
      const localData = localStorage.getItem(`system_backup_${userId}`);
      let result: SystemData | null = null;
      
      if (localData) {
        result = JSON.parse(localData);
      }

      // Skip Supabase if offline or guest
      if (!isOffline && userId !== 'guest_user' && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error && error.code !== 'PGRST116') throw error;

        if (data) {
          result = data as SystemData;
        }
      }
      
      return result;
    } catch (err) {
      console.error('Error fetching data:', err);
      return null;
    }
  },

  async saveUserData(userId: string, data: Omit<SystemData, 'updated_at'>): Promise<void> {
    if (!userId) return;
    
    const payload: SystemData = {
      ...data,
      updated_at: new Date().toISOString(),
    };

    // Always save to local storage as a backup
    localStorage.setItem(`system_backup_${userId}`, JSON.stringify(payload));

    // Skip Supabase if guest or not configured
    if (userId === 'guest_user' || !isSupabaseConfigured) {
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          ...payload
        });

      if (error) throw error;
    } catch (err) {
      console.error('Error saving data to Supabase:', err);
    }
  },

  async deleteAccount(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (error) throw error;
    
    await supabase.auth.signOut();
    localStorage.removeItem(`system_backup_${userId}`);
  }
};
