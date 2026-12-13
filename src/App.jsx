import { useEffect, useState } from 'react';
import { LangCtx } from './i18n.js';
import Landing from './pages/Landing.jsx';
import Studio from './pages/Studio.jsx';
import PlanModal from './components/PlanModal.jsx';
import { usePlan } from './plan.js';

const route = () => (location.hash.startsWith('#/studio') ? 'studio' : 'home');

export default function App() {
  const [page, setPage] = useState(route());
  const [lang, setLangState] = useState(() => localStorage.getItem('gk-lang') || 'en');
  const [planOpen, setPlanOpen] = useState(false);
  const plan = usePlan();
  useEffect(() => { const f = () => { setPage(route()); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.documentElement.lang = lang === 'bn' ? 'bn' : 'en'; document.body.dataset.lang = lang; }, [lang]);
  const setLang = l => { setLangState(l); localStorage.setItem('gk-lang', l); };
  const ctx = { lang, setLang, plan, openPlans: () => setPlanOpen(true) };
  return (
    <LangCtx.Provider value={ctx}>
      {page === 'studio' ? <Studio /> : <Landing />}
      {planOpen && <PlanModal onClose={() => setPlanOpen(false)} />}
    </LangCtx.Provider>
  );
}
