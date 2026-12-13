const { solveGreedy } = require('./greedySolver');
const { runJavaKnapsackDP } = require('./javaDpRunner');
const { saveOptimizationRun } = require('./store');

/**
 * Orchestrates Greedy vs Java 0/1 Knapsack DP optimization, comparison metrics,
 * DP table column labels, revenue analytics, and persistence.
 */
async function optimizeBudget({ budget, campaigns, persist = true }) {
  const totalBudget = Math.max(0, Math.round(Number(budget) || 0));
  const activeCampaigns = campaigns.filter((c) => c.active !== false);

  const greedy = solveGreedy(totalBudget, activeCampaigns);
  const dpRaw = await runJavaKnapsackDP(totalBudget, activeCampaigns, true);

  const dpSelectedCampaigns = (dpRaw.selectedIndices || []).map((idx) => activeCampaigns[idx]).filter(Boolean);
  const dpUtilization = totalBudget > 0 ? Number(((dpRaw.totalCost / totalBudget) * 100).toFixed(1)) : 0;
  const greedyUtilization = totalBudget > 0 ? Number(((greedy.totalCost / totalBudget) * 100).toFixed(1)) : 0;

  const dpRoi = dpRaw.totalCost > 0 ? Number((dpRaw.optimalRevenue / dpRaw.totalCost).toFixed(2)) : 0;
  const greedyRoi = greedy.totalCost > 0 ? Number((greedy.totalRevenue / greedy.totalCost).toFixed(2)) : 0;

  const revenueGain = Number((dpRaw.optimalRevenue - greedy.totalRevenue).toFixed(2));
  const gainPercent =
    greedy.totalRevenue > 0
      ? Number(((revenueGain / greedy.totalRevenue) * 100).toFixed(2))
      : dpRaw.optimalRevenue > 0
      ? 100
      : 0;

  const winner = revenueGain > 0.009 ? 'DP' : 'TIE';

  // Generate column budget labels matching DP table columns
  const colsCount = dpRaw.dpTable?.[0]?.length || 1;
  const columnBudgets = [];
  if (!dpRaw.tableTruncated) {
    for (let c = 0; c < colsCount; c++) {
      columnBudgets.push(Math.min(totalBudget, c * (dpRaw.scaleFactor || 1)));
    }
  } else {
    for (let c = 0; c < colsCount; c++) {
      columnBudgets.push(Math.round((c / Math.max(1, colsCount - 1)) * totalBudget));
    }
  }

  // Channel analytics breakdown for optimal portfolio
  const channelMap = new Map();
  for (const camp of dpSelectedCampaigns) {
    const ch = camp.channel || 'Other';
    const prev = channelMap.get(ch) || { channel: ch, cost: 0, revenue: 0, count: 0 };
    prev.cost += Number(camp.cost);
    prev.revenue += Number(camp.expectedRevenue);
    prev.count += 1;
    channelMap.set(ch, prev);
  }

  const bestResult = {
    algorithm: winner === 'DP' ? 'Dynamic Programming (Optimal)' : 'Dynamic Programming & Greedy (Tied)',
    revenue: dpRaw.optimalRevenue,
    cost: dpRaw.totalCost,
    remainingBudget: dpRaw.remainingBudget,
    utilizationPercent: dpUtilization,
    roiMultiplier: dpRoi,
    selectedCampaigns: dpSelectedCampaigns,
    revenueGainOverGreedy: revenueGain,
    gainPercent,
  };

  const response = {
    totalBudget,
    evaluatedCampaignsCount: activeCampaigns.length,
    evaluatedCampaigns: activeCampaigns,
    winner,
    bestResult,
    greedy: {
      ...greedy,
      utilizationPercent: greedyUtilization,
      roiMultiplier: greedyRoi,
    },
    dp: {
      engine: dpRaw.engine,
      javaStatus: dpRaw.javaStatus,
      totalRevenue: dpRaw.optimalRevenue,
      totalCost: dpRaw.totalCost,
      remainingBudget: dpRaw.remainingBudget,
      utilizationPercent: dpUtilization,
      roiMultiplier: dpRoi,
      selectedIndices: dpRaw.selectedIndices || [],
      selectedCampaigns: dpSelectedCampaigns,
      executionTimeMs: dpRaw.executionTimeMs,
      executionTimeNs: dpRaw.executionTimeNs,
      operationsCount: dpRaw.operationsCount,
      scaleFactor: dpRaw.scaleFactor,
      scaledBudget: dpRaw.scaledBudget,
      tableRows: dpRaw.tableRows,
      tableCols: dpRaw.tableCols,
      tableTruncated: dpRaw.tableTruncated,
      dpTable: dpRaw.dpTable || [],
      backtrackPath: dpRaw.backtrackPath || [],
      columnBudgets,
    },
    analytics: {
      channelBreakdown: Array.from(channelMap.values()),
      totalCandidateCost: activeCampaigns.reduce((s, c) => s + Number(c.cost), 0),
      totalCandidateRevenue: activeCampaigns.reduce((s, c) => s + Number(c.expectedRevenue), 0),
      netProfitDp: Number((dpRaw.optimalRevenue - dpRaw.totalCost).toFixed(2)),
      netProfitGreedy: Number((greedy.totalRevenue - greedy.totalCost).toFixed(2)),
    },
  };

  if (persist && activeCampaigns.length > 0 && totalBudget > 0) {
    try {
      await saveOptimizationRun({
        totalBudget,
        campaignCount: activeCampaigns.length,
        greedyRevenue: greedy.totalRevenue,
        greedyCost: greedy.totalCost,
        dpRevenue: dpRaw.optimalRevenue,
        dpCost: dpRaw.totalCost,
        revenueGain,
        gainPercent,
        winner,
        engine: dpRaw.engine,
        greedyTimeMs: greedy.executionTimeMs,
        dpTimeMs: dpRaw.executionTimeMs,
        selectedCampaignNames: dpSelectedCampaigns.map((c) => c.name),
      });
    } catch (err) {
      console.warn('[Optimize] Failed to persist run history:', err.message);
    }
  }

  return response;
}

/**
 * Benchmarks Greedy vs Java DP across multiple campaign counts (n) and budget scales (W).
 */
async function runPerformanceBenchmark({ baseCampaigns, budget = 10000 }) {
  const sizes = [5, 10, 15, 25, 40, 60];
  const base = baseCampaigns.length > 0 ? baseCampaigns : [
    { id: '1', name: 'Sample Search', cost: 1500, expectedRevenue: 4600 },
    { id: '2', name: 'Sample Social', cost: 2000, expectedRevenue: 6100 },
    { id: '3', name: 'Sample Video', cost: 2500, expectedRevenue: 7400 },
  ];

  const byItemCount = [];

  for (const n of sizes) {
    const synthetic = [];
    for (let i = 0; i < n; i++) {
      const template = base[i % base.length];
      // Deterministic variation so costs stay realistic and distinct
      const jitterCost = Math.max(500, Math.round((Number(template.cost) * (0.8 + ((i * 7) % 5) * 0.1)) / 100) * 100);
      const jitterRev = Math.round(jitterCost * (2.4 + ((i * 11) % 9) * 0.15));
      synthetic.push({
        id: `bench-${n}-${i}`,
        name: `${template.name} #${i + 1}`,
        cost: jitterCost,
        expectedRevenue: jitterRev,
      });
    }

    const greedy = solveGreedy(budget, synthetic);
    const dp = await runJavaKnapsackDP(budget, synthetic, false);

    byItemCount.push({
      campaignCount: n,
      budget,
      greedyTimeMs: greedy.executionTimeMs,
      dpTimeMs: dp.executionTimeMs,
      greedyOps: greedy.operationsCount,
      dpOps: dp.operationsCount,
      greedyRevenue: greedy.totalRevenue,
      dpRevenue: dp.optimalRevenue,
      dpStates: dp.tableRows * dp.tableCols,
      engine: dp.engine,
    });
  }

  // Budget scaling benchmark with fixed active campaigns
  const budgetLevels = [2500, 5000, 10000, 20000, 40000];
  const byBudgetSize = [];
  for (const b of budgetLevels) {
    const greedy = solveGreedy(b, base);
    const dp = await runJavaKnapsackDP(b, base, false);
    byBudgetSize.push({
      budget: b,
      greedyTimeMs: greedy.executionTimeMs,
      dpTimeMs: dp.executionTimeMs,
      dpStates: dp.tableRows * dp.tableCols,
      greedyRevenue: greedy.totalRevenue,
      dpRevenue: dp.optimalRevenue,
      revenueGain: Number((dp.optimalRevenue - greedy.totalRevenue).toFixed(2)),
    });
  }

  return {
    timestamp: new Date().toISOString(),
    engine: byItemCount[0]?.engine || 'unknown',
    byItemCount,
    byBudgetSize,
  };
}

module.exports = { optimizeBudget, runPerformanceBenchmark };
