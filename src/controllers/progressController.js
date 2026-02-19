import { ProgressModel } from '../models/progress.js';


async function adminProgress(req, res) {
  const { action, key, history_id, db_file_snapshots, learners_name } = req.body;

  ///UPSERT
  try {
    switch (action) {
      case 'update_db_snapshot':
        // Update db_file_snapshots only
        if (!key || !db_file_snapshots) {
          return res.status(400).json({ 
            error: 'Key and db_file_snapshots are required for update_db_snapshot action' 
          });
        }

        const updateResult = await ProgressModel.updateDbFileSnapshot(key, db_file_snapshots);
        
        if (!updateResult.success) {
          return res.status(400).json({ error: updateResult.error });
        }

        res.json({ 
          message: 'Database file snapshot updated successfully',
          data: updateResult.data 
        });
        break;

      case 'get_history_by_id':
        // Get history by ID from any table
        if (!key || !history_id) {
          return res.status(400).json({ 
            error: 'Key and history_id are required for get_history_by_id action' 
          });
        }

        const historyResult = await ProgressModel.getHistoryById(key, parseInt(history_id));
        
        if (!historyResult.success) {
          return res.status(404).json({ error: historyResult.error });
        }

        res.json({ 
          message: 'History retrieved successfully',
          data: historyResult.data 
        });
        break;

      case 'generate_code':
        // Generate short code for new learner
        const shortCode = ProgressModel.generateShortCode();
        res.json({ 
          message: 'Short code generated successfully',
          code: shortCode 
        });
        break;

      case 'create_learner':
        // Create new Progress
        if (!learners_name) {
          return res.status(400).json({ 
            error: 'Learners name is required for create_learner action' 
          });
        }

        const createResult = await ProgressModel.createProgress(learners_name);
        
        if (!createResult.success) {
          return res.status(400).json({ error: createResult.error });
        }

        res.json({ 
          message: 'Progress created successfully',
          data: createResult.data 
        });
        break;

      case 'get_learner':
        // Get Progress by key
        if (!key) {
          return res.status(400).json({ 
            error: 'Key is required for get_learner action' 
          });
        }

        const learnerResult = await ProgressModel.getProgressByKey(key);
        
        if (!learnerResult.success) {
          return res.status(404).json({ error: learnerResult.error });
        }

        res.json({ 
          message: 'Progress retrieved successfully',
          data: learnerResult.data 
        });
        break;

      default:
        res.status(400).json({ 
          error: 'Invalid action. Available actions: update_db_snapshot, get_history_by_id, generate_code, create_learner, get_learner' 
        });
    }
  } catch (error) {
    console.error('Progress error:', error);
    res.status(500).json({ error: 'Failed to process Progress request' });
  }
}

export {
  adminProgress
};
