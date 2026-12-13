import { Cpu, Database, Sparkles, GitCompare, Table2, BarChart3, Gauge, Megaphone } from 'lucide-react';

const TABS = [
  { id: 'overview', label: 'Comparison & Best Plan', icon: GitCompare },
  { id: 'campaigns', label: 'Campaign Manager', icon: Megaphone },
  { id: 'dp-table', label: 'DP Table Visualizer', icon: Table2 },
  { id: 'analytics', label: 'Revenue Analytics', icon: BarChart3 },
  { id: 'benchmark', label: 'Performance Benchmark', icon: Gauge },
];

export default function Navbar({ activeTab, onTabChange, health }) {
  const javaAvailable = health?.javaEngine?.available;
  const mongoActive = health?.database?.mode === 'mongodb';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-500 shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                AdOptima <span className="text-indigo-400">DP</span>
              </h1>
              <p className="text-xs text-slate-400">
                Smart Advertisement Budget Optimizer • 0/1 Knapsack Engine
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                javaAvailable
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
              title={health?.javaEngine?.reason || 'Checking Java DP engine'}
            >
              <Cpu className="h-3.5 w-3.5" />
              {javaAvailable ? 'Java DP Engine Active' : 'DP Engine (Node Fallback)'}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                mongoActive
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
              }`}
              title={
                mongoActive
                  ? `Connected to ${health?.database?.uri}`
                  : `Local JSON fallback (${health?.database?.error || 'MongoDB offline'})`
              }
            >
              <Database className="h-3.5 w-3.5" />
              {mongoActive ? 'MongoDB Connected' : 'Local Store (Mongo Ready)'}
            </span>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto pb-2 scrollbar-thin">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
