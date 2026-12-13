const mongoose = require('mongoose');

const optimizationRunSchema = new mongoose.Schema(
  {
    totalBudget: { type: Number, required: true },
    campaignCount: { type: Number, required: true },
    greedyRevenue: { type: Number, required: true },
    greedyCost: { type: Number, required: true },
    dpRevenue: { type: Number, required: true },
    dpCost: { type: Number, required: true },
    revenueGain: { type: Number, required: true },
    gainPercent: { type: Number, required: true },
    winner: { type: String, enum: ['DP', 'TIE'], required: true },
    engine: { type: String, required: true },
    greedyTimeMs: { type: Number, required: true },
    dpTimeMs: { type: Number, required: true },
    selectedCampaignNames: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('OptimizationRun', optimizationRunSchema);
