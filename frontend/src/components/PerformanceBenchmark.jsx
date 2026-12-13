import { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Cpu, Gauge, Play } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function PerformanceBenchmark({ benchmark, onRunBenchmark, loading, budget }) {
  const [hasRun, setHasRun] = useState(false);

  async function handleRun() {
    setHasRun(true);
    await onRunBenchmark();
  }

  const byItem = benchmark?.byItemCount || [];
  const byBudget = benchmark?.byBudgetSize || [];

  const itemTimeChart = {
    labels: byItem.map((r) => `${r.campaignCount} Ads`),
    datasets: [
      {
        label: 'Greedy O(n log n) — ms',
        data: byItem.map((r) => r.greedyTimeMs),
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'DP O(n × W) — ms',
        data: byItem.map((r) => r.dpTimeMs),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        fill: true,
        tension: 0.3,
      },
    ],
  };

  const budgetTimeChart = {
    labels: byBudget.map((r) => formatCurrency(r.budget)),
    datasets: [
      {
        label: 'Greedy Time (ms)',
        data: byBudget.map((r) => r.greedyTimeMs),
        borderColor: 'rgb(245, 158, 11)',
        tension: 0.3,
      },
      {
        label: 'DP Time (ms)',
        data: byBudget.map((r) => r.dpTimeMs),
        borderColor: 'rgb(99, 102, 241)',
        tension: 0.3,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#cbd5e1' } },
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
      },
      y: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
      },
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
            <Gauge className="h-3.5 w-3.5" />
            Algorithmic Performance Benchmark
          </div>
          <h2 className="mt-1 text-lg font-bold text-white">
            Greedy O(n log n) vs 0/1 Knapsack DP O(n × W)
          </h2>
          <p className="text-xs text-slate-400">
            Measures runtime latency, DP state transitions, and revenue optimality across campaign pool sizes (5 → 60 ads) and budgets ($2.5k → $40k) at current base budget {formatCurrency(budget)}.
          </p>
        </div>

        <button
          onClick={handleRun}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Benchmarking...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              Run Live Benchmark
            </>
          )}
        </button>
      </div>

      {!benchmark ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
          {hasRun
            ? 'Running benchmark suite...'
            : 'Click "Run Live Benchmark" to measure Greedy vs DP execution time and state complexity.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
              <h3 className="mb-4 text-sm font-semibold text-white">
                Execution Time vs Campaign Count (n)
              </h3>
              <div className="h-72">
                <Line data={itemTimeChart} options={lineOptions} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
              <h3 className="mb-4 text-sm font-semibold text-white">
                Execution Time vs Budget Capacity (W)
              </h3>
              <div className="h-72">
                <Line data={budgetTimeChart} options={lineOptions} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Benchmark Telemetry ({benchmark.engine})
                </h3>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/60 uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Campaigns (n)</th>
                    <th className="px-4 py-3 text-right">Greedy Time</th>
                    <th className="px-4 py-3 text-right">DP Time</th>
                    <th className="px-4 py-3 text-right">Greedy Ops</th>
                    <th className="px-4 py-3 text-right">DP Operations</th>
                    <th className="px-4 py-3 text-right">Greedy Rev</th>
                    <th className="px-4 py-3 text-right">DP Optimal Rev</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {byItem.map((row) => (
                    <tr key={row.campaignCount} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2.5 text-white">{row.campaignCount} ads</td>
                      <td className="px-4 py-2.5 text-right text-amber-300">
                        {row.greedyTimeMs} ms
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-300">
                        {row.dpTimeMs} ms
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-400">
                        {row.greedyOps.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right text-indigo-300">
                        {row.dpOps.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-300">
                        {formatCurrency(row.greedyRevenue)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-400">
                        {formatCurrency(row.dpRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
