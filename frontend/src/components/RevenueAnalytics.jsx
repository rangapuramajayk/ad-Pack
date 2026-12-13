import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, History, PieChart } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const CHART_PALETTE = [
  'rgba(16, 185, 129, 0.85)',
  'rgba(99, 102, 241, 0.85)',
  'rgba(244, 63, 94, 0.85)',
  'rgba(245, 158, 11, 0.85)',
  'rgba(14, 165, 233, 0.85)',
  'rgba(168, 85, 247, 0.85)',
];

export default function RevenueAnalytics({ result, history }) {
  if (!result) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
        Run an optimization to populate revenue analytics charts.
      </div>
    );
  }

  const { greedy, dp, analytics, evaluatedCampaigns } = result;
  const dpSelectedIds = new Set((dp.selectedCampaigns || []).map((c) => c.id));

  const comparisonBarData = {
    labels: ['Projected Revenue', 'Budget Spent', 'Net Profit'],
    datasets: [
      {
        label: 'Greedy Heuristic',
        data: [greedy.totalRevenue, greedy.totalCost, analytics.netProfitGreedy],
        backgroundColor: 'rgba(245, 158, 11, 0.75)',
        borderColor: 'rgb(245, 158, 11)',
        borderWidth: 1,
        borderRadius: 6,
      },
      {
        label: 'Java 0/1 Knapsack DP',
        data: [dp.totalRevenue, dp.totalCost, analytics.netProfitDp],
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderColor: 'rgb(16, 185, 129)',
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const channelBreakdown = analytics?.channelBreakdown || [];
  const channelDoughnutData = {
    labels: channelBreakdown.map((c) => c.channel),
    datasets: [
      {
        label: 'Optimal Revenue by Channel',
        data: channelBreakdown.map((c) => c.revenue),
        backgroundColor: CHART_PALETTE,
        borderColor: '#0f172a',
        borderWidth: 2,
      },
    ],
  };

  const campaignBarData = {
    labels: (evaluatedCampaigns || []).map((c) =>
      c.name.length > 20 ? `${c.name.slice(0, 18)}…` : c.name
    ),
    datasets: [
      {
        label: 'Campaign Cost ($)',
        data: (evaluatedCampaigns || []).map((c) => c.cost),
        backgroundColor: 'rgba(100, 116, 139, 0.65)',
        borderRadius: 5,
      },
      {
        label: 'Expected Revenue ($)',
        data: (evaluatedCampaigns || []).map((c) => c.expectedRevenue),
        backgroundColor: (evaluatedCampaigns || []).map((c) =>
          dpSelectedIds.has(c.id) ? 'rgba(16, 185, 129, 0.85)' : 'rgba(99, 102, 241, 0.55)'
        ),
        borderRadius: 5,
      },
    ],
  };

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#cbd5e1', font: { size: 12 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
      },
      y: {
        ticks: {
          color: '#94a3b8',
          callback: (val) => `$${Number(val).toLocaleString()}`,
        },
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
      },
    },
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">
              Greedy vs Dynamic Programming Financial Breakdown
            </h3>
          </div>
          <div className="h-72">
            <Bar data={comparisonBarData} options={commonOptions} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
          <div className="mb-4 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-indigo-400" />
            <h3 className="text-base font-semibold text-white">
              Optimal Revenue by Channel
            </h3>
          </div>
          <div className="h-72">
            {channelBreakdown.length > 0 ? (
              <Doughnut
                data={channelDoughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: '#cbd5e1', boxWidth: 12 },
                    },
                    tooltip: {
                      callbacks: {
                        label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.raw)}`,
                      },
                    },
                  },
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No campaigns selected in current budget.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Candidate Campaigns Revenue vs Cost */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-white">
            Campaign Cost vs Expected Revenue (Emerald = Selected by DP)
          </h3>
          <span className="text-xs text-slate-400">
            Total Pool Revenue: {formatCurrency(analytics.totalCandidateRevenue)}
          </span>
        </div>
        <div className="mt-4 h-72">
          <Bar data={campaignBarData} options={commonOptions} />
        </div>
      </div>

      {/* Optimization History from MongoDB / Store */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
        <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
          <History className="h-4 w-4 text-indigo-400" />
          <h3 className="text-base font-semibold text-white">
            Saved Optimization Runs ({history?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/60 uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Ads Pool</th>
                <th className="px-4 py-3 text-right">Greedy Rev</th>
                <th className="px-4 py-3 text-right">DP Optimal Rev</th>
                <th className="px-4 py-3 text-right">DP Lift</th>
                <th className="px-4 py-3 text-right">DP Time</th>
                <th className="px-4 py-3">Engine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono">
              {(history || []).map((run, idx) => (
                <tr key={run._id || idx} className="hover:bg-slate-800/30">
                  <td className="px-4 py-2.5 text-white">{formatCurrency(run.totalBudget)}</td>
                  <td className="px-4 py-2.5 text-slate-300">{run.campaignCount}</td>
                  <td className="px-4 py-2.5 text-right text-amber-300">
                    {formatCurrency(run.greedyRevenue)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-emerald-400">
                    {formatCurrency(run.dpRevenue)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-emerald-300">
                    +{formatCurrency(run.revenueGain)} ({run.gainPercent}%)
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{run.dpTimeMs} ms</td>
                  <td className="px-4 py-2.5 font-sans text-slate-400">{run.engine}</td>
                </tr>
              ))}
              {(!history || history.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center font-sans text-slate-500">
                    Optimization history will appear here after running the optimizer.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
