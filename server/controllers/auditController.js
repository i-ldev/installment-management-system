const AuditLog = require('../models/AuditLog');

exports.getLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(50); // Get latest 50 logs
      
    res.status(200).json(logs);
  } catch (error) {
    next(error);
  }
};