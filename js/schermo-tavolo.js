/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   SCHERMO-TAVOLO.JS — Lo schermo che i giocatori guardano (una TV, un
   tablet sul tavolo, i loro telefoni) e gli orologi di tensione.
   Il master tocca un'immagine e compare li'; un tasto oscura tutto.

   Due modi per aprirlo:
   - su un altro dispositivo, con un QR: tavolo/?s=tav_xxx, letto
     da Firebase (campagne/tav_xxx/data, con vista:true come la Vista
     giocatori, quindi senza cambiare le regole). Vanno solo testo e link
     a immagini, mai i dati di un'immagine;
   - in una finestra di questo stesso dispositivo (la TV col cavo):
     tavolo/?s=qui, BroadcastChannel. Senza internet e senza account.
     Su Chrome ed Edge si apre da sola sul secondo schermo.
   Una TV non inquadra i QR: apre tavolo/ senza niente, mostra un codice
   di 6 caratteri e il master lo scrive (campagne/tv_XXXXXX/pg_live).
   La pagina dei giocatori (tavolo/index.html) carica solo questo file e
   Firebase, mai l'app: una seconda copia aperta potrebbe salvare sopra
   la campagna.

   Dati: camp.orologi = [{ id, nome, max, pieni, tavolo }],
         camp.schermoTavolo = { id, attivo, scene, piu, testo, scheda, negozio, turni, visti, tempo, durate, buio }.
   Schede della Wiki, documenti dello Scrittoio e listini vengono da js/schermo-contenuti.js.
   Immagini (scene, fino a 4), testo, orologi, turni, data ed effetti si vedono insieme
   e si tolgono uno per uno. Dei turni si vedono i PG; gli altri solo se il master li mostra.
   Il telecomando (telecomando/, js/telecomando.js) e' una finestra a parte che manda
   solo comandi a questa pagina: riceve i pezzi gia' pronti da _tele.
   La scena ricorda QUALE voce si mostra, non la sua immagine.
   ============================================================ */

const SchermoTavolo = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (id) => document.getElementById(id);
  const ANTEPRIMA = document.documentElement.hasAttribute('data-anteprima'); // lo schermo in piccolo, dentro la finestra del master
  const E_LO_SCHERMO = document.documentElement.dataset.pagina === 'tavolo';
  const PARAM = ANTEPRIMA ? 'qui' : E_LO_SCHERMO ? new URLSearchParams(location.search).get('s') : null;
  const indirizzo = (s) => new URL('tavolo/?s=' + s, location.origin + location.pathname.replace(/[^/]*$/, '')).href;
  const CANALE = 'pgs-tavolo';
  // Da alzare quando cambia quello che lo schermo sa mostrare: una finestra rimasta aperta si ricarica da sola
  const VERSIONE = 104;
  // Con l'app aperta in due schede comanda quella usata per ultima: lo schermo e il telecomando ignorano l'altra
  const SCHEDA = Math.random().toString(36).slice(2);
  let _toccata = 0;
  const _quando = () => Math.max(_toccata, imp().toccata || 0);
  const camp = () => (typeof App !== 'undefined' ? App.getActiveCampaign() : null);
  const ico = (d, l = 16) => '<svg aria-hidden="true" width="' + l + '" height="' + l + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const SCHERMO = '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>';

  // ── Orologio a spicchi ──
  const orologio = (o) => {
    const n = o.max, p = o.pieni, fetta = (i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2, b = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, x = (t) => (50 + 44 * Math.cos(t)).toFixed(2), y = (t) => (50 + 44 * Math.sin(t)).toFixed(2);
      return '<path class="ot-fetta' + (i < p ? ' piena' : '') + '" d="M50 50L' + x(a) + ' ' + y(a) + 'A44 44 0 0 1 ' + x(b) + ' ' + y(b) + 'Z"/>';
    };
    return '<svg class="ot-disco' + (p >= n ? ' finito' : '') + '" viewBox="0 0 100 100" aria-hidden="true">' + Array.from({ length: n }, (_, i) => fetta(i)).join('') + '</svg>';
  };

  const CSS_OROLOGIO = `
      .ot-disco { width:100%; height:auto; display:block; }
      .ot-fetta { fill:color-mix(in srgb, currentColor 9%, transparent); stroke:currentColor; stroke-width:2.5; stroke-linejoin:round; }
      .ot-fetta.piena { fill:var(--ot, var(--ac)); }
      .ot-disco.finito .ot-fetta { fill:var(--ot-fine, #c2372c); }`;

  // ── Stato della campagna ──
  const imp = () => {
    const s = { id: '', attivo: false, scene: null, piu: false, testo: null, scheda: null, negozio: '', turni: false, visti: [], tempo: false, durate: false, buio: false, ...(camp()?.schermoTavolo || {}) };
    // Prima il testo stava al posto dell'immagine
    if (s.scena?.tipo === 'testo') { s.testo = { titolo: s.scena.titolo || '', testo: s.scena.testo || '' }; s.scena = null; }
    if (!Array.isArray(s.scene)) s.scene = s.scena ? [s.scena] : [];
    s.scena = null;
    return s;
  };
  const orologi = () => camp()?.orologi || [];
  const MAX = 4;
  let _file = {};               // immagini scelte dal dispositivo: restano in memoria
  const _link = {};             // immagini gia' caricate su Drive in questa sessione
  let _avvisatoDrive = false;

  const F = (x) => ContenutiTavolo.figura(x);
  const GRUPPI = [
    ['png', 'PNG', (c) => (c.npcs || []).map((x) => [x.id, x.nome || x.name, F(x)])],
    ['pg', 'Personaggi', (c) => [...(c.pg || []), ...(c.party || []).filter((x) => x.immagine && !(c.pg || []).some((y) => y.immagine && y.nome === x.nome))].map((x) => [x.id, x.nome || x.name, x.immagine])],
    ['luoghi', 'Luoghi', (c) => (c.locations || []).map((x) => [x.id, x.nome || x.name, F(x)])],
    ['mappe', 'Mappe', (c) => (c.mappe || []).map((x) => [x.id, x.nome, x.immagine])],
    ['fazioni', 'Fazioni', (c) => (c.factions || []).map((x) => [x.id, x.nome || x.name, F(x)])],
    ['lore', 'Lore e documenti', (c) => (c.wiki?.lore || []).filter((x) => !ContenutiTavolo.documento(x.id)).map((x) => [x.id, x.titolo, F(x)])],
    ['homebrew', 'Oggetti e mostri', (c) => (c.homebrew || []).map((x) => [x.id, x.nome, F(x)])],
    ...[['quest', 'Quest'], ['sessioni', 'Sessioni'], ['incontri', 'Incontri']].map(([g, nome]) => [g, nome, (c) => (WikiSections._getCfg(g)?.getData(c) || []).map((x) => [x.id, x.nome || x.titolo, F(x)])]),
    ['trame', 'Trame', (c) => (c.trame || []).map((x) => [x.id, x.titolo, F(x)])],
  ];
  const voce = (g, id) => { const c = camp(), x = c && (GRUPPI.find((t) => t[0] === g)?.[2](c) || []).find((v) => v[0] === id); return x ? { nome: x[1] || '', immagine: x[2] || '' } : null; };

  const immagineDi = (s) => !s ? '' : s.tipo === 'file' ? _file[s.id] || '' : s.tipo === 'doc' || s.tipo === 'bozza' ? ContenutiTavolo.immagineDoc(ContenutiTavolo.diScena(s), () => _aggiorna()) : voce(s.gruppo, s.id)?.immagine || '';

  // Turni, data ed effetti si leggono dall'app al momento
  const _turni = () => {
    const c = camp()?.activeCombat; if (!c?.combatants?.length) return [];
    const l = Sessione.ordinaCombattenti(c.combatants), ora = Sessione.indiceTurno(c, l), visti = imp().visti || [];
    return l.map((x, i) => ({ id: x.id, nome: x.nome || '', pg: x.tipo === 'pg', ora: i === ora, visibile: x.tipo === 'pg' || visti.includes(x.id) }));
  };
  const _tempo = () => {
    const cal = Calendario.get(); if (!cal) return null;
    let m = null; try { m = CalendarioCielo.oggi(cal)?.meteo; } catch (e) {}
    return { ora: Calendario.getTimeStr(cal), data: Calendario.getDateStr(cal), meteo: m?.testo || '' };
  };
  const _effetti = () => { try { return Durate.rimasti(); } catch (e) { return []; } };
  const _vivo = () => { const s = imp(); return { turni: s.turni ? _turni().filter((x) => x.visibile).map((x) => ({ nome: x.nome, ora: x.ora })) : [], tempo: s.tempo ? _tempo() : null, durate: s.durate ? _effetti() : [] }; };

  // I fogli scritti: testo libero, scheda della Wiki, listino
  const _fogli = () => {
    const s = imp();
    return [
      s.testo && { titolo: s.testo.titolo || '', testo: String(s.testo.testo || '').slice(0, 4000) },
      ContenutiTavolo.foglioScheda(s.scheda), s.negozio && ContenutiTavolo.listino(s.negozio),
    ].filter(Boolean).slice(0, 4);
  };
  const _pacchetto = (link) => {
    const s = imp(), immagini = s.scene.map((x, i) => ({ immagine: link[i]?.ricetta ? '' : link[i] || '', ...(link[i]?.ricetta ? { ricetta: link[i].ricetta } : {}), titolo: x.nome && x.tipo === 'voce' ? voce(x.gruppo, x.id)?.nome || '' : '' })).filter((x) => x.immagine || x.ricetta);
    return {
      nome: camp()?.name || '', buio: !!s.buio, aggiornatoAt: Date.now(), v: VERSIONE, quando: _quando(), immagini, fogli: _fogli(),
      // Per gli schermi aperti prima di questo aggiornamento, che conoscono una sola immagine
      scena: immagini.find((x) => x.immagine) || null,
      testo: s.testo ? { titolo: s.testo.titolo || '', testo: String(s.testo.testo || '').slice(0, 4000) } : null,
      orologi: orologi().filter((o) => o.tavolo).map((o) => ({ nome: o.nome || '', max: o.max, pieni: o.pieni })),
      ..._vivo(),
    };
  };

  // ── Invio ──
  let _bc = null, _qui = false;   // _qui: una finestra dei giocatori e' aperta in questo browser, anche da prima di ricaricare l'app
  const canale = () => { if (!_bc && typeof BroadcastChannel !== 'undefined') { _bc = new BroadcastChannel(CANALE); _bc.onmessage = (e) => { if (e.data === 'ciao-anteprima') inviaQui(); else if (e.data === 'ciao') { _qui = true; inviaQui(); tessera(); } else if (e.data === 'presente') _qui = true; else if (typeof e.data === 'string') _dallaFinestra(e.data); }; } return _bc; };
  const _piena = (img) => img && !/^(data:|https?:|blob:)/.test(img) ? new URL(img, location.href).href : /^https?:/.test(img) && typeof DriveBackup !== 'undefined' ? DriveBackup.toEmbeddableUrl(img) : img;
  const inviaQui = () => { if (!camp()) return; try { canale()?.postMessage(_pacchetto(imp().scene.map((x) => _piena(immagineDi(x))))); } catch (e) {} };

  let _giro = 0;
  const inviaLontano = async () => {
    const s = imp();
    if (!s.attivo || !s.id) return;
    const mio = ++_giro, img = s.scene.map(immagineDi).filter(Boolean), utente = typeof firebase !== 'undefined' && firebase.apps?.length ? firebase.auth().currentUser : null;
    if (!utente) { _esito('Schermo non aggiornato: serve l\'accesso (Accedi in alto a destra).'); return; }
    try {
      const link = await Promise.all(s.scene.map(async (x) => {
        // I documenti viaggiano come ricetta, poche righe di testo: li ridisegna lo schermo, anche senza Drive
        const d = ContenutiTavolo.diScena(x), rc = d?.op && Scrittoio.ricetta(d.voce, d.op);
        if (rc?.intera) return { ricetta: rc.testo };
        if (d && ContenutiTavolo.linkDoc(d)) return _piena(ContenutiTavolo.linkDoc(d));
        const im = immagineDi(x); if (!im) return '';
        const k = im.length + im.slice(-60), l = await (_link[k] || (_link[k] = Condividi.linkImmagine(im, 'schermo-tavolo')));
        if (!l) delete _link[k];
        if (l) return l;
        const st = x.tipo === 'voce' && x.gruppo === 'fazioni' && (camp().factions || []).find((f) => f.id === x.id)?.stemma;
        return rc ? { ricetta: rc.testo } : st ? { ricetta: Scrittoio.ricetta('stemma', st).testo } : '';
      }));
      if (mio !== _giro) return;           // nel frattempo si e' scelta un'altra cosa
      if (s.scene.some((x, i) => !link[i] && immagineDi(x)) && !s.buio) {
        if (!_avvisatoDrive) { _avvisatoDrive = true; Toast.show('Alcune immagini sono solo sul tuo dispositivo: collega Google Drive per mandarle allo schermo lontano', 'warning', 6000); }
        _esito('Alcune immagini sono solo su questo dispositivo: collega Google Drive per mandarle allo schermo lontano.');
      } else _esito('');
      const pronto = await FirebaseSync.assicuraMembro(s.id, true);
      if (!pronto) throw new Error('accesso negato');
      if (mio !== _giro) return;
      await firebase.database().ref('campagne/' + s.id + '/data').set({ ..._pacchetto(link), vista: true, tavolo: true, ownerId: utente.uid });
    } catch (e) { _esito('Schermo non aggiornato: controlla la connessione.'); }
  };
  let _vivoInviato = '', _altroInviato = '', _esitoT = '';
  const _esito = (t) => { _esitoT = t; _inviaTele(); const e = $('st-esito'); if (e) { e.textContent = t; e.hidden = !t; } };

  const _salva = (patch) => { _toccata = Date.now(); App.saveActiveCampaign({ schermoTavolo: { ...imp(), ...patch, toccata: _toccata } }); _aggiorna(); };
  const _aggiorna = () => { _esito(''); inviaQui(); inviaLontano(); ridisegna(); };

  // Una alla volta, oppure (piu) si aggiungono e un secondo tocco le toglie
  const _stessa = (x, g, id) => x.tipo === 'voce' && x.gruppo === g && x.id === id;
  const inMostra = (g, id) => !!camp() && imp().scene.some((x) => _stessa(x, g, id));
  const _metti = (nuova, altro = {}) => {
    const s = imp();
    if (s.piu && s.scene.length >= MAX) { _pieno(); return; }
    _salva({ scene: s.piu ? [...s.scene, nuova] : [nuova], buio: false, ...altro });
  };
  const _pieno = () => { const t = 'Al massimo ' + MAX + ' immagini insieme: togline una prima.'; Toast.show(t, 'warning', 4000); _esito(t); };
  const mostra = (gruppo, id) => {
    const s = imp();
    if (s.piu && inMostra(gruppo, id)) { _salva({ scene: s.scene.filter((x) => !_stessa(x, gruppo, id)) }); return; }
    _metti({ tipo: 'voce', gruppo, id, nome: _conNome }, { recenti: [gruppo + '|' + id, ...(s.recenti || []).filter((x) => x !== gruppo + '|' + id)].slice(0, 6) });
  };
  const mostraDoc = (id) => {
    const s = imp(), su = s.scene.some((x) => x.tipo === 'doc' && x.id === id);
    if (su) _salva({ scene: s.scene.filter((x) => !(x.tipo === 'doc' && x.id === id)) }); else _metti({ tipo: 'doc', id });
  };
  const mostraNegozio = (id, resta) => _salva({ negozio: imp().negozio === id && !resta ? '' : id, buio: false });
  const togliScheda = () => _salva({ scheda: null });
  const scegliScheda = (g, id) => { ContenutiTavolo.scegli(g, id); ridisegna(); };
  const campoScheda = (k, si) => ContenutiTavolo.spunta(k, si);
  const mostraScheda = () => {
    const x = ContenutiTavolo.scelta(); if (!x) return;
    const v = ContenutiTavolo.scheda(x.g, x.id), scheda = x.campi.length || !(x.img && v?.immagine) ? { g: x.g, id: x.id, campi: x.campi } : null;
    ContenutiTavolo.scegli();
    const st = x.img && v && ContenutiTavolo.visiva(x.g, v.x)?.doc;
    if (st && !imp().scene.some((s) => s.id === st.id)) { const s = imp(); if (s.piu && s.scene.length >= MAX) _pieno(); else { _metti({ tipo: 'bozza', id: st.id, voce: st.voce, op: st.op, nome: st.nome }, { scheda }); return; } }
    if (x.img && voce(x.g, x.id)?.immagine && !inMostra(x.g, x.id)) { const s = imp(); if (s.piu && s.scene.length >= MAX) _pieno(); else { _metti({ tipo: 'voce', gruppo: x.g, id: x.id, nome: _conNome }, { scheda }); return; } }
    _salva({ scheda, buio: false });
  };
  // Il documento che si sta scrivendo nello Scrittoio, com'e' adesso
  const mostraBozza = (voce, op, nome) => { _metti({ tipo: 'bozza', id: 'bz_' + Date.now(), voce, op, nome }); };
  const miniaturaPronta = (id, img) => { document.querySelectorAll('#st-corpo [data-mini]').forEach((e) => { if (e.dataset.mini === id) e.src = img; }); if (_teleVivo) _tc?.postMessage({ mini: id, img, da: SCHEDA }); };
  const avviso = (cosa) => Toast.show(collegato() ? 'Sullo schermo del tavolo: ' + cosa : 'Pronto: i giocatori lo vedono appena colleghi lo schermo', collegato() ? 'success' : 'info');
  const piuSiNo = (v) => _salva({ piu: !!v, ...(v ? {} : { scene: imp().scene.slice(-1) }) });
  // Per le scene pronte: tutte le immagini che si possono mostrare, e se c'e' uno schermo acceso
  const immagini = () => GRUPPI.flatMap(([g, gruppo, f]) => f(camp()).filter((x) => x[2]).map((x) => ({ g, gruppo, id: x[0], nome: x[1] || 'Senza nome', img: x[2] })));
  const collegato = () => !!(imp().attivo || _qui || (_finestra && !_finestra.closed));
  // Per il riquadro in Sessione: le ultime mostrate, poi quelle della prossima sessione, poi le altre
  const rapide = () => {
    const c = camp(), tutte = GRUPPI.flatMap(([g, , f]) => f(c).filter((x) => x[2]).map((x) => ({ g, id: x[0], nome: x[1] || 'Senza nome', img: x[2] })));
    const rec = imp().recenti || [], previsti = JSON.stringify((c.sessioni || []).filter((s) => !s.giocata).map((s) => [s.png_previsti, s.luoghi_previsti])).toLowerCase();
    const peso = (x) => { const r = rec.indexOf(x.g + '|' + x.id); return r >= 0 ? r : previsti.includes('@' + String(x.nome).toLowerCase()) ? 10 : 20; };
    return tutte.map((x, i) => [peso(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map((x) => x[2]);
  };
  const _src = (u) => esc(typeof DriveBackup !== 'undefined' ? DriveBackup.toEmbeddableUrl(u) : u);
  const mostraDaScheda = (gruppo, id) => {
    const v = voce(gruppo, id);
    if (!v || !v.immagine) { Toast.show('Questa scheda non ha un\'immagine da mostrare', 'warning'); return; }
    if (!inMostra(gruppo, id)) mostra(gruppo, id);
    if (!inMostra(gruppo, id)) return;
    // Niente finestra che si apre da sola: per collegare lo schermo ci sono i suoi pulsanti
    Toast.show(collegato() ? 'Sullo schermo del tavolo: ' + v.nome : 'Pronta: i giocatori la vedono appena colleghi lo schermo', collegato() ? 'success' : 'info');
  };
  // Un'immagine per uno o due giocatori: va nel loro Pocket Hero, non sullo schermo
  const soloAdAlcuni = () => { const s = imp().scene.filter((x) => x.tipo === 'voce').pop(); AiGiocatori.apri('messaggio', { immagine: s ? s.gruppo + '|' + s.id : '' }); };
  const oscura = () => _salva({ buio: !imp().buio });
  const togliImmagine = (i) => _salva({ scene: imp().scene.filter((_, n) => n !== i) });
  const turniSiNo = () => _salva({ turni: !imp().turni });
  const tempoSiNo = () => _salva({ tempo: !imp().tempo });
  const durateSiNo = () => _salva({ durate: !imp().durate });
  const vistoSiNo = (id) => { const v = imp().visti || []; _salva({ visti: v.includes(id) ? v.filter((x) => x !== id) : [...v, id] }); };
  const vistiTutti = (si) => _salva({ visti: si ? _turni().map((x) => x.id) : [] });
  const togliTesto = () => _salva({ testo: null });
  const togli = () => { App.saveActiveCampaign({ orologi: orologi().map((o) => ({ ...o, tavolo: false })) }); _salva({ scene: [], testo: null, scheda: null, negozio: '', turni: false, tempo: false, durate: false, buio: false }); };

  let _conNome = false;
  const nomeSiNo = (v) => { _conNome = v; _salva({ scene: imp().scene.map((x) => ({ ...x, nome: v })) }); };
  const daFileScelto = async (f) => {
    if (!f) return;
    try { const id = 'f_' + Date.now(), im = await ImmagineHB.rimpicciolisci(f, 1920); if (!imp().piu) _file = {}; _file[id] = im; _metti({ tipo: 'file', id }); } catch (e) { Toast.show('Questa immagine non si apre', 'error'); }
  };
  const daFile = async (input) => { await daFileScelto(input.files?.[0]); input.value = ''; };
  const testo = (titolo, t) => _salva({ testo: { titolo, testo: t }, buio: false });
  const mandaTesto = () => { const t = $('st-testo').value.trim(); if (!t) { $('st-testo').focus(); return; } testo($('st-titolo').value.trim(), t); };

  // ── Orologi ──
  const _salvaOrologi = (l) => { _toccata = Date.now(); App.saveActiveCampaign({ orologi: l }); _aggiorna(); };
  const cambia = (id, d) => {
    let finito = null;
    _salvaOrologi(orologi().map((o) => { if (o.id !== id) return o; const pieni = Math.max(0, Math.min(o.max, o.pieni + d)); if (pieni === o.max && o.pieni < o.max) finito = o; return { ...o, pieni }; }));
    if (finito) Toast.show('"' + (finito.nome || 'Orologio') + '" è pieno: succede adesso', 'warning', 4000);
  };
  const aggiungiOrologio = (nome, max) => _salvaOrologi([...orologi(), { id: 'or_' + Date.now() + Math.random().toString(36).slice(2, 5), nome, max: +max || 6, pieni: 0, tavolo: false }]);
  const nuovoOrologio = (dove) => {
    const n = $(dove + '-nome'), nome = n.value.trim();
    if (!nome) { n.focus(); return; }
    aggiungiOrologio(nome, $(dove + '-max').value);
  };
  const sulTavolo = (id) => _salvaOrologi(orologi().map((o) => o.id === id ? { ...o, tavolo: !o.tavolo } : o));
  const eliminaSubito = (id) => _salvaOrologi(orologi().filter((x) => x.id !== id));
  const elimina = (id) => { const o = orologi().find((x) => x.id === id); openConfirmModal('Eliminare "' + (o?.nome || 'orologio') + '"?', 'L\'orologio sparisce anche dallo schermo del tavolo.', () => eliminaSubito(id)); };

  const orologiHTML = (dove) => (orologi().length ? '<div class="ot-griglia">' + orologi().map((o) =>
    '<div class="ot-uno"><button type="button" class="ot-tocca" onclick="SchermoTavolo.cambia(\'' + o.id + '\',1)" aria-label="' + esc(o.nome) + ': ' + o.pieni + ' di ' + o.max + ', avanza di uno">' + orologio(o) + '</button>' +
    '<div class="ot-nome">' + esc(o.nome) + '</div><div class="ot-conto">' + (o.pieni >= o.max ? 'Pieno' : o.pieni + ' di ' + o.max) + '</div>' +
    '<div class="ot-tasti"><button type="button" class="btn btn-ghost btn-sm" onclick="SchermoTavolo.cambia(\'' + o.id + '\',-1)" aria-label="Togli uno spicchio">−1</button>' +
    '<button type="button" class="btn btn-sm ' + (o.tavolo ? 'st-attiva' : 'btn-ghost') + '" aria-pressed="' + !!o.tavolo + '" title="Scegli se compare sullo schermo dei giocatori" onclick="SchermoTavolo.sulTavolo(\'' + o.id + '\')">' + (o.tavolo ? 'Visibile' : 'Nascosto') + '</button>' +
    '<button type="button" class="btn btn-ghost btn-icon-sm ot-via" onclick="SchermoTavolo.elimina(\'' + o.id + '\')" aria-label="Elimina ' + esc(o.nome) + '">' + ico('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', 14) + '</button></div></div>').join('') + '</div>'
    : '<p class="text-muted text-sm" style="margin:0 0 10px;line-height:1.5;">Un orologio conta quanto manca a qualcosa: "Arrivano le guardie", "Il soffitto crolla". Tocca il cerchio per riempire uno spicchio. Resta nascosto finché non lo rendi visibile.</p>') +
    '<div class="ot-nuovo"><input id="' + dove + '-nome" class="form-input" autocomplete="off" placeholder="es. Arrivano le guardie" aria-label="Nome del nuovo orologio" onkeydown="if(event.key===\'Enter\')SchermoTavolo.nuovoOrologio(\'' + dove + '\')">' +
    '<select id="' + dove + '-max" class="form-select" aria-label="Spicchi">' + [4, 6, 8, 10, 12].map((n) => '<option value="' + n + '"' + (n === 6 ? ' selected' : '') + '>' + n + ' spicchi</option>').join('') + '</select>' +
    '<button type="button" class="btn btn-secondary" onclick="SchermoTavolo.nuovoOrologio(\'' + dove + '\')">Aggiungi</button></div>';

  const blocco = (id, el) => { el.dataset.bloccoOrologi = 'ob-' + id; el.innerHTML = orologiHTML('ob-' + id); };
  // Nelle schede della Wiki, accanto a "Mostra ai giocatori"
  const pulsante = (tipo, x) => '<button type="button" class="btn btn-ghost btn-sm" onclick="SchermoTavolo.daWiki(\'' + esc(tipo) + '\',\'' + esc(x.id) + '\')">' + ico(SCHERMO, 13) + ' Sullo schermo</button>';
  // Un documento si mostra subito com'e'; per le altre schede si sceglie prima cosa si puo' leggere
  const daWiki = (g, id) => {
    const d = g === 'lore' && ContenutiTavolo.documento(id);
    if (d) { if (!imp().scene.some((x) => x.tipo === 'doc' && x.id === id)) mostraDoc(id); avviso(d.nome); return; }
    ContenutiTavolo.scegli(g, id); apri('wiki');
  };

  // ── Finestra del master ──
  let _scheda = 'mostra', _cerca = '';
  // Tutto quello che c'e' sullo schermo, una riga per cosa
  const visibili = () => {
    const s = imp(), l = [];
    s.scene.forEach((sc, i) => {
      const doc = ContenutiTavolo.diScena(sc), v = sc.tipo === 'voce' ? voce(sc.gruppo, sc.id) : null, img = immagineDi(sc);
      if (doc) { l.push({ tipo: doc.voce === 'stemma' ? 'Stemma' : 'Documento', nome: doc.nome, img, via: 'togliImmagine(' + i + ')' }); return; }
      if (sc.tipo === 'file' || v?.immagine) l.push({ tipo: 'Immagine', nome: v ? v.nome || 'Senza nome' : sc.titolo || 'Dal dispositivo', nota: v && sc.nome ? 'con il nome' : !img ? 'da scegliere di nuovo' : '', img, via: 'togliImmagine(' + i + ')' });
    });
    if (s.testo) l.push({ tipo: 'Testo', nome: s.testo.titolo || String(s.testo.testo).slice(0, 60), via: 'togliTesto()' });
    const sk = s.scheda && ContenutiTavolo.foglioScheda(s.scheda), ng = s.negozio && ContenutiTavolo.listino(s.negozio);
    if (sk) l.push({ tipo: 'Scheda', nome: sk.titolo, nota: sk.campi.map((x) => x.et).join(', ') || 'solo il nome', via: 'togliScheda()' });
    if (ng) l.push({ tipo: 'Listino', nome: ng.titolo, via: 'mostraNegozio(\'' + s.negozio + '\')' });
    orologi().filter((o) => o.tavolo).forEach((o) => l.push({ tipo: 'Orologio', nome: o.nome, nota: o.pieni + ' di ' + o.max, o, via: 'sulTavolo(\'' + o.id + '\')' }));
    const v = _vivo();
    if (s.turni) l.push({ tipo: 'Ordine dei turni', nome: v.turni.map((x) => x.nome).join(', ') || 'Nessuno scontro adesso', via: 'turniSiNo()' });
    if (s.tempo) l.push({ tipo: 'Data e ora', nome: v.tempo ? v.tempo.ora + ', ' + v.tempo.data : 'Calendario non attivo', via: 'tempoSiNo()' });
    if (s.durate) l.push({ tipo: 'Torce ed effetti', nome: v.durate.map((x) => x.nome).join(', ') || 'Nessuno adesso', via: 'durateSiNo()' });
    return l;
  };
  const vedonoHTML = () => {
    const s = imp(), l = visibili();
    return '<div class="st-ora"><div class="st-ora-testa"><strong>' + (s.buio ? 'Schermo oscurato' : 'I giocatori vedono') + '</strong><button type="button" class="btn ' + (s.buio ? 'st-attiva' : 'btn-secondary') + '" aria-pressed="' + !!s.buio + '" onclick="SchermoTavolo.oscura()">' + (s.buio ? 'Riaccendi' : 'Oscura') + '</button>' + (l.length > 1 ? '<button type="button" class="btn btn-ghost" onclick="SchermoTavolo.togli()">Togli tutto</button>' : '') + '</div>' +
      (l.length ? (s.buio ? '<p>Quando lo riaccendi vedono:</p>' : '') + '<ul class="st-visti">' + l.map((x) => '<li><span class="st-mini">' + (x.img ? '<img src="' + _src(x.img) + '" alt="">' : x.o ? orologio(x.o) : ico(/Testo|Scheda|Listino|Documento|Stemma/.test(x.tipo) ? '<path d="M5 6h14M5 11h14M5 16h9"/>' : SCHERMO, 20)) + '</span><span class="st-cosa"><small>' + x.tipo + (x.nota ? ', ' + esc(x.nota) : '') + '</small><span>' + esc(x.nome) + '</span></span><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.' + x.via + '" aria-label="Togli ' + esc(x.nome) + ' dallo schermo">Togli</button></li>').join('') + '</ul>'
        : '<p>' + (s.buio ? 'Quando lo riaccendi vedono solo' : 'Solo') + ' il nome della campagna.</p>') + '</div>';
  };
  const _assicura = () => {
    if ($('modal-schermo-tavolo')) return;
    const o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-schermo-tavolo'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="st-h" style="max-width:760px;"><div class="modal-header"><h2 id="st-h" class="modal-title">Schermo del tavolo</h2>' +
      '<button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'schermo-tavolo\')" aria-label="Chiudi">' + ico('<path d="M18 6L6 18M6 6l12 12"/>') + '</button></div><div class="modal-body" id="st-scorri"><div class="st-anteprima"><iframe title="Anteprima di quello che vedono i giocatori" tabindex="-1" data-src="' + new URL('tavolo/anteprima/', location.origin + location.pathname.replace(/[^/]*$/, '')).href + '"></iframe></div><div id="st-corpo"></div></div></div>';
    document.body.appendChild(o);
  };
  const apri = (scheda) => { if (!camp()) { Toast.show('Apri prima una campagna', 'warning'); return; } _assicura(); _scheda = scheda || 'mostra'; _cerca = ''; canale(); disegna(); Modal.open('schermo-tavolo'); const fr = $('modal-schermo-tavolo').querySelector('iframe'); if (!fr.src) fr.src = fr.dataset.src; };

  const _elenco = (q = _cerca.toLowerCase(), segna = true) => {
    const c = camp();
    const h = GRUPPI.map(([g, nome, f]) => {
      const v = f(c).filter((x) => x[2] && (!q || String(x[1] || '').toLowerCase().includes(q)));
      return v.length ? '<section data-gruppo><h3 class="st-gruppo">' + nome + '</h3><div class="st-griglia">' + v.map((x) => '<button type="button" data-voce="' + esc(g + '|' + x[0]) + '" class="st-voce' + (segna && inMostra(g, x[0]) ? ' ora' : '') + '" onclick="SchermoTavolo.mostra(\'' + g + '\',\'' + esc(x[0]) + '\')"><img src="' + _src(x[2]) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span>' + esc(x[1] || 'Senza nome') + '</span></button>').join('') + '</div></section>' : '';
    }).join('');
    return h || '<p class="text-muted" style="padding:16px 0;">' + (q ? 'Nessuna immagine con questo nome.' : 'Le schede con un\'immagine (PNG, luoghi, mappe, documenti, oggetti) compaiono qui, pronte da mostrare.') + '</p>';
  };

  const _docHTML = () => { const s = imp(); return ContenutiTavolo.docHTML({ doc: (id) => s.scene.some((x) => x.tipo === 'doc' && x.id === id), negozio: s.negozio }); };

  // ── Turni, data ed effetti ──
  const altroHTML = () => {
    const s = imp(), t = _turni(), q = _tempo(), e = _effetti();
    const riga = (nome, spiega, su, fai) => '<div class="st-riga"><div><strong>' + nome + '</strong><p>' + spiega + '</p></div><button type="button" class="btn ' + (su ? 'st-attiva' : 'btn-secondary') + '" aria-pressed="' + !!su + '" onclick="SchermoTavolo.' + fai + '">' + (su ? 'Visibile' : 'Mostra') + '</button></div>';
    return riga('Ordine dei turni', t.length ? 'Si aggiorna da solo. Si vedono i personaggi; gli altri li scegli tu qui sotto.' : 'Compare da solo quando comincia uno scontro.', s.turni, 'turniSiNo()') +
      (t.length ? '<ul class="st-turni">' + t.map((x) => '<li' + (x.ora ? ' class="ora"' : '') + '><span>' + esc(x.nome) + (x.ora ? ' <small>di turno</small>' : '') + '</span>' + (x.pg ? '<small>Personaggio</small>' : '<button type="button" class="btn ' + (x.visibile ? 'st-attiva' : 'btn-ghost') + '" aria-pressed="' + x.visibile + '" aria-label="' + esc(x.nome) + ': ' + (x.visibile ? 'visibile' : 'nascosto') + '" onclick="SchermoTavolo.vistoSiNo(\'' + esc(x.id) + '\')">' + (x.visibile ? 'Visibile' : 'Nascosto') + '</button>') + '</li>').join('') + '</ul>' +
        (t.some((x) => !x.pg) ? '<div class="st-tasti"><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.vistiTutti(true)">Mostrali tutti</button><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.vistiTutti(false)">Nascondi tutti</button></div>' : '') : '') +
      riga('Data, ora e meteo', q ? esc([q.ora, q.data, q.meteo].filter(Boolean).join(', ')) : 'Serve il calendario della campagna attivo.', s.tempo, 'tempoSiNo()') +
      riga('Torce ed effetti a tempo', e.length ? esc(e.map((x) => x.nome + ' (' + x.resta + ')').join(', ')) : 'Quelli che accendi in Tempo di gioco.', s.durate, 'durateSiNo()');
  };

  // Testi gia' scritti: riempiono i campi, cosi' il master li rilegge prima di mostrarli
  const _testi = () => {
    const c = camp(), l = [], pulito = (h) => { const d = new DOMParser().parseFromString(String(h || ''), 'text/html'); d.querySelectorAll('.wiki-callout-secret').forEach((n) => n.remove()); return Testo.semplice(d.body.innerHTML).replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1').trim().slice(0, 4000); };
    const metti = (gruppo, nome, titolo, testo) => { if (testo) l.push({ gruppo, nome, titolo, testo }); };
    [...(c.sceneBeats || []), ...(c.sessioni_log || []).filter((s) => s.stato !== 'giocata').flatMap((s) => s.beats || [])].forEach((b) => (b.copione || []).filter((x) => x.t === 'leggi').forEach((x) => { const t = pulito(x.testo); metti('Da leggere nelle scene', (b.titolo || 'Scena') + ': ' + t.slice(0, 40), '', t); }));
    ContenutiTavolo.testi().forEach((x) => metti(x.gruppo, x.nome, x.titolo, x.testo));
    (c.wiki?.lore || []).forEach((x) => metti('Lore e documenti', x.titolo || 'Senza titolo', x.titolo || '', pulito(x.contenuto)));
    return l;
  };
  const _testiHTML = (l) => { const g = [...new Set(l.map((x) => x.gruppo))]; return '<option value="">Riprendi un testo già scritto</option>' + g.map((k) => '<optgroup label="' + esc(k) + '">' + l.map((x, i) => x.gruppo === k ? '<option value="' + i + '">' + esc(x.nome) + '</option>' : '').join('') + '</optgroup>').join(''); };
  const usaTesto = (i) => { const t = _testi()[i]; if (i === '' || !t) return; $('st-titolo').value = t.titolo; $('st-testo').value = t.testo; };

  // ── Telecomando: una finestra a parte per il master ──
  // Si accettano solo questi comandi; il resto (accesso, QR, finestre) resta qui.
  const COMANDI = { mostraDoc: 1, mostraNegozio: 1, scegliScheda: 1, campoScheda: 1, mostraScheda: 1, togliScheda: 1, mostra: 1, piuSiNo: 1, turniSiNo: 1, tempoSiNo: 1, durateSiNo: 1, vistoSiNo: 1, vistiTutti: 1, oscura: 1, togli: 1, togliImmagine: 1, togliTesto: 1, nomeSiNo: 1, daFileScelto: 1, testo: 1, cambia: 1, aggiungiOrologio: 1, sulTavolo: 1, eliminaSubito: 1 };
  let _tc = null, _teleVivo = false, _elencoInviato = '', _testiInviati = '', _wikiInviata = '', _docInviati = '';
  const _inviaTele = (tutto) => {
    if (!_teleVivo || !_tc) return;
    if (!camp()) { _tc.postMessage({ vuoto: true, da: SCHEDA }); return; }
    const s = imp(), d = document.documentElement.dataset, m = { da: SCHEDA, quando: _quando(), nome: camp().name || '', tema: { theme: d.theme, colore: d.colore, card: d.card }, vedono: vedonoHTML(), orologi: orologiHTML('tco'), conNome: _conNome, esito: _esitoT, altro: altroHTML(), piu: s.piu, ora: s.scene.filter((x) => x.tipo === 'voce').map((x) => x.gruppo + '|' + x.id) };
    // L'elenco porta le immagini, che possono pesare: si manda solo quando cambia
    const e = _elenco('', false), w = ContenutiTavolo.wikiHTML(), dh = _docHTML(), t = _testi(), tk = JSON.stringify(t);
    if (tutto || tk !== _testiInviati) { _testiInviati = tk; m.testi = t; m.testiHTML = _testiHTML(t); }
    if (tutto || dh !== _docInviati) { _docInviati = dh; m.doc = dh; }
    if (tutto || w !== _wikiInviata) { _wikiInviata = w; m.wiki = w; }
    if (tutto || e !== _elencoInviato) { _elencoInviato = e; m.elenco = e; }
    if (tutto) m.css = $('st-css').textContent;
    _tc.postMessage(m);
  };
  const _accendiTele = () => {
    if (typeof BroadcastChannel === 'undefined') return;
    _tc = new BroadcastChannel('pgs-telecomando');
    _tc.onmessage = (e) => {
      const d = e.data;
      if (d === 'ciao') { _teleVivo = true; _inviaTele(true); }
      else if (d === 'addio') _teleVivo = false;
      else if (d && d.per === SCHEDA && Object.hasOwn(COMANDI, d.fai) && camp()) azioni[d.fai](...(d.con || []));
    };
    window.addEventListener('pagehide', () => _tc.postMessage({ via: true, da: SCHEDA }));
  };
  const telecomando = () => {
    const w = window.open(new URL('telecomando/', location.origin + location.pathname.replace(/[^/]*$/, '')).href, 'pgs-telecomando', 'popup,width=480,height=820');
    if (!w) Toast.show('Il browser ha bloccato la finestra: consenti le finestre per questo sito', 'warning', 5000);
  };

  const disegna = () => {
    const el = $('st-corpo'); if (!el) return;
    const s = imp(), scheda = (k, t) => '<button type="button" role="tab" class="btn btn-sm ' + (_scheda === k ? 'st-attiva' : 'btn-ghost') + '" aria-selected="' + (_scheda === k) + '" onclick="SchermoTavolo._vai(\'' + k + '\')">' + t + '</button>';
    let h = vedonoHTML() + '<p id="st-esito" class="st-esito" role="status"' + (_esitoT ? '' : ' hidden') + '>' + esc(_esitoT) + '</p><div class="st-schede"><span role="tablist">' + scheda('mostra', 'Immagini') + scheda('wiki', 'Wiki') + scheda('doc', 'Documenti e negozi') + scheda('orologi', 'Orologi') + scheda('altro', 'Turni e tempo') + scheda('collega', 'Collega lo schermo') + '</span><button type="button" class="btn btn-secondary" onclick="SchermoTavolo.telecomando()" title="Una finestra a parte con questi comandi">Apri il telecomando</button></div>';
    if (_scheda === 'mostra') h += '<div class="st-strumenti"><input id="st-cerca" class="form-input" autocomplete="off" placeholder="Cerca un\'immagine" aria-label="Cerca un\'immagine" value="' + esc(_cerca) + '" oninput="SchermoTavolo._cercaVoce(this.value)">' +
      '<label class="btn btn-secondary" style="cursor:pointer;">Dal dispositivo<input type="file" accept="image/*" hidden onchange="SchermoTavolo.daFile(this)"></label><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.soloAdAlcuni()">Solo ad alcuni</button></div>' +
      '<label class="st-check"><input type="checkbox" ' + (_conNome ? 'checked' : '') + ' onchange="SchermoTavolo.nomeSiNo(this.checked)">Scrivi anche il nome sotto l\'immagine</label><label class="st-check"><input type="checkbox" ' + (s.piu ? 'checked' : '') + ' onchange="SchermoTavolo.piuSiNo(this.checked)"> Più immagini insieme, fino a ' + MAX + '</label>' +
      '<div id="st-elenco">' + _elenco() + '</div>' +
      '<details class="st-testo"><summary>Mostra un testo</summary><select class="form-select" aria-label="Riprendi un testo già scritto" onchange="SchermoTavolo.usaTesto(this.value)">' + _testiHTML(_testi()) + '</select><input id="st-titolo" class="form-input" autocomplete="off" placeholder="Titolo (facoltativo)" aria-label="Titolo"><textarea id="st-testo" class="form-input" data-no-editor rows="4" placeholder="Una lettera, un indovinello, un\'iscrizione..." aria-label="Testo da mostrare"></textarea><button type="button" class="btn btn-primary" onclick="SchermoTavolo.mandaTesto()">Mostra</button></details>';
    else if (_scheda === 'orologi') h += orologiHTML('st-or');
    else if (_scheda === 'altro') h += altroHTML();
    else if (_scheda === 'wiki') h += '<div data-wiki>' + ContenutiTavolo.wikiHTML() + '</div>';
    else if (_scheda === 'doc') h += _docHTML();
    else {
      const link = s.id ? indirizzo(s.id) : '';
      const due = _secondoHTML(), prima = window.screen.isExtended || _aperta();
      h += (prima ? due : '') + '<h3 class="st-gruppo">Su un altro dispositivo</h3>' + (s.attivo && s.id
        ? '<div class="st-qr">' + QR.svg(link) + '<div><p>Inquadra il codice con un tablet o con i telefoni dei giocatori. Chi guarda non deve registrarsi né installare niente.</p><input class="form-input" readonly value="' + esc(link) + '" onclick="this.select()" aria-label="Indirizzo dello schermo"><div class="st-tasti"><button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.copia()">Copia il link</button><button type="button" class="btn btn-ghost btn-sm" onclick="SchermoTavolo.spegni()">Scollega</button></div></div></div>'
        : '<p style="line-height:1.55;">Crea un codice QR da inquadrare con un tablet o con i telefoni dei giocatori. Serve internet e il tuo accesso; chi guarda non deve registrarsi.</p><button type="button" class="btn btn-primary" onclick="SchermoTavolo.accendi()">Crea il codice QR</button>') +
        '<h3 class="st-gruppo">Su una TV con internet</h3><p style="line-height:1.55;">Nel browser della TV apri <strong>' + esc(indirizzo('').replace(/^https?:\/\//, '').replace(/\/\?s=$/, '')) + '</strong>. Compare un codice: scrivilo qui.</p>' +
        '<div class="ot-nuovo"><input id="st-codice" class="form-input" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="Codice della TV" aria-label="Codice della TV" onkeydown="if(event.key===\'Enter\')SchermoTavolo.abbina()"><button type="button" class="btn btn-secondary" onclick="SchermoTavolo.abbina()">Collega</button></div>' +
        (prima ? '' : due) + '<h3 class="st-gruppo">In una finestra da spostare</h3><p style="line-height:1.55;">Si apre su questo schermo e la porti tu dove serve. Funziona anche senza internet.</p><button type="button" class="btn btn-secondary" onclick="SchermoTavolo.finestra()">Apri la finestra</button>';
    }
    el.innerHTML = h;
    const w = el.querySelector('[data-wiki]'); if (w) { w.addEventListener('cerca', ContenutiTavolo.filtra); w.querySelectorAll('[data-da]').forEach((e) => { const [g, id] = e.dataset.da.split(/\|(.*)/); e.src = _src(voce(g, id)?.immagine || '').replace(/&amp;/g, '&'); }); }
  };
  // Aggiorna senza perdere quello che si sta scrivendo
  const ridisegna = () => {
    if ($('modal-schermo-tavolo') && getComputedStyle($('modal-schermo-tavolo')).display !== 'none') { const t = $('st-scorri').scrollTop, cw = $('st-corpo').querySelector('.st-cercawiki'), cerco = cw?.value || '', fuoco = cw && document.activeElement === cw, prima = ['st-titolo', 'st-testo'].map((i) => $(i)?.value || ''), aperto = $('st-corpo').querySelector('.st-testo')?.open; disegna(); if ($('st-testo')) { $('st-titolo').value = prima[0]; $('st-testo').value = prima[1]; $('st-corpo').querySelector('.st-testo').open = !!aperto; } const cn = $('st-corpo').querySelector('.st-cercawiki'); if (cn && cerco) { cn.value = cerco; cn.dispatchEvent(new Event('input')); } if (cn && fuoco) cn.focus(); $('st-scorri').scrollTop = t; }
    document.querySelectorAll('[data-blocco-orologi]').forEach((b) => { b.innerHTML = orologiHTML(b.dataset.bloccoOrologi); });
    tessera();
    _inviaTele();
  };
  const _vai = (k) => { _scheda = k; disegna(); };
  const _cercaVoce = (v) => { _cerca = v; $('st-elenco').innerHTML = _elenco(); };

  let _finestra = null, _intera = false, _prossimo = 0;
  // ── Secondo schermo dello stesso computer (Chrome ed Edge): il master puo' non vederlo,
  // quindi la finestra nasce gia' di la' e lo schermo intero si comanda da qui.
  const _sa = () => typeof window.getScreenDetails === 'function';
  const _aperta = () => !!_finestra && !_finestra.closed;
  const _dallaFinestra = (m) => {
    if (m === 'intero-si' || m === 'intero-no') { _intera = m === 'intero-si'; ridisegna(); }
    else if (m === 'intero-errore') Toast.show('Il browser non ha messo la finestra a schermo intero. Tocca di nuovo Schermo intero', 'warning', 5000);
    else if (m === 'chiusa') { _qui = false; canale()?.postMessage('chi'); setTimeout(() => { if (!_aperta()) { _intera = false; ridisegna(); } }, 400); }
  };
  const secondo = async () => {
    let d;
    try { d = await window.getScreenDetails(); }
    catch (e) { Toast.show('Per aprire sul secondo schermo il browser deve avere il permesso di gestire le finestre: si dà dalle impostazioni del sito, accanto all\'indirizzo', 'warning', 8000); return; }
    const altri = d.screens.filter((x) => x !== d.currentScreen);
    if (!altri.length) { Toast.show('Vedo un solo schermo. Se il secondo è collegato, nelle impostazioni del computer scegli Estendi e non Duplica', 'warning', 8000); return; }
    // Con tre o piu' schermi ogni tocco passa al successivo
    const a = altri[_prossimo++ % altri.length];
    // Chiusa direttamente se la conosco; il messaggio serve se la pagina e' stata ricaricata
    if (_aperta()) _finestra.close(); else canale()?.postMessage('chiudi');
    _intera = false;
    _finestra = window.open(indirizzo('qui'), 'pgs-tavolo-' + Date.now(), 'popup,left=' + a.availLeft + ',top=' + a.availTop + ',width=' + a.availWidth + ',height=' + a.availHeight);
    if (!_finestra) { Toast.show('La finestra non si è aperta: tocca di nuovo il pulsante. Se non basta, consenti le finestre per questo sito', 'warning', 6000); return; }
    ridisegna();
    Toast.show('Aperto sul secondo schermo. Ora tocca Schermo intero', 'success', 5000);
  };
  // Il tocco avviene qui, lo schermo intero di la': il permesso del tocco si passa con "delegate"
  const intero = () => { if (!_aperta()) { ridisegna(); return; } _finestra.postMessage(_intera ? 'pgs-esci' : 'pgs-intero', { targetOrigin: location.origin, delegate: 'fullscreen' }); };
  const chiudiFinestra = () => { canale()?.postMessage('chiudi'); if (_aperta()) _finestra.close(); _finestra = null; _intera = false; ridisegna(); };
  const _secondoHTML = () => !_sa() ? '' : '<h3 class="st-gruppo">Su un secondo schermo</h3>' + (_aperta()
    ? '<p style="line-height:1.55;">' + (_intera ? 'I giocatori hanno lo schermo intero.' : 'La finestra è aperta. Mettila a schermo intero da qui.') + '</p><div class="st-tasti"><button type="button" class="btn ' + (_intera ? 'btn-secondary' : 'btn-primary') + '" onclick="SchermoTavolo.intero()">' + (_intera ? 'Esci da schermo intero' : 'Schermo intero') + '</button>' + '<button type="button" class="btn btn-ghost" onclick="SchermoTavolo.secondo()">Riapri sull\'altro schermo</button><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.chiudiFinestra()">Chiudi la finestra</button></div>'
    : '<p style="line-height:1.55;">Per un monitor o una TV collegati a questo computer. Si apre direttamente di là, senza trascinare niente. La prima volta il browser chiede un permesso. Funziona anche senza internet.</p><button type="button" class="btn btn-primary" onclick="SchermoTavolo.secondo()">Apri sul secondo schermo</button>');
  const finestra = () => { canale(); _finestra = window.open(indirizzo('qui'), 'pgs-tavolo', 'width=1100,height=700'); if (!_finestra) Toast.show('Il browser ha bloccato la finestra: consenti le finestre per questo sito', 'warning', 5000); };
  // La TV mostra un codice e ascolta li'; il master ci scrive quale schermo aprire
  const abbina = async () => {
    const c = $('st-codice').value.trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(c)) { Toast.show('Il codice della TV ha 6 caratteri', 'warning'); return; }
    if (!imp().attivo) await accendi();
    if (!imp().attivo) return;
    try { await firebase.database().ref('campagne/tv_' + c + '/pg_live/schermo').set({ s: imp().id }); Toast.show('TV collegata', 'success'); }
    catch (e) { Toast.show('Non riesco a collegare la TV: controlla internet', 'error'); }
  };
  const accendi = async () => {
    const u = typeof firebase !== 'undefined' && firebase.apps?.length ? firebase.auth().currentUser : null;
    if (!u) { Toast.show('Per il codice QR serve l\'accesso: tocca Accedi in alto a destra. La finestra su questo dispositivo funziona anche senza.', 'warning', 6000); return; }
    const l = 'abcdefghijkmnpqrstuvwxyz23456789', id = imp().id || 'tav_' + [...crypto.getRandomValues(new Uint8Array(22))].map((x) => l[x % l.length]).join('');
    _salva({ id, attivo: true });
  };
  const spegni = async () => {
    const id = imp().id;
    // Il prossimo codice sara' nuovo: chi aveva il vecchio non vede piu' niente
    App.saveActiveCampaign({ schermoTavolo: { ...imp(), id: '', attivo: false } });
    ridisegna();
    try { await firebase.database().ref('campagne/' + id + '/data').set({ vista: true, tavolo: true, chiusa: true, aggiornatoAt: Date.now() }); } catch (e) { Toast.show('Senza internet lo schermo resta acceso finché non si ricollega', 'warning', 4000); }
  };
  const copia = async () => { const l = indirizzo(imp().id); try { await navigator.clipboard.writeText(l); Toast.show('Link copiato', 'success'); } catch (e) { Toast.show(l, 'info', 8000); } };

  // ── Tessera in Sessione Live ──
  let _chiave = '';
  const tessera = () => {
    const b = $('st-tessera'); if (!b || !camp()) return;
    const s = imp(), k = JSON.stringify([camp().id, s.attivo, s.buio, s.scene, s.testo, s.scheda, s.negozio, s.visti, _sa() && window.screen.isExtended, _aperta(), _intera, orologi(), visibili().map((x) => [x.nome, x.nota, (x.img || '').length]), s.durate && _effetti(), rapide().map((x) => [x.id, x.nome, x.img.length, x.img.slice(-40)])]);
    if (k === _chiave && b.firstChild) return;
    _chiave = k;
    const r = rapide();
    b.innerHTML = '<div class="card-header"><h2 class="card-title">Schermo del tavolo</h2></div><p class="st-spiega">' + (r.length ? 'Tocca un\'immagine per mostrarla su una TV, un tablet o i telefoni.' : 'Mostra immagini e orologi su una TV, un tablet o i telefoni.') + '</p>' + (s.buio || visibili().length ? vedonoHTML() : '') +
      (r.length ? '<div class="st-rapide">' + r.map((x) => { const ora = inMostra(x.g, x.id); return '<button type="button" class="st-voce' + (ora ? ' ora' : '') + '" aria-pressed="' + ora + '" onclick="SchermoTavolo.mostraDaScheda(\'' + x.g + '\',\'' + esc(x.id) + '\')"><img src="' + _src(x.img) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span>' + esc(x.nome) + '</span></button>'; }).join('') + '</div>' : '') +
      (orologi().length ? '<div class="ot-mini">' + orologi().map((o) => '<button type="button" onclick="SchermoTavolo.cambia(\'' + o.id + '\',1)" title="Avanza di uno" aria-label="' + esc(o.nome) + ': ' + o.pieni + ' di ' + o.max + ', avanza di uno">' + orologio(o) + '<span>' + esc(o.nome) + '</span></button>').join('') + '</div>' : '') +
      '<div class="st-tasti"><button type="button" class="btn btn-sm btn-secondary" onclick="SchermoTavolo.apri(\'mostra\')">' + (r.length ? 'Tutte le immagini' : 'Mostra un\'immagine') + '</button><button type="button" class="btn ' + (s.attivo ? 'btn-secondary' : 'btn-primary') + ' btn-sm" onclick="SchermoTavolo.apri(\'collega\')">' + (s.attivo ? 'Codice QR' : 'Collega con QR') + '</button><button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.apri(\'orologi\')">Orologi</button>' +
      (_sa() && (window.screen.isExtended || _aperta()) ? '<button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.' + (_aperta() ? 'intero()">' + (_intera ? 'Esci da schermo intero' : 'Schermo intero') : 'secondo()">Secondo schermo') + '</button>' : '') +
      '<button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.telecomando()">Telecomando</button></div>';
  };

  const _css = () => {
    const st = document.createElement('style');
    st.id = 'st-css';
    st.textContent = `
      ${CSS_OROLOGIO}
      .st-spiega { margin:0 0 12px; line-height:1.5; font-size:1rem; color:var(--text-secondary); } .st-spiega strong { color:var(--text-primary); }
      #st-tessera .btn, #du-tessera .btn, #modal-schermo-tavolo .modal-body .btn, #modal-nomi-collegare .modal-footer .btn, #modal-ancora-da-usare .modal-body .btn { min-height:44px; padding:10px 16px; font-size:0.92rem; }
      #modal-schermo-tavolo .form-input, #modal-schermo-tavolo .form-select, #du-tessera .form-input, #du-tessera .form-select { min-height:44px; font-size:1rem; }
      .btn:is(.st-attiva, #st-mai) { background:var(--text-primary) !important; color:var(--bg-primary) !important; }
      #st-tessera { display:flex; flex-direction:column; } #st-tessera .st-tasti { margin-top:auto; padding-top:16px; display:grid; grid-template-columns:1fr 1fr; gap:8px; } #st-tessera .st-tasti .btn { padding:10px 8px; }
      .st-rapide { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
      @media (min-width:1100px) { .st-rapide { grid-template-columns:repeat(6,minmax(0,1fr)); } #st-tessera .st-tasti { grid-template-columns:repeat(auto-fit,minmax(110px,1fr)); } }
      :root:not([data-theme="light"]) :is(.st-check, .ndc-riga, #sz-body) input[type="checkbox"] { color-scheme:dark; }
      .ot-griglia { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:12px; margin-bottom:14px; }
      .ot-uno .ot-via { position:absolute; top:4px; right:4px; width:36px; min-width:36px; height:36px; min-height:36px; padding:0; display:grid; place-items:center; border-radius:50%; background:none; }
      .ot-uno { position:relative; display:flex; flex-direction:column; align-items:center; gap:4px; padding:14px 10px; border-radius:16px; background:var(--bg-card); text-align:center; }
      .ot-tocca { width:112px; padding:0; border:0; background:none; color:var(--text-primary); cursor:pointer; border-radius:50%; }
      .ot-nome { font-weight:600; line-height:1.3; overflow-wrap:anywhere; }
      .ot-conto { font-size:0.9rem; color:var(--text-secondary); }
      .ot-tasti { display:flex; flex-wrap:wrap; justify-content:center; gap:4px; margin-top:4px; }
      .ot-nuovo { display:flex; flex-wrap:wrap; gap:8px; }
      .ot-nuovo input { flex:1 1 180px; } .ot-nuovo select { flex:0 0 auto; width:auto; }
      .ot-mini { display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 0; }
      .ot-mini button { display:flex; align-items:center; gap:8px; min-height:44px; padding:4px 14px 4px 4px; border:0; border-radius:999px; background:color-mix(in oklch, var(--text-primary) 9%, transparent); color:var(--text-primary); font:inherit; font-size:0.92rem; cursor:pointer; text-align:left; }
      .ot-mini svg { width:36px; flex-shrink:0; }
      .st-ora { padding:12px 14px; border-radius:16px; background:var(--bg-card); } #st-tessera .st-ora { margin-bottom:14px; padding:12px 14px; background:color-mix(in oklch, var(--text-primary) 6%, transparent); }
      .st-ora-testa { display:flex; align-items:center; gap:8px; flex-wrap:wrap; } .st-ora-testa strong { flex:1 1 130px; }
      .st-ora p { margin:8px 0 0; line-height:1.45; color:var(--text-secondary); }
      .st-visti { list-style:none; margin:10px 0 0; padding:0; display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr)); gap:6px 16px; }
      .st-visti li { display:flex; align-items:center; gap:10px; min-width:0; }
      .st-mini { width:44px; height:44px; flex-shrink:0; display:grid; place-items:center; border-radius:10px; overflow:hidden; color:var(--text-primary); background:color-mix(in oklch, var(--text-primary) 9%, transparent); } .st-mini img { width:100%; height:100%; object-fit:cover; } .st-mini .ot-disco { width:36px; }
      .st-riga { display:flex; align-items:center; gap:14px; padding:14px 0 10px; } .st-riga > div { flex:1; min-width:0; } .st-riga p { margin:4px 0 0; line-height:1.45; color:var(--text-secondary); }
      .st-turni { list-style:none; margin:0 0 6px; padding:0; } .st-turni li { display:flex; align-items:center; gap:10px; min-height:48px; padding:2px 12px; border-radius:12px; } .st-turni li > span { flex:1; min-width:0; font-weight:600; overflow-wrap:anywhere; } .st-turni small { font-weight:400; font-size:0.84rem; color:var(--text-secondary); } .st-turni li.ora { background:color-mix(in oklch, var(--ac) 16%, transparent); }
      .st-anteprima { position:relative; width:100%; max-width:560px; aspect-ratio:16/9; margin:0 auto 12px; overflow:hidden; border-radius:12px; background:#0b0908; box-shadow:0 0 0 1px color-mix(in oklch, var(--text-primary) 16%, transparent); container-type:inline-size; }
      .st-anteprima iframe { position:absolute; top:0; left:0; width:1280px; max-width:none; height:720px; border:0; pointer-events:none; transform-origin:0 0; transform:scale(calc(100cqw / 1280px)); }
      .st-fogli .st-voce img { aspect-ratio:3/4; object-position:top; background:color-mix(in oklch, var(--text-primary) 6%, transparent); } .st-voce small { display:block; font-weight:400; font-size:0.84rem; opacity:.85; }
      .st-scheda { display:flex; align-items:center; gap:12px; width:100%; min-height:44px; padding:8px 12px; border:0; border-radius:10px; background:none; color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; overflow-wrap:anywhere; } .st-scheda > img { width:64px; height:64px; flex-shrink:0; border-radius:10px; object-fit:cover; object-position:top; } .st-scheda > span { min-width:0; font-weight:600; } .st-scheda small { display:block; font-weight:400; font-size:0.86rem; color:var(--text-secondary); }
      .st-scelta-testa { display:flex; align-items:center; gap:14px; margin:10px 0; } .st-scelta-testa img { width:72px; height:72px; border-radius:14px; object-fit:cover; object-position:top; } .st-scelta-testa .st-gruppo { margin:0; }
      .st-scheda:hover { background:color-mix(in oklch, var(--text-primary) 9%, transparent); }
      .st-campo { display:flex; gap:12px; padding:10px 0; cursor:pointer; line-height:1.4; } .st-campo input { width:22px; height:22px; flex-shrink:0; accent-color:var(--ac); } .st-campo small { display:block; margin-top:2px; font-size:0.88rem; color:var(--text-secondary); overflow-wrap:anywhere; }
      :root:not([data-theme="light"]) .st-campo input { color-scheme:dark; }
      [data-wiki] [hidden] { display:none !important; } [data-wiki] .st-testo { margin-top:4px; } .st-scelta .st-gruppo { margin-top:12px; } .st-scelta p { margin:0 0 6px; color:var(--text-secondary); }
      .st-testo .form-select { width:100%; margin-bottom:8px; }
      .st-cosa { flex:1; min-width:0; display:flex; flex-direction:column; line-height:1.3; } .st-cosa small { font-size:0.84rem; color:var(--text-secondary); } .st-cosa > span { font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .st-esito { margin:8px 0 0; padding:9px 12px; border-radius:10px; background:color-mix(in srgb, var(--warning-text, #b8860b) 14%, transparent); font-size:0.88rem; line-height:1.45; }
      .st-schede, .st-schede > span { display:flex; flex-wrap:wrap; gap:6px; } .st-schede { margin:14px 0; justify-content:space-between; }
      .st-strumenti { display:flex; gap:8px; flex-wrap:wrap; } .st-strumenti input.form-input { flex:1 1 180px; }
      .st-check { display:flex; align-items:center; gap:8px; min-height:44px; cursor:pointer; font-size:0.92rem; } .st-check input { accent-color:var(--ac); width:22px; height:22px; }
      .st-gruppo { font-size:1.3rem; line-height:1.15; margin:24px 0 10px; }
      .st-griglia { display:grid; grid-template-columns:repeat(auto-fill,minmax(108px,1fr)); gap:10px; }
      .st-voce { display:flex; flex-direction:column; justify-content:flex-start; align-items:stretch; min-width:0; padding:0; border:0; border-radius:14px; overflow:hidden; background:color-mix(in oklch, var(--text-primary) 9%, transparent); color:var(--text-primary); font:inherit; cursor:pointer; text-align:left; transition:background .15s; } .st-voce:hover { background:color-mix(in oklch, var(--text-primary) 16%, transparent); }
      .st-voce img { width:100%; aspect-ratio:1; object-fit:cover; display:block; }
      .st-voce span { display:block; margin:8px 10px; font-size:0.88rem; font-weight:600; line-height:1.25; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
      .st-voce.ora, .st-voce.ora:hover { background:var(--ac); color:var(--ac-t); box-shadow:0 0 0 2px var(--ac); }
      .st-testo { margin-top:20px; }
      .st-testo summary, .du-altro summary, .boss-regola summary { cursor:pointer; list-style:none; min-height:44px; display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:1rem; font-weight:600; color:var(--text-primary); }
      .st-testo summary::-webkit-details-marker, .du-altro summary::-webkit-details-marker, .boss-regola summary::-webkit-details-marker { display:none; }
      .st-testo summary::after, .du-altro summary::after, .boss-regola summary::after { content:''; width:9px; height:9px; margin-right:4px; border:solid currentColor; border-width:0 2px 2px 0; transform:translateY(-2px) rotate(45deg); } details[open] > summary::after { transform:translateY(2px) rotate(-135deg) !important; } .st-testo > * + * { margin-top:8px; }
      .st-qr { display:flex; flex-wrap:wrap; gap:18px; align-items:flex-start; } .st-qr > svg { width:210px; flex-shrink:0; border-radius:12px; } .st-qr > div { flex:1 1 220px; } .st-qr p { margin:0 0 10px; line-height:1.55; }
      .st-tasti { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }`;
    document.head.appendChild(st);
  };

  // ══ Lo schermo dei giocatori ══
  const pagina = () => {
    document.title = 'Schermo del tavolo';
    const st = document.createElement('style');
    st.textContent = `${CSS_OROLOGIO}
      html, html body { background:#0b0908 !important; overflow:hidden; height:100%; }
      #tv { position:fixed; inset:0; display:flex; flex-direction:column; color:#f6efe6; font-family:var(--font-body, sans-serif); background:#0b0908; --ot:#e8842c; --ot-fine:#e0453a; }
      #tv-scena { flex:1; min-height:0; display:grid; grid-template:minmax(0,1fr) / minmax(0,1fr); place-items:center; position:relative; }
      #tv-imgs { width:100%; height:100%; min-height:0; display:grid; grid-template:minmax(0,1fr) / minmax(0,1fr); gap:clamp(6px,1vw,16px); }
      #tv-imgs[data-n="2"] { grid-template-columns:repeat(2,minmax(0,1fr)); } #tv-imgs[data-n="3"] { grid-template-columns:repeat(3,minmax(0,1fr)); } #tv-imgs[data-n="4"] { grid-template:repeat(2,minmax(0,1fr)) / repeat(2,minmax(0,1fr)); }
      .tv-img { margin:0; min-width:0; min-height:0; display:flex; flex-direction:column; } .tv-img > div { flex:1; min-height:0; position:relative; display:grid; place-items:center; }
      .tv-img figcaption { padding:10px 12px 4px; text-align:center; font-family:var(--font-display, serif); font-size:clamp(1.4rem,4vw,2.8rem); line-height:1.15; } .tv-img figcaption:empty { display:none; } #tv-imgs:not([data-n="1"]) figcaption { font-size:clamp(1rem,2.2vw,1.7rem); }
      #tv-alto { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:8px 28px; padding:14px 20px; font-size:clamp(1rem,1.9vw,1.5rem); line-height:1.3; text-align:center; } #tv-alto:empty { display:none; }
      #tv-alto ol { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; justify-content:center; gap:6px 8px; } #tv-alto li { padding:4px 14px; border-radius:999px; background:#ffffff1a; } #tv-alto li.ora { background:var(--ot); color:#1a0d04; font-weight:700; }
      #tv-tempo strong { margin-right:.5em; }
      #tv.doppio #tv-scena { grid-template-columns:minmax(0,3fr) minmax(0,2fr); } #tv.doppio .tv-foglio { padding:3vh 3vw 3vh 2vw; max-width:none; }
      @media (orientation:portrait) { #tv.doppio #tv-scena { grid-template:minmax(0,3fr) minmax(0,2fr) / minmax(0,1fr); } #tv.doppio .tv-foglio { padding:2vh 6vw; } #tv-imgs[data-n="2"] { grid-template:repeat(2,minmax(0,1fr)) / minmax(0,1fr); } #tv-imgs[data-n="3"] { grid-template:repeat(3,minmax(0,1fr)) / minmax(0,1fr); } #tv.doppio #tv-imgs[data-n="2"] { grid-template:minmax(0,1fr) / repeat(2,minmax(0,1fr)); } #tv.doppio #tv-imgs[data-n="3"] { grid-template:minmax(0,1fr) / repeat(3,minmax(0,1fr)); } }
      #tv-scena img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; animation:tv-su .5s ease; }
      .tv-foglio { max-width:min(900px,88vw); max-height:100%; overflow-y:auto; padding:4vh 0; text-align:center; animation:tv-su .5s ease; }
      .tv-foglio h1 { font-family:var(--font-display, serif); font-size:1.6em; line-height:1.15; margin:0 0 .5em; color:inherit; }
      #tv-fogli { width:100%; height:100%; min-height:0; display:grid; grid-template:minmax(0,1fr) / minmax(0,1fr); place-items:center; gap:0 2vw; }
      #tv-fogli:not([data-n="1"]) { grid-template:minmax(0,1fr) / none; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); } #tv.doppio #tv-scena:has(#tv-fogli:not([data-n="1"])) { grid-template-columns:minmax(0,1fr) minmax(0,2fr); }
      @media (orientation:portrait) { #tv.doppio #tv-scena:has(#tv-fogli:not([data-n="1"])) { grid-template:minmax(0,2fr) minmax(0,3fr) / minmax(0,1fr); } #tv-fogli:not([data-n="1"]) { grid-template:none / minmax(0,1fr); grid-auto-flow:row; grid-auto-rows:minmax(0,1fr); } }
      .tv-foglio { box-sizing:border-box; } .tv-foglio h2 { color:inherit; margin:-.3em 0 .8em; font-size:1em; font-weight:400; opacity:.8; } .tv-foglio p + p, .tv-foglio p + table { margin-top:.7em; } .tv-foglio .tv-campo { text-align:left; } .tv-campo b { color:var(--ot); font-weight:600; margin-right:.4em; }
      .tv-foglio table { border-collapse:collapse; margin-left:auto; margin-right:auto; min-width:min(100%,20em); text-align:left; line-height:1.3; } .tv-foglio td { padding:.35em .5em; vertical-align:baseline; } .tv-foglio td:not(:first-child) { text-align:right; white-space:nowrap; } .tv-foglio td:last-child { color:var(--ot); font-weight:600; } .tv-foglio td small { display:block; font-size:.72em; opacity:.8; } .tv-foglio tr.finito { opacity:.5; }
      .tv-foglio p { font-size:1em; line-height:1.5; white-space:pre-wrap; margin:0; }
      .tv-attesa { text-align:center; padding:24px; color:#c9bcae; font-size:clamp(1rem,2vw,1.4rem); line-height:1.5; }
      .tv-codice { display:block; margin:.25em 0 .3em; color:#fff; font-size:clamp(3rem,13vw,8rem); line-height:1.1; letter-spacing:.12em; padding-left:.12em; }
      #tv-orologi { display:flex; justify-content:center; flex-wrap:wrap; gap:clamp(12px,3vw,40px); padding:16px 20px 22px; }
      #tv-orologi:empty { display:none; }
      #tv-orologi > div { display:flex; flex-direction:column; align-items:center; gap:8px; width:clamp(96px,15vmin,190px); text-align:center; font-size:clamp(.95rem,1.8vw,1.4rem); font-weight:600; line-height:1.2; }
      #tv:not(.solo-orologi) #tv-orologi { padding:10px 20px 14px; } #tv:not(.solo-orologi) #tv-orologi > div { flex-direction:row; width:auto; max-width:340px; text-align:left; } #tv:not(.solo-orologi) #tv-orologi svg { width:clamp(56px,10vmin,110px); flex-shrink:0; }
      #tv.solo-orologi #tv-scena { display:none; } #tv.solo-orologi #tv-orologi { flex:1; align-items:center; align-content:center; } #tv.solo-orologi #tv-orologi > div { width:clamp(140px,34vmin,380px); }
      #tv.buio > *:not(#tv-pieno) { visibility:hidden; }
      #tv-pieno { position:absolute; right:14px; top:14px; min-height:44px; padding:8px 18px; border-radius:999px; border:1px solid #ffffff44; background:#000a; color:#fff; font:inherit; cursor:pointer; opacity:0; transition:opacity .3s; pointer-events:none; }
      #tv.mossa #tv-pieno { opacity:1; pointer-events:auto; }
      @keyframes tv-su { from { opacity:0; } }
      @media (prefers-reduced-motion:reduce) { #tv-scena img, .tv-foglio { animation:none; } }`;
    document.head.appendChild(st);
    const tv = document.createElement('div');
    tv.id = 'tv';
    tv.innerHTML = '<div id="tv-alto"></div><div id="tv-scena"><div class="tv-attesa">Mi collego…</div></div><div id="tv-orologi"></div><button type="button" id="tv-pieno">Schermo intero</button>';
    document.body.appendChild(tv);
    let t = null;
    const mossa = () => { tv.classList.add('mossa'); clearTimeout(t); t = setTimeout(() => tv.classList.remove('mossa'), 3000); };
    ['pointermove', 'pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, mossa)); mossa();
    $('tv-pieno').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
    if (!document.documentElement.requestFullscreen) $('tv-pieno').remove();
    const sveglio = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch (e) {} };
    if (!ANTEPRIMA) sveglio(); if (!ANTEPRIMA) document.addEventListener('visibilitychange', () => { if (!document.hidden) sveglio(); });

    let imgOra = '', testoOra = '';
    // Il testo si rimpicciolisce finche' ci sta: davanti allo schermo nessuno puo' scorrerlo
    const adatta = () => $('tv-scena').querySelectorAll('.tv-foglio').forEach((f) => { let n = Math.round(Math.min(40, Math.max(20, innerWidth * .028))); do f.style.fontSize = n + 'px'; while (f.scrollHeight > f.clientHeight + 1 && --n >= 12); });
    addEventListener('resize', adatta); document.fonts?.ready.then(adatta);
    const attesa = (x) => { imgOra = testoOra = ''; tv.className = ''; $('tv-scena').innerHTML = '<div class="tv-attesa">' + x + '</div>'; $('tv-alto').innerHTML = $('tv-orologi').innerHTML = ''; };
    // Un documento dello Scrittoio dalla sua ricetta. I file per disegnarlo si caricano solo quando ne arriva uno
    let _attrezzi = null;
    const ridisegnaDoc = async (testo) => {
      const base = new URL('../', document.currentScript?.src || document.querySelector('script[src*="schermo-tavolo"]').src);
      const carica = (f) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('js/' + f, base).href; s.onload = ok; s.onerror = no; document.head.append(s); });
      _attrezzi = _attrezzi || (async () => { for (const f of ['svg-immagine.js', 'cartografo-motore.js', 'araldica.js', 'documenti.js']) await carica(f); })();
      try { await _attrezzi; } catch (e) { _attrezzi = null; throw e; }
      const r = JSON.parse(testo), px = (f) => SvgImmagine.fontDa(new URL('assets/fonts/' + f, base).href);
      const m = r.voce === 'stemma' ? Araldica.genera({ ...r.op, nome: r.op.nome || '' }) : Documenti.genera({ ...r.op, tipo: r.voce, stemma: r.stemma, stemmaImg: null, iniziale: '', ritrattoImg: null });
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SvgImmagine.conFont(m.svg, (await px('documenti-base.css')) + (await px('documenti.css'))));
    };
    const mostraDati = (d) => {
      // Una volta sola per versione: se la copia salvata e' ancora vecchia non deve ricaricarsi all'infinito
      if (d?.v > VERSIONE && sessionStorage.getItem('pgs-tavolo-v') !== String(d.v)) { sessionStorage.setItem('pgs-tavolo-v', d.v); location.reload(); return; }
      if (!d || d.chiusa) { attesa('Questo schermo non è più collegato.<br>Chiedi al master un nuovo codice.'); return; }
      const or = Array.isArray(d.orologi) ? d.orologi : Object.values(d.orologi || {});
      const lista = (v) => Array.isArray(v) ? v : Object.values(v || {}), im = (d.immagini ? lista(d.immagini) : d.scena ? [d.scena] : []).filter((x) => x?.ricetta || /^(https?:|data:image|blob:)/.test(x?.immagine || '')).slice(0, 4), tx = d.fogli ? lista(d.fogli).filter(Boolean) : d.testo?.testo ? [d.testo] : d.scena?.testo ? [d.scena] : [];
      tv.classList.toggle('buio', !!d.buio);
      tv.classList.toggle('solo-orologi', !im.length && !tx.length && or.length > 0);
      tv.classList.toggle('doppio', !!(im.length && tx.length));
      const z = $('tv-scena'), kI = im.length ? JSON.stringify(im) : '', kT = tx.length ? JSON.stringify(tx) : '';
      z.querySelector(':scope > .tv-attesa')?.remove();
      // Ogni parte si ridisegna solo se cambia lei: l'altra non lampeggia
      if (kI !== imgOra) {
        imgOra = kI;
        const vecchie = [...z.querySelectorAll('.tv-img')]; let g = $('tv-imgs');
        if (!im.length) g?.remove();
        else {
          if (!g) { g = document.createElement('div'); g.id = 'tv-imgs'; z.prepend(g); }
          g.dataset.n = im.length;
          g.replaceChildren(...im.map((x) => {
            const gia = vecchie.findIndex((v) => v._src === (x.immagine || x.ricetta)), f = gia >= 0 ? vecchie.splice(gia, 1)[0] : document.createElement('figure');
            if (!f._src) { f._src = x.immagine || x.ricetta; f.className = 'tv-img'; f.innerHTML = '<div></div><figcaption></figcaption>'; const i = new Image(); i.onerror = () => { f.firstChild.innerHTML = '<div class="tv-attesa">L\'immagine non si apre.</div>'; }; f.firstChild.append(i); if (x.immagine) i.src = x.immagine; else ridisegnaDoc(x.ricetta).then((u) => { i.src = u; }).catch(() => i.onerror()); }
            f.lastChild.textContent = x.titolo || ''; const i = f.querySelector('img'); if (i) i.alt = x.titolo || '';
            return f;
          }));
        }
      }
      if (kT !== testoOra) {
        testoOra = kT; $('tv-fogli')?.remove();
        if (tx.length) z.insertAdjacentHTML('beforeend', '<div id="tv-fogli" data-n="' + tx.length + '">' + tx.map((x) => '<div class="tv-foglio">' + (x.titolo ? '<h1>' + esc(x.titolo) + '</h1>' : '') + (x.sotto ? '<h2>' + esc(x.sotto) + '</h2>' : '') + (x.testo ? '<p>' + esc(x.testo) + '</p>' : '') +
          lista(x.campi).map((c) => c.solo ? '<p>' + esc(c.testo) + '</p>' : '<p class="tv-campo"><b>' + esc(c.et) + '</b> ' + esc(c.testo) + '</p>').join('') +
          (lista(x.righe).length ? '<table><tbody>' + lista(x.righe).map((o) => '<tr' + (o.quanti === '0' ? ' class="finito"' : '') + '><td>' + esc(o.nome) + (o.nota ? '<small>' + esc(o.nota) + '</small>' : '') + '</td><td>' + (o.quanti === '0' ? 'esaurito' : o.quanti ? '×' + esc(o.quanti) : '') + '</td><td>' + esc(o.prezzo) + '</td></tr>').join('') + '</tbody></table>' : '') + '</div>').join('') + '</div>');
      }
      if (!im.length && !tx.length) z.innerHTML = '<div class="tv-attesa">' + esc(d.nome || '') + '</div>';
      const tu = lista(d.turni), du = lista(d.durate), q = d.tempo;
      $('tv-alto').innerHTML = (q ? '<div id="tv-tempo"><strong>' + esc(q.ora) + '</strong>' + esc([q.data, q.meteo].filter(Boolean).join(', ')) + '</div>' : '') + (du.length ? '<div>' + du.map((x) => esc(x.nome) + ': ' + esc(x.resta)).join(' &nbsp; ') + '</div>' : '') + (tu.length ? '<ol aria-label="Ordine dei turni">' + tu.map((x) => '<li' + (x.ora ? ' class="ora" aria-current="true"' : '') + '>' + esc(x.nome) + '</li>').join('') + '</ol>' : '');
      $('tv-orologi').innerHTML = or.map((o) => '<div>' + orologio({ max: Math.min(12, Math.max(1, +o.max || 6)), pieni: +o.pieni || 0 }) + '<span>' + esc(o.nome) + '</span></div>').join('');
      adatta();
    };

    if (PARAM === 'qui') {
      const bc = new BroadcastChannel(CANALE); let visto = false, ultimo = -1;
      if (ANTEPRIMA) {
        $('tv-pieno').remove();
        bc.onmessage = (e) => { if (e.data && typeof e.data === 'object') { const q = e.data.quando ?? -1; if (q < ultimo) return; ultimo = q; mostraDati(e.data); } };
        bc.postMessage('ciao-anteprima');
        return;
      }
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || e.source !== window.opener) return;
        if (e.data === 'pgs-esci') document.exitFullscreen?.().catch(() => {});
        else if (e.data === 'pgs-intero') document.documentElement.requestFullscreen().catch(() => bc.postMessage('intero-errore'));
      });
      document.addEventListener('fullscreenchange', () => bc.postMessage(document.fullscreenElement ? 'intero-si' : 'intero-no'));
      window.addEventListener('pagehide', () => bc.postMessage('chiusa'));
      bc.onmessage = (e) => { if (e.data === 'chi') bc.postMessage('presente'); else if (e.data === 'chiudi') window.close(); else if (e.data && typeof e.data === 'object') { const q = e.data.quando ?? -1; if (q < ultimo) return; ultimo = q; visto = true; mostraDati(e.data); } };
      bc.postMessage('ciao');
      setTimeout(() => { if (!visto) attesa('Tieni aperta la tua campagna nell\'altra finestra:<br>quello che mostri compare qui.'); }, 1500);
      return;
    }
    // Pronto Firebase: senza account, solo per questa scheda del browser (l'app non se ne accorge)
    const collegati = (poi, no) => {
      let giri = 0;
      const attendi = () => {
        if (typeof firebase === 'undefined' || !firebase.apps?.length) { if (++giri > 60) attesa('Non riesco a collegarmi. Controlla internet e ricarica.'); else setTimeout(attendi, 250); return; }
        const auth = firebase.auth();
        const via = auth.onAuthStateChanged((u) => { via(); if (u) poi(); else auth.setPersistence('session').then(() => auth.signInAnonymously()).then(poi).catch(no); });
      };
      attendi();
    };
    if (!PARAM) {
      const l = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', codice = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => l[x % l.length]).join('');
      collegati(() => {
        const r = firebase.database().ref('campagne/tv_' + codice + '/pg_live/schermo');
        r.on('value', (x) => { const v = x.val(); if (v && /^tav_[a-z0-9]{10,}$/.test(v.s || '')) r.remove().catch(() => {}).then(() => location.replace('?s=' + v.s)); });
        attesa('Codice di questo schermo<strong class="tv-codice">' + codice + '</strong>Il master lo scrive in Pocket GM Screen:<br>Schermo del tavolo, Collega lo schermo.');
      }, () => attesa('Non riesco a collegarmi. Controlla internet e ricarica.'));
      return;
    }
    const no = () => attesa('Non riesco ad aprire questo schermo.<br>Chiedi al master un nuovo codice.');
    if (!/^tav_[a-z0-9]{10,}$/.test(PARAM)) { no(); return; }
    collegati(() => firebase.database().ref('campagne/' + PARAM + '/data').on('value', (x) => mostraDati(x.val()), no), no);
  };

  if (E_LO_SCHERMO) document.addEventListener('DOMContentLoaded', pagina);
  else {
    _css();
    canale()?.postMessage('chi');
    _accendiTele();
    document.addEventListener('DOMContentLoaded', () => {
      setInterval(tessera, 3000);
      // Turni, ora ed effetti cambiano da altre parti dell'app: se sono in vista lo schermo li segue
      setInterval(() => {
        if (!camp()) return;
        const s = imp(), k = s.turni || s.tempo || s.durate || s.scheda || s.negozio ? JSON.stringify([camp().id, _vivo(), ContenutiTavolo.foglioScheda(s.scheda), s.negozio && ContenutiTavolo.listino(s.negozio)]) : '';
        if (k !== _vivoInviato) { _vivoInviato = k; if (k) _aggiorna(); }
        if (_teleVivo) { const a = altroHTML(); if (a !== _altroInviato) { _altroInviato = a; _inviaTele(); } }
      }, 1000);
      // Le schede cambiano (altra immagine, altro nome): lo schermo in questo dispositivo segue
      const nav = App.navigateTo;
      App.navigateTo = function (p) { nav.apply(App, arguments); if (p === 'sessione') setTimeout(tessera, 150); };
    });
    document.addEventListener('campagna-cambiata', () => { _toccata = Date.now(); ContenutiTavolo.scegli(); _file = {}; _vivoInviato = ''; _conNome = false; _esitoT = ''; setTimeout(() => { inviaQui(); _inviaTele(true); }, 50); });
  }

  const azioni = { mostraDoc, mostraNegozio, scegliScheda, campoScheda, mostraScheda, togliScheda, piuSiNo, turniSiNo, tempoSiNo, durateSiNo, vistoSiNo, vistiTutti, mostra, oscura, togli, togliImmagine, togliTesto, nomeSiNo, daFileScelto, testo, cambia, aggiungiOrologio, sulTavolo, eliminaSubito };

  return { ...azioni, mostraBozza, miniaturaPronta, avviso, telecomando, inMostra, usaTesto, daWiki, apri, testo, soloAdAlcuni, mostra, immagini, collegato, mostraDaScheda, oscura, togli, nomeSiNo, daFile, mandaTesto, cambia, nuovoOrologio, sulTavolo, elimina, blocco, pulsante, finestra, secondo, intero, chiudiFinestra, abbina, accendi, spegni, copia, _vai, _cercaVoce, _pacchetto };
})();
