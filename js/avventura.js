/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   AVVENTURA.JS — La finestra "Esporta" di una campagna, con due strade:
   - una copia per me: tutto, come il file di sempre;
   - per un altro master: un'avventura pronta da giocare. Restano fuori il
     gruppo, i giocatori, i riassunti, le note delle sessioni, la Sessione
     Zero e i codici di condivisione; scontri, segreti, orologi e scene
     tornano come se nessuno li avesse ancora giocati.
   Chi riceve il file lo apre da "Importa": prima vede che cosa contiene,
   poi decide se aggiungerlo. Il file di uno sconosciuto si ripulisce
   (niente codice nei testi, niente campi che non conosciamo).
   E' solo un file: niente passa da Firebase.

   Formato: una campagna normale con in piu'
   _avventura = { v, autore, livelli, intro, creataAt }.
   ============================================================ */

const Avventura = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (id) => document.getElementById(id);
  const nome = (x) => (x && (x.nome || x.name || x.titolo)) || '';
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const conta = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
  const ico = (d, n = 16) => '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';

  // ── Che cosa puo' stare in un'avventura: solo questo, mai "tutto tranne" ──
  // [chiave, etichetta, quanti, che cosa prende dalla campagna, acceso all'inizio]
  const PARTI = [
    ['scene', 'Scene e sessioni da giocare', ['scena', 'scene'], (c) => {
      const s = (c.sessioni_log || []).filter((x) => (x.beats || []).length || x.stato !== 'giocata').map((x) => {
        const n = { id: x.id, numero: x.numero, titolo: x.titolo || '', stato: 'pianificata', recap: '', beats: (x.beats || []).map(scenaNuova) };
        ['obiettivi', 'notePrep', 'luoghi_previsti', 'png_previsti', 'ganci_entrata', 'beat_prep', 'segreto'].forEach((k) => { if (x[k]) n[k] = x[k]; });
        return n;
      });
      return { sessioni_log: s, sceneBeats: (c.sceneBeats || []).map(scenaNuova) };
    }, true],
    ['png', 'PNG', ['PNG', 'PNG'], (c) => ({ npcs: c.npcs || [] }), true],
    ['luoghi', 'Luoghi', ['luogo', 'luoghi'], (c) => ({ locations: c.locations || [] }), true],
    ['fazioni', 'Fazioni', ['fazione', 'fazioni'], (c) => ({ factions: (c.factions || []).map((x) => x.turni ? { ...x, turni: { ...x.turni, progresso: 0, compiuto: false, storia: [] } } : x) }), true],
    ['quest', 'Quest', ['quest', 'quest'], (c) => ({ quests: (c.quests || []).map((q) => ({ ...q, stato: /Completata|Fallita/.test(q.stato) ? 'Attiva' : q.stato, obiettivi_checklist: (q.obiettivi_checklist || []).map((o) => o && typeof o === 'object' ? { ...o, fatto: false, done: false } : o) })) }), true],
    ['lore', 'Lore e documenti', ['nota di lore', 'note di lore'], (c) => ({ wiki: { lore: c.wiki?.lore || [] } }), true],
    ['segreti', 'Segreti e indizi', ['segreto', 'segreti'], (c) => ({ segreti: (c.segreti || []).map((s) => ({ ...s, scoperto: false, indizi: (s.indizi || []).map((i) => ({ ...i, trovato: false })) })) }), true],
    ['scontri', 'Scontri e incontri', ['scontro', 'scontri'], (c) => ({ incontri: c.incontri || [], combatSessions: (c.combatSessions || []).map(scontroNuovo) }), true],
    ['homebrew', 'Mostri e oggetti inventati', ['mostro o oggetto inventato', 'mostri e oggetti inventati'], (c) => ({ homebrew: c.homebrew || [] }), true],
    ['mappe', 'Mappe', ['mappa', 'mappe'], (c) => ({ mappe: (c.mappe || []).map((m) => m.esagoni ? { ...m, esagoni: { ...m.esagoni, esplorati: {}, gruppo: null, ore: 0 } } : m) }), true],
    ['negozi', 'Negozi', ['negozio', 'negozi'], (c) => ({ negozi: c.negozi || [] }), true],
    ['tabelle', 'Tabelle casuali', ['tabella', 'tabelle'], (c) => ({ tabelleCasuali: c.tabelleCasuali || [] }), true],
    ['musica', 'Playlist', ['playlist', 'playlist'], (c) => ({ playlist: c.playlist || [] }), true],
    ['orologi', 'Orologi', ['orologio', 'orologi'], (c) => ({ clocks: (c.clocks || []).map((o) => ({ ...o, current: 0 })), orologi: (c.orologi || []).map((o) => ({ ...o, pieni: 0, tavolo: false })) }), true],
    ['eventi', 'Eventi del calendario e cronologia', ['evento', 'eventi'], (c) => ({ calendarioEventi: c.calendarioEventi || [], timeline: c.timeline || [] }), false],
  ];
  const SEMPRE = ['type', 'system', 'color', 'icon', 'description', 'calendario', 'stileImmagini'];
  const VIA = new Set(['momenti', 'vendite', 'giocatore', 'reputazione', 'condivisioni']); // quello che e' successo al loro tavolo
  const quante = (o) => Object.values(o).reduce((n, v) => n + (Array.isArray(v) ? v.length : v && v.lore ? v.lore.length : 0), 0);
  const quanteDi = (k, o) => k === 'scene' ? (o.sceneBeats || []).length + (o.sessioni_log || []).reduce((n, s) => n + (s.beats || []).length, 0) : quante(o);

  const scenaNuova = (b) => ({ ...b, fatta: false });
  const eGiocatore = (x) => /^(pg|party|giocatore|player)$/i.test(x.tipo || x.type || '') || x.isPlayer || x.pgId || x.partyId;
  const scontroNuovo = (s) => ({ ...s, status: 'preparato', round: 1, currentTurn: 0, combatants: (s.combatants || []).filter((x) => !eGiocatore(x)).map((x) => ({ ...x, hp: x.maxHp ?? x.hp, condizioni: [], concentrazione: false })) });
  const senza = (x) => { if (Array.isArray(x)) return x.map(senza); if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([k]) => !VIA.has(k)).map(([k, v]) => [k, senza(v)])); return x; };

  // Nomi dei personaggi e dei giocatori: non escono, e se un testo li cita lo si dice
  const nomiGruppo = (c) => {
    const l = new Set();
    [...(c.party || []), ...(c.pg || [])].forEach((p) => [nome(p), p.giocatore].forEach((n) => {
      n = String(n || '').trim(); if (n.length < 3) return;
      l.add(n); const primo = n.split(/\s+/)[0]; if (primo.length > 3 && !/^(giocat|player|master|della|dello)/i.test(primo)) l.add(primo);
    }));
    return [...l].sort((a, b) => b.length - a.length);
  };
  const cerca = (nomi) => nomi.length ? new RegExp('(?<![\\p{L}])(' + nomi.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'iu') : null;

  const prepara = (c, scelte, dati) => {
    const o = {}; SEMPRE.forEach((k) => { if (c[k] !== undefined) o[k] = c[k]; });
    PARTI.forEach(([k, , , f]) => { if (scelte[k]) Object.assign(o, f(c)); });
    const r = cerca(nomiGruppo(c)), out = senza(copia(o));
    [...(out.sceneBeats || []), ...(out.sessioni_log || []).flatMap((s) => s.beats)].forEach((b) => (b.copione || []).forEach((x) => { if (x.t === 'segreto' && r && r.test(x.per || '')) x.per = 'uno di loro'; }));
    if (!scelte.immagini) togliImmagini(out);
    return { id: 'avventura', name: dati.titolo || c.name, ...out, _avventura: { v: 1, autore: dati.autore || '', livelli: dati.livelli || '', intro: dati.intro || '', creataAt: Date.now() } };
  };
  const togliImmagini = (x) => { if (!x || typeof x !== 'object') return; Object.entries(x).forEach(([k, v]) => { if (typeof v === 'string' && v.startsWith('data:image')) x[k] = ''; else togliImmagini(v); }); };
  const pesoImmagini = (x) => { let n = 0; JSON.stringify(x, (k, v) => { if (typeof v === 'string' && v.startsWith('data:image')) n += v.length; return v; }); return n; };
  const citati = (a, c) => {
    const r = cerca(nomiGruppo(c)); if (!r) return [];
    const testo = (x) => { const p = []; JSON.stringify(x, (k, v) => { if (typeof v === 'string' && !v.startsWith('data:') && !/^(id|.*Id|immagine|url)$/.test(k)) p.push(v); return v; }); return Testo.semplice(p.join(' \n ')); };
    const l = [], vedi = (x, n) => { const m = testo(x).match(r); if (m) l.push([n, m[1]]); };
    vedi(a.description || '', 'La descrizione della campagna');
    Object.entries(a).forEach(([k, v]) => { const el = k === 'wiki' ? v.lore : v; if (!Array.isArray(el)) return; el.forEach((x) => k === 'sessioni_log' ? (vedi({ ...x, beats: [] }, 'Sessione ' + (x.numero || '')), x.beats.forEach((b) => vedi(b, b.titolo || 'Una scena'))) : vedi(x, nome(x) || 'Una voce')); });
    return l;
  };

  // ── Finestra "Esporta" ──
  let _camp = null, _modo = 'copia', _scelte = {}, _dati = {}, _ricevuta = null;
  const peso = (n) => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
  const finestra = () => {
    if ($('modal-avventura')) return;
    const o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-avventura'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="av-h"><div class="modal-header"><h2 id="av-h" class="modal-title"></h2><button type="button" class="btn btn-ghost btn-icon" data-av="chiudi" aria-label="Chiudi">' + ico('<path d="M18 6L6 18M6 6l12 12"/>') + '</button></div><div class="modal-body" id="av-corpo"></div><div class="modal-footer" id="av-piede"></div></div>';
    document.body.appendChild(o);
    o.addEventListener('click', (e) => { const t = e.target.closest('[data-av]'); if (t && !t.disabled) AZ[t.dataset.av]?.(t.dataset.v); });
    o.addEventListener('input', (e) => { const k = e.target.dataset.avd; if (k) _dati[k] = e.target.value.trim(); });
    o.addEventListener('change', (e) => { const k = e.target.dataset.avs; if (k) { _scelte[k] = e.target.checked; riepilogo(); } });
  };
  const esporta = (id, modo) => {
    _camp = Storage.getCampaign(id); if (!_camp) return;
    _modo = modo || 'copia'; _dati = { titolo: _camp.name, autore: '', livelli: '', intro: '' };
    _scelte = Object.fromEntries(PARTI.map(([k, , , f, si]) => [k, si && quanteDi(k, f(_camp)) > 0])); _scelte.immagini = true;
    finestra(); disegna(); Modal.open('avventura');
  };
  const disegna = () => {
    const strada = (k, t, s) => '<button type="button" class="av-strada" role="radio" aria-checked="' + (_modo === k) + '" data-av="modo" data-v="' + k + '"><strong>' + t + '</strong><span>' + s + '</span></button>';
    $('av-h').textContent = 'Esporta ' + _camp.name;
    let h = '<div class="av-strade" role="radiogroup" aria-label="Per chi è">' + strada('copia', 'Una copia per me', 'Tutto, con il gruppo, i riassunti e le note. Per tenerla al sicuro o spostarla.') + strada('altri', 'Per un altro master', 'Pronta da giocare, senza il tuo gruppo e senza quello che è già successo.') + '</div>';
    if (_modo === 'altri') {
      const imm = pesoImmagini(prepara(_camp, { ..._scelte, immagini: true }, _dati));
      const campo = (k, et, ph) => '<label class="av-campo"><span>' + et + '</span><input class="form-input" autocomplete="off" data-avd="' + k + '" value="' + esc(_dati[k]) + '" placeholder="' + esc(ph) + '"></label>';
      const spunta = (k, t, s) => '<label class="st-check"><input type="checkbox" data-avs="' + k + '"' + (_scelte[k] ? ' checked' : '') + '><span>' + t + ' <small>' + s + '</small></span></label>';
      h += '<section><h3>Presentala</h3>' + campo('titolo', 'Titolo', 'es. Le Ceneri di Valmora') + '<div class="av-due">' + campo('livelli', 'Per che livelli (facoltativo)', 'es. dal 1° al 4°') + campo('autore', 'Di chi è (facoltativo)', 'Il tuo nome, o un nome d\'arte') + '</div>' +
        '<label class="av-campo"><span>Cosa deve sapere chi la gioca (facoltativo)</span><textarea class="form-textarea" data-no-editor rows="4" data-avd="intro" placeholder="Di cosa parla, da dove si comincia, cosa non dire subito ai giocatori.">' + esc(_dati.intro) + '</textarea></label></section>' +
        '<section><h3>Cosa ci metti</h3><div class="av-parti">' + PARTI.map(([k, t, , f]) => [k, t, quanteDi(k, f(_camp))]).filter((x) => x[2]).map(([k, t, n]) => spunta(k, t, n)).join('') + (imm ? spunta('immagini', 'Immagini salvate su questo dispositivo', peso(imm)) : '') + '</div>' +
        '<p class="av-aiuto">Restano sempre fuori: personaggi e giocatori, riassunti e note delle sessioni, Sessione Zero, codici di condivisione.</p></section><div id="av-avviso" role="status"></div>';
    }
    $('av-corpo').innerHTML = h;
    const manda = _modo === 'altri' && puoMandare();
    $('av-piede').innerHTML = '<span class="av-peso" id="av-peso"></span>' + (manda ? '<button type="button" class="btn btn-ghost" data-av="scarica">Scarica il file</button><button type="button" class="btn btn-primary" data-av="manda">Manda il file</button>' : '<button type="button" class="btn btn-primary" data-av="scarica">Scarica il file</button>');
    riepilogo();
  };
  const riepilogo = () => {
    if (_modo !== 'altri') { $('av-peso').textContent = ''; return; }
    const a = prepara(_camp, _scelte, _dati), l = citati(a, _camp);
    $('av-peso').textContent = 'Circa ' + peso(JSON.stringify(a).length);
    $('av-avviso').innerHTML = l.length ? '<section class="av-nomi"><h3>Prima di mandarla</h3><p>Questi testi nominano i tuoi personaggi o i tuoi giocatori. Se non vuoi che si leggano, correggili nella campagna.</p><ul>' + l.slice(0, 8).map(([n, chi]) => '<li><strong>' + esc(n) + '</strong> nomina ' + esc(chi) + '</li>').join('') + (l.length > 8 ? '<li>e altri ' + (l.length - 8) + '</li>' : '') + '</ul></section>' : '';
  };
  const file = () => {
    const a = prepara(_camp, _scelte, _dati), n = (a.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'avventura').toLowerCase();
    return new File([JSON.stringify(a)], n + '-avventura.json', { type: 'application/json' });
  };
  const puoMandare = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] })); } catch (e) { return false; } };
  const scaricaFile = (f) => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const AZ = {
    chiudi: () => Modal.close('avventura'),
    modo: (v) => { _modo = v; disegna(); $('av-corpo').querySelector('[aria-checked="true"]')?.focus(); },
    scarica: () => {
      if (_modo === 'copia') { Storage.exportCampaign(_camp.id); Modal.close('avventura'); return; }
      if (!PARTI.some(([k]) => _scelte[k])) { Toast.show('Scegli almeno una cosa da metterci', 'warning'); return; }
      scaricaFile(file()); Modal.close('avventura');
      Toast.show('File scaricato. Chi lo riceve lo apre dalla Home, con Importa', 'success', 5000);
    },
    manda: async () => { if (!PARTI.some(([k]) => _scelte[k])) { Toast.show('Scegli almeno una cosa da metterci', 'warning'); return; } try { await navigator.share({ files: [file()], title: _dati.titolo || _camp.name }); Modal.close('avventura'); } catch (e) { if (e.name !== 'AbortError') AZ.scarica(); } },
    aggiungi: () => aggiungi(),
  };

  // ── Ricevere un'avventura ──
  const CHIAVI = new Set([...SEMPRE, ...PARTI.flatMap(([, , , f]) => Object.keys(f({})))]);
  const NOMI = /^(nome|name|titolo)$/, ID = /(^id|Id|Ids|^verso|^brano|^branoLotta|^scontro|^img)$/;
  const pulita = (v, k) => {
    if (Array.isArray(v)) return v.map((x) => pulita(x, k));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([c]) => !/["'<>`\\]|^__proto__$|^constructor$/.test(c)).map(([c, x]) => [c, pulita(x, c)]));
    if (typeof v !== 'string') return v;
    if (ID.test(k)) { if (/["'<>`\\()]/.test(v)) throw new Error('riferimento non valido'); return v; }
    if (v.startsWith('data:')) return /^data:image\/[\w.+-]+(;charset=[\w-]+)?(;base64)?,[^"'<>`\s]*$/.test(v) ? v : '';
    if (/^[\s\u0000-\u001f]*(javascript|vbscript)\s*:/i.test(v)) return '';
    if (/^(immagine|url|src|link)$/.test(k)) return v.replace(/["'<>`\\]/g, '');
    if (NOMI.test(k)) { v = v.replace(/[<>`\\]/g, '').replace(/"/g, '”'); return v.includes('\'') ? v.replace(/[();+]/g, '') : v; }
    v = v.replace(/\bon([a-z]{3,})\s*=/gi, 'on$1 ');
    return /<[a-z!\/]/i.test(v) ? Testo.html(v) : v;
  };
  // Dal pulsante "Importa": vero se il file e' un'avventura (anche se rovinata), falso se e' una campagna normale
  const ricevi = (testo) => {
    let d; try { d = JSON.parse(testo); } catch (e) { return false; }
    if (!d || typeof d !== 'object' || !d._avventura) return false;
    try {
      const a = {}; Object.entries(d).forEach(([k, v]) => { if (CHIAVI.has(k)) a[k] = pulita(v, k); });
      PARTI.forEach(([, , , f]) => Object.entries(f({})).forEach(([k, v]) => { if (a[k] === undefined) return; if (Array.isArray(v)) { if (!Array.isArray(a[k])) throw new Error(k); a[k] = a[k].filter((x) => x && typeof x === 'object'); } else a.wiki = { lore: Array.isArray(a.wiki?.lore) ? a.wiki.lore : [] }; }));
      const m = d._avventura, t = (x, n) => String(x || '').slice(0, n);
      _ricevuta = { a, nome: pulita(t(d.name, 120), 'nome') || 'Avventura senza titolo', autore: t(m.autore, 80), livelli: t(m.livelli, 60), intro: t(m.intro, 6000) };
    } catch (e) { Toast.show('Questo file è rovinato e non si può aprire', 'error', 5000); return true; }
    finestra(); presenta(); Modal.open('avventura'); return true;
  };
  const presenta = () => {
    const r = _ricevuta, l = PARTI.map(([k, , n, f]) => [quanteDi(k, f(r.a)), n]).filter((x) => x[0]);
    $('av-h').textContent = r.nome;
    $('av-corpo').innerHTML = (r.autore || r.livelli ? '<p class="av-chi">' + esc([r.autore && 'di ' + r.autore, r.livelli && 'Livelli: ' + r.livelli].filter(Boolean).join(' · ')) + '</p>' : '') +
      (r.a.description ? '<div class="et-testo av-desc">' + Testo.html(r.a.description) + '</div>' : '') +
      (r.intro ? '<section class="av-intro"><h3>Per chi la gioca</h3><p>' + esc(r.intro) + '</p></section>' : '') +
      '<section><h3>Dentro trovi</h3><ul class="av-dentro">' + l.map(([n, [uno, tanti]]) => '<li><b>' + n + '</b> ' + (n === 1 ? uno : tanti) + '</li>').join('') + '</ul></section>';
    $('av-piede').innerHTML = '<button type="button" class="btn btn-ghost" data-av="chiudi">Annulla</button><button type="button" class="btn btn-primary" data-av="aggiungi">Aggiungi alle mie campagne</button>';
  };
  const aggiungi = () => {
    const r = _ricevuta; if (!r) return; _ricevuta = null;
    const a = r.a, ora = Date.now();
    if (r.intro || r.autore) a.wiki = { ...(a.wiki || {}), lore: [{ id: 'n_intro' + ora, titolo: 'Leggi prima di giocare', categoria: 'Avventura', contenuto: [r.intro, r.autore && 'Avventura di ' + r.autore + '.', r.livelli && 'Livelli: ' + r.livelli + '.'].filter(Boolean).map((x) => '<p>' + esc(x).replace(/\n/g, '<br>') + '</p>').join(''), tags: ['avventura'], creatoAt: ora, aggiornatoAt: ora }, ...(a.wiki?.lore || [])] };
    const c = Storage.createCampaign(r.nome, a.type === 'oneshot' ? 'oneshot' : 'campagna');
    delete a.type; Storage.updateCampaign(c.id, a);
    Modal.close('avventura'); App.openCampaign(c.id);
    Toast.show(r.nome + ' è tra le tue campagne. Aggiungi il tuo gruppo e si comincia', 'success', 5000);
  };

  const st = document.createElement('style');
  st.textContent = `
    #modal-avventura .modal { max-width:760px; width:100%; max-height:calc(100dvh - 32px); display:flex; flex-direction:column; overflow:hidden !important; padding-bottom:0 !important; } #modal-avventura .modal-body { flex:1 1 auto; min-height:0; overflow-y:auto; display:grid; gap:24px; align-content:start; } #modal-avventura :is(.modal-header, .modal-footer) { flex:none; position:static; }
    #modal-avventura .modal-title { overflow-wrap:anywhere; } #modal-avventura .modal-footer { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:flex-end; border-top:0; background:var(--bg-card); } #modal-avventura .modal-footer .btn { min-height:44px; padding:10px 18px; font-size:.95rem; }
    #modal-avventura section { display:grid; gap:14px; } #modal-avventura h3 { margin:0; font:400 1.35rem var(--font-titoli); color:var(--text-primary); }
    .av-strade { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:12px; }
    #modal-avventura .av-strada { width:100%; display:grid; gap:4px; align-content:start; padding:16px 18px; border:0; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 7%, transparent); color:var(--text-primary); font:inherit; text-align:left; white-space:normal; cursor:pointer; } .av-strada strong { font-size:1.08rem; } .av-strada span { font-size:.95rem; line-height:1.45; color:var(--text-secondary); }
    #modal-avventura .av-strada:hover { background:color-mix(in oklch, var(--text-primary) 12%, transparent); } #modal-avventura .av-strada[aria-checked="true"] { background:var(--text-primary); color:var(--bg-primary); } .av-strada[aria-checked="true"] span { color:inherit; }
    .av-campo { display:grid; gap:6px; font-weight:600; font-size:.95rem; color:var(--text-secondary); } #modal-avventura :is(.form-input, .form-textarea) { width:100%; min-height:44px; font-size:1rem; } .av-due { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:14px; }
    .av-parti { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:0 20px; } #modal-avventura .av-parti .st-check { min-height:44px; margin:0; display:flex; align-items:center; gap:10px; cursor:pointer; } .av-parti small { font-size:.92rem; color:var(--text-secondary); font-variant-numeric:tabular-nums; }
    .av-aiuto, .av-nomi p, .av-chi { margin:0; line-height:1.55; color:var(--text-secondary); max-width:64ch; } .av-peso { margin-right:auto; color:var(--text-secondary); font-size:.95rem; }
    .av-nomi, .av-intro { padding:16px 18px; border-radius:16px; background:color-mix(in oklch, var(--ac) 13%, var(--bg-card)); } .av-nomi ul { margin:0; padding-left:20px; line-height:1.7; } .av-intro p { margin:0; line-height:1.6; white-space:pre-wrap; max-width:64ch; overflow-wrap:anywhere; } #av-avviso:empty { display:none; }
    .av-desc { line-height:1.6; max-width:64ch; } .av-dentro { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:8px; } .av-dentro li { padding:9px 16px; border-radius:999px; background:color-mix(in oklch, var(--text-primary) 8%, transparent); } .av-dentro b { font-variant-numeric:tabular-nums; }
    @media (max-width:560px) { #modal-avventura .modal-footer .btn { flex:1 1 100%; } .av-peso { flex:1 1 100%; } }`;
  document.head.appendChild(st);

  return { esporta, ricevi };
})();
