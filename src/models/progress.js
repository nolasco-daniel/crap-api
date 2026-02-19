import supabase from '../services/supabase.js';

export class ProgressModel {
  // Update db_file_snapshots by key (api key)
  static async updateDbFileSnapshot(key, dbFileSnapshot) {
    try {
      const { data, error } = await supabase
        .from('learners_progress_table')
        .update({ 
          db_file_snapshots: dbFileSnapshot,
          updated_at: new Date().toISOString()
        })
        .eq('key', key)
        .select();

      if (error) {
        return { success: false, error: error.message };
      }

      if (data.length === 0) {
        return { success: false, error: 'No Progress found with the provided key' };
      }

      return { success: true, data: data[0] };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get history by ID from any table within db_file_snapshots
  static async getHistoryById(key, historyId) {
    try {
      // First get the Progress's db_file_snapshots
      const { data: progress, error } = await supabase
        .from('learners_progress_table')
        .select('db_file_snapshots')
        .eq('key', key)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Progress not found' };
        }
        return { success: false, error: error.message };
      }

      if (!progress || !progress.db_file_snapshots) {
        return { success: false, error: 'No database snapshots found for this Progress' };
      }

      const dbData = progress.db_file_snapshots.database_data;
      
      // Search for history_id in all relevant tables
      const results = {
        history_table: null,
        history_analytics_table: null
      };

      // Search in history_table
      if (dbData.history_table) {
        const historyItem = dbData.history_table.find(item => item.id === historyId);
        if (historyItem) {
          results.history_table = historyItem;
        }
      }

      // Search in history_analytics_table
      if (dbData.history_analytics_table) {
        const analyticsItem = dbData.history_analytics_table.find(item => item.history_id === historyId);
        if (analyticsItem) {
          results.history_analytics_table = analyticsItem;
        }
      }

      // If nothing found, return error
      if (!results.history_table && !results.history_analytics_table) {
        return { success: false, error: `No history found with ID: ${historyId}` };
      }

      return { success: true, data: results };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get Progress by key (for validation)
  static async getProgressByKey(key) {
    try {
      const { data, error } = await supabase
        .from('learners_progress_table')
        .select('*')
        .eq('key', key)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Progress not found' };
        }
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Generate short code (6 characters)
  static generateShortCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Create new Progress entry
  static async createProgress(learnersName) {
    try {
      const key = this.generateShortCode();
      
      const { data, error } = await supabase
        .from('learners_progress_table')
        .insert([{ 
          key,
          db_file_snapshots: {},
          level_state_file_snapshots: {},
          settings_file_snapshots: {}
        }])
        .select();

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data[0] };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
