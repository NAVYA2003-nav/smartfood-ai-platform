const mongoose = require('mongoose');

const { Schema } = mongoose;

const AIModelSchema = new Schema(
  {
    modelId: { type: String, required: true }, // uniqueness enforced by explicit index below
    displayName: { type: String, required: true },
    description: { type: String },
    status: {
      type: String,
      enum: ['untrained', 'training', 'trained', 'failed'],
      default: 'untrained',
    },
    accuracy: { type: Number, min: 0, max: 100, default: 0 },
    lastTrainedAt: { type: Date },
    trainingDurationMs: { type: Number },
    dataPointsUsed: { type: Number, default: 0 },
    version: { type: Number, default: 1 },
    metrics: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

AIModelSchema.index({ modelId: 1 }, { unique: true });
AIModelSchema.index({ status: 1 });

module.exports = mongoose.model('AIModel', AIModelSchema);
