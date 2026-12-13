const express = require('express');
const router = express.Router();
const { listCampaigns, listOptimizationRuns } = require('../services/store');
const { optimizeBudget, runPerformanceBenchmark } = require('../services/optimizerService');

// POST /api/optimize - Receives totalBudget (and optional campaign subset), runs Greedy + Java DP, compares & returns best results
router.post('/', async (req, res) => {
  try {
    const { totalBudget, campaignIds, persist = true } = req.body;
    const budgetNum = Number(totalBudget);

    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      return res.status(400).json({ error: 'Total budget must be a positive number' });
    }

    let campaigns = await listCampaigns();
    if (Array.isArray(campaignIds) && campaignIds.length > 0) {
      const idSet = new Set(campaignIds.map(String));
      campaigns = campaigns.filter((c) => idSet.has(String(c.id)));
    }

    const result = await optimizeBudget({
      budget: budgetNum,
      campaigns,
      persist: Boolean(persist),
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Optimization failed', details: err.message });
  }
});

// GET /api/optimize/history - Fetch previous optimization runs
router.get('/history', async (req, res) => {
  try {
    const runs = await listOptimizationRuns(15);
    res.json({ runs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch optimization history', details: err.message });
  }
});

// POST /api/optimize/benchmark - Run Greedy vs DP performance benchmark across varying campaign counts and budgets
router.post('/benchmark', async (req, res) => {
  try {
    const budget = Math.max(1000, Number(req.body?.budget) || 10000);
    const campaigns = await listCampaigns();
    const active = campaigns.filter((c) => c.active !== false);
    const benchmark = await runPerformanceBenchmark({
      baseCampaigns: active,
      budget,
    });
    res.json(benchmark);
  } catch (err) {
    res.status(500).json({ error: 'Benchmark failed', details: err.message });
  }
});

module.exports = router;
