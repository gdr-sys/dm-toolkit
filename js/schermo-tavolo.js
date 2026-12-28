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
         camp.schermoTavolo = { id, attivo, scena, buio }.
   La scena ricorda QUALE voce si mostra, non la sua immagine.
   ============================================================ */

const SchermoTavolo = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (id) => document.getElementById(id);
  const E_LO_SCHERMO = document.documentElement.dataset.pagina === 'tavolo';
  const PARAM = E_LO_SCHERMO ? new URLSearchParams(location.search).get('s') : null;
  const indirizzo = (s) => new URL('tavolo/?s=' + s, location.origin + location.pathname.replace(/[^/]*$/, '')).href;
  const CANALE = 'pgs-tavolo';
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
  const imp = () => ({ id: '', attivo: false, scena: null, buio: false, ...(camp()?.schermoTavolo || {}) });
  const orologi = () => camp()?.orologi || [];
  let _fileLocale = '';         // immagine scelta dal dispositivo: resta in memoria
  const _link = {};             // immagini gia' caricate su Drive in questa sessione
  let _avvisatoDrive = false;

  const GRUPPI = [
    ['png', 'PNG', (c) => (c.npcs || []).map((x) => [x.id, x.nome || x.name, x.immagine])],
    ['luoghi', 'Luoghi', (c) => (c.locations || []).map((x) => [x.id, x.nome || x.name, x.immagine])],
    ['mappe', 'Mappe', (c) => (c.mappe || []).map((x) => [x.id, x.nome, x.immagine])],
    ['fazioni', 'Fazioni', (c) => (c.factions || []).map((x) => [x.id, x.nome || x.name, x.immagine])],
    ['lore', 'Lore e documenti', (c) => (c.wiki?.lore || []).map((x) => [x.id, x.titolo, x.immagine])],
    ['homebrew', 'Oggetti e mostri', (c) => (c.homebrew || []).map((x) => [x.id, x.nome, x.immagine])],
  ];
  const voce = (g, id) => { const c = camp(), x = c && (GRUPPI.find((t) => t[0] === g)?.[2](c) || []).find((v) => v[0] === id); return x ? { nome: x[1] || '', immagine: x[2] || '' } : null; };

  const immagineDi = (s) => !s || s.tipo === 'testo' ? '' : s.tipo === 'file' ? _fileLocale : voce(s.gruppo, s.id)?.immagine || '';

  const _pacchetto = (img) => {
    const s = imp(), sc = s.scena, v = sc && sc.tipo === 'voce' ? voce(sc.gruppo, sc.id) : null;
    return {
      nome: camp()?.name || '', buio: !!s.buio, aggiornatoAt: Date.now(),
      scena: !sc ? null : sc.tipo === 'testo' ? { titolo: sc.titolo || '', testo: String(sc.testo || '').slice(0, 4000) } : { immagine: img || '', titolo: sc.nome && v ? v.nome : '' },
      orologi: orologi().filter((o) => o.tavolo).map((o) => ({ nome: o.nome || '', max: o.max, pieni: o.pieni })),
    };
  };

  // ── Invio ──
  let _bc = null;
  const canale = () => { if (!_bc && typeof BroadcastChannel !== 'undefined') { _bc = new BroadcastChannel(CANALE); _bc.onmessage = (e) => { if (e.data === 'ciao') inviaQui(); else if (typeof e.data === 'string') _dallaFinestra(e.data); }; } return _bc; };
  const inviaQui = () => { if (!camp()) return; let img = immagineDi(imp().scena); if (img && !/^(data:|https?:|blob:)/.test(img)) img = new URL(img, location.href).href; else if (/^https?:/.test(img) && typeof DriveBackup !== 'undefined') img = DriveBackup.toEmbeddableUrl(img); try { canale()?.postMessage(_pacchetto(img)); } catch (e) {} };

  let _giro = 0;
  const inviaLontano = async () => {
    const s = imp();
    if (!s.attivo || !s.id) return;
    const mio = ++_giro, img = immagineDi(s.scena), utente = typeof firebase !== 'undefined' && firebase.apps?.length ? firebase.auth().currentUser : null;
    if (!utente) { _esito('Schermo non aggiornato: serve l\'accesso (Accedi in alto a destra).'); return; }
    try {
      let link = '';
      if (img) {
        const k = img.length + img.slice(-60);
        link = _link[k] || (_link[k] = await Condividi.linkImmagine(img, 'schermo-tavolo'));
        if (!link) delete _link[k];
      }
      if (mio !== _giro) return;           // nel frattempo si e' scelta un'altra cosa
      if (img && !link && !s.buio) {
        if (!_avvisatoDrive) { _avvisatoDrive = true; Toast.show('Questa immagine è solo sul tuo dispositivo: collega Google Drive per mandarla allo schermo lontano', 'warning', 6000); }
        _esito('L\'immagine è solo su questo dispositivo: collega Google Drive per mandarla allo schermo lontano.');
      } else _esito('');
      const pronto = await FirebaseSync.assicuraMembro(s.id, true);
      if (!pronto) throw new Error('accesso negato');
      if (mio !== _giro) return;
      await firebase.database().ref('campagne/' + s.id + '/data').set({ ..._pacchetto(link), vista: true, tavolo: true, ownerId: utente.uid });
    } catch (e) { _esito('Schermo non aggiornato: controlla la connessione.'); }
  };
  const _esito = (t) => { const e = $('st-esito'); if (e) { e.textContent = t; e.hidden = !t; } };

  const _salva = (patch) => { App.saveActiveCampaign({ schermoTavolo: { ...imp(), ...patch } }); _aggiorna(); };
  const _aggiorna = () => { inviaQui(); inviaLontano(); ridisegna(); };

  const mostra = (gruppo, id) => { _salva({ scena: { tipo: 'voce', gruppo, id, nome: _conNome }, buio: false, recenti: [gruppo + '|' + id, ...(imp().recenti || []).filter((x) => x !== gruppo + '|' + id)].slice(0, 6) }); };
  // Per le scene pronte: tutte le immagini che si possono mostrare, e se c'e' uno schermo acceso
  const immagini = () => GRUPPI.flatMap(([g, gruppo, f]) => f(camp()).filter((x) => x[2]).map((x) => ({ g, gruppo, id: x[0], nome: x[1] || 'Senza nome', img: x[2] })));
  const collegato = () => !!(imp().attivo || (_finestra && !_finestra.closed));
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
    mostra(gruppo, id);
    Toast.show(imp().attivo || _finestra && !_finestra.closed ? 'Sullo schermo del tavolo: ' + v.nome : 'Pronta. Ora collega lo schermo', 'success');
    if (!imp().attivo && !(_finestra && !_finestra.closed)) apri('collega');
  };
  // Un'immagine per uno o due giocatori: va nel loro Pocket Hero, non sullo schermo
  const soloAdAlcuni = () => { const s = imp().scena; AiGiocatori.apri('messaggio', { immagine: s && s.tipo === 'voce' ? s.gruppo + '|' + s.id : '' }); };
  const oscura = () => _salva({ buio: !imp().buio });
  const togli = () => _salva({ scena: null, buio: false });

  let _conNome = false;
  const nomeSiNo = (v) => { _conNome = v; const s = imp().scena; if (s && s.tipo === 'voce') _salva({ scena: { ...s, nome: v } }); };
  const daFile = async (input) => {
    const f = input.files?.[0]; if (!f) return;
    try { _fileLocale = await ImmagineHB.rimpicciolisci(f, 1920); _salva({ scena: { tipo: 'file' }, buio: false }); } catch (e) { Toast.show('Questa immagine non si apre', 'error'); }
    input.value = '';
  };
  const testo = (titolo, t) => _salva({ scena: { tipo: 'testo', titolo, testo: t }, buio: false });
  const mandaTesto = () => { const testo = $('st-testo').value.trim(); if (!testo) { $('st-testo').focus(); return; } _salva({ scena: { tipo: 'testo', titolo: $('st-titolo').value.trim(), testo }, buio: false }); };

  // ── Orologi ──
  const _salvaOrologi = (l) => { App.saveActiveCampaign({ orologi: l }); _aggiorna(); };
  const cambia = (id, d) => {
    let finito = null;
    _salvaOrologi(orologi().map((o) => { if (o.id !== id) return o; const pieni = Math.max(0, Math.min(o.max, o.pieni + d)); if (pieni === o.max && o.pieni < o.max) finito = o; return { ...o, pieni }; }));
    if (finito) Toast.show('"' + (finito.nome || 'Orologio') + '" è pieno: succede adesso', 'warning', 4000);
  };
  const nuovoOrologio = (dove) => {
    const n = $(dove + '-nome'), nome = n.value.trim();
    if (!nome) { n.focus(); return; }
    _salvaOrologi([...orologi(), { id: 'or_' + Date.now() + Math.random().toString(36).slice(2, 5), nome, max: +$(dove + '-max').value, pieni: 0, tavolo: false }]);
  };
  const sulTavolo = (id) => _salvaOrologi(orologi().map((o) => o.id === id ? { ...o, tavolo: !o.tavolo } : o));
  const elimina = (id) => { const o = orologi().find((x) => x.id === id); openConfirmModal('Eliminare "' + (o?.nome || 'orologio') + '"?', 'L\'orologio sparisce anche dallo schermo del tavolo.', () => _salvaOrologi(orologi().filter((x) => x.id !== id))); };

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
  const pulsante = (tipo, x) => { const g = GRUPPI.find((t) => t[0] === tipo) && voce(tipo, x.id); return g && g.immagine ? '<button type="button" class="btn btn-ghost btn-sm" onclick="SchermoTavolo.mostraDaScheda(\'' + tipo + '\',\'' + esc(x.id) + '\')">' + ico(SCHERMO, 13) + ' Sullo schermo</button>' : ''; };

  // ── Finestra del master ──
  let _scheda = 'mostra', _cerca = '';
  const descrivi = () => {
    const s = imp(), sc = s.scena;
    if (s.buio) return 'Schermo oscurato';
    if (!sc) return 'Niente immagine';
    return sc.tipo === 'testo' ? 'Un testo' + (sc.titolo ? ': ' + sc.titolo : '') : sc.tipo === 'file' ? 'Un\'immagine dal dispositivo' : voce(sc.gruppo, sc.id)?.nome || 'Un\'immagine';
  };
  const _assicura = () => {
    if ($('modal-schermo-tavolo')) return;
    const o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-schermo-tavolo'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="st-h" style="max-width:760px;"><div class="modal-header"><h2 id="st-h" class="modal-title">Schermo del tavolo</h2>' +
      '<button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'schermo-tavolo\')" aria-label="Chiudi">' + ico('<path d="M18 6L6 18M6 6l12 12"/>') + '</button></div><div class="modal-body" id="st-corpo"></div></div>';
    document.body.appendChild(o);
  };
  const apri = (scheda) => { if (!camp()) { Toast.show('Apri prima una campagna', 'warning'); return; } _assicura(); _scheda = scheda || 'mostra'; _cerca = ''; canale(); disegna(); Modal.open('schermo-tavolo'); };

  const _elenco = () => {
    const c = camp(), q = _cerca.toLowerCase(), sc = imp().scena;
    const h = GRUPPI.map(([g, nome, f]) => {
      const v = f(c).filter((x) => x[2] && (!q || String(x[1] || '').toLowerCase().includes(q)));
      return v.length ? '<h3 class="st-gruppo">' + nome + '</h3><div class="st-griglia">' + v.map((x) => '<button type="button" class="st-voce' + (sc && sc.gruppo === g && sc.id === x[0] ? ' ora' : '') + '" onclick="SchermoTavolo.mostra(\'' + g + '\',\'' + esc(x[0]) + '\')"><img src="' + _src(x[2]) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span>' + esc(x[1] || 'Senza nome') + '</span></button>').join('') + '</div>' : '';
    }).join('');
    return h || '<p class="text-muted" style="padding:16px 0;">' + (q ? 'Nessuna immagine con questo nome.' : 'Le schede con un\'immagine (PNG, luoghi, mappe, documenti, oggetti) compaiono qui, pronte da mostrare.') + '</p>';
  };

  const disegna = () => {
    const el = $('st-corpo'); if (!el) return;
    const s = imp(), scheda = (k, t) => '<button type="button" role="tab" class="btn btn-sm ' + (_scheda === k ? 'st-attiva' : 'btn-ghost') + '" aria-selected="' + (_scheda === k) + '" onclick="SchermoTavolo._vai(\'' + k + '\')">' + t + '</button>';
    let h = '<div class="st-ora"><div><span class="text-muted text-sm">I giocatori vedono</span><strong id="st-descr">' + esc(descrivi()) + '</strong></div>' +
      '<button type="button" class="btn ' + (s.buio ? 'st-attiva' : 'btn-secondary') + '" onclick="SchermoTavolo.oscura()">' + (s.buio ? 'Riaccendi' : 'Oscura') + '</button>' + (s.scena ? '<button type="button" class="btn btn-ghost" onclick="SchermoTavolo.togli()">Togli</button>' : '') + '</div>' +
      '<p id="st-esito" class="st-esito" role="status" hidden></p><div class="st-schede" role="tablist">' + scheda('mostra', 'Mostra') + scheda('orologi', 'Orologi') + scheda('collega', 'Collega lo schermo') + '</div>';
    if (_scheda === 'mostra') h += '<div class="st-strumenti"><input id="st-cerca" class="form-input" autocomplete="off" placeholder="Cerca un\'immagine" aria-label="Cerca un\'immagine" value="' + esc(_cerca) + '" oninput="SchermoTavolo._cercaVoce(this.value)">' +
      '<label class="btn btn-secondary" style="cursor:pointer;">Dal dispositivo<input type="file" accept="image/*" hidden onchange="SchermoTavolo.daFile(this)"></label><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.soloAdAlcuni()">Solo ad alcuni</button></div>' +
      '<label class="st-check"><input type="checkbox" ' + (_conNome ? 'checked' : '') + ' onchange="SchermoTavolo.nomeSiNo(this.checked)"> Scrivi anche il nome sotto l\'immagine</label>' +
      '<div id="st-elenco">' + _elenco() + '</div>' +
      '<details class="st-testo"><summary>Mostra un testo</summary><input id="st-titolo" class="form-input" autocomplete="off" placeholder="Titolo (facoltativo)" aria-label="Titolo"><textarea id="st-testo" class="form-input" data-no-editor rows="4" placeholder="Una lettera, un indovinello, un\'iscrizione..." aria-label="Testo da mostrare"></textarea><button type="button" class="btn btn-primary" onclick="SchermoTavolo.mandaTesto()">Mostra</button></details>';
    else if (_scheda === 'orologi') h += orologiHTML('st-or');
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
  };
  // Aggiorna senza perdere quello che si sta scrivendo
  const ridisegna = () => {
    if ($('modal-schermo-tavolo') && getComputedStyle($('modal-schermo-tavolo')).display !== 'none') { const t = $('st-corpo').scrollTop; disegna(); $('st-corpo').scrollTop = t; }
    document.querySelectorAll('[data-blocco-orologi]').forEach((b) => { b.innerHTML = orologiHTML(b.dataset.bloccoOrologi); });
    tessera();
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
    else if (m === 'chiusa') setTimeout(() => { if (!_aperta()) { _intera = false; ridisegna(); } }, 400);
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
    const s = imp(), k = JSON.stringify([camp().id, s.attivo, s.buio, s.scena, _sa() && window.screen.isExtended, _aperta(), _intera, orologi(), descrivi(), rapide().map((x) => [x.id, x.nome, x.img.length, x.img.slice(-40)])]);
    if (k === _chiave && b.firstChild) return;
    _chiave = k;
    const r = rapide();
    b.innerHTML = '<div class="card-header"><h2 class="card-title">Schermo del tavolo</h2></div><p class="st-spiega">' + (s.scena || s.buio ? 'I giocatori vedono: <strong>' + esc(descrivi()) + '</strong>' : r.length ? 'Tocca un\'immagine per mostrarla su una TV, un tablet o i telefoni.' : 'Mostra immagini e orologi su una TV, un tablet o i telefoni.') + '</p>' +
      (r.length ? '<div class="st-rapide">' + r.map((x) => { const ora = s.scena?.gruppo === x.g && s.scena?.id === x.id; return '<button type="button" class="st-voce' + (ora ? ' ora' : '') + '" aria-pressed="' + ora + '" onclick="SchermoTavolo.mostraDaScheda(\'' + x.g + '\',\'' + esc(x.id) + '\')"><img src="' + _src(x.img) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span>' + esc(x.nome) + '</span></button>'; }).join('') + '</div>' : '') +
      (orologi().length ? '<div class="ot-mini">' + orologi().map((o) => '<button type="button" onclick="SchermoTavolo.cambia(\'' + o.id + '\',1)" title="Avanza di uno" aria-label="' + esc(o.nome) + ': ' + o.pieni + ' di ' + o.max + ', avanza di uno">' + orologio(o) + '<span>' + esc(o.nome) + '</span></button>').join('') + '</div>' : '') +
      '<div class="st-tasti"><button type="button" class="btn btn-sm btn-secondary" onclick="SchermoTavolo.apri(\'mostra\')">' + (r.length ? 'Tutte le immagini' : 'Mostra un\'immagine') + '</button><button type="button" class="btn ' + (s.attivo ? 'btn-secondary' : 'btn-primary') + ' btn-sm" onclick="SchermoTavolo.apri(\'collega\')">' + (s.attivo ? 'Codice QR' : 'Collega con QR') + '</button><button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.apri(\'orologi\')">Orologi</button>' +
      (_sa() && (window.screen.isExtended || _aperta()) ? '<button type="button" class="btn btn-secondary btn-sm" onclick="SchermoTavolo.' + (_aperta() ? 'intero()">' + (_intera ? 'Esci da schermo intero' : 'Schermo intero') : 'secondo()">Secondo schermo') + '</button>' : '') +
      (s.scena || s.buio ? '<button type="button" class="btn btn-ghost btn-sm" onclick="SchermoTavolo.oscura()">' + (s.buio ? 'Riaccendi' : 'Oscura') + '</button>' : '') + '</div>';
  };

  const _css = () => {
    const st = document.createElement('style');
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
      .st-ora { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:12px 14px; border-radius:16px; background:var(--bg-card); }
      .st-ora > div { flex:1 1 160px; min-width:0; display:flex; flex-direction:column; }
      .st-esito { margin:8px 0 0; padding:9px 12px; border-radius:10px; background:color-mix(in srgb, var(--warning-text, #b8860b) 14%, transparent); font-size:0.88rem; line-height:1.45; }
      .st-schede { display:flex; flex-wrap:wrap; gap:6px; margin:14px 0; } 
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
      #tv-scena { flex:1; min-height:0; display:grid; place-items:center; position:relative; }
      #tv-scena img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; animation:tv-su .5s ease; }
      #tv-titolo { padding:14px 24px 6px; text-align:center; font-family:var(--font-display, serif); font-size:clamp(1.4rem,4vw,2.8rem); line-height:1.15; }
      #tv-titolo:empty { display:none; }
      .tv-foglio { max-width:min(900px,88vw); max-height:100%; overflow-y:auto; padding:4vh 0; text-align:center; animation:tv-su .5s ease; }
      .tv-foglio h1 { font-family:var(--font-display, serif); font-size:clamp(1.8rem,5vw,3.6rem); margin:0 0 .5em; }
      .tv-foglio p { font-size:clamp(1.2rem,2.8vw,2.1rem); line-height:1.5; white-space:pre-wrap; margin:0; }
      .tv-attesa { text-align:center; padding:24px; color:#c9bcae; font-size:clamp(1rem,2vw,1.4rem); line-height:1.5; }
      .tv-codice { display:block; margin:.25em 0 .3em; color:#fff; font-size:clamp(3rem,13vw,8rem); line-height:1.1; letter-spacing:.12em; padding-left:.12em; }
      #tv-orologi { display:flex; justify-content:center; flex-wrap:wrap; gap:clamp(12px,3vw,40px); padding:16px 20px 22px; }
      #tv-orologi:empty { display:none; }
      #tv-orologi > div { display:flex; flex-direction:column; align-items:center; gap:8px; width:clamp(96px,15vmin,190px); text-align:center; font-size:clamp(.95rem,1.8vw,1.4rem); font-weight:600; line-height:1.2; }
      #tv.solo-orologi #tv-scena { display:none; } #tv.solo-orologi #tv-orologi { flex:1; align-items:center; align-content:center; } #tv.solo-orologi #tv-orologi > div { width:clamp(140px,34vmin,380px); }
      #tv.buio > *:not(#tv-pieno) { visibility:hidden; }
      #tv-pieno { position:absolute; right:14px; top:14px; min-height:44px; padding:8px 18px; border-radius:999px; border:1px solid #ffffff44; background:#000a; color:#fff; font:inherit; cursor:pointer; opacity:0; transition:opacity .3s; pointer-events:none; }
      #tv.mossa #tv-pieno { opacity:1; pointer-events:auto; }
      @keyframes tv-su { from { opacity:0; } }
      @media (prefers-reduced-motion:reduce) { #tv-scena img, .tv-foglio { animation:none; } }`;
    document.head.appendChild(st);
    const tv = document.createElement('div');
    tv.id = 'tv';
    tv.innerHTML = '<div id="tv-scena"><div class="tv-attesa">Mi collego…</div></div><div id="tv-titolo"></div><div id="tv-orologi"></div><button type="button" id="tv-pieno">Schermo intero</button>';
    document.body.appendChild(tv);
    let t = null;
    const mossa = () => { tv.classList.add('mossa'); clearTimeout(t); t = setTimeout(() => tv.classList.remove('mossa'), 3000); };
    ['pointermove', 'pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, mossa)); mossa();
    $('tv-pieno').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
    if (!document.documentElement.requestFullscreen) $('tv-pieno').remove();
    const sveglio = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch (e) {} };
    sveglio(); document.addEventListener('visibilitychange', () => { if (!document.hidden) sveglio(); });

    let scenaOra = '';
    const attesa = (x) => { scenaOra = ''; tv.className = ''; $('tv-scena').innerHTML = '<div class="tv-attesa">' + x + '</div>'; $('tv-titolo').textContent = ''; $('tv-orologi').innerHTML = ''; };
    const mostraDati = (d) => {
      if (!d || d.chiusa) { attesa('Questo schermo non è più collegato.<br>Chiedi al master un nuovo codice.'); return; }
      const s = d.scena, or = Array.isArray(d.orologi) ? d.orologi : Object.values(d.orologi || {});
      tv.classList.toggle('buio', !!d.buio);
      tv.classList.toggle('solo-orologi', !(s && (s.immagine || s.testo)) && or.length > 0);
      const k = JSON.stringify(s || null);
      if (k !== scenaOra) {
        scenaOra = k;
        const z = $('tv-scena');
        if (s && s.immagine && /^(https?:|data:image|blob:)/.test(s.immagine)) { const im = new Image(); im.alt = s.titolo || ''; im.src = s.immagine; im.onerror = () => { if (scenaOra === k) z.innerHTML = '<div class="tv-attesa">L\'immagine non si apre.</div>'; }; z.replaceChildren(im); }
        else if (s && s.testo) z.innerHTML = '<div class="tv-foglio">' + (s.titolo ? '<h1>' + esc(s.titolo) + '</h1>' : '') + '<p>' + esc(s.testo) + '</p></div>';
        else z.innerHTML = '<div class="tv-attesa">' + (d.nome ? esc(d.nome) : '') + '</div>';
        $('tv-titolo').textContent = s && s.immagine ? s.titolo || '' : '';
      }
      $('tv-orologi').innerHTML = or.map((o) => '<div>' + orologio({ max: Math.min(12, Math.max(1, +o.max || 6)), pieni: +o.pieni || 0 }) + '<span>' + esc(o.nome) + '</span></div>').join('');
    };

    if (PARAM === 'qui') {
      const bc = new BroadcastChannel(CANALE); let visto = false;
      window.addEventListener('message', (e) => {
        if (e.origin !== location.origin || e.source !== window.opener) return;
        if (e.data === 'pgs-esci') document.exitFullscreen?.().catch(() => {});
        else if (e.data === 'pgs-intero') document.documentElement.requestFullscreen().catch(() => bc.postMessage('intero-errore'));
      });
      document.addEventListener('fullscreenchange', () => bc.postMessage(document.fullscreenElement ? 'intero-si' : 'intero-no'));
      window.addEventListener('pagehide', () => bc.postMessage('chiusa'));
      bc.onmessage = (e) => { if (e.data === 'chiudi') window.close(); else if (e.data && typeof e.data === 'object') { visto = true; mostraDati(e.data); } };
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
    canale();
    document.addEventListener('DOMContentLoaded', () => {
      setInterval(tessera, 3000);
      // Le schede cambiano (altra immagine, altro nome): lo schermo in questo dispositivo segue
      const nav = App.navigateTo;
      App.navigateTo = function (p) { nav.apply(App, arguments); if (p === 'sessione') setTimeout(tessera, 150); };
    });
    document.addEventListener('campagna-cambiata', () => { _fileLocale = ''; _conNome = false; setTimeout(inviaQui, 50); });
  }

  return { apri, testo, soloAdAlcuni, mostra, immagini, collegato, mostraDaScheda, oscura, togli, nomeSiNo, daFile, mandaTesto, cambia, nuovoOrologio, sulTavolo, elimina, blocco, pulsante, finestra, secondo, intero, chiudiFinestra, abbina, accendi, spegni, copia, _vai, _cercaVoce, _pacchetto };
})();
