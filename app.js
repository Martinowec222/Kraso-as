/* Krasočas – drobná interaktivita (obsah stránek je statické HTML) */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const fd = d => new Date(d + 'T12:00:00').toLocaleDateString('cs-CZ');
  const MN = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];
  const MG = ['LEDNA', 'ÚNORA', 'BŘEZNA', 'DUBNA', 'KVĚTNA', 'ČERVNA', 'ČERVENCE', 'SRPNA', 'ZÁŘÍ', 'ŘÍJNA', 'LISTOPADU', 'PROSINCE'];
  const json = id => { try { return JSON.parse($(id).textContent); } catch (e) { return null; } };
  /* nastavení z build/data/site.json (číslo účtu, Formspree, e-mail) – placeholdery sem build vůbec nepustí */
  const CFG = Object.assign({ acc: '', form: '', email: '', payDays: 3 }, json('#cfg') || {});
  /* maximální počet osob je u každého workshopu jiný (pole „m“ v #ev); jen informativní, počítadlo obsazenosti by vyžadovalo databázi */
  const capTxt = e => { const m = e && +e.m; if (!m) return ''; return m + (m === 1 ? ' osoba' : m < 5 ? ' osoby' : ' osob'); };
  const EV = json('#ev') || [];
  const events = () => EV.filter(e => e.d >= today()).sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t));
  const keyOf = e => `${e.d}|${e.w}|${e.t || ''}`;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

  /* aktuální „nejbližší termín“ na kartách a skrytí starých termínů */
  $$('.dt[data-dates]').forEach(el => {
    const x = el.dataset.dates.split(',').filter(Boolean).map(s => s.split(' ')).filter(a => a[0] >= today()).sort()[0];
    el.textContent = '📅 ' + (x ? fd(x[0]) + (x[1] ? ' · ' + x[1] : '') : 'termín připravujeme');
  });
  /* obsazené termíny: ručně v souboru obsazeno.json (např. {"obsazeno":["2026-11-02|kyanotypie"]}), web si ho načte při otevření stránky */
  const FULLMAIL = 'krasocas@seznam.cz';
  let FULL = new Set();
  const isFull = e => !!e && (FULL.has(e.d + '|' + e.s) || e.f === 1);
  const fullMail = e => `mailto:${FULLMAIL}?subject=${encodeURIComponent('Obsazený termín: ' + e.n + ' ' + fd(e.d))}`;
  const act = e => isFull(e) ? `<span class="full"><b>Obsazeno</b> <a href="${esc(fullMail(e))}">Napsat e-mail</a></span>` : `<button class="btn" type="button" data-res="${esc(keyOf(e))}">Rezervovat</button>`;
  /* karty workshopů (nejbližší volný termín, datum v odznaku, tlačítko) a řádky termínů na stránce workshopu */
  function hydrate() {
    $$('.wc[data-w]').forEach(c => {
      const l = events().filter(x => String(x.w) === c.dataset.w), e = l.find(x => !isFull(x)) || l[0], b = c.querySelector('.wc-date'), a = c.querySelector('.act');
      if (!e) { if (b) b.hidden = true; if (a) a.innerHTML = '<span class="wc-soon">Termín připravujeme</span>'; return; }
      if (b) { const d = new Date(e.d + 'T12:00:00'); b.hidden = false; b.innerHTML = `<b>${d.getDate()}.</b><span>${MG[d.getMonth()]}</span>`; b.setAttribute('aria-label', fd(e.d)); }
      c.classList.toggle('is-full', isFull(e));
      if (a) a.innerHTML = act(e);
    });
    $$('#terms .row .act[data-k]').forEach(a => { const e = events().find(x => keyOf(x) === a.dataset.k); if (e) a.innerHTML = act(e); });
  }
  hydrate();
  fetch('obsazeno.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { const l = j && (Array.isArray(j) ? j : j.obsazeno); if (Array.isArray(l) && l.length) { FULL = new Set(l.map(String)); hydrate(); } }).catch(() => {});
  /* fotky z oslav (individuální workshopy): zkusí i jiné přípony (.jpeg, .JPG, .png, .webp), úplně chybějící fotky se tiše skryjí */
  $$('.osl img').forEach(i => {
    const base = i.getAttribute('src').replace(/\.[A-Za-z0-9]+$/, ''), exts = ['webp', 'jpg', 'jpeg', 'JPG', 'JPEG', 'png', 'PNG']; let k = 0;
    const hide = () => { const p = i.closest('.ph'); if (p) p.remove(); const g = $('.osl'); if (g && !g.children.length) g.remove(); };
    const next = () => { if (i.dataset.last === i.src) return; i.dataset.last = i.src; k++; if (k < exts.length) i.src = base + '.' + exts[k]; else hide(); };
    i.addEventListener('error', next); if (i.complete && !i.naturalWidth) next();
  });
  const terms = $('#terms');
  if (terms) {
    $$('#terms .row').forEach(r => { if (r.dataset.d < today()) r.remove(); });
    if (!$('#terms .row') && !$('#terms p')) terms.innerHTML = '<p>Termíny budou brzy zveřejněny.</p>';
  }

  /* menu na mobilu */
  const burger = $('.burger');
  const setMenu = open => { if (!burger) return; burger.parentNode.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); };

  /* kalendář */
  let cm = new Date(); cm.setDate(1);
  { const n = events()[0]; if (n) { cm = new Date(n.d + 'T12:00:00'); cm.setDate(1); } }
  function calendar() {
    const y = cm.getFullYear(), m = cm.getMonth(), ev = events(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    let c = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map(d => `<b aria-hidden="true">${d}</b>`).join('') + '<span aria-hidden="true"></span>'.repeat(first);
    for (let i = 1; i <= days; i++) {
      const ds = y + '-' + pad(m + 1) + '-' + pad(i), e = ev.filter(x => x.d == ds);
      c += e.length ? `<span class="ev" role="button" tabindex="0" aria-label="${i}. ${MN[m].toLowerCase()} – ${esc(e.map(x => x.n).join(', '))}" title="${esc(e.map(x => x.n).join(', '))}" data-day="${ds}">${i}</span>` : `<span aria-hidden="true">${i}</span>`;
    }
    const cnt = ev.filter(x => x.d.startsWith(y + '-' + pad(m + 1))).length;
    return `<div class="cal"><div class="ch"><button class="btn s" type="button" data-mv="-1" aria-label="Předchozí měsíc">‹</button><span aria-live="polite">${MN[m]} ${y}<span class="sr"> – ${cnt ? 'termínů: ' + cnt : 'žádné termíny'}</span></span><button class="btn s" type="button" data-mv="1" aria-label="Další měsíc">›</button></div><div class="cg">${c}</div><p class="note">Vyberte zvýrazněný den – zobrazí se dílna a rezervace.</p></div>`;
  }
  const drawCal = () => { const w = $('#calw'); if (w) w.innerHTML = calendar(); };
  drawCal();

  /* ---------- modální okno (focus, Tab uvnitř, návrat focusu) ---------- */
  let back = null;
  const FOC = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),textarea,select,[tabindex]:not([tabindex="-1"])';
  const open = (html, focusSel) => {
    const m = $('#modal');
    if (!m.innerHTML) back = document.activeElement;
    m.innerHTML = html;
    document.body.classList.add('mopen');
    const f = (focusSel && m.querySelector(focusSel)) || m.querySelector('.mb ' + FOC) || m.querySelector('.mb');
    if (f) f.focus();
  };
  const close = () => {
    $('#modal').innerHTML = '';
    document.body.classList.remove('mopen');
    if (back && document.contains(back)) back.focus();
    back = null;
  };

  /* ---------- QR platba ---------- */
  const czIban = acc => {
    const m = String(acc).replace(/\s/g, '').match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/); if (!m) return '';
    const b = m[3] + (m[1] || '').padStart(6, '0') + m[2].padStart(10, '0');
    return 'CZ' + String(98n - BigInt(b + '123500') % 97n).padStart(2, '0') + b;
  };
  const IBAN = CFG.acc ? czIban(CFG.acc) : '';
  const ascii = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .,\-\/]/g, '');
  const qrSvg = txt => {
    if (typeof qrcode === 'undefined') return '';
    const q = qrcode(0, 'M'); q.addData(txt); q.make();
    const n = q.getModuleCount(), z = 4; let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + z} ${r + z}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * z} ${n + 2 * z}" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
  };
  /* QR pro dobrovolný příspěvek (bez částky) */
  const donate = () => { const el = $('[data-donate]'); if (el && IBAN) el.innerHTML = qrSvg(`SPD*1.0*ACC:${IBAN}*CC:CZK*MSG:PRISPEVEK PRO SPOLEK*RN:KRASOCAS`); };
  if (document.readyState === 'complete') donate(); else addEventListener('load', donate);

  /* ---------- rezervace ---------- */
  const R = { key: '', drafts: {}, done: {} };
  const findEv = key => events().find(x => keyOf(x) === key);
  const when = e => `${fd(e.d)}${e.t ? ' · ' + e.t : ''}`;
  /* datum narození „24.12.2004“ (příp. 24. 12. 2004, 24/12/2004, 24,12,2004, 2004-12-24 nebo jen číslice 24122004 – iPhone nemá na číselné klávesnici tečku) → „20041224“; neplatné datum → null */
  const parseDob = s => {
    const t = String(s).trim();
    const a = t.match(/^(\d{1,2})\s*[./,-]\s*(\d{1,2})\s*[./,-]\s*(\d{4})$/), b = t.match(/^(\d{4})-(\d{2})-(\d{2})$/), c = t.match(/^(\d{2})(\d{2})(\d{4})$/);
    const [y, mo, d] = a ? [+a[3], +a[2], +a[1]] : b ? [+b[1], +b[2], +b[3]] : c ? [+c[3], +c[2], +c[1]] : [];
    if (!y) return null;
    const dt = new Date(y, mo - 1, d, 12);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || y < 1900 || dt > new Date()) return null;
    return String(y) + pad(mo) + pad(d);
  };
  /* datum narození vždy ve tvaru 24.12.2004 (do e-mailu s rezervací) */
  const fmtDob = s => { const k = parseDob(s); return k ? `${k.slice(6)}.${k.slice(4, 6)}.${k.slice(0, 4)}` : String(s).trim(); };
  /* při psaní samých číslic doplní tečky: 04031977 → 04.03.1977 (vlastní tečky jinde, např. 4.3.1977, nechá být) */
  const autoDots = el => {
    const raw = el.value;
    if (el.selectionStart !== raw.length) return;
    if (![...raw].every((ch, i) => /\d/.test(ch) || (ch === '.' && (i === 2 || i === 5)))) return;
    const g = raw.replace(/\D/g, '').slice(0, 8);
    const out = g.length > 4 ? `${g.slice(0, 2)}.${g.slice(2, 4)}.${g.slice(4)}` : g.length > 2 ? `${g.slice(0, 2)}.${g.slice(2)}` : g;
    if (out !== raw) el.value = out;
  };
  /* variabilní symbol = datum narození RRRRMMDD + „00“ (10 číslic, max. délka VS), např. 24.12.2004 → 2004122400 */
  const newVs = dob => parseDob(dob) + '00';

  /* 1) přehled termínů daného dne (z kalendáře) */
  function pickDay(ds) {
    const l = events().filter(e => e.d == ds);
    open(`<div class="mo" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="mb" tabindex="-1"><h3 id="mt">${fd(ds)}</h3>${l.map(e => `<div class="pe"><b>${esc(e.n)}</b><br>${e.t ? esc(e.t) + ' · ' : ''}<span class="pr">${esc(e.p)} Kč</span> ${e.m ? ' · 👥 max. ' + capTxt(e) : ''}<br><a href="dilna-${esc(e.s)}.html">Podrobnosti o dílně</a><br>${act(e)}</div>`).join('')}<button class="btn s" type="button" data-close>Zavřít</button></div></div>`);
  }

  /* 2) formulář rezervace */
  function resForm(key) {
    const e = findEv(key); if (!e) return close();
    if (isFull(e)) return open(`<div class="mo" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="mb" tabindex="-1"><h3 id="mt">Termín je obsazený</h3><p class="rs"><b>${esc(e.n)}</b><br>${when(e)}</p><p>Tento termín je bohužel plně obsazený. Pokud byste se přesto chtěli přihlásit, napište nám na <a href="${esc(fullMail(e))}">${FULLMAIL}</a> – rádi se podíváme, jestli se místo nenajde, nebo vám nabídneme jiný termín.</p><div class="ra"><a class="btn" href="${esc(fullMail(e))}">Napsat e-mail</a><button class="btn s" type="button" data-close>Zavřít</button></div></div></div>`, '[data-close]');
    R.key = key; const v = R.drafts[key] || {};
    const off = !CFG.form;
    open(`<div class="mo" role="dialog" aria-modal="true" aria-labelledby="mt" data-sticky><div class="mb" tabindex="-1"><h3 id="mt">Rezervace</h3><p class="rs"><b>${esc(e.n)}</b><br>${when(e)} · <span class="pr">${esc(e.p)} Kč</span> ${e.m ? ' · 👥 max. ' + capTxt(e) : ''}</p>
${off ? `<p class="note">Online rezervace zatím nejsou spuštěné. Rezervujte si prosím místo e-mailem na <a href="mailto:${esc(CFG.email)}?subject=${encodeURIComponent('Rezervace: ' + e.n + ' ' + when(e))}">${esc(CFG.email)}</a>.</p><div class="ra"><button class="btn s" type="button" data-close>Zavřít</button></div>` : `<form class="rf" novalidate data-res-form>
<label for="rn">Jméno a příjmení</label><input id="rn" name="n" autocomplete="name" required value="${esc(v.n || '')}">
<label for="rb">Datum narození <span class="opt">(účastníka, např. 24.12.2004 – stačí napsat jen číslice, tečky se doplní samy; použijeme pro platební QR kód)</span></label><input id="rb" name="b" inputmode="numeric" autocomplete="off" placeholder="24.12.2004" maxlength="12" required value="${esc(v.b || '')}">
<label for="re">E-mail</label><input id="re" name="e" type="email" autocomplete="email" inputmode="email" required value="${esc(v.e || '')}">
<label for="rp">Telefon</label><input id="rp" name="p" type="tel" autocomplete="tel" placeholder="+420 123 456 789" required value="${esc(v.p || '')}">
<label for="rd">Adresa bydliště <span class="opt">(ulice a číslo, obec, PSČ)</span></label><input id="rd" name="d" autocomplete="street-address" placeholder="Hluboká 76, 738 01 Frýdek-Místek" maxlength="150" required value="${esc(v.d || '')}">
<label for="rx">Poznámka <span class="opt">(nepovinné – např. jméno a věk dítěte)</span></label><textarea id="rx" name="x" rows="2" maxlength="500">${esc(v.x || '')}</textarea>
<div class="hp" aria-hidden="true"><label for="rg">Nevyplňujte</label><input id="rg" name="_gotcha" tabindex="-1" autocomplete="off"></div>
<label class="chk"><input type="checkbox" id="ra" name="a"${v.a ? ' checked' : ''} required> <span>Souhlasím s <a href="obchodni-podminky.html" target="_blank" rel="noopener">obchodními podmínkami</a> a beru na vědomí <a href="ochrana-osobnich-udaju.html" target="_blank" rel="noopener">zpracování osobních údajů</a>.</span></label>
<p class="rerr" role="alert"></p>
<div class="ra"><button class="btn" type="submit">Odeslat rezervaci</button><button class="btn s" type="button" data-close>Zrušit</button></div></form>`}</div></div>`, off ? null : '#rn');
  }
  const formVals = f => ({ n: f.elements.n.value, b: f.elements.b.value, e: f.elements.e.value, p: f.elements.p.value, d: f.elements.d.value, x: f.elements.x.value, a: f.elements.a.checked, g: f.elements._gotcha.value });
  function checkRes(v) {
    if (v.n.trim().length < 2) return ['rn', 'Zadejte jméno a příjmení.'];
    if (!parseDob(v.b)) return ['rb', 'Zadejte platné datum narození, např. 24.12.2004 (nebo jen číslice 24122004).'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.e.trim())) return ['re', 'Zadejte platný e-mail.'];
    const dg = v.p.replace(/\D/g, '');
    if (!/^[\d+\s()-]+$/.test(v.p.trim()) || dg.length < 9 || dg.length > 15) return ['rp', 'Zadejte platné telefonní číslo.'];
    if (v.d.trim().length < 5 || !/[a-zA-Zá-žÁ-Ž]/.test(v.d)) return ['rd', 'Zadejte adresu bydliště (ulice, obec, PSČ).'];
    if (!v.a) return ['ra', 'Pro odeslání rezervace je potřeba souhlas s obchodními podmínkami.'];
    return null;
  }
  async function send(f, e, v) {
    const btn = f.querySelector('[type=submit]'), err = f.querySelector('.rerr');
    btn.disabled = true; btn.textContent = 'Odesílám…'; err.textContent = '';
    const vs = newVs(v.b);
    try {
      const r = await fetch(CFG.form, {
        method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          _subject: `Rezervace ${vs}: ${e.n} ${when(e)} – ${v.n.trim()}`,
          'variabilní symbol (VS)': vs, workshop: e.n, termín: when(e), cena: e.p + ' Kč',
          jméno: v.n.trim(), 'datum narození': fmtDob(v.b), email: v.e.trim(), telefon: v.p.trim(), 'adresa bydliště': v.d.trim(), poznámka: v.x.trim(),
          'souhlas s OP': 'ano', _gotcha: v.g
        })
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      R.done[R.key] = { vs, v }; delete R.drafts[R.key];
      payWin(R.key);
    } catch (x) {
      btn.disabled = false; btn.textContent = 'Odeslat rezervaci';
      err.innerHTML = `Rezervaci se nepodařilo odeslat. Zkuste to prosím znovu, nebo nám napište na <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>.`;
    }
  }

  /* 3) potvrzení a platba s QR kódem */
  function payWin(key) {
    const e = findEv(key), d = R.done[key]; if (!e || !d) return close();
    const { vs, v } = d;
    const msg = ascii(`${e.n} ${e.d.split('-').reverse().join('.')} ${v.n}`).slice(0, 60);
    const qr = IBAN ? qrSvg(`SPD*1.0*ACC:${IBAN}*AM:${Number(e.p).toFixed(2)}*CC:CZK*X-VS:${vs}*MSG:${msg}*RN:KRASOCAS`) : '';
    open(`<div class="mo" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="mb" tabindex="-1"><h3 id="mt">Děkujeme, rezervace je odeslaná</h3><p class="rs"><b>${esc(e.n)}</b><br>${when(e)}<br>${esc(v.n)}<br>Variabilní symbol: <b>${esc(vs)}</b></p>
${IBAN ? `${qr ? `<div class="qrb" role="img" aria-label="QR kód pro platbu">${qr}</div>` : ''}
<dl class="pd"><dt>Částka</dt><dd>${esc(e.p)} Kč</dd><dt>Číslo účtu</dt><dd>${esc(CFG.acc)}</dd><dt>Variabilní symbol</dt><dd>${esc(vs)}</dd><dt>Zpráva</dt><dd>${esc(msg)}</dd></dl>
<p class="note">Zaplaťte prosím do ${esc(CFG.payDays)} dnů – naskenujte QR kód v bankovní aplikaci, nebo zadejte údaje ručně. Rezervaci vám potvrdíme e-mailem.</p>` : `<p class="note">Rezervaci vám potvrdíme e-mailem a pošleme platební údaje.</p>`}
<div class="ra"><button class="btn" type="button" data-close>Zavřít</button><button class="btn s" type="button" data-again="${esc(key)}">Rezervovat další osobu</button></div></div></div>`, '[data-close]');
  }

  /* ---------- mapa v patičce – načte se až po kliknutí (GDPR) ---------- */
  const loadMap = (el, remember) => {
    if (!el || !el.dataset.map) return;
    const f = document.createElement('iframe');
    f.src = el.dataset.map; f.title = el.dataset.mapTitle || 'Mapa'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
    el.replaceWith(f);
    if (remember) store.set('kc-map', '1');
  };
  if (store.get('kc-map') === '1') loadMap($('.mapc'));

  /* ---------- fotogalerie ---------- */
  let li = 0;
  const lbItems = () => $$('[data-lb]');
  const lb = idx => {
    const items = lbItems(); if (!items.length) return;
    li = (idx + items.length) % items.length;
    const el = items[li], im = el.querySelector('img'), multi = items.length > 1;
    open(`<div class="mo" role="dialog" aria-modal="true" aria-label="Fotografie ${li + 1} z ${items.length}" data-lbox>${multi ? '<button class="lbnav prev" type="button" data-lbgo="-1" aria-label="Předchozí fotka">‹</button><button class="lbnav next" type="button" data-lbgo="1" aria-label="Další fotka">›</button>' : ''}<div class="mb lbm" tabindex="-1">${im ? `<img class="lbimg" src="${esc(im.getAttribute('src'))}" alt="${esc(im.alt)}">${im.alt ? `<p class="lbcap">${esc(im.alt)}</p>` : ''}` : `<div class="ph lbph">Foto ${esc(el.dataset.lb)}</div>`}${multi ? `<p class="lbn">${li + 1} / ${items.length}</p>` : ''}<button class="btn s" type="button" data-close>Zavřít</button></div></div>`, '[data-close]');
  };

  /* ---------- události ---------- */
  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('a[href="#"]')) e.preventDefault();
    const rs = t.closest('[data-res]'); if (rs) return R.done[rs.dataset.res] ? payWin(rs.dataset.res) : resForm(rs.dataset.res);
    const ag = t.closest('[data-again]'); if (ag) { const d = R.done[ag.dataset.again]; delete R.done[ag.dataset.again]; if (d) R.drafts[ag.dataset.again] = { e: d.v.e, p: d.v.p, d: d.v.d }; return resForm(ag.dataset.again); }
    const mv = t.closest('[data-mv]'); if (mv) { cm.setMonth(cm.getMonth() + +mv.dataset.mv); drawCal(); const b = $(`[data-mv="${mv.dataset.mv}"]`); if (b) b.focus(); return; }
    const day = t.closest('[data-day]'); if (day) return pickDay(day.dataset.day);
    const g = t.closest('[data-lbgo]'); if (g) return lb(li + +g.dataset.lbgo);
    const l = t.closest('[data-lb]'); if (l) return lb(lbItems().indexOf(l));
    const lm = t.closest('[data-loadmap]'); if (lm) return loadMap(lm.closest('.mapc'), true);
    if (t.closest('[data-mapreset]')) { store.set('kc-map', null); t.closest('[data-mapreset]').textContent = 'Hotovo – mapa se už nebude načítat automaticky'; return; }
    if (t.closest('[data-close]') || (t.classList.contains('mo') && !t.hasAttribute('data-sticky'))) return close();
    if (t.closest('.burger')) return setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });
  /* rozepsaný formulář si pamatujeme, takže zavřením (i Esc) se neztratí */
  document.addEventListener('input', e => {
    const f = e.target.closest('[data-res-form]'); if (!f) return;
    /* tečky v datu narození doplníme sami (ne při mazání, aby šlo smazat i tečku) */
    if (e.target.id === 'rb' && !/^delete/.test(e.inputType || '')) autoDots(e.target);
    if (R.key) R.drafts[R.key] = formVals(f);
    if (e.target.classList.contains('bad')) { e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); f.querySelector('.rerr').textContent = ''; }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-res-form]'); if (!f) return;
    e.preventDefault();
    const v = formVals(f), ev = findEv(R.key); if (!ev) return close();
    f.querySelectorAll('input').forEach(i => { i.classList.remove('bad'); i.removeAttribute('aria-invalid'); });
    const err = checkRes(v);
    if (err) { const i = $('#' + err[0]); i.classList.add('bad'); i.setAttribute('aria-invalid', 'true'); f.querySelector('.rerr').textContent = err[1]; i.focus(); return; }
    send(f, ev, v);
  });
  document.addEventListener('keydown', e => {
    const m = $('#modal .mo');
    if (e.key === 'Escape') { if (m) close(); else if (burger && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } return; }
    if (m && e.key === 'Tab') {
      const f = [...m.querySelectorAll(FOC)].filter(x => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || !m.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !m.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    }
    if ($('#modal [data-lbox]') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) lb(li + (e.key === 'ArrowRight' ? 1 : -1));
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-lb],[data-day]')) { e.preventDefault(); e.target.click(); }
  });

  /* náhodně rozházené kytičky (při každém načtení jinak) */
  const n = innerWidth < 700 ? 8 : 16, r = Math.random, fl = document.createElement('div'); fl.className = 'fl-layer'; fl.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const im = new Image(); im.src = 'kytka.png'; im.alt = ''; im.className = 'flw'; im.decoding = 'async';
    im.style.cssText = `width:${46 + r() * 110}px;left:${r() * 94}%;top:${r() * 92}%;opacity:${(.1 + r() * .12).toFixed(2)};transform:rotate(${Math.round(r() * 360)}deg)${r() < .5 ? ' scaleX(-1)' : ''}`;
    fl.appendChild(im);
  }
  document.body.appendChild(fl);
})();