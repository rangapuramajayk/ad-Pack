import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api/client';
import Navbar from './components/Navbar';
import BudgetConfig from './components/BudgetConfig';
import CampaignManager from './components/CampaignManager';
import ComparisonDashboard from './components/ComparisonDashboard';
import DpTableVisualizer from './components/DpTableVisualizer';
import RevenueAnalytics from './components/RevenueAnalytics';
import PerformanceBenchmark from './components/PerformanceBenchmark';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [health, setHealth] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [totalBudget, setTotalBudget] = useState(5000);
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [benchmark, setBenchmark] = useState(null);
  const [loadingOpt, setLoadingOpt] = useState(false);
  const [loadingBench, setLoadingBench] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.active !== false),
    [campaigns]
  );

  const totalCandidateCost = useMemo(
    () => activeCampaigns.reduce((sum, c) => sum + Number(c.cost || 0), 0),
    [activeCampaigns]
  );

  const selectedDpIds = useMemo(
    () => (optimizationResult?.dp?.selectedCampaigns || []).map((c) => c.id),
    [optimizationResult]
  );

  const runOptimize = useCallback(
    async (budgetVal = totalBudget, persist = true) => {
      if (!budgetVal || budgetVal <= 0) return;
      setLoadingOpt(true);
      setErrorMsg('');
      try {
        const res = await api.optimizeBudget({ totalBudget: budgetVal, persist });
        setOptimizationResult(res);
        const hist = await api.getOptimizationHistory();
        setHistory(hist.runs || []);
      } catch (err) {
        setErrorMsg(err.message);
      } finally {
        setLoadingOpt(false);
      }
    },
    [totalBudget]
  );

  useEffect(() => {
    async function init() {
      try {
        const [healthRes, campRes] = await Promise.all([
          api.getHealth(),
          api.getCampaigns(),
        ]);
        setHealth(healthRes);
        setCampaigns(campRes.campaigns || []);
        // Run initial optimization automatically so dashboard immediately shows live comparison
        const res = await api.optimizeBudget({ totalBudget: 5000, persist: true });
        setOptimizationResult(res);
        const hist = await api.getOptimizationHistory();
        setHistory(hist.runs || []);
      } catch (err) {
        setErrorMsg(err.message || 'Unable to connect to backend API.');
      }
    }
    init();
  }, []);

  async function handleAddCampaign(payload) {
    const res = await api.createCampaign(payload);
    setCampaigns((prev) => [...prev, res.campaign]);
  }

  async function handleUpdateCampaign(id, updates) {
    const res = await api.updateCampaign(id, updates);
    setCampaigns((prev) => prev.map((c) => (c.id === id ? res.campaign : c)));
  }

  async function handleDeleteCampaign(id) {
    await api.deleteCampaign(id);
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleResetCampaigns() {
    const res = await api.resetCampaigns();
    setCampaigns(res.campaigns || []);
  }

  async function handleRunBenchmark() {
    setLoadingBench(true);
    try {
      const res = await api.runBenchmark(totalBudget);
      setBenchmark(res);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingBench(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} health={health} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Always-accessible Budget Configuration bar */}
        <BudgetConfig
          totalBudget={totalBudget}
          onBudgetChange={setTotalBudget}
          onOptimize={() => runOptimize(totalBudget, true)}
          loading={loadingOpt}
          activeCount={activeCampaigns.length}
          totalCandidateCost={totalCandidateCost}
        />

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <ComparisonDashboard
              result={optimizationResult}
              onGoToTab={setActiveTab}
            />
            <CampaignManager
              campaigns={campaigns}
              onAdd={handleAddCampaign}
              onUpdate={handleUpdateCampaign}
              onDelete={handleDeleteCampaign}
              onReset={handleResetCampaigns}
              selectedDpIds={selectedDpIds}
              compact
            />
          </div>
        )}

        {activeTab === 'campaigns' && (
          <CampaignManager
            campaigns={campaigns}
            onAdd={handleAddCampaign}
            onUpdate={handleUpdateCampaign}
            onDelete={handleDeleteCampaign}
            onReset={handleResetCampaigns}
            selectedDpIds={selectedDpIds}
          />
        )}

        {activeTab === 'dp-table' && <DpTableVisualizer result={optimizationResult} />}

        {activeTab === 'analytics' && (
          <RevenueAnalytics result={optimizationResult} history={history} />
        )}

        {activeTab === 'benchmark' && (
          <PerformanceBenchmark
            benchmark={benchmark}
            onRunBenchmark={handleRunBenchmark}
            loading={loadingBench}
            budget={totalBudget}
          />
        )}
      </main>
    </div>
  );
}
