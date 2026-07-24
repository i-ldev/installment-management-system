const AuditLog = require('../models/AuditLog');

// Helper function to log actions
const logAction = async (userId, action, collectionName, documentId) => {
  try {
    await AuditLog.create({
      userId,
      action,
      collectionName,
      documentId,
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
    // We don't throw this error, because the main action already succeeded
  }
};

module.exports = { logAction };