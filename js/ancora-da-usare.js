/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   ANCORA-DA-USARE.JS — Quello che hai preparato e che al tavolo non e'
   mai comparso: PNG, luoghi, incontri, oggetti e mostri homebrew, segreti.
   "Comparso" vuol dire nominato in una sessione giocata, entrato in uno
   scontro o con un momento segnato nella scheda. Da qui si apre la scheda,
   la si mette nella prossima sessione o la si segna come usata
   (camp.giaUsati). E' diverso da "Fili in sospeso", che guarda da quanto
   non si tocca una scheda.
   ============================================================ */

const AncoraDaUsare = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const camp = () => App.getActiveCampaign();
  const cfg = (t) => WikiSections._getCfg(t);
  const giocata = (s) => /^giocata$/i.test(s.stato || '');
  const PREVISTI = { png: 'png_previsti', luoghi: 'luoghi_previsti' };

  const raccogli = () => {
    const c = camp(); if (!c) return null;
    const sessioni = cfg('sessioni').getData(c) || [], giocate = sessioni.filter(giocata), pross = sessioni.find((s) => !giocata(s));
    const grezzo = (l) => l.map((s) => Object.values(s).map((v) => typeof v === 'string' ? v : '').join('\n')).join('\n');
    const html = grezzo(giocate), testo = Testo.semplice(html).toLowerCase(), previsto = pross ? Testo.semplice(grezzo([pross])).toLowerCase() : '';
    const scontri = [...(c.combatSessions || []), ...(c.activeCombat ? [c.activeCombat] : [])].flatMap((s) => s.combatants || []);
    const inScontro = new Set(scontri.flatMap((x) => [x.npcId, x.homebrewId, String(x.nome || '').replace(/\s+#\d+$/, '').toLowerCase()]).filter(Boolean));
    const segnati = new Set(c.giaUsati || []);
    // I modi in cui una voce puo' essere nominata: per i PNG anche solo il nome, se e' di uno solo
    const nomi = {};
    NomiDaCollegare._voci().forEach((v) => { (nomi[v.id] = nomi[v.id] || []).push(v.cerca.toLowerCase()); });
    const intera = (t, p) => { for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) if (!/[\p{L}\p{N}]/u.test((t[i - 1] || ' ') + (t[i + p.length] || ' '))) return true; return false; };
    const nominato = (t, id, nome) => (nomi[id] || [String(nome).toLowerCase()]).some((p) => p && intera(t, p));
    const usato = (id, nome) => segnati.has(id) || inScontro.has(id) || inScontro.has(String(nome).toLowerCase()) || html.includes('data-id="' + id + '"') || nominato(testo, id, nome);
    const g = [];
    const metti = (t, titolo, l) => { const v = l.filter((x) => String(x.nome || '').trim() && !usato(x.id, x.nome)).map((x) => ({ t, id: x.id, nome: x.nome, sotto: x.sotto || '', pronto: nominato(previsto, x.id, x.nome) })); if (v.length) g.push([titolo, v]); };
    metti('png', 'PNG', cfg('png').getData(c).filter((x) => x.stato !== 'Morto' && !(x.momenti || []).length).map((x) => ({ ...x, sotto: x.ruolo })));
    metti('luoghi', 'Luoghi', cfg('luoghi').getData(c).map((x) => ({ ...x, sotto: x.tipo })));
    metti('incontri', 'Incontri', (cfg('incontri')?.getData(c) || []).filter((x) => x.stato !== 'Usato').map((x) => ({ ...x, sotto: x.tipo })));
    metti('homebrew', 'Oggetti e mostri tuoi', (c.homebrew || []).map((x) => ({ ...x, sotto: x.rarita || x.tipo })));
    metti('segreti', 'Segreti da far emergere', (c.segreti || []).filter((x) => !x.scoperto).map((x) => ({ id: x.id, nome: x.titolo, sotto: (x.indizi || []).filter((i) => i.trovato).length + ' di ' + (x.indizi || []).length + ' indizi trovati' })));
    return { g, giocate: giocate.length, pross };
  };

  const _assicura = () => {
    if (document.getElementById('modal-ancora-da-usare')) return;
    const o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-ancora-da-usare'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="adu-h" style="max-width:680px;"><div class="modal-header"><h2 id="adu-h" class="modal-title">Ancora da usare</h2>' +
      '<button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'ancora-da-usare\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div><div class="modal-body" id="adu-corpo"></div></div>';
    document.body.appendChild(o);
  };
  const disegna = () => {
    const r = raccogli(), el = document.getElementById('adu-corpo'); if (!r || !el) return;
    const sc = (camp().giaUsati || []).length;
    el.innerHTML = '<p style="margin:0 0 6px;line-height:1.55;color:var(--text-secondary);">' + (r.giocate ? 'Preparato, ma mai comparso nelle ' + (r.giocate === 1 ? 'note della sessione giocata' : r.giocate + ' sessioni giocate') + '.' : 'Non ci sono ancora sessioni giocate: per ora qui c\'è tutto quello che hai preparato.') + '</p>' +
      (r.g.length ? r.g.map(([titolo, v]) => '<section class="ndc"><h3>' + titolo + ' <span style="color:var(--text-secondary);font-size:0.85em;">' + v.length + '</span></h3>' + v.map((x) =>
        '<div class="adu-riga"><button type="button" class="adu-nome" onclick="AncoraDaUsare.apriVoce(\'' + x.t + '\',\'' + esc(x.id) + '\')">' + esc(x.nome) + (x.sotto ? '<small>' + esc(x.sotto) + '</small>' : '') + '</button>' +
        (PREVISTI[x.t] && r.pross ? (x.pronto ? '<span class="adu-pronto">Nella prossima</span>' : '<button type="button" class="btn btn-secondary btn-sm" onclick="AncoraDaUsare.prossima(\'' + x.t + '\',\'' + esc(x.id) + '\')">Nella prossima</button>') : '') +
        (x.t !== 'segreti' ? '<button type="button" class="btn btn-ghost btn-sm" onclick="AncoraDaUsare.segna(\'' + esc(x.id) + '\')">Già usato</button>' : '') + '</div>').join('') + '</section>').join('')
        : '<p style="padding:14px 0;">Hai usato tutto quello che avevi preparato.</p>') +
      (sc ? '<button type="button" class="btn btn-ghost btn-sm" style="margin-top:14px;" onclick="AncoraDaUsare.ripristina()">Rimetti quelli segnati come usati (' + sc + ')</button>' : '');
  };
  const apri = () => { _assicura(); disegna(); Modal.open('ancora-da-usare'); };
  const apriVoce = (t, id) => {
    Modal.close('ancora-da-usare');
    if (t === 'homebrew') { Compendio.openHomebrew(id); return; }
    if (t === 'segreti') { Segreti.apri(id); return; }
    WikiSections.goto(t); setTimeout(() => WikiSections.openCard(t, id), 150);
  };
  const _ferma = (f) => { const b = document.getElementById('adu-corpo'), y = b.scrollTop; f(); disegna(); b.scrollTop = y; };
  const segna = (id) => _ferma(() => App.saveActiveCampaign({ giaUsati: [...new Set([...(camp().giaUsati || []), id])] }));
  const ripristina = () => _ferma(() => App.saveActiveCampaign({ giaUsati: [] }));
  // Aggiunge "@Nome" fra i PNG o i luoghi previsti della prossima sessione
  const prossima = (t, id) => _ferma(() => {
    const r = raccogli(), x = cfg(t).getData(camp()).find((y) => y.id === id), k = PREVISTI[t]; if (!r?.pross || !x) return;
    cfg('sessioni').saveItem(camp(), { ...r.pross, [k]: [r.pross[k], '@' + x.nome].filter(Boolean).join(', ') });
    Toast.show(x.nome + ' è fra i previsti della prossima sessione', 'success');
  });

  const st = document.createElement('style');
  st.textContent = `
    .adu-riga { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:8px 0; min-height:60px; border-bottom:1px solid var(--border); }
    .adu-nome { flex:1 1 170px; min-width:0; min-height:44px; padding:4px 0; border:0; background:none; color:var(--text-primary); font:inherit; font-weight:600; text-align:left; cursor:pointer; overflow-wrap:anywhere; }
    .adu-nome small { display:block; font-weight:400; font-size:0.88rem; color:var(--text-secondary); } .adu-nome:hover { text-decoration:underline; text-underline-offset:3px; }
    .adu-pronto { font-size:0.92rem; color:var(--success-text); padding:0 8px; }`;
  document.head.appendChild(st);
  return { apri, raccogli, apriVoce, segna, ripristina, prossima };
})();
