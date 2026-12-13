import { Trophy, TrendingUp, Wallet, Clock, CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import { formatCurrency, formatCurrencyPrecise, CHANNEL_COLORS } from '../utils/formatters';

export default function ComparisonDashboard({ result, onGoToTab }) {
  if (!result) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
        <p className="text-sm text-slate-400">
          Add advertisements and click <strong className="text-white">Run Greedy + Java DP</strong> to view the optimal comparison.
        </p>
      </div>
    );
  }

  const { bestResult, greedy, dp, winner, totalBudget, analytics } = result;
  const dpWon = winner === 'DP';
  const greedyIds = new Set((greedy.selectedCampaigns || []).map((c) => c.id));
  const dpIds = new Set((dp.selectedCampaigns || []).map((c) => c.id));

  return (
    <div className="space-y-6">
      {/* Best Results Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/60 via-slate-900 to-indigo-950/60 p-6 shadow-2xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Trophy className="h-3.5 w-3.5" />
              {dpWon
                ? `Dynamic Programming Outperformed Greedy by +${formatCurrencyPrecise(bestResult.revenueGainOverGreedy)} (+${bestResult.gainPercent}%)`
                : 'Optimal Solution Found (DP & Greedy Achieved Same Revenue)'}
            </div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Best Projected Revenue: {formatCurrency(bestResult.revenue)}
            </h2>
            <p className="max-w-2xl text-sm text-slate-300">
              Allocating <span className="font-mono font-semibold text-white">{formatCurrency(bestResult.cost)}</span> of{' '}
              <span className="font-mono text-slate-200">{formatCurrency(totalBudget)}</span> across{' '}
              <span className="font-semibold text-emerald-300">{bestResult.selectedCampaigns.length} optimal ads</span>{' '}
              yields <span className="font-semibold text-emerald-300">{bestResult.roiMultiplier}x ROI</span> and{' '}
              <span className="font-mono text-emerald-300">{formatCurrency(analytics?.netProfitDp)}</span> net profit.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:shrink-0">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs text-slate-400">Budget Utilized</div>
              <div className="mt-1 font-mono text-xl font-bold text-white">
                {bestResult.utilizationPercent}%
              </div>
              <div className="text-[11px] text-slate-500">
                {formatCurrency(bestResult.remainingBudget)} unused
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="text-xs text-slate-400">Extra Revenue vs Greedy</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-400">
                +{formatCurrency(bestResult.revenueGainOverGreedy)}
              </div>
              <div className="text-[11px] text-emerald-400/80">+{bestResult.gainPercent}% lift</div>
            </div>

            <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:col-span-1">
              <div className="text-xs text-slate-400">DP Engine</div>
              <div className="mt-1 font-mono text-sm font-semibold text-indigo-300">
                {dp.engine === 'java-01-knapsack-dp' ? 'Java 0/1 DP' : 'DP Fallback'}
              </div>
              <div className="text-[11px] text-slate-500">
                {dp.executionTimeMs} ms • {dp.operationsCount?.toLocaleString()} ops
              </div>
            </div>
          </div>
        </div>

        {/* Selected Optimal Ads Pills */}
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recommended Optimal Ad Portfolio ({bestResult.selectedCampaigns.length})
            </span>
            <button
              onClick={() => onGoToTab('dp-table')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200"
            >
              Inspect DP Table Matrix <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {bestResult.selectedCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-950/80 px-3 py-2 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-semibold text-white">{camp.name}</span>
                <span className="font-mono text-slate-400">{formatCurrency(camp.cost)}</span>
                <span className="font-mono font-semibold text-emerald-400">
                  → {formatCurrency(camp.expectedRevenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Greedy vs DP Side-by-Side Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Greedy Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                Greedy Heuristic (ROI Ratio)
              </span>
              <h3 className="mt-2 text-xl font-bold text-white">
                {formatCurrency(greedy.totalRevenue)}
              </h3>
              <p className="text-xs text-slate-400">
                Picks highest Revenue/Cost ratio sequentially • O(n log n)
              </p>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              <div className="flex items-center justify-end gap-1 text-slate-200">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                {greedy.executionTimeMs} ms
              </div>
              <div className="mt-1">{greedy.operationsCount} ops</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Spent</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                {formatCurrency(greedy.totalCost)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Utilization</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-amber-300">
                {greedy.utilizationPercent}%
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Portfolio ROI</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                {greedy.roiMultiplier}x
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Greedy Decision Trace (Sorted by ROI)
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
              {(greedy.decisionTrace || []).map((step) => (
                <div
                  key={step.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                    step.status === 'selected'
                      ? 'border-amber-500/25 bg-amber-500/[0.06]'
                      : 'border-slate-800/80 bg-slate-950/50 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {step.status === 'selected' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div className="truncate">
                      <div className="truncate font-medium text-slate-200">{step.name}</div>
                      <div className="truncate text-[11px] text-slate-400">{step.reason}</div>
                    </div>
                  </div>
                  <div className="ml-3 shrink-0 text-right font-mono">
                    <div className="text-slate-200">{formatCurrency(step.cost)}</div>
                    <div className="text-[11px] text-amber-300">{step.roiRatio}x ROI</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Programming Card */}
        <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/70 p-5 shadow-xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                0/1 Knapsack Dynamic Programming (Exact Optimal)
              </span>
              <h3 className="mt-2 text-xl font-bold text-white">
                {formatCurrency(dp.totalRevenue)}
              </h3>
              <p className="text-xs text-slate-400">
                Evaluates all budget states dp[i][w] • Scale gcd={dp.scaleFactor}
              </p>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              <div className="flex items-center justify-end gap-1 text-emerald-300">
                <Clock className="h-3.5 w-3.5" />
                {dp.executionTimeMs} ms
              </div>
              <div className="mt-1">{dp.operationsCount?.toLocaleString()} states</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Spent</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                {formatCurrency(dp.totalCost)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Utilization</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-400">
                {dp.utilizationPercent}%
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">Portfolio ROI</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                {dp.roiMultiplier}x
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              DP Selection Matrix Comparison
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
              {(result.evaluatedCampaigns || []).map((camp) => {
                const inDp = dpIds.has(camp.id);
                const inGreedy = greedyIds.has(camp.id);
                return (
                  <div
                    key={camp.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                      inDp
                        ? 'border-emerald-500/30 bg-emerald-500/[0.08]'
                        : 'border-slate-800/80 bg-slate-950/50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {inDp ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 truncate font-medium text-slate-200">
                          <span className="truncate">{camp.name}</span>
                          {inDp && !inGreedy && (
                            <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                              DP Gain
                            </span>
                          )}
                          {!inDp && inGreedy && (
                            <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                              Greedy Trap
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                          <span
                            className={`rounded border px-1.5 py-0 text-[10px] ${
                              CHANNEL_COLORS[camp.channel] || 'border-slate-700 text-slate-400'
                            }`}
                          >
                            {camp.channel}
                          </span>
                          <span>Cost {formatCurrency(camp.cost)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="ml-3 shrink-0 text-right font-mono">
                      <div className="font-semibold text-emerald-300">
                        {formatCurrency(camp.expectedRevenue)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {(camp.expectedRevenue / camp.cost).toFixed(2)}x
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Summary Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="rounded-xl bg-indigo-500/15 p-2.5 text-indigo-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">DP Net Profit</div>
            <div className="font-mono text-lg font-bold text-white">
              {formatCurrency(analytics?.netProfitDp)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Greedy Net Profit</div>
            <div className="font-mono text-lg font-bold text-white">
              {formatCurrency(analytics?.netProfitGreedy)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">DP Table Dimensions</div>
            <div className="font-mono text-lg font-bold text-white">
              {dp.tableRows} × {dp.tableCols}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
