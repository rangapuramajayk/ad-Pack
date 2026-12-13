export function formatCurrency(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCurrencyPrecise(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value) || 0);
}

export const CHANNEL_COLORS = {
  Search: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Social: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  Video: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Display: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Influencer: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Email: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Podcast: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  Native: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
};
