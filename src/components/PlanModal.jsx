import { useState } from 'react';
import { useLang } from '../i18n.js';
import { CONFIG } from '../config.js';
import Icon from './Icon.jsx';

const TXT = {
  en: { title: 'Unlock GolpoKotha Pro', sub: 'Pay with any UPI app, then enter your activation code.', monthly: 'Pro Monthly', lifetime: 'Lifetime', per: '/month', once: 'one-time',
    step1: '1. Pay', step2: '2. Send the payment screenshot on WhatsApp', step3: '3. Enter your activation code', pay: 'Pay', upiApp: 'Open UPI app', or: 'or pay to UPI ID', wa: 'Send on WhatsApp',
    code: 'Activation code', activate: 'Activate', active: 'Pro is active. Enjoy!', plan: 'Your plan', free: 'Free', copy: 'Copy' },
  bn: { title: 'গল্পকথা প্রো চালু করুন', sub: 'যেকোনো UPI অ্যাপে পেমেন্ট করে অ্যাক্টিভেশন কোড দিন।', monthly: 'প্রো মাসিক', lifetime: 'লাইফটাইম', per: '/মাস', once: 'একবারই',
    step1: '১. পেমেন্ট করুন', step2: '২. পেমেন্টের স্ক্রিনশট হোয়াটসঅ্যাপে পাঠান', step3: '৩. অ্যাক্টিভেশন কোড দিন', pay: 'পেমেন্ট', upiApp: 'UPI অ্যাপ খুলুন', or: 'অথবা এই UPI আইডিতে পাঠান', wa: 'হোয়াটসঅ্যাপে পাঠান',
    code: 'অ্যাক্টিভেশন কোড', activate: 'চালু করুন', active: 'প্রো চালু হয়েছে। উপভোগ করুন!', plan: 'আপনার প্ল্যান', free: 'ফ্রি', copy: 'কপি' },
};

export default function PlanModal({ onClose }) {
  const { lang, plan } = useLang();
  const t = TXT[lang];
  const [sel, setSel] = useState('lifetime');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const amount = CONFIG.prices[sel];
  const note = `GolpoKotha ${sel === 'monthly' ? 'Monthly' : 'Lifetime'}`;
  const upi = `upi://pay?pa=${encodeURIComponent(CONFIG.upiId)}&pn=${encodeURIComponent(CONFIG.upiName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
  const link = CONFIG.paymentLinks[sel];
  const wa = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`Hi! I paid ₹${amount} for ${note}. Here is my screenshot:`)}`;

  async function activate() {
    setBusy(true); setMsg(null);
    try { await plan.activate(code); setMsg({ ok: true, text: t.active }); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal plan-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t.title}>
        <button className="icon-btn modal-x" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        <div className="plan-head"><span className="crown"><Icon name="crown" size={22} /></span><div><h3>{t.title}</h3><p className="muted">{t.sub}</p></div></div>
        {plan.isPro && <div className="note ok"><Icon name="check" size={16} /> {t.plan}: {plan.plan === 'lifetime' ? t.lifetime : t.monthly}</div>}
        <div className="plan-pick">
          {['monthly', 'lifetime'].map(k => (
            <button key={k} className={'pick ' + (sel === k ? 'on' : '')} onClick={() => setSel(k)}>
              <span>{t[k]}</span><b>₹{CONFIG.prices[k]}</b><small>{k === 'monthly' ? t.per : t.once}</small>
            </button>
          ))}
        </div>
        <div className="steps">
          <div className="step"><h4>{t.step1}</h4>
            {link ? <a className="btn primary" href={link} target="_blank" rel="noreferrer">{t.pay} ₹{amount} <Icon name="arrow" size={16} /></a>
              : <>
                  <a className="btn primary" href={upi}><Icon name="upi" size={16} /> {t.upiApp} · ₹{amount}</a>
                  <p className="muted small">{t.or}: <b className="mono">{CONFIG.upiId}</b>
                    <button className="link" onClick={() => navigator.clipboard?.writeText(CONFIG.upiId)}>{t.copy}</button></p>
                </>}
          </div>
          <div className="step"><h4>{t.step2}</h4><a className="btn ghost" href={wa} target="_blank" rel="noreferrer">{t.wa}</a></div>
          <div className="step"><h4>{t.step3}</h4>
            <div className="row"><input value={code} onChange={e => setCode(e.target.value)} placeholder="LIFE-XXXX-XXXX" aria-label={t.code} />
              <button className="btn primary" onClick={activate} disabled={busy || !code}>{t.activate}</button></div>
            {msg && <p className={'small ' + (msg.ok ? 'ok-t' : 'err-t')}>{msg.text}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
