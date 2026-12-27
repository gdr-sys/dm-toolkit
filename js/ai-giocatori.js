/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
// ══════════════════════════════════════════════════════════════
// AI GIOCATORI DI POCKET HERO
// Quando i giocatori collegano la loro scheda di Pocket Hero alla campagna,
// in Sessione Live il master trova una tessera con quattro cose da fare:
//   - Dai PE e bottino: PE a testa; monete e oggetti a ciascuno o nella borsa
//     del gruppo (pg_live/<pg>/doni/<id>: il giocatore li prende con un tocco)
//   - Messaggio segreto a uno o più giocatori (pg_live/<pg>/messaggi/<id>),
//     anche con un'immagine della campagna (viaggia solo il link)
//   - Borsa del gruppo: monete e oggetti comuni (pg_live/_gruppo/borsa),
//     che i giocatori prendono e riempiono da Pocket Hero
//   - Riassunti: le sessioni giocate che i giocatori leggono nel Diario
//     (pg_live/_gruppo/riassunti/<sessione>)
// Anche Chiudi la sessione può mandare riassunto, PE e bottino.
// Solo testo e numeri, mai immagini: pesa pochissimo su Firebase.
// ══════════════════════════════════════════════════════════════
const AiGiocatori = (() => {
  const MONETE = [['pp', 'Platino', 'mp'], ['gp', 'Oro', 'mo'], ['ep', 'Electrum', 'me'], ['sp', 'Argento', 'ma'], ['cp', 'Rame', 'mr']];
  const SIGLA = Object.fromEntries(MONETE.map(([k, , s]) => [k, s]));
  const DA_SIGLA = { mp: 'pp', mo: 'gp', me: 'ep', ma: 'sp', mr: 'cp', pp: 'pp', gp: 'gp', ep: 'ep', sp: 'sp', cp: 'cp' };
  let modo = null, prima = null, ultimaChiave = '';

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const codice = () => { try { return (typeof FirebaseSync !== 'undefined' && FirebaseSync.getCampCode && FirebaseSync.getCampCode()) || ''; } catch (e) { return ''; } };
  const db = () => (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length) ? firebase.database() : null;
  const base = () => 'campagne/' + codice() + '/pg_live/';
  const giocatori = () => (typeof PgDaScheda !== 'undefined' && PgDaScheda.giocatori) ? PgDaScheda.giocatori() : [];
  const tutto = () => (typeof PgDaScheda !== 'undefined' && PgDaScheda.tutto) ? PgDaScheda.tutto() : {};
  const gruppo = () => tutto()._gruppo || {};
  const elenco = o => Object.entries(o || {}).map(([id, v]) => ({ id, ...(v || {}) })).sort((a, b) => (b.at || 0) - (a.at || 0));
  const moneteTesto = m => MONETE.filter(([k]) => (Number((m || {})[k]) || 0) > 0).map(([k]) => Number(m[k]) + ' ' + SIGLA[k]).join(', ');
  const quando = at => at ? new Date(at).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const cap = t => { t = String(t || '').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const testoSemplice = t => { try { return Testo.semplice(t); } catch (e) { const d = document.createElement('div'); d.innerHTML = String(t || ''); return d.textContent || ''; } };

  // "120 mo, 2 pozioni di guarigione, mappa della cripta" → monete e oggetti
  const leggiBottino = (testo) => {
    const monete = {}, oggetti = [];
    String(testo || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(parte => {
      const m = parte.match(/^(\d+)\s*(mp|mo|me|ma|mr|pp|gp|ep|sp|cp)\.?$/i);
      if (m) { const k = DA_SIGLA[m[2].toLowerCase()]; monete[k] = (monete[k] || 0) + Number(m[1]); return; }
      const q = parte.match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i);
      oggetti.push(q ? { nome: cap(q[2]), qt: Number(q[1]) } : { nome: cap(parte), qt: 1 });
    });
    return { monete, oggetti };
  };

  // ── Tessera in Sessione Live, sopra il Party ──
  const disegna = () => {
    const lista = document.getElementById('party-list');
    if (!lista) return;
    let box = document.getElementById('ai-giocatori');
    const pg = codice() ? giocatori() : [];
    const g = gruppo();
    const nNeg = Object.keys(g.negozi || {}).length;
    const chiave = JSON.stringify([pg.map(x => x.nome), moneteTesto((g.borsa || {}).monete), Object.keys((g.borsa || {}).oggetti || {}).length, nNeg]);
    if (box && chiave === ultimaChiave && box.parentNode === lista.parentNode) return;
    ultimaChiave = chiave;
    if (!pg.length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 'pgs-box aig-box'; box.id = 'ai-giocatori'; }
    if (box.parentNode !== lista.parentNode) lista.parentNode.insertBefore(box, lista);
    const borsa = g.borsa || {}, nOgg = Object.keys(borsa.oggetti || {}).length, mon = moneteTesto(borsa.monete);
    box.innerHTML =
      '<div class="pgs-titolo">Ai giocatori di Pocket Hero</div>' +
      '<p class="pgs-spiega">Collegati ora: ' + pg.map(x => esc(x.nome)).join(', ') + '.' + (mon || nOgg ? ' Nella borsa del gruppo: ' + [mon, nOgg ? nOgg + (nOgg > 1 ? ' oggetti' : ' oggetto') : ''].filter(Boolean).join(' e ') + '.' : '') + '</p>' +
      '<div class="aig-azioni">' +
        '<button type="button" class="btn btn-primary btn-sm" data-aig="dono">Bottino e livello</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-aig="messaggio">Messaggio segreto</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-aig="borsa">Borsa del gruppo</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-aig="riassunti">Riassunti</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-aig="negozi">Negozi' + (nNeg ? ' (' + nNeg + (nNeg > 1 ? ' aperti)' : ' aperto)') : '') + '</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-aig="documenti">Documenti</button>' +
      '</div>';
    box.querySelectorAll('[data-aig]').forEach(b => b.addEventListener('click', () => b.dataset.aig === 'negozi' ? Negozi.apri() : apri(b.dataset.aig)));
  };

  // ── Finestra unica, contenuto secondo il modo ──
  const finestra = () => {
    let o = document.getElementById('modal-ai-giocatori');
    if (o) return o;
    o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-ai-giocatori'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" style="max-width:560px;" role="dialog" aria-modal="true" aria-labelledby="aig-titolo">' +
      '<div class="modal-header"><h2 id="aig-titolo" style="font-family:var(--font-display);font-size:1.1rem;"></h2>' +
      '<button class="btn btn-ghost btn-icon" type="button" onclick="Modal.close(\'ai-giocatori\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
      '<div class="modal-body aig-corpo"></div>' +
      '<div class="modal-footer aig-piede"></div></div>';
    document.body.appendChild(o);
    return o;
  };

  const apri = (m, dati) => {
    if (!codice() || !db()) { Toast.show('Serve la campagna condivisa (Collabora) e internet', 'warning'); return; }
    modo = m; prima = dati || null;
    riempi();
    document.body.appendChild(finestra()); // davanti alla finestra da cui si arriva (scena, schermo)
    Modal.open('ai-giocatori');
  };
  const riempi = () => {
    const o = finestra();
    const t = o.querySelector('#aig-titolo'), corpo = o.querySelector('.aig-corpo'), piede = o.querySelector('.aig-piede');
    ({ dono: dono, messaggio: messaggio, borsa: borsaVista, riassunti: riassunti, documenti: documenti }[modo] || dono)(t, corpo, piede);
  };

  const sceltaGiocatori = (pre) => {
    const pg = giocatori();
    if (!pg.length) return '<p class="text-muted text-sm">Nessun giocatore ha collegato la scheda di Pocket Hero a questa campagna. Lo fa dalle Impostazioni di Pocket Hero con il codice ' + esc(codice()) + '.</p>';
    return '<div class="cdv-scelte">' + pg.map(g => '<label class="cdv-check"><input type="checkbox" data-pg="' + esc(g.slug) + '"' + (pre(g) ? ' checked' : '') + '> ' + esc(g.nome) + '</label>').join('') + '</div>';
  };
  const scelti = (corpo) => [...corpo.querySelectorAll('[data-pg]:checked')].map(c => c.dataset.pg);
  const nomi = (slugs) => giocatori().filter(g => slugs.includes(g.slug)).map(g => g.nome);

  // ── Dai PE e bottino ──
  const dono = (t, corpo, piede) => {
    t.textContent = 'Bottino, PE e livello';
    const p = prima || {};
    const bot = leggiBottino(p.bottino);
    const pe = p.pe != null ? p.pe : '';
    const pg = giocatori();
    corpo.innerHTML =
      '<div class="cdv-sez"><div class="cdv-et">A chi</div>' + sceltaGiocatori(() => true) + '</div>' +
      '<div class="cdv-sez"><div class="cdv-et">Livello</div><div class="cdv-scelte" style="align-items:center;">' +
        '<label class="cdv-check" for="aig-pe" style="white-space:nowrap;">PE a testa <input id="aig-pe" type="number" min="0" inputmode="numeric" class="form-input" style="width:120px;height:44px;" value="' + esc(pe) + '" placeholder="nessuno"></label>' +
        '<label class="cdv-check"><input type="checkbox" id="aig-liv"> Salgono di livello (a tappe, senza PE)</label>' +
      '</div><p class="text-muted text-sm" style="margin:6px 0 0;">Tutto è facoltativo: puoi dare solo il bottino, solo i PE o solo il livello.</p></div>' +
      '<div class="cdv-sez"><div class="cdv-et">Monete</div><div class="aig-monete">' +
        MONETE.map(([k, nome, s]) => '<label class="aig-moneta"><span>' + nome + ' <small>' + s + '</small></span><input type="number" min="0" inputmode="numeric" class="form-input" data-moneta="' + k + '" value="' + esc(bot.monete[k] || '') + '" placeholder="0"></label>').join('') +
      '</div></div>' +
      '<div class="cdv-sez"><label class="cdv-et" for="aig-ogg">Oggetti</label><textarea id="aig-ogg" class="form-input" rows="3" placeholder="Uno per riga. Per esempio:\n2 pozione di guarigione\nmappa della cripta">' + esc(bot.oggetti.map(o => (o.qt > 1 ? o.qt + ' ' : '') + o.nome).join('\n')) + '</textarea></div>' +
      '<div class="cdv-sez"><div class="cdv-et">Monete e oggetti</div><div class="cdv-scelte">' +
        '<label class="cdv-check"><input type="radio" name="aig-dove" value="ognuno"' + (pg.length > 1 ? '' : ' checked') + '> A ciascuno dei giocatori scelti</label>' +
        '<label class="cdv-check"><input type="radio" name="aig-dove" value="borsa"' + (pg.length > 1 ? ' checked' : '') + '> Nella borsa del gruppo, se li dividono loro</label>' +
      '</div></div>' +
      '<div class="cdv-sez"><label class="cdv-et" for="aig-nota">Nota (facoltativa)</label><input id="aig-nota" type="text" class="form-input" placeholder="Dal forziere del capo dei banditi" value="' + esc(p.nota || '') + '"></div>';
    piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'ai-giocatori\')">Annulla</button><button class="btn btn-primary" type="button" id="aig-ok"' + (pg.length ? '' : ' disabled') + '>Dai</button>';
    piede.querySelector('#aig-ok').addEventListener('click', async () => {
      const chi = scelti(corpo);
      const peN = Math.max(0, Math.floor(Number(corpo.querySelector('#aig-pe').value) || 0));
      const monete = {}; corpo.querySelectorAll('[data-moneta]').forEach(i => { const n = Math.max(0, Math.floor(Number(i.value) || 0)); if (n) monete[i.dataset.moneta] = n; });
      const oggetti = corpo.querySelector('#aig-ogg').value.split('\n').map(x => x.trim()).filter(Boolean).map(r => { const q = r.match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i); return q ? { nome: cap(q[2]), qt: Number(q[1]) } : { nome: cap(r), qt: 1 }; });
      const nota = corpo.querySelector('#aig-nota').value.trim();
      const liv = corpo.querySelector('#aig-liv').checked;
      const nellaBorsa = (corpo.querySelector('[name="aig-dove"]:checked') || {}).value === 'borsa';
      const haCose = Object.keys(monete).length || oggetti.length;
      if (!peN && !haCose && !liv) { Toast.show('Scrivi i PE, le monete o almeno un oggetto, oppure fai salire di livello', 'warning'); return; }
      if (!chi.length && (peN || liv || !nellaBorsa)) { Toast.show('Scegli almeno un giocatore', 'warning'); return; }
      const d = db(), at = Date.now();
      try {
        const lavori = [];
        chi.forEach(slug => {
          const regalo = { at, nota };
          if (peN) regalo.pe = peN;
          if (liv) regalo.livello = true;
          if (!nellaBorsa && haCose) { if (Object.keys(monete).length) regalo.monete = monete; if (oggetti.length) regalo.oggetti = oggetti; }
          if (regalo.pe || regalo.livello || regalo.monete || regalo.oggetti) lavori.push(d.ref(base() + slug + '/doni').push(regalo));
        });
        if (nellaBorsa && haCose) {
          const rb = d.ref(base() + '_gruppo/borsa');
          Object.entries(monete).forEach(([k, n]) => lavori.push(rb.child('monete/' + k).transaction(c => (Number(c) || 0) + n)));
          oggetti.forEach(o => lavori.push(rb.child('oggetti').push({ nome: o.nome, qt: o.qt, da: 'il master', at })));
          lavori.push(rb.child('registro').push({ chi: 'Il master', cosa: 'ha messo ' + [moneteTesto(monete), oggetti.map(o => (o.qt > 1 ? o.qt + ' × ' : '') + o.nome).join(', ')].filter(Boolean).join(', '), at }));
        }
        await Promise.all(lavori);
      } catch (e) { Toast.show('Non sono riuscito a mandarli: controlla la connessione', 'error'); return; }
      Modal.close('ai-giocatori');
      const n = nomi(chi);
      Toast.show([peN && n.length ? peN + ' PE a ' + n.join(', ') : '', liv && n.length ? 'livello in più per ' + n.join(', ') : '', haCose ? (nellaBorsa ? 'bottino nella borsa del gruppo' : 'bottino a ' + n.join(', ')) : ''].filter(Boolean).join('; ') + '. Lo trovano in Pocket Hero.', 'success', 4500);
      ultimaChiave = ''; disegna();
    });
  };

  // ── Messaggio segreto ──
  const messaggio = (t, corpo, piede) => {
    t.textContent = 'Messaggio segreto';
    const pg = giocatori(), dati = tutto();
    const mandati = pg.flatMap(g => elenco((dati[g.slug] || {}).messaggi).map(m => ({ ...m, slug: g.slug, nome: g.nome }))).sort((a, b) => (b.at || 0) - (a.at || 0));
    const p = prima || {}, per = String(p.per || '').toLowerCase();
    const imm = typeof SchermoTavolo !== 'undefined' ? SchermoTavolo.immagini() : [], trova = v => imm.find(x => x.g + '|' + x.id === v);
    const src = u => (typeof DriveBackup !== 'undefined' ? DriveBackup.toEmbeddableUrl(u) : u);
    corpo.innerHTML =
      '<div class="cdv-sez"><div class="cdv-et">A chi</div>' + sceltaGiocatori(g => p.pg === g.slug || (g.nome && per.includes(String(g.nome).toLowerCase().split(' ')[0]))) + '</div>' +
      '<div class="cdv-sez"><label class="cdv-et" for="aig-testo">Messaggio</label><textarea id="aig-testo" class="form-input" rows="4" placeholder="Senti una voce che solo tu capisci: «Non fidarti del capitano».">' + esc(p.testo || '') + '</textarea></div>' +
      (imm.length ? '<div class="cdv-sez"><label class="cdv-et" for="aig-img">Immagine (facoltativa)</label><select id="aig-img" class="form-select" style="width:100%;min-height:44px;font-size:1rem;"><option value="">Nessuna</option>' + [...new Set(imm.map(x => x.gruppo))].map(g => '<optgroup label="' + esc(g) + '">' + imm.filter(x => x.gruppo === g).map(x => '<option value="' + esc(x.g + '|' + x.id) + '"' + (p.immagine === x.g + '|' + x.id ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</optgroup>').join('') + '</select><img id="aig-vista" alt="" hidden style="display:block;max-width:100%;max-height:220px;margin-top:10px;border-radius:16px;"></div>' : '') +
      '<div class="cdv-sez">' +
      '<p class="text-muted text-sm" style="margin:0;">Lo vede solo chi scegli, nel Diario di Pocket Hero alla voce Dal master. Gli altri non sanno niente.</p></div>' +
      (mandati.length ? '<div class="cdv-sez"><div class="cdv-et">Già mandati</div>' + mandati.slice(0, 12).map(m =>
        '<div class="aig-mandato"><div><b>' + esc(m.nome) + '</b> <span class="text-muted text-sm">' + quando(m.at) + '</span><div class="aig-mandato-testo">' + esc([m.testo, m.immagine ? '(con un\'immagine)' : ''].filter(Boolean).join(' ')) + '</div></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-ritira="' + esc(m.slug + '/' + m.id) + '">Ritira</button></div>').join('') + '</div>' : '');
    const scelta = corpo.querySelector('#aig-img'), vista = corpo.querySelector('#aig-vista');
    const vedi = () => { const x = trova(scelta.value); vista.hidden = !x; vista.style.display = x ? 'block' : 'none'; if (x) vista.src = src(x.img); };
    if (scelta) { scelta.addEventListener('change', vedi); vedi(); }
    corpo.querySelectorAll('[data-ritira]').forEach(b => b.addEventListener('click', async () => {
      const [slug, id] = b.dataset.ritira.split('/');
      try { await db().ref(base() + slug + '/messaggi/' + id).remove(); } catch (e) {}
      setTimeout(riempi, 300);
    }));
    piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'ai-giocatori\')">Annulla</button><button class="btn btn-primary" type="button" id="aig-ok"' + (pg.length ? '' : ' disabled') + '>Manda</button>';
    piede.querySelector('#aig-ok').addEventListener('click', async () => {
      const chi = scelti(corpo), testo = corpo.querySelector('#aig-testo').value.trim();
      if (!chi.length) { Toast.show('Scegli a chi mandarlo', 'warning'); return; }
      const x = scelta && trova(scelta.value), ok = piede.querySelector('#aig-ok');
      if (!testo && !x) { corpo.querySelector('#aig-testo').focus(); Toast.show('Scrivi qualcosa o scegli un\'immagine', 'warning'); return; }
      ok.disabled = true;
      try {
        const immagine = x ? await Condividi.linkImmagine(x.img, x.nome) : '';
        if (x && !immagine) { ok.disabled = false; Toast.show('Questa immagine è solo sul tuo dispositivo: collega Google Drive per mandarla', 'warning', 6000); return; }
        await Promise.all(chi.map(slug => db().ref(base() + slug + '/messaggi').push({ testo, at: Date.now(), ...(immagine ? { immagine } : {}) })));
      } catch (e) { ok.disabled = false; Toast.show('Non sono riuscito a mandarlo: controlla la connessione', 'error'); return; }
      Modal.close('ai-giocatori');
      Toast.show('Messaggio mandato a ' + nomi(chi).join(', '), 'success');
    });
  };

  // ── Borsa del gruppo ──
  const borsaVista = (t, corpo, piede) => {
    t.textContent = 'Borsa del gruppo';
    const b = gruppo().borsa || {};
    const ogg = elenco(b.oggetti).sort((x, y) => (x.nome || '').localeCompare(y.nome || '', 'it'));
    const reg = elenco(b.registro).slice(0, 8);
    corpo.innerHTML =
      '<p class="text-muted text-sm" style="margin:0 0 12px;">I giocatori la vedono in Pocket Hero, nell\'Inventario: ci mettono e prendono monete e oggetti. Qui la vedi e la puoi riempire anche tu.</p>' +
      '<div class="cdv-sez"><div class="cdv-et">Monete</div><div class="aig-monete">' +
        MONETE.map(([k, nome, s]) => '<label class="aig-moneta"><span>' + nome + ' <small>' + s + '</small></span><input type="number" min="0" inputmode="numeric" class="form-input" data-moneta="' + k + '" value="' + (Number((b.monete || {})[k]) || 0) + '"></label>').join('') +
      '</div></div>' +
      '<div class="cdv-sez"><div class="cdv-et">Oggetti</div>' +
        (ogg.length ? ogg.map(o => '<div class="aig-mandato"><div><b>' + (Number(o.qt) > 1 ? o.qt + ' × ' : '') + esc(o.nome) + '</b>' + (o.da ? ' <span class="text-muted text-sm">' + (o.da === 'il master' ? 'messo da te' : 'messo da ' + esc(o.da)) + '</span>' : '') + '</div><button type="button" class="btn btn-ghost btn-sm" data-togli="' + esc(o.id) + '">Togli</button></div>').join('') : '<p class="text-muted text-sm" style="margin:0;">Ancora vuota.</p>') +
        '<div style="display:flex;gap:8px;margin-top:8px;"><input id="aig-nuovo" type="text" class="form-input" placeholder="Aggiungi un oggetto: 3 torce" style="flex:1;"><button type="button" class="btn btn-secondary btn-sm" id="aig-aggiungi">Aggiungi</button></div>' +
      '</div>' +
      (reg.length ? '<div class="cdv-sez"><div class="cdv-et">Ultime mosse</div>' + reg.map(r => '<div class="text-sm" style="padding:3px 0;"><b>' + esc(r.chi) + '</b> ' + esc(r.cosa) + ' <span class="text-muted">· ' + quando(r.at) + '</span></div>').join('') + '</div>' : '');
    const rb = db().ref(base() + '_gruppo/borsa');
    corpo.querySelectorAll('[data-togli]').forEach(x => x.addEventListener('click', async () => {
      const o = ogg.find(y => y.id === x.dataset.togli);
      try { await rb.child('oggetti/' + x.dataset.togli).remove(); await rb.child('registro').push({ chi: 'Il master', cosa: 'ha tolto ' + (o ? o.nome : 'un oggetto'), at: Date.now() }); } catch (e) {}
      setTimeout(riempi, 300);
    }));
    const aggiungi = async () => {
      const inp = corpo.querySelector('#aig-nuovo'), r = inp.value.trim(); if (!r) { inp.focus(); return; }
      const q = r.match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i);
      const o = q ? { nome: cap(q[2]), qt: Number(q[1]) } : { nome: cap(r), qt: 1 };
      try { await rb.child('oggetti').push({ ...o, da: 'il master', at: Date.now() }); await rb.child('registro').push({ chi: 'Il master', cosa: 'ha messo ' + (o.qt > 1 ? o.qt + ' × ' : '') + o.nome, at: Date.now() }); } catch (e) { Toast.show('Controlla la connessione', 'error'); return; }
      setTimeout(riempi, 300);
    };
    corpo.querySelector('#aig-aggiungi').addEventListener('click', aggiungi);
    corpo.querySelector('#aig-nuovo').addEventListener('keydown', ev => { if (ev.key === 'Enter') aggiungi(); });
    piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'ai-giocatori\')">Chiudi</button><button class="btn btn-primary" type="button" id="aig-ok">Salva le monete</button>';
    piede.querySelector('#aig-ok').addEventListener('click', async () => {
      const nuove = {}; corpo.querySelectorAll('[data-moneta]').forEach(i => { nuove[i.dataset.moneta] = Math.max(0, Math.floor(Number(i.value) || 0)); });
      const prima = b.monete || {};
      const cambi = MONETE.filter(([k]) => (Number(prima[k]) || 0) !== nuove[k]);
      if (!cambi.length) { Modal.close('ai-giocatori'); return; }
      try {
        await rb.child('monete').set(nuove);
        await rb.child('registro').push({ chi: 'Il master', cosa: 'ha cambiato le monete: ' + (moneteTesto(nuove) || 'nessuna'), at: Date.now() });
      } catch (e) { Toast.show('Controlla la connessione', 'error'); return; }
      Modal.close('ai-giocatori');
      Toast.show('Borsa del gruppo aggiornata', 'success');
      ultimaChiave = ''; disegna();
    });
  };

  // ── Riassunti delle sessioni ──
  const mandaRiassunto = (s) => db().ref(base() + '_gruppo/riassunti/' + String(s.id).replace(/[.#$\[\]\/]/g, '-')).set({
    numero: s.numero || 0, titolo: s.titolo || '', data: s.data ? new Date(s.data).toLocaleDateString('it-IT') : '', testo: testoSemplice(s.recap), at: Date.now(),
  });
  const riassunti = (t, corpo, piede) => {
    t.textContent = 'Riassunti per i giocatori';
    const camp = App.getActiveCampaign();
    const giocate = [...((camp && camp.sessioni_log) || [])].filter(s => s.recap && String(s.recap).trim()).sort((a, b) => (b.numero || 0) - (a.numero || 0));
    const gia = gruppo().riassunti || {};
    const k = s => String(s.id).replace(/[.#$\[\]\/]/g, '-');
    corpo.innerHTML = '<p class="text-muted text-sm" style="margin:0 0 12px;">Scegli quali sessioni possono leggere i giocatori nel Diario di Pocket Hero. Va solo il riassunto (Cosa è successo), niente note tue.</p>' +
      (giocate.length ? '<div class="aig-lista">' + giocate.map(s => '<label class="cdv-check aig-ria"><input type="checkbox" data-sess="' + esc(s.id) + '"' + (gia[k(s)] ? ' checked' : '') + '> <span><b>Sessione ' + (s.numero || '') + (s.titolo ? ': ' + esc(s.titolo) : '') + '</b><br><span class="text-muted text-sm">' + esc(testoSemplice(s.recap).slice(0, 110)) + (testoSemplice(s.recap).length > 110 ? '…' : '') + '</span></span></label>').join('') + '</div>'
        : '<p class="text-muted text-sm">Nessuna sessione ha ancora un riassunto. Si scrive con Chiudi la sessione o nel diario della sessione.</p>');
    piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'ai-giocatori\')">Annulla</button><button class="btn btn-primary" type="button" id="aig-ok"' + (giocate.length ? '' : ' disabled') + '>Salva</button>';
    piede.querySelector('#aig-ok').addEventListener('click', async () => {
      const lavori = [];
      corpo.querySelectorAll('[data-sess]').forEach(c => {
        const s = giocate.find(x => String(x.id) === c.dataset.sess); if (!s) return;
        if (c.checked) lavori.push(mandaRiassunto(s));
        else if (gia[k(s)]) lavori.push(db().ref(base() + '_gruppo/riassunti/' + k(s)).remove());
      });
      try { await Promise.all(lavori); } catch (e) { Toast.show('Controlla la connessione', 'error'); return; }
      Modal.close('ai-giocatori');
      Toast.show('Riassunti aggiornati: i giocatori li trovano nel Diario', 'success');
    });
  };

  // ── Documenti: quelli scritti nello Scrittoio, si mostrano uno per uno ──
  const documenti = (t, corpo, piede) => {
    t.textContent = 'Documenti ai giocatori';
    const camp = App.getActiveCampaign(), docs = ((camp && camp.wiki && camp.wiki.lore) || []).filter(n => n.scrittoio);
    corpo.innerHTML = '<p class="text-muted text-sm" style="margin:0 0 12px;">' + (docs.length ? 'Lettere, taglie e avvisi che hai scritto nello Scrittoio. I giocatori vedono solo quelli che scegli, nel Diario di Pocket Hero.' : 'Qui trovi lettere, taglie e avvisi che scrivi nello Scrittoio e salvi nella Lore. Non ce ne sono ancora.') + '</p>' +
      docs.map(n => '<div class="aig-mandato" style="align-items:center;"><b>' + esc(n.titolo || 'Senza titolo') + '</b><button type="button" class="btn btn-secondary btn-sm" data-doc="' + esc(n.id) + '">' + esc(Condividi.etichetta('lore', n.id)) + '</button></div>').join('');
    corpo.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => { Modal.close('ai-giocatori'); Condividi.apri('lore', b.dataset.doc, true); }));
    piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'ai-giocatori\')">Chiudi</button>';
  };

  // ── Da Chiudi la sessione ──
  const haGiocatori = () => !!codice() && giocatori().length > 0;
  const dopoChiusura = async ({ sessione, xp, bottino, riassunto, dai }) => {
    if (!haGiocatori()) return;
    if (riassunto && sessione && sessione.recap) { try { await mandaRiassunto(sessione); } catch (e) {} }
    if (dai) {
      const pe = (String(xp || '').match(/\d[\d.]*/) || [''])[0].replace(/\./g, '');
      setTimeout(() => apri('dono', { pe: pe ? Number(pe) : '', bottino, nota: sessione ? 'Sessione ' + sessione.numero + (sessione.titolo ? ': ' + sessione.titolo : '') : '' }), 350);
    }
  };

  setInterval(disegna, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) disegna(); });

  return { apri, disegna, haGiocatori, dopoChiusura, leggiBottino };
})();
