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

  const campi = (tipo, d) => tipo === 'png' ? { chi: lista(d.ruolo, d.razza), aspetto: giu(pul(d.apparenza)), aria: giu(pul(d.personalita)), dettaglio: '', sfondo: pul(d.sede) }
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
      else { const x = trova(); if (!x) return; cfg.saveItem(camp(), { ...x, immagine: img }); WikiSections.openCard(tipo, id); }
      _avvisa();
    });
  };
  const _hb = (c) => c === 'monsters' ? 'mostro' : 'oggetto';
  const homebrew = (id) => {
    const h = (camp()?.homebrew || []).find((x) => x.id === id); if (!h) return;
    _via('hb' + id, _hb(h.categoria), _hb(h.categoria), h, (img) => { App.saveActiveCampaign({ homebrew: (camp().homebrew || []).map((x) => x.id === id ? { ...x, immagine: img } : x) }); Compendio.openHomebrew(id); _avvisa(); });
  };
  // Dalla finestra Modifica di un oggetto o mostro, con quello che c'e' scritto in quel momento
  const modulo = () => {
    const d = {}; document.querySelectorAll('[id^="hb-"]').forEach((e) => { if ('value' in e) d[e.id.slice(3)] = e.value; });
    _via('modulo' + (d.nome || ''), _hb(d.cat), _hb(d.cat), d, (img) => ImmagineHB.metti(img));
  };
  const pulsante = (tipo, id) => TIPO[tipo] ? '<button type="button" class="btn btn-ghost btn-sm" style="display:inline-flex;align-items:center;gap:6px;width:fit-content;" onclick="ImmaginiSchede.apri(\'' + tipo + '\',\'' + String(id).replace(/[^\w-]/g, '') + '\')"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>Crea un\'immagine</button>' : '';
  return { apri, homebrew, modulo, pulsante };
})();
