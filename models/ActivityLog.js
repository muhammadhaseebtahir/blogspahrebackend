const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    eventType: { type: String, enum: ['blog', 'comment', 'user', 'moderation'], required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    targetId: { type: mongoose.Schema.Types.ObjectId }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
