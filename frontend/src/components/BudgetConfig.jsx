import { DollarSign, Play, SlidersHorizontal, Zap } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const PRESET_BUDGETS = [3000, 5000, 8000, 10000, 15000, 25000];

export default function BudgetConfig({
  totalBudget,
  onBudgetChange,
  onOptimize,
  loading,
  activeCount,
  totalCandidateCost,
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Step 2 • Budget Configuration
          </div>
          <h2 className="text-lg font-semibold text-white">
            Set Total Advertising Budget
          </h2>
          <p className="text-sm text-slate-400">
            Active pool: <span className="font-medium text-slate-200">{activeCount} ads</span>{' '}
            (combined cost {formatCurrency(totalCandidateCost)}). Knapsack capacity{' '}
            <span className="font-mono text-indigo-300">W = {formatCurrency(totalBudget)}</span>.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="number"
              min="100"
              step="100"
              value={totalBudget}
              onChange={(e) => onBudgetChange(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-4 font-mono text-base font-semibold text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-44"
              aria-label="Total Advertising Budget"
            />
          </div>

          <button
            onClick={onOptimize}
            disabled={loading || activeCount === 0 || totalBudget <= 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-emerald-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Optimizing...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run Greedy + Java DP
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 sm:max-w-md">
          <input
            type="range"
            min="1000"
            max="30000"
            step="500"
            value={Math.min(30000, Math.max(1000, totalBudget || 1000))}
            onChange={(e) => onBudgetChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-indigo-500"
          />
          <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-500">
            <span>$1,000</span>
            <span>$15,000</span>
            <span>$30,000</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs text-slate-400">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            Presets:
          </span>
          {PRESET_BUDGETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onBudgetChange(preset)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                Number(totalBudget) === preset
                  ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {formatCurrency(preset)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
