import { useMemo, useState } from 'react';
import { Info, Table2 } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function DpTableVisualizer({ result }) {
  const [selectedCell, setSelectedCell] = useState(null);

  const dp = result?.dp;
  const campaigns = result?.evaluatedCampaigns || [];

  const backtrackLookup = useMemo(() => {
    const map = new Map();
    if (!dp?.backtrackPath) return map;
    for (const step of dp.backtrackPath) {
      map.set(`${step.row}-${step.col}`, step);
    }
    return map;
  }, [dp]);

  if (!dp || !dp.dpTable || dp.dpTable.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
        Run an optimization first to visualize the 2D 0/1 Knapsack DP state table.
      </div>
    );
  }

  const maxVal = Math.max(1, dp.totalRevenue || 1);
  const colBudgets = dp.columnBudgets || [];

  function inspectCell(r, c) {
    const val = dp.dpTable[r][c];
    const cap = colBudgets[c] ?? 0;
    const item = r > 0 ? campaigns[r - 1] : null;
    const pathStep = backtrackLookup.get(`${r}-${c}`);
    setSelectedCell({ r, c, val, cap, item, pathStep });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              <Table2 className="h-3.5 w-3.5" />
              Dynamic Programming State Matrix
            </div>
            <h2 className="text-lg font-bold text-white">
              dp[i][w] = max(dp[i-1][w], dp[i-1][w - costᵢ] + revenueᵢ)
            </h2>
            <p className="text-xs text-slate-400">
              Full state space: {dp.tableRows} rows × {dp.tableCols} columns (GCD scale factor: $
              {dp.scaleFactor?.toLocaleString()}).
              {dp.tableTruncated &&
                ' Showing 26 sampled capacity checkpoints for readability.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-3 w-3 rounded border border-emerald-400 bg-emerald-500/40" />
              Optimal Backtrack (Taken)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="h-3 w-3 rounded border border-amber-400 bg-amber-500/30" />
              Backtrack (Skipped)
            </span>
          </div>
        </div>

        {/* Interactive Cell Inspector */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
          {selectedCell ? (
            <div className="space-y-1 text-slate-300">
              <div>
                <span className="font-mono font-semibold text-white">
                  dp[{selectedCell.r}][{selectedCell.c}]
                </span>{' '}
                at capacity{' '}
                <span className="font-mono text-indigo-300">
                  {formatCurrency(selectedCell.cap)}
                </span>{' '}
                ={' '}
                <span className="font-mono font-bold text-emerald-400">
                  {formatCurrency(selectedCell.val)}
                </span>
              </div>
              {selectedCell.item ? (
                <div className="text-slate-400">
                  Considering <strong className="text-slate-200">{selectedCell.item.name}</strong>{' '}
                  (Cost {formatCurrency(selectedCell.item.cost)}, Revenue{' '}
                  {formatCurrency(selectedCell.item.expectedRevenue)}).{' '}
                  {selectedCell.pathStep
                    ? selectedCell.pathStep.taken
                      ? 'Optimal backtrack INCLUDED this ad.'
                      : 'Optimal backtrack EXCLUDED this ad.'
                    : 'Click any cell to inspect state value.'}
                </div>
              ) : (
                <div className="text-slate-400">Base row (0 campaigns considered → $0 revenue).</div>
              )}
            </div>
          ) : (
            <span className="text-slate-400">
              Click any cell in the DP table below to inspect its exact capacity, campaign transition, and whether it lies on the optimal backtracking path.
            </span>
          )}
        </div>

        {/* Scrollable Matrix */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 scrollbar-thin">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-400">
                <th className="sticky left-0 z-10 border-b border-r border-slate-800 bg-slate-950 px-3 py-2.5 text-left font-semibold">
                  i \ Budget (w)
                </th>
                {colBudgets.map((cap, cIdx) => (
                  <th
                    key={cIdx}
                    className="min-w-[74px] border-b border-r border-slate-800/80 px-2 py-2 text-right font-mono font-medium"
                  >
                    {formatCurrency(cap)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dp.dpTable.map((row, rIdx) => {
                const item = rIdx > 0 ? campaigns[rIdx - 1] : null;
                return (
                  <tr key={rIdx} className="border-b border-slate-800/70">
                    <td className="sticky left-0 z-10 max-w-[200px] border-r border-slate-800 bg-slate-950 px-3 py-2">
                      {rIdx === 0 ? (
                        <span className="font-mono text-slate-400">0 (Base)</span>
                      ) : (
                        <div className="truncate">
                          <div className="truncate font-medium text-slate-200">
                            {rIdx}. {item?.name}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            Cost {formatCurrency(item?.cost)} • Rev {formatCurrency(item?.expectedRevenue)}
                          </div>
                        </div>
                      )}
                    </td>

                    {row.map((val, cIdx) => {
                      const pathStep = backtrackLookup.get(`${rIdx}-${cIdx}`);
                      const isFinal =
                        rIdx === dp.dpTable.length - 1 && cIdx === row.length - 1;
                      const isSelected =
                        selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                      const intensity = Math.min(0.32, (val / maxVal) * 0.32);

                      let cellClass = 'text-slate-300 hover:bg-indigo-500/20';
                      if (pathStep?.taken) {
                        cellClass =
                          'bg-emerald-500/25 text-emerald-200 font-bold ring-1 ring-inset ring-emerald-400/60';
                      } else if (pathStep) {
                        cellClass =
                          'bg-amber-500/15 text-amber-200 font-semibold ring-1 ring-inset ring-amber-400/40';
                      }
                      if (isFinal) {
                        cellClass =
                          'bg-emerald-500/35 text-white font-bold ring-2 ring-inset ring-emerald-400';
                      }

                      return (
                        <td
                          key={cIdx}
                          onClick={() => inspectCell(rIdx, cIdx)}
                          style={
                            !pathStep && !isFinal
                              ? { backgroundColor: `rgba(99, 102, 241, ${intensity})` }
                              : undefined
                          }
                          className={`cursor-pointer border-r border-slate-800/50 px-2 py-2 text-right font-mono transition ${cellClass} ${
                            isSelected ? 'outline outline-2 outline-white' : ''
                          }`}
                        >
                          {formatCurrency(val)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
