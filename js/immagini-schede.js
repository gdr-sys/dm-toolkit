/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   IMMAGINI-SCHEDE.JS — Porta le schede della campagna dentro "Crea
   un'immagine" (js/crea-immagine.js): prende i campi gia' scritti di
   PNG, PG, luoghi, fazioni, oggetti e mostri propri, mai quelli
   segreti, e rimette l'immagine finita nella scheda. Lo stile scelto
   vale per tutta la campagna (camp.stileImmagini).
   ============================================================ */

const ImmaginiSchede = (() => {
  const TIPO = { png: 'persona', pg: 'persona', luoghi: 'luogo', fazioni: 'gruppo' };
  const camp = () => App.getActiveCampaign();
  const pul = (v, max = 260) => {
    let t = Testo.semplice(v || '').replace(/@/g, '').replace(/\s+/g, ' ').trim();
    if (t.length > max) { t = t.slice(0, max); const p = t.lastIndexOf('. '); t = p > 80 ? t.slice(0, p) : t.slice(0, t.lastIndexOf(' ')); }
    return t.replace(/[.,;:\s]+$/, '');
  };
  const giu = (t) => t ? t[0].toLowerCase() + t.slice(1) : '';
  const lista = (...l) => l.map((x) => pul(x)).filter((x) => x && x !== 'Altro').map(giu).join(', ');
  const bozze = {}; // quello che si scrive nella finestra resta finche' l'app e' aperta

  const campi = (tipo, d) => tipo === 'zero' ? {} : tipo === 'png' ? { chi: lista(d.ruolo, d.razza), aspetto: giu(pul(d.apparenza)), aria: giu(pul(d.personalita)), dettaglio: '', sfondo: pul(d.sede) }
    : tipo === 'pg' ? { chi: lista(d.classe, d.razza, d.background), aspetto: '', aria: '', dettaglio: '', sfondo: '' }
    : tipo === 'luoghi' ? { chi: lista(d.tipo), aspetto: giu(pul(d.atmosfera, 380)), dettaglio: '', sfondo: giu(pul(d.clima)) }
    : tipo === 'fazioni' ? { chi: [pul(d.nome), giu(pul(d.tipo === 'Altro' ? '' : d.tipo))].filter(Boolean).join(', '), aspetto: '', dettaglio: giu(pul(d.simbolo)), sfondo: pul(d.sede) }
    : tipo === 'mostro' ? { chi: [pul(d.nome), d.dimensione && 'taglia ' + giu(pul(d.dimensione)), giu(pul(d.tipo))].filter(Boolean).join(', '), aspetto: giu(pul(d.descrizione, 380)), aria: '', sfondo: '' }
    : { chi: [pul(d.nome), giu(pul(d.tipo))].filter(Boolean).join(', '), aspetto: giu(pul(d.descrizione, 380)), dettaglio: '', sfondo: '' };

  const _via = (chiave, tipo, genere, d, carica) => {
    const b = bozze[chiave] = bozze[chiave] || {};
    CreaImmagine.apri({ tipo: genere, nome: d.nome || '', campi: { ...campi(tipo, d), ...b }, stile: camp()?.stileImmagini, carica,
      suStile: (v) => App.saveActiveCampaign({ stileImmagini: v }), suCampo: (k, v) => { b[k] = v; } });
  };
  const _avvisa = () => Toast.show(typeof DriveBackup !== 'undefined' && !DriveBackup.isConnected() ? 'Immagine nella scheda, solo su questo dispositivo: collega Google Drive per averla ovunque' : 'Immagine nella scheda', 'success', 4000);

  const apri = (tipo, id) => {
    const cfg = WikiSections._getCfg(tipo), trova = () => (cfg.getData(camp()) || []).find((x) => x.id === id), d = { ...(trova() || {}) }, inModifica = !!document.getElementById('wsf-nome');
    if (inModifica) cfg.fields.concat([{ key: 'nome' }]).forEach((f) => { const e = document.getElementById('wsf-' + f.key); if (e && f.type !== 'secret' && f.type !== 'date_inworld') d[f.key] = e.value; });
    _via(tipo + id, tipo, TIPO[tipo], d, (img) => {
      const campo = document.getElementById('wsf-immagine');
      if (campo) { campo.value = img; WikiSections._fieldChange(tipo, 'immagine', img); WikiSections._refreshImgFieldPreview(); }
      else { const x = trova(); if (!x) return; cfg.saveItem(camp(), { ...x, immagine: img }); _vai(() => WikiSections.goto(tipo), () => WikiSections.openCard(tipo, id)); }
      _avvisa();
    });
  };
  let _daStrumenti = false;
  const _vai = (sezione, scheda) => { if (!_daStrumenti) { scheda(); return; } _daStrumenti = false; sezione(); setTimeout(scheda, 200); };
  const _hb = (c) => c === 'monsters' ? 'mostro' : 'oggetto';
  const homebrew = (id, daStrumenti) => { _daStrumenti = !!daStrumenti;
    const h = (camp()?.homebrew || []).find((x) => x.id === id); if (!h) return;
    _via('hb' + id, _hb(h.categoria), _hb(h.categoria), h, (img) => { App.saveActiveCampaign({ homebrew: (camp().homebrew || []).map((x) => x.id === id ? { ...x, immagine: img } : x) }); if (_daStrumenti) _daStrumenti = false; else Compendio.openHomebrew(id); _avvisa(); });
  };
  // Dalla finestra Modifica di un oggetto o mostro, con quello che c'e' scritto in quel momento
  const modulo = () => {
    const d = {}; document.querySelectorAll('[id^="hb-"]').forEach((e) => { if ('value' in e) d[e.id.slice(3)] = e.value; });
    _via('modulo' + (d.nome || ''), _hb(d.cat), _hb(d.cat), d, (img) => ImmagineHB.metti(img));
  };
  const pulsante = (tipo, id) => TIPO[tipo] ? '<button type="button" class="btn btn-ghost btn-sm" style="display:inline-flex;align-items:center;gap:6px;width:fit-content;" onclick="ImmaginiSchede.daScheda(\'' + tipo + '\',\'' + String(id).replace(/[^\w-]/g, '') + '\')"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>Crea un\'immagine</button>' : '';
  // ── Dalla Wiki > Strumenti: prima si sceglie cosa disegnare, da una scheda o da zero ──
  const GENERI = [['persona', 'Personaggio', ['png', 'pg'], 'un personaggio nuovo'], ['luogo', 'Luogo', ['luoghi'], 'un luogo nuovo'], ['gruppo', 'Fazione', ['fazioni'], 'una fazione nuova'], ['oggetto', 'Oggetto', ['oggetto'], 'un oggetto nuovo'], ['mostro', 'Mostro', ['mostro'], 'un mostro nuovo']];
  const DA = { png: 'PNG', pg: 'PG', luoghi: 'Luogo', fazioni: 'Fazione', oggetto: 'Homebrew', mostro: 'Homebrew' };
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let _genere = 'persona', _cerca = '';
  const _voci = () => GENERI.find((g) => g[0] === _genere)[2].flatMap((t) => (t === 'oggetto' || t === 'mostro'
    ? (camp()?.homebrew || []).filter((h) => t === 'mostro' ? h.categoria === 'monsters' : ['magic_items', 'equipment', 'altro'].includes(h.categoria))
    : WikiSections._getCfg(t).getData(camp()) || []).map((x) => ({ t, id: x.id, nome: x.nome || 'Senza nome', img: x.immagine })))
    .filter((x) => x.nome.toLowerCase().includes(_cerca.toLowerCase())).sort((a, b) => !!a.img - !!b.img || a.nome.localeCompare(b.nome, 'it'));
  const _lista = () => {
    const l = _voci(), g = GENERI.find((x) => x[0] === _genere);
    document.getElementById('is-lista').innerHTML = (_cerca ? '' : '<button type="button" class="is-voce is-zero" data-is="zero"><span class="is-foto"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span><strong>Da zero</strong><small>Descrivi ' + g[3] + ', senza scheda</small></span></button>') +
      l.map((x) => '<button type="button" class="is-voce" data-is="voce" data-t="' + x.t + '" data-id="' + esc(x.id) + '"><span class="is-foto">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : esc(x.nome[0].toUpperCase())) + '</span><span><strong>' + esc(x.nome) + '</strong><small>' + DA[x.t] + (x.img ? ', ha già un\'immagine' : '') + '</small></span></button>').join('') + (_cerca && !l.length ? '<p>Nessuna scheda con questo nome.</p>' : '');
  };
  const _finestra = () => {
    if (document.getElementById('modal-scegli-immagine')) return;
    const st = document.createElement('style'); st.textContent = `
      #modal-scegli-immagine .modal { max-width:680px; width:100%; max-height:calc(100dvh - 32px); display:flex; flex-direction:column; overflow:hidden; padding-bottom:0 !important; } #modal-scegli-immagine .modal-body { flex:1; min-height:0; overflow-y:auto; padding-bottom:max(24px, env(safe-area-inset-bottom)); } #modal-scegli-immagine .modal-header .btn-icon { flex:none; width:44px; height:44px; border-radius:50%; }
      .is-generi { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; } .is-generi button { min-height:44px; padding:8px 18px; border:0; border-radius:999px; background:color-mix(in oklch, var(--text-primary) 9%, transparent); color:var(--text-primary); font:600 1rem var(--font-body); cursor:pointer; } .is-generi button[aria-pressed="true"] { background:var(--text-primary); color:var(--bg-primary); }
      #is-cerca { min-height:46px; font-size:1rem; margin-bottom:14px; } #is-lista { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:8px; } #is-lista p { margin:0; color:var(--text-secondary); }
      .is-voce { display:flex; align-items:center; gap:14px; min-width:0; min-height:72px; padding:10px 14px 10px 10px; border:0; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 7%, transparent); color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; } .is-voce:hover { background:color-mix(in oklch, var(--text-primary) 13%, transparent); } .is-voce.is-zero { background:color-mix(in oklch, var(--ac) 18%, transparent); } .is-voce > span:last-child { min-width:0; }
      .is-foto { flex:none; width:52px; height:52px; display:grid; place-items:center; overflow:hidden; border-radius:12px; background:color-mix(in oklch, var(--text-primary) 10%, transparent); font:400 1.4rem var(--font-titoli); } .is-foto img { width:100%; height:100%; object-fit:cover; object-position:center 20%; } .is-voce strong { display:block; font-size:1.02rem; line-height:1.3; overflow-wrap:anywhere; } .is-voce small { font-size:.92rem; color:var(--text-secondary); }`; document.head.appendChild(st);
    const o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-scegli-immagine'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="is-h"><div class="modal-header"><h2 class="modal-title" id="is-h">Cosa vuoi disegnare?</h2><button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'scegli-immagine\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div><div class="modal-body"><div class="is-generi" role="group" aria-label="Cosa disegnare">' + GENERI.map((g) => '<button type="button" data-is="genere" data-v="' + g[0] + '">' + g[1] + '</button>').join('') + '</div><input id="is-cerca" class="form-input" autocomplete="off" aria-label="Cerca una scheda" placeholder="Cerca tra le tue schede"><div id="is-lista"></div></div></div>';
    document.body.appendChild(o);
    o.addEventListener('input', (e) => { if (e.target.id === 'is-cerca') { _cerca = e.target.value.trim(); _lista(); } });
    o.addEventListener('click', (e) => {
      const b = e.target.closest('[data-is]'); if (!b) return; const k = b.dataset.is;
      if (k === 'genere') { _genere = b.dataset.v; _cerca = ''; _mostra(); return; }
      Modal.close('scegli-immagine'); _daStrumenti = k === 'voce';
      if (k === 'zero') _via('zero' + _genere, 'zero', _genere, {}, null);
      else if (b.dataset.t === 'oggetto' || b.dataset.t === 'mostro') homebrew(b.dataset.id, true); else apri(b.dataset.t, b.dataset.id);
    });
  };
  const _mostra = () => { document.getElementById('is-cerca').value = _cerca; document.querySelectorAll('.is-generi button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === _genere))); document.getElementById('is-cerca').hidden = _voci().length < 7; _lista(); };
  const scegli = () => { if (!camp()) { Toast.show('Apri prima una campagna', 'warning'); return; } _finestra(); _cerca = ''; _mostra(); Modal.open('scegli-immagine'); };
  return { apri, homebrew, modulo, pulsante, scegli, daScheda: (t, id) => { _daStrumenti = false; apri(t, id); } };
})();
