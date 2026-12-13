import { useState } from 'react';
import { Plus, Trash2, RotateCcw, CheckCircle2, Circle, Pencil, X, Check } from 'lucide-react';
import { CHANNEL_COLORS, formatCurrency, formatNumber } from '../utils/formatters';

const CHANNELS = ['Search', 'Social', 'Video', 'Display', 'Influencer', 'Email', 'Podcast', 'Native'];

export default function CampaignManager({
  campaigns,
  onAdd,
  onUpdate,
  onDelete,
  onReset,
  selectedDpIds,
  compact = false,
}) {
  const [form, setForm] = useState({
    name: '',
    channel: 'Search',
    cost: '2000',
    expectedRevenue: '6200',
    impressions: '100000',
    clicks: '3200',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const dpSet = new Set(selectedDpIds || []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Please enter an advertisement name.');
      return;
    }
    const cost = Number(form.cost);
    const expectedRevenue = Number(form.expectedRevenue);
    if (!cost || cost <= 0) {
      setError('Cost must be greater than 0.');
      return;
    }
    if (expectedRevenue < 0) {
      setError('Expected revenue cannot be negative.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdd({
        name: form.name.trim(),
        channel: form.channel,
        cost,
        expectedRevenue,
        impressions: Number(form.impressions) || 50000,
        clicks: Number(form.clicks) || 1500,
        active: true,
      });
      setForm((prev) => ({ ...prev, name: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(c) {
    setEditingId(c.id);
    setEditDraft({
      name: c.name,
      channel: c.channel,
      cost: String(c.cost),
      expectedRevenue: String(c.expectedRevenue),
    });
  }

  async function saveEdit(id) {
    await onUpdate(id, {
      name: editDraft.name,
      channel: editDraft.channel,
      cost: Number(editDraft.cost),
      expectedRevenue: Number(editDraft.expectedRevenue),
    });
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      {/* Add New Advertisement Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Step 1 • Add Advertisement Campaigns
            </span>
            <h3 className="text-base font-semibold text-white">
              Create Advertisement Slot
            </h3>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample Ads
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Campaign Name</label>
            <input
              type="text"
              placeholder="e.g. Meta Carousel Spring"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Channel</label>
            <select
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Cost ($)</label>
            <input
              type="number"
              min="1"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Expected Revenue ($)</label>
            <input
              type="number"
              min="0"
              value={form.expectedRevenue}
              onChange={(e) => setForm({ ...form, expectedRevenue: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Ad
            </button>
          </div>
        </form>

        {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      </div>

      {/* Saved Campaigns Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Saved Advertisement Inventory ({campaigns.length})
            </h3>
            <p className="text-xs text-slate-400">
              Toggle ads on/off to include them in the Knapsack optimization pool.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Include</th>
                <th className="px-4 py-3">Advertisement</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Expected Rev</th>
                <th className="px-4 py-3 text-right">ROI Ratio</th>
                {!compact && <th className="px-4 py-3 text-right">Est. Reach</th>}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {campaigns.map((c) => {
                const isOptimal = dpSet.has(c.id);
                const isEditing = editingId === c.id;
                const roi = c.cost > 0 ? (c.expectedRevenue / c.cost).toFixed(2) : '0.00';

                return (
                  <tr
                    key={c.id}
                    className={`transition-colors ${
                      !c.active
                        ? 'opacity-45'
                        : isOptimal
                        ? 'bg-emerald-500/[0.06]'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onUpdate(c.id, { active: !c.active })}
                        className="text-slate-300 hover:text-indigo-400"
                        title={c.active ? 'Included in optimization' : 'Excluded'}
                      >
                        {c.active ? (
                          <CheckCircle2 className="h-5 w-5 text-indigo-400" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-600" />
                        )}
                      </button>
                    </td>

                    <td className="px-4 py-3 font-medium text-white">
                      {isEditing ? (
                        <input
                          value={editDraft.name}
                          onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-white"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{c.name}</span>
                          {isOptimal && (
                            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                              DP Pick
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      {isEditing ? (
                        <select
                          value={editDraft.channel}
                          onChange={(e) => setEditDraft({ ...editDraft, channel: e.target.value })}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                        >
                          {CHANNELS.map((ch) => (
                            <option key={ch} value={ch}>
                              {ch}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            CHANNEL_COLORS[c.channel] || 'border-slate-700 bg-slate-800 text-slate-300'
                          }`}
                        >
                          {c.channel}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-slate-200">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editDraft.cost}
                          onChange={(e) => setEditDraft({ ...editDraft, cost: e.target.value })}
                          className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-right text-sm text-white"
                        />
                      ) : (
                        formatCurrency(c.cost)
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-300">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editDraft.expectedRevenue}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, expectedRevenue: e.target.value })
                          }
                          className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-right text-sm text-white"
                        />
                      ) : (
                        formatCurrency(c.expectedRevenue)
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-xs">
                      <span className="rounded-md bg-slate-800 px-2 py-1 text-indigo-300">
                        {roi}x
                      </span>
                    </td>

                    {!compact && (
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-400">
                        {formatNumber(c.impressions || 0)} imp
                      </td>
                    )}

                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => saveEdit(c.id)}
                            className="rounded-lg bg-emerald-600/20 p-1.5 text-emerald-300 hover:bg-emerald-600/30"
                            title="Save"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white"
                            title="Cancel"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => startEdit(c)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            title="Edit campaign"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onDelete(c.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                            title="Delete campaign"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {campaigns.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No advertisement campaigns found. Add one above or click "Reset Sample Ads".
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
