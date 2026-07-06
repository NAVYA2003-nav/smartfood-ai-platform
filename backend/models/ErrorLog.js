const mongoose = require('mongoose');

const errorLogSchema = new mongoose.Schema(
  {
    message: { type: String, trim: true, maxlength: 1000 },
    stack: { type: String },
    statusCode: { type: Number, index: true },
    method: { type: String, trim: true },
    path: { type: String, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

errorLogSchema.index({ createdAt: -1 });
// Auto-expire entries after 30 days — keeps the in-app error feed lightweight.
errorLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('ErrorLog', errorLogSchema);
