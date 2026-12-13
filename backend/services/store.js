const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Campaign = require('../models/Campaign');
const OptimizationRun = require('../models/OptimizationRun');
const { getDBStatus } = require('../config/db');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

/**
 * Sample ad campaigns crafted so that at common budgets (e.g. $5,000 or $8,000),
 * 0/1 Knapsack DP clearly beats the Greedy ROI-ratio heuristic.
 */
const DEFAULT_CAMPAIGNS = [
  {
    name: 'Google Search Brand Exact',
    channel: 'Search',
    cost: 3000,
    expectedRevenue: 9600,
    impressions: 120000,
    clicks: 6400,
    active: true,
  },
  {
    name: 'Instagram Reels Creator Boost',
    channel: 'Social',
    cost: 2500,
    expectedRevenue: 7800,
    impressions: 240000,
    clicks: 7200,
    active: true,
  },
  {
    name: 'YouTube Mid-Funnel Pre-Roll',
    channel: 'Video',
    cost: 2500,
    expectedRevenue: 7650,
    impressions: 310000,
    clicks: 5100,
    active: true,
  },
  {
    name: 'LinkedIn Decision-Maker ABM',
    channel: 'Social',
    cost: 4000,
    expectedRevenue: 11600,
    impressions: 95000,
    clicks: 3800,
    active: true,
  },
  {
    name: 'Retargeting Dynamic Display',
    channel: 'Display',
    cost: 1500,
    expectedRevenue: 4350,
    impressions: 185000,
    clicks: 4100,
    active: true,
  },
  {
    name: 'Tech Podcast Host Read',
    channel: 'Podcast',
    cost: 2000,
    expectedRevenue: 5600,
    impressions: 80000,
    clicks: 2900,
    active: true,
  },
  {
    name: 'Newsletter Sponsored Digest',
    channel: 'Email',
    cost: 1000,
    expectedRevenue: 2700,
    impressions: 55000,
    clicks: 3300,
    active: true,
  },
  {
    name: 'TikTok Spark UGC Sprint',
    channel: 'Influencer',
    cost: 3500,
    expectedRevenue: 9800,
    impressions: 420000,
    clicks: 9400,
    active: true,
  },
];

function isMongoActive() {
  return getDBStatus().mode === 'mongodb';
}

function readLocalStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      campaigns: DEFAULT_CAMPAIGNS.map((c) => ({
        _id: crypto.randomUUID(),
        ...c,
        roiRatio: Number((c.expectedRevenue / c.cost).toFixed(2)),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      runs: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeLocalStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function normalizeCampaign(doc) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  obj.id = String(obj._id || obj.id);
  obj.roiRatio = obj.cost > 0 ? Number((obj.expectedRevenue / obj.cost).toFixed(2)) : 0;
  return obj;
}

async function listCampaigns() {
  if (isMongoActive()) {
    let docs = await Campaign.find().sort({ createdAt: 1 });
    if (docs.length === 0) {
      docs = await Campaign.insertMany(DEFAULT_CAMPAIGNS);
    }
    return docs.map(normalizeCampaign);
  }
  const store = readLocalStore();
  return store.campaigns.map(normalizeCampaign);
}

async function createCampaign(payload) {
  if (isMongoActive()) {
    const created = await Campaign.create(payload);
    return normalizeCampaign(created);
  }
  const store = readLocalStore();
  const item = {
    _id: crypto.randomUUID(),
    name: String(payload.name).trim(),
    channel: payload.channel || 'Search',
    cost: Number(payload.cost),
    expectedRevenue: Number(payload.expectedRevenue),
    impressions: Number(payload.impressions || 50000),
    clicks: Number(payload.clicks || 1500),
    active: payload.active !== undefined ? Boolean(payload.active) : true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.campaigns.push(item);
  writeLocalStore(store);
  return normalizeCampaign(item);
}

async function updateCampaign(id, updates) {
  if (isMongoActive()) {
    const updated = await Campaign.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    return updated ? normalizeCampaign(updated) : null;
  }
  const store = readLocalStore();
  const idx = store.campaigns.findIndex((c) => String(c._id) === String(id));
  if (idx === -1) return null;
  store.campaigns[idx] = {
    ...store.campaigns[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(store);
  return normalizeCampaign(store.campaigns[idx]);
}

async function deleteCampaign(id) {
  if (isMongoActive()) {
    const deleted = await Campaign.findByIdAndDelete(id);
    return Boolean(deleted);
  }
  const store = readLocalStore();
  const before = store.campaigns.length;
  store.campaigns = store.campaigns.filter((c) => String(c._id) !== String(id));
  writeLocalStore(store);
  return store.campaigns.length < before;
}

async function resetSampleCampaigns() {
  if (isMongoActive()) {
    await Campaign.deleteMany({});
    const docs = await Campaign.insertMany(DEFAULT_CAMPAIGNS);
    return docs.map(normalizeCampaign);
  }
  const store = readLocalStore();
  store.campaigns = DEFAULT_CAMPAIGNS.map((c) => ({
    _id: crypto.randomUUID(),
    ...c,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
  writeLocalStore(store);
  return store.campaigns.map(normalizeCampaign);
}

async function saveOptimizationRun(runData) {
  if (isMongoActive()) {
    const saved = await OptimizationRun.create(runData);
    return saved.toJSON();
  }
  const store = readLocalStore();
  const record = {
    _id: crypto.randomUUID(),
    ...runData,
    createdAt: new Date().toISOString(),
  };
  store.runs.unshift(record);
  store.runs = store.runs.slice(0, 30);
  writeLocalStore(store);
  return record;
}

async function listOptimizationRuns(limit = 15) {
  if (isMongoActive()) {
    const docs = await OptimizationRun.find().sort({ createdAt: -1 }).limit(limit);
    return docs.map((d) => d.toJSON());
  }
  const store = readLocalStore();
  return store.runs.slice(0, limit);
}

module.exports = {
  listCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  resetSampleCampaigns,
  saveOptimizationRun,
  listOptimizationRuns,
};
