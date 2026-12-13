const express = require('express');
const router = express.Router();
const {
  listCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  resetSampleCampaigns,
} = require('../services/store');

// GET /api/campaigns - Fetch all saved ad campaigns
router.get('/', async (req, res) => {
  try {
    const campaigns = await listCampaigns();
    res.json({ campaigns });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load campaigns', details: err.message });
  }
});

// POST /api/campaigns - Add a new advertisement campaign
router.post('/', async (req, res) => {
  try {
    const { name, channel, cost, expectedRevenue, impressions, clicks, active } = req.body;

    if (!name || String(name).trim().length === 0) {
      return res.status(400).json({ error: 'Campaign name is required' });
    }
    const parsedCost = Number(cost);
    const parsedRev = Number(expectedRevenue);

    if (!Number.isFinite(parsedCost) || parsedCost <= 0) {
      return res.status(400).json({ error: 'Campaign cost must be a positive number' });
    }
    if (!Number.isFinite(parsedRev) || parsedRev < 0) {
      return res.status(400).json({ error: 'Expected revenue must be 0 or greater' });
    }

    const created = await createCampaign({
      name: String(name).trim(),
      channel: channel || 'Search',
      cost: Math.round(parsedCost),
      expectedRevenue: Math.round(parsedRev * 100) / 100,
      impressions: Number(impressions) || 50000,
      clicks: Number(clicks) || 1500,
      active: active !== undefined ? Boolean(active) : true,
    });

    res.status(201).json({ campaign: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create campaign', details: err.message });
  }
});

// PATCH /api/campaigns/:id - Update or toggle an advertisement campaign
router.patch('/:id', async (req, res) => {
  try {
    const allowed = {};
    const fields = ['name', 'channel', 'cost', 'expectedRevenue', 'impressions', 'clicks', 'active'];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        allowed[f] = req.body[f];
      }
    }
    if (allowed.cost !== undefined) {
      allowed.cost = Math.round(Number(allowed.cost));
      if (!Number.isFinite(allowed.cost) || allowed.cost <= 0) {
        return res.status(400).json({ error: 'Cost must be positive' });
      }
    }
    if (allowed.expectedRevenue !== undefined) {
      allowed.expectedRevenue = Number(allowed.expectedRevenue);
      if (!Number.isFinite(allowed.expectedRevenue) || allowed.expectedRevenue < 0) {
        return res.status(400).json({ error: 'Expected revenue must be non-negative' });
      }
    }

    const updated = await updateCampaign(req.params.id, allowed);
    if (!updated) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    res.json({ campaign: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update campaign', details: err.message });
  }
});

// DELETE /api/campaigns/:id - Delete a campaign
router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteCampaign(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete campaign', details: err.message });
  }
});

// POST /api/campaigns/reset - Restore curated demo campaigns
router.post('/reset', async (req, res) => {
  try {
    const campaigns = await resetSampleCampaigns();
    res.json({ campaigns });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset sample campaigns', details: err.message });
  }
});

module.exports = router;
