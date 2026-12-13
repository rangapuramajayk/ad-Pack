const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    channel: {
      type: String,
      required: true,
      enum: ['Search', 'Social', 'Video', 'Display', 'Influencer', 'Email', 'Podcast', 'Native'],
      default: 'Search',
    },
    cost: {
      type: Number,
      required: true,
      min: 1,
    },
    expectedRevenue: {
      type: Number,
      required: true,
      min: 0,
    },
    impressions: {
      type: Number,
      default: 50000,
      min: 0,
    },
    clicks: {
      type: Number,
      default: 1500,
      min: 0,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

campaignSchema.virtual('roiRatio').get(function () {
  return this.cost > 0 ? Number((this.expectedRevenue / this.cost).toFixed(2)) : 0;
});

campaignSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Campaign', campaignSchema);
