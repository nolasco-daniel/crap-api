import { ProgressModel } from '../models/progress.js';

// Get progress statistics by topic name
async function getProgressStats(req, res) {
  const { topic_name } = req.query;
  
  if (!topic_name) {
    return res.status(400).json({ error: 'Topic name is required as query parameter' });
  }

  try {
    const progressResult = await ProgressModel.calculateProgressStats(topic_name);
    
    if (!progressResult.success) {
      return res.status(404).json({ error: progressResult.error });
    }

    res.json({ 
      success: true,
      message: 'Progress statistics retrieved successfully',
      data: progressResult.data 
    });
  } catch (error) {
    console.error('Progress stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve progress statistics' });
  }
}

// Get difficulty statistics by topic name
async function getDifficultyStats(req, res) {
  const { topic_name } = req.query;
  
  if (!topic_name) {
    return res.status(400).json({ error: 'Topic name is required as query parameter' });
  }

  try {
    const difficultyResult = await ProgressModel.calculateDifficultyStats(topic_name);
    
    if (!difficultyResult.success) {
      return res.status(404).json({ error: difficultyResult.error });
    }

    res.json({ 
      success: true,
      message: 'Difficulty statistics retrieved successfully',
      data: difficultyResult.data 
    });
  } catch (error) {
    console.error('Difficulty stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve difficulty statistics' });
  }
}

// Get comprehensive topic analytics (all in one call)
async function getTopicAnalytics(req, res) {
  const { topic_name } = req.query;
  
  if (!topic_name) {
    return res.status(400).json({ error: 'Topic name is required as query parameter' });
  }

  try {
    // Get all analytics in parallel for better performance
    const [progressResult, difficultyResult, levelResult] = await Promise.all([
      ProgressModel.calculateProgressStats(topic_name),
      ProgressModel.calculateDifficultyStats(topic_name),
      ProgressModel.calculateLevelAnalytics(1) // Level 1 for initial analysis
    ]);
    
    // Combine all results
    const analytics = {
      progress_stats: progressResult.success ? progressResult.data : { error: progressResult.error },
      difficulty_stats: difficultyResult.success ? difficultyResult.data : { error: difficultyResult.error },
      level_analytics: levelResult.success ? levelResult.data : { error: levelResult.error }
    };

    res.json({ 
      success: true,
      message: 'Topic analytics retrieved successfully',
      data: analytics 
    });
  } catch (error) {
    console.error('Topic analytics error:', error);
    res.status(500).json({ error: 'Failed to retrieve topic analytics' });
  }
}

// Get level analytics (separate specialized endpoint)
async function getLevelAnalytics(req, res) {
  const { level } = req.query;
  
  if (!level) {
    return res.status(400).json({ error: 'Level is required as query parameter' });
  }

  try {
    const levelResult = await ProgressModel.calculateLevelAnalytics(parseInt(level));
    
    if (!levelResult.success) {
      return res.status(404).json({ error: levelResult.error });
    }

    res.json({ 
      success: true,
      message: 'Level analytics retrieved successfully',
      data: levelResult.data 
    });
  } catch (error) {
    console.error('Level analytics error:', error);
    res.status(500).json({ error: 'Failed to retrieve level analytics' });
  }
}

export {
  getProgressStats,
  getDifficultyStats,
  getTopicAnalytics,
  getLevelAnalytics
};
