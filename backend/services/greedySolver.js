/**
 * Greedy 0/1 Knapsack Heuristic Solver
 *
 * Strategy: Sort candidate advertisements by descending ROI ratio (expectedRevenue / cost)
 * and greedily select each ad whose cost fits within the remaining budget.
 * Time complexity: O(n log n)
 */
function solveGreedy(budget, campaigns) {
  const startNs = process.hrtime.bigint();
  const totalBudget = Math.max(0, Math.round(Number(budget) || 0));

  let operationsCount = 0;
  const indexed = campaigns.map((c, idx) => {
    operationsCount++;
    const cost = Math.max(0, Math.round(Number(c.cost) || 0));
    const revenue = Math.max(0, Number(c.expectedRevenue ?? c.revenue ?? 0));
    const ratio = cost > 0 ? revenue / cost : 0;
    return {
      index: idx,
      campaign: c,
      cost,
      revenue,
      ratio,
    };
  });

  // Sort by ROI ratio desc, then higher revenue desc
  indexed.sort((a, b) => {
    operationsCount++;
    if (Math.abs(b.ratio - a.ratio) > 1e-9) {
      return b.ratio - a.ratio;
    }
    return b.revenue - a.revenue;
  });

  let remaining = totalBudget;
  let totalCost = 0;
  let totalRevenue = 0;
  const selectedIndices = [];
  const decisionTrace = [];

  for (const entry of indexed) {
    operationsCount++;
    if (entry.cost > 0 && entry.cost <= remaining) {
      selectedIndices.push(entry.index);
      remaining -= entry.cost;
      totalCost += entry.cost;
      totalRevenue += entry.revenue;
      decisionTrace.push({
        id: entry.campaign.id,
        name: entry.campaign.name,
        cost: entry.cost,
        revenue: entry.revenue,
        roiRatio: Number(entry.ratio.toFixed(2)),
        status: 'selected',
        reason: `Fits remaining budget ($${(remaining + entry.cost).toLocaleString()})`,
      });
    } else {
      decisionTrace.push({
        id: entry.campaign.id,
        name: entry.campaign.name,
        cost: entry.cost,
        revenue: entry.revenue,
        roiRatio: Number(entry.ratio.toFixed(2)),
        status: 'skipped',
        reason: `Cost ($${entry.cost.toLocaleString()}) exceeds remaining ($${remaining.toLocaleString()})`,
      });
    }
  }

  const endNs = process.hrtime.bigint();
  const executionTimeNs = Number(endNs - startNs);
  const executionTimeMs = Number((executionTimeNs / 1_000_000).toFixed(4));

  return {
    algorithm: 'greedy-roi-ratio',
    totalRevenue: Number(totalRevenue.toFixed(2)),
    totalCost,
    remainingBudget: Math.max(0, totalBudget - totalCost),
    selectedIndices,
    selectedCampaigns: selectedIndices.map((i) => campaigns[i]),
    decisionTrace,
    operationsCount,
    executionTimeNs,
    executionTimeMs,
  };
}

module.exports = { solveGreedy };
