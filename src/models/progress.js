import supabase from '../services/supabase.js';

export class ProgressModel {
  // UPSERT db_file_snapshots by key (update if exists, insert if not)
  static async upsertDbFileSnapshot(key, dbFileSnapshot) {
    try {
      // First check if record exists
      const { data: existingRecord, error: checkError } = await supabase
        .from('learners_progress_table')
        .select('id')
        .eq('key', key)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        return { success: false, error: checkError.message };
      }

      if (existingRecord) {
        // Update existing record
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

        return { success: true, data: data[0], action: 'updated' };
      } else {
        // Insert new record
        const { data, error } = await supabase
          .from('learners_progress_table')
          .insert([{ 
            key,
            db_file_snapshots: dbFileSnapshot,
            level_state_file_snapshots: {},
            settings_file_snapshots: {}
          }])
          .select();

        if (error) {
          return { success: false, error: error.message };
        }

        return { success: true, data: data[0], action: 'inserted' };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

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

  // Calculate progress stats based on finished topics by month
  static async calculateProgressStats(topicName) {
    try {
      // Get all learners progress to analyze topic completion
      const { data: allProgress, error } = await supabase
        .from('learners_progress_table')
        .select('db_file_snapshots, created_at');

      if (error) {
        return { success: false, error: error.message };
      }

      const monthlyStats = {};
      const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", 
                        "jul", "aug", "sep", "oct", "nov", "dec"];

      // Initialize all months with 0
      monthNames.forEach(month => {
        monthlyStats[month] = 0;
      });

      // Process each learner's progress
      for (const learner of allProgress) {
        console.log('=== Processing learner ===');
        console.log('Learner ID:', learner.id);
        console.log('Learner created_at:', learner.created_at);
        console.log('db_file_snapshots type:', typeof learner.db_file_snapshots);
        console.log('db_file_snapshots value:', learner.db_file_snapshots);
        
        if (!learner.db_file_snapshots) {
          console.log('❌ No db_file_snapshots data');
          continue;
        }

        const dbData = learner.db_file_snapshots;
        const topicsTable = dbData.topics_table || [];
        
        console.log('Available topics:', topicsTable.map(t => ({topic_name: t.topic_name, title: t.title, progress: t.progress})));
        
        // Find the specified topic
        const topic = topicsTable.find(t => 
          t.topic_name?.toLowerCase() === topicName.toLowerCase() ||
          t.title?.toLowerCase() === topicName.toLowerCase()
        );
        
        console.log('Searching for topic:', topicName.toLowerCase());
        console.log('Topic found:', topic);
        console.log('Topic found by topic_name:', topicsTable.find(t => t.topic_name?.toLowerCase() === topicName.toLowerCase()));
        console.log('Topic found by title:', topicsTable.find(t => t.title?.toLowerCase() === topicName.toLowerCase()));
        console.log('Topic progress:', topic?.progress);
        
        if (topic && topic.progress === 1) {
          // Topic is finished, get the month
          // Use learner.updated_at if available, otherwise use created_at
          const updatedAt = learner.updated_at ? new Date(learner.updated_at) : new Date(learner.created_at);
          const monthIndex = updatedAt.getMonth(); // 0-11 (jan-dec)
          const monthKey = monthNames[monthIndex];
          
          console.log('Month index:', monthIndex);
          console.log('Month key:', monthKey);
          
          if (monthKey) {
            monthlyStats[monthKey]++;
            console.log(`✅ Added 1 to ${monthKey} for topic "${topic.title}"`);
            console.log('Updated monthlyStats:', monthlyStats);
          }
          
          console.log(`Topic "${topic.title}" completed in ${monthKey} (created_at: ${learner.created_at})`);
        } else {
          console.log('❌ Topic not found or not completed');
          console.log('Topic found:', !!topic);
          console.log('Topic progress:', topic?.progress);
        }
        
        console.log('=== End learner processing ===');
      }

      return { 
        success: true, 
        data: Object.entries(monthlyStats).map(([month, count]) => [month, count])
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get comprehensive topic analytics
  static async getTopicAnalytics(topicName) {
    try {
      // Get all learners progress to analyze
      const { data: allProgress, error } = await supabase
        .from('learners_progress_table')
        .select('db_file_snapshots');

      if (error) {
        return { success: false, error: error.message };
      }

      const analytics = {
        progress_stats: await this.calculateProgressStats(topicName),
        difficulty_stats: await this.calculateDifficultyStats(topicName),
        level_analytics: await this.calculateLevelAnalytics(1) // Level 1 for initial analysis
      };

      return { success: true, data: analytics };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Calculate difficulty statistics for a topic
  static async calculateDifficultyStats(topicName) {
    try {
      // Get all learners progress to analyze
      const { data: allProgress, error } = await supabase
        .from('learners_progress_table')
        .select('db_file_snapshots');

      if (error) {
        return { success: false, error: error.message };
      }

      let maxCorrectAnswers = 0;
      let maxIncorrectAnswers = 0;
      let maxRoundTimeSpent = 0;
      
      let minCorrectAnswers = Infinity;
      let minIncorrectAnswers = Infinity;
      let minRoundTimeSpent = Infinity;
      
      let easy = 0.0;
      let kinda = 0.0;
      let hard = 0.0;

      // Process each learner's progress
      for (const learner of allProgress) {
        if (!learner.db_file_snapshots) {
          continue;
        }

        const dbData = learner.db_file_snapshots;
        const historyAnalyticsTable = dbData.history_analytics_table || [];
        const topicsTable = dbData.topics_table || [];
        
        // Find the specified topic
        const topic = topicsTable.find(t => 
          t.topic_name?.toLowerCase() === topicName.toLowerCase() ||
          t.title?.toLowerCase() === topicName.toLowerCase()
        );
        
        if (topic) {
          // Get analytics for this topic
          const topicAnalytics = historyAnalyticsTable.filter(ha => 
            ha.history_id && topicsTable.some(t => t.id === ha.history_id)
          );
          
          for (const analytics of topicAnalytics) {
            // Update max/min values
            maxCorrectAnswers = Math.max(maxCorrectAnswers, analytics.correct_attempts || 0);
            maxIncorrectAnswers = Math.max(maxIncorrectAnswers, analytics.mistake_attempts || 0);
            maxRoundTimeSpent = Math.max(maxRoundTimeSpent, analytics.total_time_spent || 0);
            
            minCorrectAnswers = Math.min(minCorrectAnswers, analytics.correct_attempts || 0);
            minIncorrectAnswers = Math.min(minIncorrectAnswers, analytics.mistake_attempts || 0);
            minRoundTimeSpent = Math.min(minRoundTimeSpent, analytics.total_time_spent || 0);
          }
          
          // Smart difficulty classification based on performance
          const avgCorrect = (maxCorrectAnswers + minCorrectAnswers) / 2;
          const avgIncorrect = (maxIncorrectAnswers + minIncorrectAnswers) / 2;
          const avgTime = (maxRoundTimeSpent + minRoundTimeSpent) / 2;
          
          // Calculate difficulty score (0-1 scale)
          if (avgCorrect >= 15 && avgIncorrect <= 3 && avgTime <= 180) {
            easy += 1.0;
          } else if (avgCorrect >= 8 && avgIncorrect <= 8 && avgTime <= 300) {
            kinda += 1.0;
          } else {
            hard += 1.0;
          }
          
          console.log(`Topic "${topic.title}" - Avg Correct: ${avgCorrect}, Avg Incorrect: ${avgIncorrect}, Avg Time: ${avgTime}s -> ${avgCorrect >= 15 && avgIncorrect <= 3 && avgTime <= 180 ? 'Easy' : avgCorrect >= 8 && avgIncorrect <= 8 && avgTime <= 300 ? 'Kinda' : 'Hard'}`);
        }
      }

      return {
        success: true,
        data: {
          easy: easy,
          kinda: kinda,
          hard: hard,
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Calculate level analytics with enhanced metrics
  static async calculateLevelAnalytics(level) {
    try {
      // Get all learners progress to analyze
      const { data: allProgress, error } = await supabase
        .from('learners_progress_table')
        .select('db_file_snapshots');

      if (error) {
        return { success: false, error: error.message };
      }

      let maxLevelAttempts = 0;
      let maxScore = 0;
      let maxLevelTimeSpent = 0;
      let maxRoundTimeSpent = 0;
      let maxIncorrectAnswers = 0;
      let maxCorrectAnswers = 0;

      // Process each learner's data
      for (const learner of allProgress) {
        if (!learner.db_file_snapshots) {
          continue;
        }

        const dbData = learner.db_file_snapshots;
        const historyAnalyticsTable = dbData.history_analytics_table || [];
        
        // Find analytics for the specified level
        const levelAnalytics = historyAnalyticsTable.filter(ha => ha.level === level);
        
        for (const analytics of levelAnalytics) {
          // Update max values
          maxLevelAttempts = Math.max(maxLevelAttempts, analytics.attempts || 0);
          maxScore = Math.max(maxScore, analytics.highest_score || 0);
          maxLevelTimeSpent = Math.max(maxLevelTimeSpent, analytics.total_time_spent || 0);
          maxRoundTimeSpent = Math.max(maxRoundTimeSpent, analytics.highest_round_time_spent || 0);
          maxIncorrectAnswers = Math.max(maxIncorrectAnswers, analytics.mistake_attempts || 0);
          maxCorrectAnswers = Math.max(maxCorrectAnswers, analytics.correct_attempts || 0);
        }
      }

      // Convert time to human-readable format
      const formatTime = (seconds) => {
        if (seconds >= 3600) {
          return `${Math.floor(seconds / 3600)} Hour${Math.floor(seconds / 3600) > 1 ? 's' : ''}`;
        } else if (seconds >= 60) {
          return `${Math.floor(seconds / 60)} Min${Math.floor(seconds / 60) > 1 ? 's' : ''}`;
        } else {
          return `${seconds} Sec${seconds > 1 ? 's' : ''}`;
        }
      };

      return {
        success: true,
        data: {
          level_attempts: maxLevelAttempts,
          highest_score: maxScore,
          level_time_spent: formatTime(maxLevelTimeSpent),
          round_time_spent: formatTime(maxRoundTimeSpent),
          mistake_attempts: maxIncorrectAnswers,
          correct_attempts: maxCorrectAnswers,
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Generating code or 6 characters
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
