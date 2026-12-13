const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getCampaigns: () => request('/campaigns'),
  createCampaign: (payload) =>
    request('/campaigns', { method: 'POST', body: JSON.stringify(payload) }),
  updateCampaign: (id, payload) =>
    request(`/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCampaign: (id) => request(`/campaigns/${id}`, { method: 'DELETE' }),
  resetCampaigns: () => request('/campaigns/reset', { method: 'POST' }),
  optimizeBudget: (payload) =>
    request('/optimize', { method: 'POST', body: JSON.stringify(payload) }),
  getOptimizationHistory: () => request('/optimize/history'),
  runBenchmark: (budget) =>
    request('/optimize/benchmark', {
      method: 'POST',
      body: JSON.stringify({ budget }),
    }),
};
