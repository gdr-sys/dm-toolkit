/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   NEGOZI.JS — I negozi della campagna: quelli salvati nei Luoghi
   (location.negozi) e i listini liberi scritti da zero (camp.negozi:
   mercante di passaggio, bottega segreta, tesoreria della gilda).
   Il master scrive nomi, quantità e prezzi, poi "Apri ai giocatori": in
   Pocket Hero compare il negozio e ognuno compra con le sue monete.
   Dal vivo: pg_live/_gruppo/negozi/<id> = { nome, luogo, nota, at,
   oggetti:{<id>:{nome, mr, qt?, nota?, i}}, acquisti:{…} }. mr = prezzo in
   monete di rame. Chiudendo, quantità rimaste e vendite tornano nel
   listino. Solo testo e numeri.
   ============================================================ */

const Negozi = (() => {
  const VAL = { mp: 1000, mo: 100, me: 50, ma: 10, mr: 1, pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
  const PREZZI = [[-20, 'Meno 20%'], [-10, 'Meno 10%'], [0, 'Normali'], [10, 'Più 10%'], [20, 'Più 20%'], [50, 'Più 50%']];
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const $ = (id) => document.getElementById(id);
  const ico = (d, n = 16) => '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const X = '<path d="M18 6L6 18M6 6l12 12"/>', FRECCIA = '<path d="M15 5l-7 7 7 7"/>', NOTA = '<path d="M4 5h16v11H9l-5 4z"/>';
  const camp = () => App.getActiveCampaign();
  const luoghi = () => camp()?.locations || [];
  const nomeL = (l) => (l?.nome || l?.name || 'Senza nome').trim();
  const codice = () => { try { return FirebaseSync.getCampCode() || ''; } catch (e) { return ''; } };
  const nodo = (id) => (codice() && typeof firebase !== 'undefined' && firebase.apps?.length) ? firebase.database().ref('campagne/' + codice() + '/pg_live/_gruppo/negozi/' + id) : null;
  const vivi = () => { try { return PgDaScheda.tutto()._gruppo?.negozi || {}; } catch (e) { return {}; } };

  // "15 mo", "1.500 mo", "2,5 mo", "3 mo 5 ma" → rame. null se non si capisce
  const inRame = (t) => {
    t = String(t || '').toLowerCase().trim(); if (!t) return null;
    let tot = 0, n = 0;
    const resto = t.replace(/(\d[\d.]*(?:,\d+)?)\s*(mp|mo|me|ma|mr|pp|gp|ep|sp|cp)?\b/g, (_, q, u) => { let s = q; if (/\.\d{1,2}$/.test(s) && !s.includes(',')) s = s.replace('.', ','); tot += Number(s.replace(/\./g, '').replace(',', '.')) * VAL[u || 'mo']; n++; return ''; });
    return n && !/[a-z0-9]/.test(resto.replace(/\be\b/g, '')) ? Math.round(tot) : null;
  };
  const daRame = (r) => { const p = []; [['mo', 100], ['ma', 10], ['mr', 1]].forEach(([s, v]) => { const q = Math.floor(r / v); if (q) p.push(q.toLocaleString('it-IT') + ' ' + s); r -= q * v; }); return p.join(' ') || 'gratis'; };
  const finale = (mr, v) => { if (mr == null || !v) return mr; const x = mr * (1 + v / 100); return mr >= 1000 ? Math.round(x / 100) * 100 : mr >= 100 ? Math.round(x / 10) * 10 : Math.max(mr ? 1 : 0, Math.round(x)); };
  const numero = (q) => { const m = String(q ?? '').match(/\d+/); return m ? Number(m[0]) : null; };

  // ── Dove stanno ──
  const tutti = () => [...(camp()?.negozi || []).map((n) => ({ n, loc: null })), ...luoghi().flatMap((l) => (l.negozi || []).map((n) => ({ n, loc: l })))];
  const trova = (id) => tutti().find((x) => x.n.id === id);
  const salva = (id, cambia) => {
    const x = trova(id); if (!x) return;
    const f = (l) => (l || []).map((n) => n.id === id ? cambia(n) : n);
    if (x.loc) App.saveActiveCampaign({ locations: luoghi().map((l) => l.id === x.loc.id ? { ...l, negozi: f(l.negozi) } : l) });
    else App.saveActiveCampaign({ negozi: f(camp().negozi) });
  };
  const sposta = (id, locId) => {
    const x = trova(id); if (!x || (x.loc?.id || '') === locId) return;
    App.saveActiveCampaign({ negozi: [...(camp().negozi || []).filter((n) => n.id !== id), ...(locId ? [] : [x.n])],
      locations: luoghi().map((l) => ({ ...l, ...(l.negozi || l.id === locId ? { negozi: [...(l.negozi || []).filter((n) => n.id !== id), ...(l.id === locId ? [x.n] : [])] } : {}) })) });
  };

  // ── Catalogo da cui aggiungere: equipaggiamento, oggetti magici e homebrew ──
  let _cat = null, _catSis = '';
  const catalogo = async () => {
    const sis = camp()?.system === '5e2014' ? '5_1' : '5_2_1';
    if (!_cat || _catSis !== sis) {
      const j = (f) => fetch('data/' + f).then((r) => r.ok ? r.json() : []).catch(() => []);
      const [eq, mi, pr] = await Promise.all([j('srd_' + sis + '_equipment.json'), j('srd_' + sis + '_magic_items.json'), j('sane_prices.json')]);
      _catSis = sis;
      _cat = [...eq.map((x) => ({ nome: x.nome, tipo: x.categoria || x.tipo || '', prezzo: inRame(x.costo) == null ? '' : x.costo })), ...mi.filter((x) => x.nome).map((x) => ({ nome: x.nome.replace(/\*+$/, ''), tipo: 'Oggetto magico' + (x.rarita ? ', ' + x.rarita : ''), prezzo: pr[x.nome.replace(/\*+$/, '')] ? pr[x.nome.replace(/\*+$/, '')] + ' mo' : '' }))].filter((x) => x.nome);
    }
    return [...(camp()?.homebrew || []).filter((h) => ['magic_items', 'equipment', 'altro'].includes(h.categoria)).map((h) => ({ nome: h.nome, tipo: 'Homebrew', prezzo: h.costo || '' })), ..._cat];
  };

  // ── Verso i giocatori ──
  const riga = (o, v, i) => { const mr = finale(inRame(o.prezzo), v), q = numero(o.qta); return { nome: o.nome || 'Oggetto', i, ...(mr == null ? {} : { mr }), ...(q == null ? {} : { qt: q }), ...(o.nota ? { nota: o.nota } : {}) }; };
  const aperto = (id) => !!vivi()[id];
  const apriVivo = async () => {
    const { n, loc } = trova(_id), l = n.oggetti.filter((o) => (o.nome || '').trim());
    if (!l.length) { Toast.show('Il negozio è vuoto: aggiungi almeno un oggetto', 'warning'); return; }
    if (!nodo(_id)) { Toast.show('Per aprirlo ai giocatori serve la campagna condivisa (Collabora) e internet', 'warning', 5000); return; }
    const ogg = {}; l.forEach((o, i) => { ogg[o.id] = riga(o, n.variazione, i); });
    try { await nodo(_id).set({ nome: n.nome || 'Negozio', luogo: loc ? nomeL(loc) : '', nota: n.nota || '', at: Date.now(), oggetti: ogg }); } catch (e) { Toast.show('Non si è aperto: controlla la connessione', 'error'); return; }
    Toast.show('"' + (n.nome || 'Negozio') + '" è aperto: i giocatori lo vedono in Pocket Hero', 'success', 4000); attendi(true);
  };
  // Quantità rimaste e vendite tornano nel listino, poi il negozio sparisce dalle schede
  const riporta = (id, v) => salva(id, (n) => ({ ...n, oggetti: n.oggetti.map((o) => v.oggetti?.[o.id]?.qt == null ? o : { ...o, qta: String(v.oggetti[o.id].qt) }), vendite: [...vendite(v), ...(n.vendite || [])].slice(0, 60) }));
  const vendite = (v) => Object.values(v?.acquisti || {}).sort((a, b) => (b.at || 0) - (a.at || 0));
  const chiudiVivo = async (id = _id) => {
    let v = null; try { const r = nodo(id); v = (await r.once('value')).val(); await r.remove(); } catch (e) { Toast.show('Non si è chiuso: controlla la connessione', 'error'); return false; }
    if (v) riporta(id, v);
    Toast.show('Negozio chiuso. Le quantità rimaste sono nel listino', 'success', 3500); attendi(false); return true;
  };
  const attendi = (come) => { let k = 0; const t = setInterval(() => { if (aperto(_id) === come || ++k > 20) { clearInterval(t); disegna(); } }, 150); };
  // Cambi mentre è aperto: si manda solo quello toccato, così non si coprono gli acquisti
  const manda = (o, campo) => {
    if (!aperto(_id)) return; const { n } = trova(_id), r = riga(o, n.variazione, n.oggetti.findIndex((x) => x.id === o.id)), c = nodo(_id)?.child('oggetti/' + o.id); if (!c) return;
    if (!(o.nome || '').trim()) { c.remove(); return; }
    const p = { nome: r.nome, i: r.i, mr: r.mr ?? null, nota: r.nota ?? null }; if (campo === 'qta' || campo === 'nuovo') p.qt = r.qt ?? null; c.update(p).catch(() => {});
  };

  // ── Finestra ──
  let _id = '', _firma = '', _giro = null, _t = null;
  const finestra = () => {
    if ($('modal-negozi')) return;
    const o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-negozi'; o.style.display = 'none';
    o.innerHTML = '<div class="modal nz" role="dialog" aria-modal="true" aria-labelledby="nz-h"><div class="modal-header"><div class="nz-testa" id="nz-testa"></div><button type="button" class="btn btn-ghost btn-icon" onclick="Negozi.chiudi()" aria-label="Chiudi">' + ico(X) + '</button></div><div class="modal-body" id="nz-corpo"></div><div class="modal-footer" id="nz-piede"></div></div>';
    document.body.appendChild(o);
    o.addEventListener('click', (e) => { const b = e.target.closest('[data-nz]'); if (b) AZ[b.dataset.nz]?.(b); });
    o.addEventListener('input', (e) => { const k = e.target.dataset.campo; if (k) scrivi(e.target, k); if (e.target.id === 'nz-cerca') cerca(e.target.value); });
    o.addEventListener('change', (e) => { if (e.target.id === 'nz-luogo') { sposta(_id, e.target.value); if (aperto(_id)) nodo(_id).update({ luogo: trova(_id).loc ? nomeL(trova(_id).loc) : '' }); testa(); } if (e.target.dataset.campo === 'prezzo') segna(e.target); });
    o.addEventListener('keydown', (e) => { if (e.target.id === 'nz-cerca' && e.key === 'Enter') { e.preventDefault(); const p = $('nz-trovati').querySelector('button'); if (p) p.click(); } });
  };
  const apri = (id) => {
    if (!camp()) { Toast.show('Apri prima una campagna', 'warning'); return; }
    finestra(); _id = id && trova(id) ? id : '';
    if (_id) salva(_id, (n) => ({ ...n, oggetti: (n.oggetti || []).map((o) => o.id ? o : { ...o, id: uid('o') }) }));
    disegna(); Modal.open('negozi');
    clearInterval(_giro); _giro = setInterval(() => { if ($('modal-negozi').classList.contains('hidden')) { clearInterval(_giro); _firma = ''; return; } vivo(); }, 1200);
  };
  const chiudi = () => { Modal.close('negozi'); clearInterval(_giro); try { const l = trova(_id)?.loc; if (l && $('wiki-luoghi-detail')?.getClientRects().length) WikiSections.openCard('luoghi', l.id); } catch (e) {} };
  const testa = () => {
    const x = trova(_id); $('nz-testa').innerHTML = x ? '<button type="button" class="btn btn-ghost btn-icon" data-nz="torna" aria-label="Tutti i negozi">' + ico(FRECCIA) + '</button><div><h2 class="modal-title" id="nz-h">' + esc(x.n.nome || 'Negozio senza nome') + '</h2>' + (aperto(_id) ? '<p class="nz-aperto">Aperto ai giocatori</p>' : x.loc ? '<p>' + esc(nomeL(x.loc)) + '</p>' : '') + '</div>' : '<h2 class="modal-title" id="nz-h">Negozi</h2>';
  };
  const disegna = () => { if (!$('modal-negozi')) return; testa(); if (trova(_id)) scheda(); else { _id = ''; elenco(); } _firma = firma(); };
  const firma = () => JSON.stringify(_id ? vivi()[_id] || null : Object.keys(vivi()));
  // Arrivano acquisti: si aggiornano quantità e vendite senza toccare il campo in cui si scrive
  const vivo = () => {
    const f = firma(); if (f === _firma) return; const v = vivi()[_id], prima = _firma; _firma = f;
    if (!_id || (prima === 'null') !== (f === 'null')) { if (!$('modal-negozi').contains(document.activeElement) || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) disegna(); return; }
    if (!v) return;
    Object.entries(v.oggetti || {}).forEach(([k, o]) => { const i = $('nz-corpo').querySelector('[data-o="' + k + '"] [data-campo="qta"]'); if (i && i !== document.activeElement && o.qt != null) i.value = o.qt; });
    $('nz-vendite').innerHTML = venditeHtml();
  };

  const elenco = () => {
    const l = tutti(), v = vivi(); l.sort((a, b) => (!!v[b.n.id]) - (!!v[a.n.id]) || (a.n.nome || '').localeCompare(b.n.nome || '', 'it'));
    $('nz-corpo').innerHTML = '<p class="nz-dice">' + (l.length ? 'Tocca un negozio per cambiare oggetti e prezzi, o per aprirlo ai giocatori.' : 'Scrivi un listino da zero, con gli oggetti e i prezzi che vuoi tu: un mercante di passaggio, una bottega nascosta, la tesoreria di una gilda. Oppure fallo creare dal generatore “Negozi e locande” e salvalo.') + '</p>' +
      l.map(({ n, loc }) => '<button type="button" class="nz-voce" data-nz="vai" data-id="' + esc(n.id) + '"><span><strong>' + esc(n.nome || 'Senza nome') + '</strong><small>' + [loc && esc(nomeL(loc)), (n.oggetti || []).length + ((n.oggetti || []).length === 1 ? ' oggetto' : ' oggetti')].filter(Boolean).join(', ') + '</small></span>' + (v[n.id] ? '<em>Aperto</em>' : '') + '</button>').join('');
    $('nz-piede').innerHTML = '<button type="button" class="btn btn-primary" data-nz="nuovo">Nuovo negozio</button>';
  };

  const rigaHtml = (o) => '<div class="nz-riga" data-o="' + esc(o.id) + '"><input class="form-input nz-nome" data-campo="nome" value="' + esc(o.nome) + '" aria-label="Oggetto" placeholder="Oggetto"><input class="form-input nz-qta" data-campo="qta" inputmode="numeric" value="' + esc(o.qta) + '" aria-label="Quanti ne ha" placeholder="tanti"><input class="form-input nz-prezzo' + (o.prezzo && inRame(o.prezzo) == null ? ' no' : '') + '" data-campo="prezzo" value="' + esc(o.prezzo) + '" aria-label="Prezzo" placeholder="15 mo">' +
    '<button type="button" class="btn btn-ghost nz-tondo" data-nz="nota" aria-label="Nota per i giocatori" title="Nota per i giocatori" aria-expanded="' + !!o.nota + '">' + ico(NOTA) + '</button><button type="button" class="btn btn-ghost nz-tondo" data-nz="togli" aria-label="Togli ' + esc(o.nome) + '">' + ico(X) + '</button>' +
    '<input class="form-input nz-nota" data-campo="nota" value="' + esc(o.nota) + '" aria-label="Cosa leggono i giocatori" placeholder="Cosa leggono i giocatori. Non scrivere qui i segreti"' + (o.nota ? '' : ' hidden') + '></div>';
  const venditeHtml = () => {
    const l = [...vendite(vivi()[_id]), ...(trova(_id)?.n.vendite || [])].slice(0, 30);
    return l.length ? '<h3>Venduto</h3><ul>' + l.map((a) => '<li><strong>' + esc(a.chi || 'Qualcuno') + '</strong> ' + (a.qt > 1 ? a.qt + ' × ' : '') + esc(a.nome) + ', ' + daRame(Number(a.mr) || 0) + (a.borsa ? ' dalla borsa del gruppo' : '') + '</li>').join('') + '</ul>' : '';
  };
  const scheda = () => {
    const { n, loc } = trova(_id), v = vivi()[_id], ogg = n.oggetti.map((o) => v?.oggetti?.[o.id]?.qt == null ? o : { ...o, qta: v.oggetti[o.id].qt });
    $('nz-corpo').innerHTML = '<div class="nz-due"><label class="nz-c">Nome<input class="form-input" data-campo="n-nome" value="' + esc(n.nome) + '" placeholder="es. La bottega di Mirto"></label><label class="nz-c">Dove si trova<select class="form-select" id="nz-luogo"><option value="">Nessun luogo fisso</option>' + [...luoghi()].sort((a, b) => nomeL(a).localeCompare(nomeL(b), 'it')).map((l) => '<option value="' + esc(l.id) + '"' + (loc?.id === l.id ? ' selected' : '') + '>' + esc(nomeL(l)) + '</option>').join('') + '</select></label></div>' +
      '<label class="nz-c">Cosa dice chi vende<input class="form-input" data-campo="n-nota" value="' + esc(n.nota) + '" placeholder="es. Toccate pure, ma con due mani."></label>' +
      '<label class="nz-c">Monete in cassa (lo vedi solo tu)<input class="form-input" data-campo="n-cassa" value="' + esc(n.cassa) + '" placeholder="es. 300 mo: quanto ha per comprare dal gruppo"></label>' +
      '<h3>Cosa vende</h3><div class="nz-aggiungi"><input class="form-input" id="nz-cerca" autocomplete="off" aria-label="Aggiungi un oggetto" placeholder="Aggiungi: cerca nel Compendio o scrivi un nome tuo"><div id="nz-trovati"></div></div>' +
      (ogg.length ? '<div class="nz-riga nz-capo" aria-hidden="true"><span>Oggetto</span><span>Quanti</span><span>Prezzo</span></div>' : '') + '<div id="nz-righe">' + ogg.map(rigaHtml).join('') + '</div>' +
      '<h3>Prezzi per i giocatori</h3><div class="nz-scelte" role="group" aria-label="Prezzi per i giocatori">' + PREZZI.map(([p, t]) => '<button type="button" data-nz="prezzi" data-v="' + p + '" aria-pressed="' + ((n.variazione || 0) === p) + '">' + t + '</button>').join('') + '</div><p class="nz-dice nz-sotto">Il listino resta com’è: cambia solo quello che pagano loro.</p><div id="nz-vendite">' + venditeHtml() + '</div>';
    $('nz-piede').innerHTML = '<button type="button" class="btn btn-ghost" data-nz="elimina" style="margin-right:auto;">Elimina</button><button type="button" class="btn btn-secondary" data-nz="schermo">Sullo schermo</button>' + (v ? '<button type="button" class="btn btn-primary" data-nz="chiudiVivo">Chiudi il negozio</button>' : '<button type="button" class="btn btn-primary" data-nz="apriVivo">Apri ai giocatori</button>');
  };
  const segna = (i) => i.classList.toggle('no', !!i.value.trim() && inRame(i.value) == null);
  const scrivi = (el, k) => {
    if (k === 'n-cassa') { salva(_id, (n) => ({ ...n, cassa: el.value })); return; }
    if (k === 'n-nome' || k === 'n-nota') { const c = k.slice(2); salva(_id, (n) => ({ ...n, [c]: el.value })); if (c === 'nome') $('nz-h').textContent = el.value || 'Negozio senza nome'; if (aperto(_id)) { clearTimeout(_t); _t = setTimeout(() => nodo(_id)?.update({ [c]: el.value }), 600); } return; }
    const oid = el.closest('[data-o]').dataset.o; let o; salva(_id, (n) => ({ ...n, oggetti: n.oggetti.map((x) => x.id === oid ? (o = { ...x, [k]: el.value }) : x) }));
    if (aperto(_id)) { clearTimeout(el._t); el._t = setTimeout(() => manda(o, k), 600); }
  };
  let _giroC = 0;
  const cerca = async (t) => {
    const q = t.trim(), box = $('nz-trovati'), k = ++_giroC; if (q.length < 2) { box.innerHTML = ''; return; }
    const c = await catalogo(); if (k !== _giroC) return; const b = q.toLowerCase();
    const l = c.filter((x) => (x.nome || '').toLowerCase().includes(b)).sort((x, y) => y.nome.toLowerCase().startsWith(b) - x.nome.toLowerCase().startsWith(b)).slice(0, 6);
    const v = (x, sotto) => '<button type="button" data-nz="metti" data-nome="' + esc(x.nome) + '" data-prezzo="' + esc(x.prezzo) + '"><strong>' + esc(x.nome) + '</strong><small>' + esc(sotto) + '</small></button>';
    box.innerHTML = l.map((x) => v(x, [x.tipo, x.prezzo].filter(Boolean).join(', '))).join('') + (l.some((x) => x.nome.toLowerCase() === b) ? '' : v({ nome: q[0].toUpperCase() + q.slice(1), prezzo: '' }, 'Aggiungi così com’è scritto'));
  };
  const AZ = {
    torna: () => { _id = ''; disegna(); }, vai: (b) => apri(b.dataset.id),
    nuovo: () => { const n = { id: uid('neg_'), nome: '', oggetti: [], creatoAt: Date.now() }; App.saveActiveCampaign({ negozi: [...(camp().negozi || []), n] }); _id = n.id; disegna(); $('nz-corpo').querySelector('input').focus(); },
    metti: (b) => { const o = { id: uid('o'), nome: b.dataset.nome, qta: '', prezzo: b.dataset.prezzo }; salva(_id, (n) => ({ ...n, oggetti: [...n.oggetti, o] })); manda(o, 'nuovo'); scheda(); const c = $('nz-cerca'); c.focus({ preventScroll: true }); if (!o.prezzo) { const p = $('nz-corpo').querySelector('[data-o="' + o.id + '"] .nz-prezzo'); p.focus(); } },
    togli: (b) => { const r = b.closest('[data-o]'), id = r.dataset.o; salva(_id, (n) => ({ ...n, oggetti: n.oggetti.filter((o) => o.id !== id) })); if (aperto(_id)) nodo(_id).child('oggetti/' + id).remove(); r.remove(); },
    nota: (b) => { const i = b.closest('[data-o]').querySelector('.nz-nota'); i.hidden = !i.hidden; b.setAttribute('aria-expanded', String(!i.hidden)); if (!i.hidden) i.focus(); },
    prezzi: (b) => { salva(_id, (n) => ({ ...n, variazione: +b.dataset.v })); b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (aperto(_id)) trova(_id).n.oggetti.forEach((o) => manda(o, 'prezzo')); },
    schermo: () => { SchermoTavolo.mostraNegozio(_id, true); SchermoTavolo.avviso('Il listino'); },
    apriVivo, chiudiVivo: () => chiudiVivo(),
    elimina: () => { const id = _id, { n } = trova(id); openConfirmModal('Eliminare il negozio?', '"' + (n.nome || 'Senza nome') + '" e il suo listino spariscono dalla campagna.', async () => { if (aperto(id) && !(await chiudiVivo(id))) return; App.saveActiveCampaign({ negozi: (camp().negozi || []).filter((x) => x.id !== id), locations: luoghi().map((l) => l.negozi ? { ...l, negozi: l.negozi.filter((x) => x.id !== id) } : l) }); _id = ''; disegna(); }, 'Elimina'); },
  };

  const st = document.createElement('style');
  st.textContent = `
    #modal-negozi .modal { max-width:760px; width:100%; max-height:calc(100dvh - 32px); display:flex; flex-direction:column; overflow:hidden; } #modal-negozi .modal-body { flex:1; min-height:0; overflow-y:auto; } #modal-negozi .modal-footer { border-top:0; background:var(--bg-card); padding-bottom:max(14px, env(safe-area-inset-bottom)); } #modal-negozi .modal { padding-bottom:0 !important; } #modal-negozi .modal-footer .btn { min-height:44px; }
    .nz-testa { flex:1; min-width:0; display:flex; align-items:center; gap:8px; } .nz-testa .modal-title { overflow-wrap:anywhere; } .nz-testa p { margin:2px 0 0; font-size:.95rem; color:var(--text-secondary); } .nz-testa .nz-aperto { color:var(--ac-testo, var(--accent-primary-text, var(--ac))); font-weight:600; } #modal-negozi .modal-header .btn-icon { flex:none; width:44px; height:44px; border-radius:50%; }
    #modal-negozi h3 { margin:26px 0 10px; font:400 1.35rem var(--font-titoli); color:var(--text-primary); } .nz-dice { margin:0 0 16px; max-width:64ch; line-height:1.55; color:var(--text-secondary); } .nz-sotto { margin:10px 0 0; font-size:.95rem; }
    #modal-negozi .nz-voce { width:100%; display:flex; align-items:center; gap:12px; min-height:64px; margin-bottom:8px; padding:12px 18px; border:0; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 7%, transparent); color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; } .nz-voce:hover { background:color-mix(in oklch, var(--text-primary) 12%, transparent); } .nz-voce span { flex:1; min-width:0; } .nz-voce strong { display:block; font-size:1.05rem; overflow-wrap:anywhere; } .nz-voce small { font-size:.92rem; color:var(--text-secondary); } .nz-voce em { padding:5px 14px; border-radius:999px; background:var(--ac); color:var(--ac-t); font-style:normal; font-weight:600; font-size:.9rem; }
    .nz-due { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; } .nz-c { display:grid; gap:6px; margin-bottom:12px; font-weight:600; font-size:.95rem; color:var(--text-secondary); } #modal-negozi .form-input, #modal-negozi .form-select { min-height:46px; font-size:1rem; }
    .nz-aggiungi { margin-bottom:14px; } #nz-trovati:not(:empty) { display:grid; gap:2px; margin-top:6px; padding:6px; border-radius:16px; background:var(--bg-card); } #nz-trovati button { display:flex; align-items:baseline; justify-content:space-between; gap:12px; min-height:44px; padding:10px 12px; border:0; border-radius:10px; background:none; color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; } #nz-trovati button:hover, #nz-trovati button:focus-visible { background:color-mix(in oklch, var(--text-primary) 10%, transparent); } #nz-trovati small { font-size:.9rem; color:var(--text-secondary); text-align:right; }
    .nz-riga { display:grid; grid-template-columns:minmax(0,1fr) 84px 120px 44px 44px; gap:8px; align-items:center; margin-bottom:8px; } .nz-capo { margin-bottom:4px; font-size:.9rem; color:var(--text-secondary); } .nz-qta, .nz-prezzo { font-variant-numeric:tabular-nums; } .nz-nota { grid-column:1 / 4; } .nz-tondo.btn { width:44px; height:44px; padding:0; display:grid; place-items:center; border-radius:50%; } .nz-tondo[aria-expanded="true"] { background:color-mix(in oklch, var(--text-primary) 12%, transparent); } #modal-negozi .nz-prezzo.no { border-color:var(--danger); color:var(--danger-text); }
    .nz-scelte { display:flex; flex-wrap:wrap; gap:8px; } .nz-scelte button { min-height:44px; padding:8px 16px; border:0; border-radius:999px; background:color-mix(in oklch, var(--text-primary) 9%, transparent); color:var(--text-primary); font:600 .95rem var(--font-body); cursor:pointer; } .nz-scelte button[aria-pressed="true"] { background:var(--text-primary); color:var(--bg-primary); }
    #nz-vendite ul { list-style:none; margin:0; padding:0; } #nz-vendite li { padding:6px 0; line-height:1.5; }
    @media (max-width:560px) { .nz-due { grid-template-columns:minmax(0,1fr); gap:0; } .nz-capo { display:none; } .nz-riga { grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) 44px 44px; padding:12px; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 6%, transparent); } .nz-nome, .nz-nota { grid-column:1 / -1; } #nz-trovati button { flex-direction:column; gap:0; } #nz-trovati small { text-align:left; } }
  `;
  document.head.appendChild(st);
  return { vivo: (id) => vivi()[id] || null, apri, chiudi, tutti, aperto, inRame, daRame, _finale: finale };
})();
