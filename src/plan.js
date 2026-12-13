import { useEffect, useState } from 'react';

// Client-side plan state. The token is signed by the server (/api/activate) and re-checked on load.
export function usePlan() {
  const [plan, setPlan] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gk-plan')) || { plan: 'free' }; } catch { return { plan: 'free' }; }
  });
  useEffect(() => {
    if (!plan.token) return;
    fetch('/api/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: plan.token }) })
      .then(r => r.json()).then(d => { if (!d.valid) save({ plan: 'free' }); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function save(p) { setPlan(p); localStorage.setItem('gk-plan', JSON.stringify(p)); }
  async function activate(code) {
    const r = await fetch('/api/activate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Could not activate');
    save({ plan: d.plan, exp: d.exp, token: d.token }); return d.plan;
  }
  const isPro = plan.plan !== 'free' && (!plan.exp || plan.exp > Date.now());
  return { ...plan, isPro, activate, reset: () => save({ plan: 'free' }) };
}
