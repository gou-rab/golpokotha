import { useEffect, useMemo, useState } from 'react';
import { STR, useLang } from '../i18n.js';
import { CONFIG } from '../config.js';
import Icon from '../components/Icon.jsx';
import { LiveStory, LiveCharacter } from '../components/LiveCanvas.jsx';
import { templateScript } from '../data/templates.js';
import { CHARACTER_KEYS, CHARACTER_TYPES } from '../engine/characters.js';

export function Logo({ small }) {
  return (
    <a href="#/" className={'logo ' + (small ? 'small' : '')} aria-label="GolpoKotha home">
      <span className="logo-mark">গ</span>
      <span className="logo-word">Golpo<span>Kotha</span></span>
    </a>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
      <button className={lang === 'bn' ? 'on' : ''} onClick={() => setLang('bn')}>বাংলা</button>
    </div>
  );
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  });
}

const FEAT_ICONS = ['wand', 'users', 'camera', 'mic', 'music', 'type', 'phone', 'shield'];
const WHO_ICONS = ['film', 'child', 'book'];
const STEP_ICONS = ['book', 'sparkles', 'mic', 'download'];

export default function Landing() {
  const { lang, openPlans, plan } = useLang();
  const s = STR[lang];
  const [faq, setFaq] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const heroScript = useMemo(() => templateScript('crow', lang), [lang]);
  useReveal();
  useEffect(() => { const f = () => setScrolled(scrollY > 20); addEventListener('scroll', f); return () => removeEventListener('scroll', f); }, []);
  const go = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="landing">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="stars" aria-hidden="true" />
      <header className={'nav ' + (scrolled ? 'scrolled' : '')}>
        <Logo />
        <nav className="nav-links">
          {['features', 'how', 'cast', 'pricing', 'faq'].map(k => <button key={k} onClick={() => go(k)}>{s.nav[k]}</button>)}
        </nav>
        <div className="nav-right"><LangToggle /><a className="btn primary sm" href="#/studio">{s.nav.open}</a></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><Icon name="sparkles" size={15} /> {s.hero.badge}</span>
          <h1><span className="h1a">{s.hero.h1a}</span><br /><span className="shine">{s.hero.h1b}</span></h1>
          <p className="lead">{s.hero.sub}</p>
          <div className="cta-row">
            <a className="btn primary lg glow" href="#/studio"><Icon name="wand" /> {s.hero.cta}</a>
            <button className="btn ghost lg" onClick={() => go('how')}><Icon name="play" fill /> {s.hero.cta2}</button>
          </div>
          <div className="stats">
            {[[lang === 'bn' ? '১৮' : '18', s.hero.s1], [lang === 'bn' ? '১০' : '10', s.hero.s2], [lang === 'bn' ? '২' : '2', s.hero.s3], [lang === 'bn' ? '২ মিনিট' : '2 min', s.hero.s4]].map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}
          </div>
        </div>
        <div className="hero-stage">
          <div className="tv">
            <div className="tv-top"><span /><span /><span /><em>golpokotha · {lang === 'bn' ? 'লাইভ প্রিভিউ' : 'live preview'}</em></div>
            <LiveStory script={heroScript} lang={lang} className="tv-canvas" />
          </div>
          <div className="sticker st1"><LiveCharacter type="lion" size={120} /></div>
          <div className="sticker st2"><LiveCharacter type="girl" size={130} action="jump" /></div>
          <div className="sticker st3"><LiveCharacter type="monkey" size={110} /></div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true"><div>{[...s.marquee, ...s.marquee].map((m, i) => <span key={i}>{m}<i>✦</i></span>)}</div></div>

      <section id="how" className="section">
        <div className="sec-head reveal"><h2>{s.how.title}</h2><p>{s.how.sub}</p></div>
        <div className="steps-grid">
          {s.how.steps.map(([h, p], i) => (
            <div key={h} className="step-card reveal" style={{ transitionDelay: i * 90 + 'ms' }}>
              <span className="step-n">{i + 1}</span><span className="step-ic"><Icon name={STEP_ICONS[i]} size={26} /></span>
              <h3>{h}</h3><p>{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="section">
        <div className="sec-head reveal"><h2>{s.feat.title}</h2><p>{s.feat.sub}</p></div>
        <div className="feat-grid">
          {s.feat.list.map(([h, p], i) => (
            <div key={h} className="feat reveal tilt" style={{ transitionDelay: (i % 4) * 70 + 'ms' }} onMouseMove={tilt} onMouseLeave={untilt}>
              <span className={'feat-ic c' + (i % 4)}><Icon name={FEAT_ICONS[i]} size={24} /></span><h3>{h}</h3><p>{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="cast" className="section cast-sec">
        <div className="sec-head reveal"><h2>{s.castT.title}</h2><p>{s.castT.sub}</p></div>
        <div className="cast-grid reveal">
          {CHARACTER_KEYS.map((k, i) => <CastCard key={k} type={k} label={CHARACTER_TYPES[k].label[lang]} i={i} />)}
        </div>
      </section>

      <section className="section">
        <div className="sec-head reveal"><h2>{s.who.title}</h2></div>
        <div className="who-grid">
          {s.who.list.map(([h, p], i) => (
            <div key={h} className={'who reveal w' + i} style={{ transitionDelay: i * 90 + 'ms' }}>
              <Icon name={WHO_ICONS[i]} size={30} /><h3>{h}</h3><p>{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="section">
        <div className="sec-head reveal"><h2>{s.price.title}</h2><p>{s.price.sub}</p></div>
        <div className="price-grid">
          <PriceCard name={s.price.free} price="₹0" per="" feats={s.price.fFree} cta={s.price.choose} href="#/studio" current={!plan.isPro ? s.price.current : null} />
          <PriceCard name={s.price.monthly} price={'₹' + CONFIG.prices.monthly} per={s.price.per} feats={s.price.fPro} cta={s.price.buy} onClick={openPlans} />
          <PriceCard name={s.price.lifetime} price={'₹' + CONFIG.prices.lifetime} per={s.price.once} feats={s.price.fLife} cta={s.price.buy} onClick={openPlans} hot={s.price.best} />
        </div>
      </section>

      <section id="faq" className="section faq-sec">
        <div className="sec-head reveal"><h2>{s.faq.title}</h2></div>
        <div className="faq">
          {s.faq.list.map(([q, a], i) => (
            <div key={q} className={'faq-item reveal ' + (faq === i ? 'open' : '')}>
              <button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i}>{q}<Icon name="chevron" /></button>
              <div className="faq-a"><p>{a}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="final reveal">
        <div className="final-chars" aria-hidden="true">
          <LiveCharacter type="crow" size={110} action="jump" /><LiveCharacter type="grandma" size={150} /><LiveCharacter type="rabbit" size={120} action="jump" />
        </div>
        <h2>{s.final.title}</h2>
        <a className="btn primary lg glow" href="#/studio"><Icon name="wand" /> {s.final.cta}</a>
      </section>

      <footer className="footer"><Logo small /><p>{s.footer}</p><p className="muted small">© {new Date().getFullYear()} GolpoKotha</p></footer>
    </div>
  );
}

function tilt(e) {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  e.currentTarget.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
  e.currentTarget.style.setProperty('--mx', (x + 0.5) * 100 + '%'); e.currentTarget.style.setProperty('--my', (y + 0.5) * 100 + '%');
}
function untilt(e) { e.currentTarget.style.transform = ''; }

function CastCard({ type, label, i }) {
  const [hover, setHover] = useState(false);
  return (
    <div className="cast-card" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ '--d': (i % 6) * 0.3 + 's' }}>
      <LiveCharacter type={type} size={120} action={hover ? 'jump' : i % 3 === 0 ? 'wave' : 'idle'} talking={hover} />
      <span>{label}</span>
    </div>
  );
}

function PriceCard({ name, price, per, feats, cta, href, onClick, hot, current }) {
  return (
    <div className={'price reveal ' + (hot ? 'hot' : '')}>
      {hot && <span className="ribbon">{hot}</span>}
      <h3>{name}</h3>
      <div className="amt"><b>{price}</b><span>{per}</span></div>
      <ul>{feats.map(f => <li key={f}><Icon name="check" size={16} /> {f}</li>)}</ul>
      {href ? <a className="btn ghost full" href={href}>{current || cta}</a> : <button className={'btn full ' + (hot ? 'primary glow' : 'ghost')} onClick={onClick}>{cta}</button>}
    </div>
  );
}
