/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   SCENE-PRONTE.JS — "Scaletta delle scene" in Sessione Live.
   Una scena tiene insieme quello che al tavolo serve nello stesso
   momento: il copione (testi da leggere, battute dei PNG, prove con
   la CD, cosa succede se i giocatori fanno qualcosa), i PNG, le
   immagini per lo Schermo del tavolo, la musica (una d'atmosfera e una
   di battaglia, che parte con lo scontro), lo scontro e le strade verso le altre scene.
   Una finestra con due viste: "Al tavolo" si legge e si tocca,
   "Modifica" si scrive a casa e si salva da sola.

   Dati: gli stessi di prima (beats della sessione, o camp.sceneBeats
   per le scene libere) con {titolo, tipo, note, principale} e in piu'
   {id, luogoId, pngIds, copione, mostra, subito, brano, branoLotta, scontro,
   uscite, fatta}. Le scene vecchie si aprono senza conversioni.
   camp.scenaOra = id della scena iniziata.
   ============================================================ */

const ScenePlanner = (() => {
  const TIPI = { apertura: 'Apertura', sociale: 'Sociale', esplorazione: 'Esplorazione', combattimento: 'Combattimento', rivelazione: 'Rivelazione', cliffhanger: 'Cliffhanger', riposo: 'Riposo', libero: 'Libera' };
  const PROVE = ['Percezione', 'Indagare', 'Intuizione', 'Persuasione', 'Inganno', 'Intimidire', 'Intrattenere', 'Furtività', 'Atletica', 'Acrobazia', 'Rapidità di mano', 'Sopravvivenza', 'Addestrare animali', 'Medicina', 'Natura', 'Arcano', 'Storia', 'Religione',
    'Tiro salvezza su Forza', 'Tiro salvezza su Destrezza', 'Tiro salvezza su Costituzione', 'Tiro salvezza su Intelligenza', 'Tiro salvezza su Saggezza', 'Tiro salvezza su Carisma'];
  const PASSIVE = { Percezione: 'percezionePassiva', Indagare: 'investigazionePassiva', Intuizione: 'intuizionePassiva' };
  const BLOCCHI = [['leggi', 'Da leggere'], ['dialogo', 'Battuta'], ['prova', 'Prova'], ['se', 'Se i giocatori…'], ['segreto', 'Messaggio segreto'], ['nota', 'Appunto']];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const camp = () => (typeof App !== 'undefined' ? App.getActiveCampaign() : null);
  const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ico = (d, n = 18) => '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const I = { x: '<path d="M18 6L6 18M6 6l12 12"/>', su: '<path d="M18 15l-6-6-6 6"/>', giu: '<path d="M6 9l6 6 6-6"/>', ok: '<path d="M20 6L9 17l-5-5"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', schermo: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8"/>', avanti: '<path d="M5 12h14M13 6l6 6-6 6"/>', via: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', spade: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M9.5 6.5L18 3h3v3l-3.5 8.5"/>' };
  const img = (u) => esc(typeof DriveBackup !== 'undefined' ? DriveBackup.toEmbeddableUrl(u) : u);
  const testo = (t) => '<div class="et-testo">' + Testo.mostra(t || '') + '</div>';
  const pieno = (t) => !!Testo.semplice(t || '').trim();

  let _dove = null;        // sessione scelta: id, 'libere' o null (quella giusta)
  let _aperta = null, _vista = 'tavolo', _riordina = false;

  // ── Dati ──
  const sessioni = () => [...(camp()?.sessioni_log || [])].sort((a, b) => (a.numero || 0) - (b.numero || 0));
  const dove = () => {
    const l = sessioni();
    if (_dove === 'libere' || l.some((s) => s.id === _dove)) return _dove;
    const ora = l.find((s) => s.stato === 'in_corso');
    if (ora) return ora.id;
    if ((camp()?.sceneBeats || []).length) return 'libere';
    return l.find((s) => s.stato !== 'giocata')?.id || 'libere';
  };
  const grezze = (d) => (d === 'libere' ? camp()?.sceneBeats : (camp()?.sessioni_log || []).find((s) => s.id === d)?.beats) || [];
  const salva = (scene, d = dove()) => {
    if (d === 'libere') App.saveActiveCampaign({ sceneBeats: scene });
    else App.saveActiveCampaign({ sessioni_log: (camp().sessioni_log || []).map((s) => s.id === d ? { ...s, beats: scene } : s) });
  };
  const scene = (d = dove()) => {
    const l = grezze(d);
    if (l.every((b) => b.id)) return l;
    const n = l.map((b) => b.id ? b : { ...b, id: uid('sc') });
    salva(n, d);
    return n;
  };
  const scena = () => scene().find((b) => b.id === _aperta) || null;
  const cambia = (patch) => salva(scene().map((b) => b.id === _aperta ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b));

  const luogo = (id) => (camp()?.locations || []).find((l) => l.id === id);
  const png = (id) => (camp()?.npcs || []).find((n) => n.id === id);
  const nome = (x) => (x && (x.nome || x.name)) || '';
  const brano = (id) => { for (const p of camp()?.playlist || []) { const t = (p.tracce || []).find((x) => x.id === id); if (t) return { ...t, playlist: p.nome }; } return null; };
  const coppia = (b) => ({ atmosfera: brano(b.brano), lotta: brano(b.branoLotta) });
  const scontro = (v) => { const [t, id] = String(v || '').split('|'); const x = (t === 'salvato' ? camp()?.combatSessions : camp()?.incontri)?.find((s) => s.id === id); return x ? { t, id, nome: nome(x) || 'Scontro' } : null; };
  const immagini = () => typeof SchermoTavolo !== 'undefined' ? SchermoTavolo.immagini() : [];
  const immagine = (v) => immagini().find((x) => x.g + '|' + x.id === v);
  const titolo = (b) => b.titolo || nome(luogo(b.luogoId)) || TIPI[b.tipo] || 'Scena';
  const nomeSess = (s) => 'Sessione ' + (s.numero || '') + (s.titolo ? ', ' + s.titolo : '') + (s.stato === 'in_corso' ? ' (in corso)' : s.stato === 'giocata' ? ' (giocata)' : '');
  const pngDi = (l) => {
    if (!l) return [];
    const n = nome(l).toLowerCase(), qui = String(l.npcs || l.abitanti || '').toLowerCase();
    return (camp()?.npcs || []).filter((x) => nome(x) && x.stato !== 'Morto' && ((n && String(x.location || x.sede || '').toLowerCase().includes(n)) || qui.includes(nome(x).toLowerCase())));
  };

  // ── Elenco in Sessione Live ──
  const sotto = (b) => {
    const c = b.copione || [], n = (t) => c.filter((x) => x.t === t).length, v = [TIPI[b.tipo] || ''];
    if (b.luogoId && b.titolo && luogo(b.luogoId)) v.push(nome(luogo(b.luogoId)));
    const p = (b.pngIds || []).filter(png); if (p.length) v.push(p.length === 1 ? nome(png(p[0])) : p.length + ' PNG');
    if (n('prova')) v.push(n('prova') === 1 ? '1 prova' : n('prova') + ' prove');
    if (brano(b.brano) || brano(b.branoLotta)) v.push('musica');
    if (scontro(b.scontro)) v.push('scontro');
    return v.filter(Boolean).join(' · ');
  };
  const render = () => {
    const box = $('scene-planner'); if (!box || !camp()) return;
    const d = dove(), l = scene(d), ss = sessioni(), ora = camp().scenaOra;
    box.innerHTML = '<div class="card-header"><h2 class="card-title">Scaletta delle scene</h2>' + (l.length > 1 ? '<button type="button" class="btn btn-ghost btn-sm" aria-pressed="' + _riordina + '" data-sp="riordina">' + (_riordina ? 'Fatto' : 'Riordina') + '</button>' : '') + '</div>' +
      (ss.length ? '<select class="form-select sp-dove" aria-label="Scene di quale sessione" data-spc="dove">' + ss.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === d ? ' selected' : '') + '>' + esc(nomeSess(s)) + '</option>').join('') + '<option value="libere"' + (d === 'libere' ? ' selected' : '') + '>Scene libere, senza sessione</option></select>' : '') +
      (l.length ? '<ol class="sp-lista">' + l.map((b, i) => '<li class="sp-riga' + (b.fatta ? ' fatta' : '') + (b.id === ora ? ' ora' : '') + '"><button type="button" class="sp-apri" data-sp="apri" data-v="' + b.id + '"><span class="sp-num">' + (b.fatta ? ico(I.ok, 16) + '<span class="sr-only">Giocata</span>' : i + 1) + '</span><span class="sp-chi"><strong>' + esc(titolo(b)) + '</strong><small>' + (b.id === ora ? 'Adesso · ' : '') + (b.principale ? 'Principale · ' : '') + esc(sotto(b)) + '</small></span></button>' +
        (_riordina ? '<button type="button" class="btn btn-ghost sp-tondo" data-sp="su" data-v="' + b.id + '" aria-label="Sposta su ' + esc(titolo(b)) + '"' + (i ? '' : ' disabled') + '>' + ico(I.su) + '</button><button type="button" class="btn btn-ghost sp-tondo" data-sp="giu" data-v="' + b.id + '" aria-label="Sposta giù ' + esc(titolo(b)) + '"' + (i < l.length - 1 ? '' : ' disabled') + '>' + ico(I.giu) + '</button>' : '') + '</li>').join('') + '</ol>'
        : '<p class="sp-vuoto">Prepara a casa quello che ti serve al tavolo: cosa leggere, cosa dicono i PNG, le prove con la CD, l\'immagine e la musica. Quando si gioca trovi tutto in una pagina sola.</p>') +
      '<div class="sp-tasti"><button type="button" class="btn ' + (l.length ? 'btn-secondary' : 'btn-primary') + '" data-sp="nuova">Nuova scena</button>' + (l.length ? '<button type="button" class="btn btn-ghost" data-sp="svuota">Svuota</button>' : '') + '</div>';
  };

  // ── Finestra ──
  const _assicura = () => {
    if ($('modal-scena')) return;
    const o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-scena'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="sp-h" style="max-width:1040px;"><div class="modal-header"><div class="sp-testa"><h2 id="sp-h" class="modal-title"></h2><p id="sp-sotto"></p></div>' +
      '<button type="button" class="btn btn-ghost btn-icon" data-sp="chiudi" aria-label="Chiudi">' + ico(I.x, 16) + '</button></div><div class="modal-body" id="sp-corpo"></div><div class="modal-footer" id="sp-piede"></div></div>';
    document.body.appendChild(o);
  };
  const apri = (id, vista) => { _altro = false;
    const b = scene().find((x) => x.id === id); if (!b) return;
    _assicura(); _aperta = id;
    const scritta = pieno(b.note) || (b.copione || []).length || (b.pngIds || []).length || (b.mostra || []).length;
    _vista = vista || (scritta ? 'tavolo' : 'modifica');
    disegna(); $('sp-corpo').scrollTop = 0; Modal.open('scena');
  };
  const disegna = () => {
    const b = scena(); if (!b) { Modal.close('scena'); return; }
    const l = scene(), i = l.indexOf(b);
    $('sp-h').textContent = titolo(b);
    $('sp-sotto').textContent = ['Scena ' + (i + 1) + ' di ' + l.length, TIPI[b.tipo], b.titolo && nome(luogo(b.luogoId))].filter(Boolean).join(' · ');
    const v = (k, t) => '<button type="button" role="tab" aria-selected="' + (_vista === k) + '" data-sp="vista" data-v="' + k + '">' + t + '</button>';
    $('sp-corpo').innerHTML = '<div class="sp-viste" role="tablist">' + v('tavolo', 'Al tavolo') + v('modifica', 'Modifica') + '</div>' + (_vista === 'tavolo' ? alTavolo(b) : modifica(b));
    $('sp-piede').innerHTML = _vista === 'tavolo' ? piede(b, l, i) : '<span class="sp-salvato">Si salva da sola mentre scrivi</span><button type="button" class="btn btn-primary" data-sp="vista" data-v="tavolo">Vedi al tavolo</button>';
  };

  // ── Vista "Al tavolo" ──
  const faccia = (n) => n && n.immagine ? '<img class="sp-faccia" src="' + img(n.immagine) + '" alt="" loading="lazy">' : '<span class="sp-faccia" aria-hidden="true">' + esc((nome(n) || '?')[0].toUpperCase()) + '</span>';
  const passivi = (x) => {
    const k = PASSIVE[x.abilita], cd = parseInt(x.cd, 10), p = camp()?.party || [];
    if (!k || !cd || !p.length) return '';
    const chi = p.filter((g) => (parseInt(g[k], 10) || 10) >= cd).map((g) => esc(g.nome) + ' (' + (parseInt(g[k], 10) || 10) + ')');
    return '<p class="sp-passivi">' + (chi.length ? 'Senza tirare ci arriva già: ' + chi.join(', ') : 'Con i valori passivi non ci arriva nessuno') + '</p>';
  };
  const VOCE = {
    leggi: (x) => pieno(x.testo) ? '<section class="sp-leggi"><h3>Da leggere</h3>' + testo(x.testo) + '</section>' : '',
    dialogo: (x) => { const n = png(x.pngId); return pieno(x.testo) ? '<section class="sp-dialogo">' + (n ? '<button type="button" class="sp-parla" data-sp="scheda" data-v="png|' + esc(n.id) + '" aria-label="Apri la scheda di ' + esc(nome(n)) + '">' + faccia(n) + '</button>' : faccia({ nome: x.chi || '?' })) + '<div><h3>' + esc(nome(n) || x.chi || 'Qualcuno') + '</h3>' + testo(x.testo) + '</div></section>' : ''; },
    prova: (x) => x.cd || pieno(x.si) || pieno(x.no) ? '<section class="sp-prova"><div class="sp-cd"><small>CD</small><b>' + esc(x.cd || '?') + '</b></div><div><h3>' + esc(x.abilita || 'Prova') + '</h3>' + (x.per ? '<p>' + esc(x.per) + '</p>' : '') + passivi(x) +
      (pieno(x.si) ? '<dl><dt>Chi riesce</dt><dd>' + testo(x.si) + '</dd></dl>' : '') + (pieno(x.no) ? '<dl><dt>Chi fallisce</dt><dd>' + testo(x.no) + '</dd></dl>' : '') + '</div></section>' : '',
    se: (x) => x.se || pieno(x.testo) ? '<section class="sp-se"><h3>Se ' + esc(x.se || 'succede') + '</h3>' + testo(x.testo) + '</section>' : '',
    segreto: (x) => { const f = immagine(x.img); return pieno(x.testo) || f ? '<section class="sp-segreto">' + (f ? '<img src="' + img(f.img) + '" alt="' + esc(f.nome) + '" loading="lazy">' : '') + '<div><h3>Solo per ' + esc(x.per || 'qualcuno') + '</h3>' + testo(x.testo) + '<button type="button" class="btn btn-secondary" data-sp="segreto" data-v="' + esc(x.id) + '">Manda in segreto</button></div></section>' : ''; },
    nota: (x) => pieno(x.testo) ? '<section class="sp-nota"><h3>Solo per te</h3>' + testo(x.testo) + '</section>' : '',
  };
  const alTavolo = (b) => {
    const copione = (pieno(b.note) ? VOCE.nota({ testo: b.note }) : '') + (b.copione || []).map((x) => VOCE[x.t] ? VOCE[x.t](x) : '').join('');
    const chi = (b.pngIds || []).map(png).filter(Boolean), im = (b.mostra || []).map(immagine).filter(Boolean), m = brano(b.brano), ml = brano(b.branoLotta), s = scontro(b.scontro), lg = luogo(b.luogoId), ora = camp()?.schermoTavolo?.scena;
    const lato = (chi.length || lg ? '<section><h3>Chi c\'è e dove</h3><div class="sp-chip">' + (lg ? '<button type="button" data-sp="scheda" data-v="luoghi|' + esc(lg.id) + '">' + faccia(lg) + esc(nome(lg)) + '</button>' : '') + chi.map((n) => '<button type="button" data-sp="scheda" data-v="png|' + esc(n.id) + '">' + faccia(n) + esc(nome(n)) + '</button>').join('') + '</div></section>' : '') +
      (im.length ? '<section><h3>Da mostrare ai giocatori</h3><div class="sp-immagini">' + im.map((x) => { const su = ora && ora.gruppo === x.g && ora.id === x.id; return '<button type="button" class="st-voce' + (su ? ' ora' : '') + '" aria-pressed="' + !!su + '" data-sp="mostra" data-v="' + esc(x.g + '|' + x.id) + '"><img src="' + img(x.img) + '" alt="" loading="lazy"><span>' + esc(x.nome) + '</span></button>'; }).join('') + '</div><button type="button" class="btn btn-ghost" data-sp="soloA">Mostra solo ad alcuni</button></section>' : '') +
      (m || ml ? '<section><h3>Musica</h3><div class="sp-musiche">' + (m ? tastoMusica(m, ml && 'Atmosfera') : '') + (ml ? tastoMusica(ml, 'Battaglia') : '') + '</div></section>' : '') +
      (s ? '<section><h3>Scontro</h3><button type="button" class="btn btn-secondary sp-largo" data-sp="scontro">' + ico(I.spade) + (s.t === 'salvato' ? 'Comincia: ' : 'Apri: ') + esc(s.nome) + '</button></section>' : '');
    return copione || lato ? '<div class="sp-due' + (copione && lato ? '' : ' sola') + '">' + (copione ? '<div class="sp-copione">' + copione + '</div>' : '') + (lato ? '<aside class="sp-lato">' + lato + '</aside>' : '') + '</div>'
      : '<p class="sp-vuoto">Questa scena ha solo il titolo. In Modifica aggiungi cosa leggere, le battute, le prove e quello che vuoi mostrare.</p>';
  };
  const tastoMusica = (m, et) => { const t = ico(I.play, 14) + '<span>' + (et ? '<small>' + et + '</small>' : '') + esc(m.nome) + '</span>'; return Musica.incorpora(m.url) ? '<button type="button" class="btn btn-secondary sp-largo" data-sp="suona" data-v="' + esc(m.id) + '">' + t + '</button>'
    : '<a class="btn btn-secondary sp-largo" href="' + esc(m.url) + '" target="_blank" rel="noopener">' + t + '</a>'; };
  const piede = (b, l, i) => {
    const iniziata = camp().scenaOra === b.id, u = (b.uscite || []).map((x) => ({ se: x.se, s: l.find((y) => y.id === x.verso) })).filter((x) => x.s);
    // Le strade non prese (le altre uscite della scena da cui si arriva) non sono "la prossima"
    const scartate = new Set(l.filter((x) => (x.uscite || []).some((y) => y.verso === b.id)).flatMap((x) => x.uscite.map((y) => y.verso))), dopo = l.slice(i + 1).find((x) => !scartate.has(x.id));
    const im = (b.mostra || []).map(immagine).filter(Boolean)[0], fa = [im && b.subito !== false && 'mostra l\'immagine', b.brano && brano(b.brano) && Musica.incorpora(brano(b.brano).url) && 'fa partire la musica'].filter(Boolean);
    const vai = (s, se, k) => '<button type="button" class="btn ' + k + ' sp-vai" data-sp="vai" data-v="' + s.id + '"><span>' + (se ? '<small>Se ' + esc(se) + '</small>' : '<small>Prossima scena</small>') + esc(titolo(s)) + '</span>' + ico(I.avanti) + '</button>';
    if (!iniziata) return (fa.length ? '<span class="sp-salvato">' + esc(fa.join(' e ').replace(/^./, (c) => c.toUpperCase())) + '</span>' : '') + '<button type="button" class="btn btn-primary" data-sp="inizia">' + (b.fatta ? 'Riprendi la scena' : 'Inizia la scena') + '</button>';
    if (_altro) return '<div class="sp-altro"><p>Dove si va?</p><button type="button" class="btn btn-primary sp-vai" data-sp="improvvisa"><span><small>Non l\'avevo prevista</small>Improvvisa una scena</span>' + ico(I.avanti) + '</button>' + l.filter((x) => x.id !== b.id && !u.some((y) => y.s === x)).map((x) => vai(x, '', 'btn-secondary').replace('<small>Prossima scena</small>', x.fatta ? '<small>Già giocata</small>' : '')).join('') + '<button type="button" class="btn btn-ghost" data-sp="altro">Indietro</button></div>';
    const altro = '<button type="button" class="btn btn-ghost" data-sp="altro">' + (u.length ? 'Fanno altro' : 'Un\'altra scena') + '</button>';
    const solo = u.length === 1;
    if (u.length) return u.map((x) => vai(x.s, x.se, solo ? 'btn-primary' : 'btn-secondary')).join('') + altro;
    return dopo ? altro + vai(dopo, '', 'btn-primary') : '<span class="sp-salvato">È l\'ultima scena in scaletta</span>' + altro + '<button type="button" class="btn btn-primary" data-sp="finita">Segna come giocata</button>';
  };
  let _altro = false;
  const inizia = (id) => {
    _altro = false;
    const ora = camp().scenaOra;
    salva(scene().map((b) => b.id === ora && b.id !== id ? { ...b, fatta: true } : b.id === id ? { ...b, fatta: false } : b));
    App.saveActiveCampaign({ scenaOra: id });
    _aperta = id; _vista = 'tavolo';
    const b = scena(), im = (b.mostra || []).map(immagine).filter(Boolean)[0], m = brano(b.brano);
    if (im && b.subito !== false && typeof SchermoTavolo !== 'undefined') {
      if (SchermoTavolo.collegato()) SchermoTavolo.mostra(im.g, im.id);
      else Toast.show('L\'immagine è pronta: per farla vedere collega lo Schermo del tavolo', 'info', 3500);
    }
    if (m && Musica.incorpora(m.url)) Musica.lettore(m, coppia(b));
    disegna(); $('sp-corpo').scrollTop = 0; render();
  };

  // ── Vista "Modifica" ──
  const opz = (l, v) => l.map(([k, t]) => '<option value="' + esc(k) + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
  const campo = (et, html, cl = '') => '<label class="sp-campo ' + cl + '"><span>' + et + '</span>' + html + '</label>';
  const ordina = (l) => l.sort((a, b) => a[1].localeCompare(b[1], 'it'));
  const area = (id, k, v, et, ph, righe = 2, ricca = true) => '<div class="sp-campo"><span id="l-' + id + k + '">' + et + '</span><textarea class="form-textarea' + (ricca ? ' sp-ricco' : '') + '" rows="' + righe + '" aria-label="' + et + '" data-spb="' + id + '|' + k + '" placeholder="' + esc(ph) + '">' + esc(v || '') + '</textarea></div>';
  const gruppiImg = (l, v) => [...new Set(l.map((x) => x.gruppo))].map((g) => '<optgroup label="' + esc(g) + '">' + opz(l.filter((x) => x.gruppo === g).map((x) => [x.g + '|' + x.id, x.nome]), v) + '</optgroup>').join('');
  const BLOCCO = {
    leggi: (x) => area(x.id, 'testo', x.testo, 'Cosa leggi ad alta voce', 'La porta cigola. Dentro, tre candele accese e nessuno.', 3),
    dialogo: (x) => campo('Chi parla', '<select class="form-select" data-spb="' + x.id + '|pngId"><option value="">Un altro nome</option>' + opz(ordina((camp().npcs || []).map((n) => [n.id, nome(n)])), x.pngId) + '</select>') +
      (x.pngId ? '' : campo('Nome', '<input class="form-input" autocomplete="off" data-spb="' + x.id + '|chi" value="' + esc(x.chi) + '" placeholder="es. La guardia al cancello">')) + area(x.id, 'testo', x.testo, 'Cosa dice', '«Se siete qui per il frate, arrivate tardi.»'),
    prova: (x) => '<div class="sp-coppia">' + campo('Abilità o tiro', '<select class="form-select" data-spb="' + x.id + '|abilita">' + opz(PROVE.map((p) => [p, p]), x.abilita) + '</select>') + campo('CD', '<input class="form-input" type="number" inputmode="numeric" min="1" max="40" data-spb="' + x.id + '|cd" value="' + esc(x.cd) + '">', 'sp-cdc') + '</div>' +
      campo('Per fare cosa', '<input class="form-input" autocomplete="off" data-spb="' + x.id + '|per" value="' + esc(x.per) + '" placeholder="es. Notare le impronte nella cenere">') + '<div class="sp-coppia pari">' + area(x.id, 'si', x.si, 'Chi riesce', 'Cosa scopre o ottiene') + area(x.id, 'no', x.no, 'Chi fallisce', 'Cosa succede invece') + '</div>',
    se: (x) => campo('Se i giocatori…', '<input class="form-input" autocomplete="off" data-spb="' + x.id + '|se" value="' + esc(x.se) + '" placeholder="es. aprono il sarcofago">') + area(x.id, 'testo', x.testo, 'Succede questo', 'La fiamma si spegne e qualcosa si muove.'),
    segreto: (x) => campo('Per chi', '<input class="form-input" autocomplete="off" data-spb="' + x.id + '|per" value="' + esc(x.per) + '" placeholder="es. chi tocca l\'altare, o il nome di un personaggio">') + area(x.id, 'testo', x.testo, 'Cosa legge solo lui o lei', 'Una voce ti chiama per nome. Gli altri non la sentono.') +
      campo('Immagine (facoltativa)', '<select class="form-select" data-spb="' + x.id + '|img"><option value="">Nessuna</option>' + gruppiImg(immagini(), x.img) + '</select>'),
    nota: (x) => area(x.id, 'testo', x.testo, 'Solo per te', 'Quello che devi ricordare e i giocatori non sanno'),
  };
  const modifica = (b) => {
    const c = b.copione || [], lg = luogo(b.luogoId), dentro = b.pngIds || [], vicini = pngDi(lg).filter((n) => !dentro.includes(n.id)).slice(0, 6), l = scene();
    const atm = lg && Testo.semplice(lg.atmosfera || lg.description || '').trim();
    const pl = (camp().playlist || []).filter((p) => (p.tracce || []).length), im = immagini(), scelte = b.mostra || [], salvati = camp().combatSessions || [], inc = (camp().incontri || []);
    const altre = l.filter((x) => x.id !== b.id);
    const musica = (et, k) => campo(et, '<select class="form-select" data-sps="' + k + '"><option value="">Nessuna</option>' + pl.map((p) => '<optgroup label="' + esc(p.nome) + '">' + opz(p.tracce.map((t) => [t.id, t.nome]), b[k]) + '</optgroup>').join('') + '</select>');
    return '<div class="sp-mod">' +
      '<section>' + campo('Titolo', '<input id="sp-titolo" class="form-input" autocomplete="off" data-sps="titolo" value="' + esc(b.titolo) + '" placeholder="es. La cripta sotto il monastero">') +
        '<div class="sp-coppia pari">' + campo('Tipo di scena', '<select class="form-select" data-sps="tipo">' + opz(Object.entries(TIPI), b.tipo) + '</select>') +
        campo('Luogo', '<select class="form-select" data-sps="luogoId"><option value="">Nessuno</option>' + opz(ordina((camp().locations || []).map((x) => [x.id, nome(x)])), b.luogoId) + '</select>') + '</div>' +
        '<div class="sp-campo"><span>PNG in scena</span><div class="sp-chip">' + dentro.map(png).filter(Boolean).map((n) => '<button type="button" data-sp="viaPng" data-v="' + esc(n.id) + '" aria-label="Togli ' + esc(nome(n)) + '">' + faccia(n) + esc(nome(n)) + ico(I.x, 14) + '</button>').join('') +
        '<select class="form-select" aria-label="Aggiungi un PNG" data-spc="png"><option value="">Aggiungi un PNG</option>' + opz(ordina((camp().npcs || []).filter((n) => !dentro.includes(n.id)).map((n) => [n.id, nome(n)])), '') + '</select></div>' +
        (vicini.length ? '<div class="sp-idee"><span>Stanno in questo luogo:</span>' + vicini.map((n) => '<button type="button" class="btn btn-ghost" data-sp="piuPng" data-v="' + esc(n.id) + '">' + esc(nome(n)) + '</button>').join('') + '</div>' : '') + '</div>' +
        '<label class="st-check"><input type="checkbox" data-sps="principale"' + (b.principale ? ' checked' : '') + '> È la scena principale della sessione</label></section>' +
      '<section><h3>Copione</h3>' + (pieno(b.note) ? '<div class="sp-blocco">' + '<div class="sp-campo"><span>Appunti della scena</span><textarea class="form-textarea sp-ricco" rows="2" aria-label="Appunti della scena" data-sps="note">' + esc(b.note) + '</textarea></div></div>' : '') +
        c.map((x, i) => '<div class="sp-blocco" data-b="' + x.id + '"><div class="sp-blocco-testa"><strong>' + (BLOCCHI.find((t) => t[0] === x.t) || ['', 'Blocco'])[1] + '</strong>' +
          '<button type="button" class="btn btn-ghost sp-tondo" data-sp="bsu" data-v="' + x.id + '" aria-label="Sposta su"' + (i ? '' : ' disabled') + '>' + ico(I.su) + '</button><button type="button" class="btn btn-ghost sp-tondo" data-sp="bgiu" data-v="' + x.id + '" aria-label="Sposta giù"' + (i < c.length - 1 ? '' : ' disabled') + '>' + ico(I.giu) + '</button>' +
          '<button type="button" class="btn btn-ghost sp-tondo" data-sp="bvia" data-v="' + x.id + '" aria-label="Elimina">' + ico(I.via, 16) + '</button></div>' + (BLOCCO[x.t] ? BLOCCO[x.t](x) : '') + '</div>').join('') +
        (atm && !c.some((x) => x.t === 'leggi') ? '<button type="button" class="btn btn-ghost sp-luogo" data-sp="atmosfera">Parti dalla descrizione di ' + esc(nome(lg)) + '</button>' : '') +
        '<div class="sp-aggiungi"><span>Aggiungi al copione</span>' + BLOCCHI.map(([k, t]) => '<button type="button" class="btn btn-secondary" data-sp="blocco" data-v="' + k + '">' + t + '</button>').join('') + '</div></section>' +
      '<section><h3>Al tavolo, in un tocco</h3>' +
        '<div class="sp-campo"><span>Immagini e mappe da mostrare</span>' + (scelte.length ? '<div class="sp-immagini">' + scelte.map((v) => { const x = immagine(v); return '<button type="button" class="st-voce" data-sp="viaImg" data-v="' + esc(v) + '" aria-label="Togli ' + esc(x ? x.nome : 'immagine') + '">' + (x ? '<img src="' + img(x.img) + '" alt="">' : '') + '<span>' + esc(x ? x.nome : 'Non c\'è più') + '</span><i>' + ico(I.x, 14) + '</i></button>'; }).join('') + '</div>' : '') +
        (im.length ? '<select class="form-select" aria-label="Aggiungi un\'immagine" data-spc="img"><option value="">Aggiungi un\'immagine</option>' + gruppiImg(im.filter((x) => !scelte.includes(x.g + '|' + x.id)), '') + '</select>' : '<p class="sp-aiuto">Le schede e le mappe che hanno un\'immagine compaiono qui.</p>') + '</div>' +
        (scelte.length ? '<label class="st-check"><input type="checkbox" data-sps="subito"' + (b.subito !== false ? ' checked' : '') + '> Mostra la prima appena inizio la scena</label>' : '') +
        '<div class="sp-coppia pari">' + (pl.length ? musica('Musica d\'atmosfera', 'brano') + musica('Musica di battaglia', 'branoLotta') : campo('Musica', '<button type="button" class="btn btn-ghost" data-sp="playlist">Prepara prima una playlist</button>')) +
        campo('Scontro', salvati.length + inc.length ? '<select class="form-select" data-sps="scontro"><option value="">Nessuno</option>' + (salvati.length ? '<optgroup label="Scontri salvati">' + opz(salvati.map((s) => ['salvato|' + s.id, nome(s) || 'Scontro']), b.scontro) + '</optgroup>' : '') + (inc.length ? '<optgroup label="Incontri della Wiki">' + opz(inc.map((s) => ['wiki|' + s.id, nome(s)]), b.scontro) + '</optgroup>' : '') + '</select>' : '<span class="sp-aiuto">Salva uno scontro in Sessione, o scrivi un incontro nella Wiki, e lo colleghi qui.</span>') + '</div>' + (pl.length ? '<p class="sp-aiuto">L\'atmosfera parte quando inizi la scena, la battaglia quando cominci lo scontro.</p>' : '') + '</section>' +
      (true ? '<section><h3>E poi?</h3><p class="sp-aiuto">Senza scelte si passa alla scena dopo. Se il gruppo può fare cose diverse, aggiungi una strada per ognuna: al tavolo diventano pulsanti.</p>' + (b.uscite || []).map((u, i) => '<div class="sp-uscita">' + campo('Se…', '<input class="form-input" autocomplete="off" data-spu="' + i + '|se" value="' + esc(u.se) + '" placeholder="es. seguono il frate">') + campo('Vai a', '<select class="form-select" data-spu="' + i + '|verso"><option value="">Scegli la scena</option>' + opz([...altre.map((x) => [x.id, titolo(x)]), ['+', 'Crea una scena nuova']], u.verso) + '</select>') + '<button type="button" class="btn btn-ghost sp-tondo" data-sp="uvia" data-v="' + i + '" aria-label="Elimina questa strada">' + ico(I.via, 16) + '</button></div>').join('') +
        '<button type="button" class="btn btn-secondary" data-sp="uscita">Aggiungi una strada</button></section>' : '') +
      '<section class="sp-fondo">' + campo('Questa scena sta in', '<select class="form-select" data-spc="sposta">' + opz([...sessioni().map((s) => [s.id, nomeSess(s)]), ['libere', 'Scene libere, senza sessione']], dove()) + '</select>') +
        '<div class="sp-tasti">' + (b.fatta ? '<button type="button" class="btn btn-ghost" data-sp="dagiocare">Segna da giocare</button>' : '') + '<button type="button" class="btn btn-ghost" data-sp="duplica">Duplica</button><button type="button" class="btn btn-ghost sp-rosso" data-sp="elimina">Elimina la scena</button></div></section></div>';
  };

  // ── Azioni ──
  const sposta = (l, id, d) => { const n = [...l], i = n.findIndex((x) => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; };
  const ridisegna = () => { const t = $('sp-corpo')?.scrollTop || 0; disegna(); if ($('sp-corpo')) $('sp-corpo').scrollTop = t; render(); };
  const crea = (dati = {}, vista = 'modifica') => {
    const b = { id: uid('sc'), titolo: '', tipo: scene().length ? 'libero' : 'apertura', note: '', principale: false, ...dati };
    salva([...scene(), b]); render(); apri(b.id, vista);
    if (vista === 'modifica' && !b.titolo) setTimeout(() => $('sp-titolo')?.focus(), 60);
    return b.id;
  };
  const AZ = {
    riordina: () => { _riordina = !_riordina; render(); },
    apri: (v) => apri(v), nuova: () => crea(),
    su: (v) => { salva(sposta(scene(), v, -1)); render(); }, giu: (v) => { salva(sposta(scene(), v, 1)); render(); },
    svuota: () => openConfirmModal('Svuotare la scaletta?', 'Vengono eliminate tutte le scene di questo elenco, con il loro copione. Non si può annullare.', () => { salva([]); render(); }, 'Svuota'),
    chiudi: () => Modal.close('scena'),
    vista: (v) => { _scrivi(); _vista = v; disegna(); $('sp-corpo').scrollTop = 0; render(); },
    scheda: (v) => { const [t, id] = v.split('|'); QuickView.open(t, id); },
    mostra: (v) => { const [g, id] = v.split('|'); SchermoTavolo.mostraDaScheda(g, id); ridisegna(); },
    suona: (v) => Musica.lettore(brano(v), coppia(scena())),
    soloA: () => AiGiocatori.apri('messaggio', { immagine: (scena().mostra || []).find(immagine) || '' }),
    segreto: (v) => { const x = (scena().copione || []).find((y) => y.id === v); if (x) AiGiocatori.apri('messaggio', { testo: Testo.semplice(x.testo || '').trim(), immagine: immagine(x.img) ? x.img : '', per: x.per || '' }); },
    scontro: () => { const s = scontro(scena().scontro); if (!s) return; if (s.t === 'wiki') { QuickView.open('incontri', s.id); return; }
      const via = () => { const c = coppia(scena()); if (c.lotta && Musica.incorpora(c.lotta.url)) Musica.lettore(c.lotta, c); Modal.close('scena'); Sessione.loadCombatSession(s.id); setTimeout(() => document.getElementById('combat-area')?.scrollIntoView({ block: 'start' }), 80); };
      const inCorso = camp().activeCombat; if (inCorso && inCorso.id !== s.id && (inCorso.combatants || []).length) openConfirmModal('C\'è già uno scontro in corso', 'Cominciando questo, quello aperto adesso viene sostituito. Salvalo prima se ti serve ancora.', via, 'Comincia'); else via(); },
    inizia: () => inizia(_aperta), vai: (v) => inizia(v),
    finita: () => { cambia({ fatta: true }); App.saveActiveCampaign({ scenaOra: '' }); Modal.close('scena'); render(); },
    dagiocare: () => { cambia({ fatta: false }); ridisegna(); },
    piuPng: (v) => { cambia((b) => ({ pngIds: [...new Set([...(b.pngIds || []), v])] })); ridisegna(); },
    viaPng: (v) => { cambia((b) => ({ pngIds: (b.pngIds || []).filter((x) => x !== v) })); ridisegna(); },
    viaImg: (v) => { cambia((b) => ({ mostra: (b.mostra || []).filter((x) => x !== v) })); ridisegna(); },
    blocco: (v) => { const x = { id: uid('b'), t: v }; if (v === 'prova') Object.assign(x, { abilita: 'Percezione', cd: '12' }); if (v === 'dialogo' && (scena().pngIds || []).length) x.pngId = scena().pngIds[0]; cambia((b) => ({ copione: [...(b.copione || []), x] })); ridisegna(); _mira(x.id); },
    atmosfera: () => { const l = luogo(scena().luogoId), x = { id: uid('b'), t: 'leggi', testo: l.atmosfera || l.description || '' }; cambia((b) => ({ copione: [x, ...(b.copione || [])] })); ridisegna(); },
    bsu: (v) => { cambia((b) => ({ copione: sposta(b.copione, v, -1) })); ridisegna(); }, bgiu: (v) => { cambia((b) => ({ copione: sposta(b.copione, v, 1) })); ridisegna(); },
    bvia: (v) => { const x = scena().copione.find((y) => y.id === v), via = () => { cambia((b) => ({ copione: b.copione.filter((y) => y.id !== v) })); ridisegna(); };
      if (pieno(x.testo) || x.img || pieno(x.si) || pieno(x.no) || x.se || x.per) openConfirmModal('Eliminare questo pezzo?', 'Il testo che hai scritto viene perso.', via, 'Elimina'); else via(); },
    altro: () => { _altro = !_altro; disegna(); },
    improvvisa: () => { const n = { id: uid('sc'), titolo: 'Scena improvvisata', tipo: 'libero', note: '', principale: false }, l = [...scene()]; l.splice(l.findIndex((b) => b.id === _aperta) + 1, 0, n); salva(l); inizia(n.id); _vista = 'modifica'; disegna(); const t = $('sp-corpo').querySelector('input'); if (t) { t.focus(); t.select?.(); } },
    uscita: () => { cambia((b) => ({ uscite: [...(b.uscite || []), { se: '', verso: '' }] })); ridisegna(); },
    uvia: (v) => { cambia((b) => ({ uscite: b.uscite.filter((x, i) => i !== +v) })); ridisegna(); },
    playlist: () => { Modal.close('scena'); App.navigateTo('musica'); },
    duplica: () => { _scrivi(); const b = JSON.parse(JSON.stringify(scena())), n = { ...b, id: uid('sc'), titolo: titolo(b) + ' (copia)', fatta: false, principale: false, copione: (b.copione || []).map((x) => ({ ...x, id: uid('b') })) }, l = [...scene()]; l.splice(l.findIndex((x) => x.id === b.id) + 1, 0, n); salva(l); _aperta = n.id; disegna(); $('sp-corpo').scrollTop = 0; render(); Toast.show('Scena duplicata', 'success'); },
    elimina: () => openConfirmModal('Eliminare "' + titolo(scena()) + '"?', 'Viene eliminato anche il copione. Non si può annullare.', () => { const id = _aperta; salva(scene().filter((b) => b.id !== id).map((b) => (b.uscite || []).some((u) => u.verso === id) ? { ...b, uscite: b.uscite.filter((u) => u.verso !== id) } : b)); Modal.close('scena'); render(); }, 'Elimina'),
  };
  const _mira = (id) => setTimeout(() => { const e = $('sp-corpo').querySelector('[data-b="' + id + '"]'); if (!e) return; e.scrollIntoView({ block: 'center' }); const f = [...e.querySelectorAll('.et-area, input, textarea')].find((x) => x.getClientRects().length); f?.focus(); }, 80);
  // I selettori che aggiungono qualcosa
  const SCELTA = {
    dove: (v) => { _dove = v; _riordina = false; render(); },
    png: (v) => v && AZ.piuPng(v), img: (v) => { if (v) { cambia((b) => ({ mostra: [...(b.mostra || []), v] })); ridisegna(); } },
    sposta: (v) => { const da = dove(); if (v === da) return; const b = { ...scena(), uscite: [] }; salva(scene(da).filter((x) => x.id !== b.id).map((x) => (x.uscite || []).some((u) => u.verso === b.id) ? { ...x, uscite: x.uscite.filter((u) => u.verso !== b.id) } : x), da); salva([...scene(v), b], v); _dove = v; ridisegna(); Toast.show('Scena spostata', 'success'); },
  };
  const _campo = (t) => {
    const v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.sps) {
      const k = t.dataset.sps;
      if (k === 'principale' && v) salva(scene().map((b) => ({ ...b, principale: b.id === _aperta }))); else cambia({ [k]: v });
      if (k === 'titolo') $('sp-h').textContent = titolo(scena());
      return k === 'luogoId' || k === 'tipo';
    }
    if (t.dataset.spb) { const [id, k] = t.dataset.spb.split('|'); cambia((b) => ({ copione: (b.copione || []).map((x) => x.id === id ? { ...x, [k]: v } : x) })); return k === 'pngId'; }
    if (t.dataset.spu) { const [i, k] = t.dataset.spu.split('|');
      if (k === 'verso' && v === '+') { const u = scena().uscite[+i], n = { id: uid('sc'), titolo: (u.se || 'Nuova scena').replace(/^./, (c) => c.toUpperCase()), tipo: 'libero', note: '', principale: false }, l = [...scene()]; l.splice(l.findIndex((b) => b.id === _aperta) + 1 + (scena().uscite || []).filter((x) => x.verso).length, 0, n); salva(l); cambia((b) => ({ uscite: b.uscite.map((x, j) => j === +i ? { ...x, verso: n.id } : x) })); ridisegna(); Toast.show('Creata "' + n.titolo + '": la trovi in scaletta da completare', 'success', 3500); return; }
      cambia((b) => ({ uscite: (b.uscite || []).map((x, j) => j === +i ? { ...x, [k]: v } : x) })); }
    return false;
  };
  // Mentre si scrive si salva poco dopo l'ultima lettera; uscendo dal campo subito
  let _attesa = null, _in = null;
  const _scrivi = () => { clearTimeout(_attesa); if (_in && _in.isConnected) { _campo(_in); } _in = null; };

  const _css = () => {
    const st = document.createElement('style');
    st.textContent = `
      #scene-planner .btn, #modal-scena .modal-body .btn, #modal-scena .modal-footer .btn { min-height:44px; padding:10px 16px; font-size:0.92rem; }
      #scene-planner .form-select, #modal-scena :is(.form-input, .form-select, .form-textarea) { min-height:44px; font-size:1rem; }
      #modal-scena .modal-footer { border-top:0; background:var(--bg-card); } #modal-scena .sp-mod > section > .btn { justify-self:start; }
      .sp-dove { width:100%; margin-bottom:12px; }
      .sp-vuoto { margin:0 0 14px; line-height:1.55; color:var(--text-secondary); max-width:62ch; }
      .sp-lista { list-style:none; margin:0 0 14px; padding:0; display:grid; gap:8px; }
      .sp-riga { display:flex; align-items:center; gap:4px; padding-right:4px; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 6%, transparent); }
      .sp-riga.ora { background:color-mix(in oklch, var(--ac) 18%, transparent); }
      .sp-apri { flex:1; min-width:0; display:flex; align-items:center; gap:12px; min-height:60px; padding:10px 12px; border:0; border-radius:16px; background:none; color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; }
      .sp-riga:hover { background:color-mix(in oklch, var(--text-primary) 11%, transparent); } .sp-riga.ora:hover { background:color-mix(in oklch, var(--ac) 25%, transparent); }
      .sp-num { flex:none; width:36px; height:36px; display:grid; place-items:center; border-radius:50%; background:color-mix(in oklch, var(--text-primary) 10%, transparent); font:400 1.05rem var(--font-titoli); font-variant-numeric:lining-nums; }
      .sp-riga.ora .sp-num { background:var(--ac); color:var(--ac-t); }
      .sp-chi { min-width:0; display:flex; flex-direction:column; gap:2px; } .sp-chi strong { font-size:1.02rem; font-weight:600; line-height:1.3; overflow-wrap:anywhere; } .sp-chi small { font-size:0.88rem; line-height:1.4; color:var(--text-secondary); }
      .sp-riga.fatta strong { color:var(--text-muted); }
      .sp-tondo.btn { flex:none; width:44px; min-width:44px; height:44px; padding:0 !important; display:grid; place-items:center; border-radius:50%; } .sp-tondo:disabled { opacity:.35; }
      .sp-tasti { display:flex; flex-wrap:wrap; gap:8px; }
      .sp-testa { min-width:0; } .sp-testa .modal-title { overflow-wrap:anywhere; } .sp-testa p { margin:4px 0 0; font-size:0.92rem; color:var(--text-secondary); }
      .sp-viste { display:inline-flex; gap:4px; padding:4px; margin-bottom:16px; border-radius:999px; background:var(--bg-card); }
      .sp-viste button { min-height:44px; padding:8px 20px; border:0; border-radius:999px; background:none; color:var(--text-secondary); font:600 0.95rem var(--font-body); cursor:pointer; } .sp-viste button[aria-selected="true"] { background:var(--text-primary); color:var(--bg-primary); }
      .sp-due { display:grid; gap:20px; } @media (min-width:900px) { .sp-due:not(.sola) { grid-template-columns:minmax(0,1.9fr) minmax(0,1fr); align-items:start; } }
      .sp-copione { display:grid; gap:12px; }
      .sp-copione section { padding:16px 18px; border-radius:16px; background:var(--bg-card); line-height:1.6; }
      #modal-scena h3 { margin:0 0 6px; font:600 0.92rem var(--font-body); color:var(--text-secondary); } .sp-copione .et-testo > :last-child { margin-bottom:0; } .sp-copione .et-testo > :first-child { margin-top:0; }
      #modal-scena .sp-mod h3 { font:400 1.35rem var(--font-titoli); color:var(--text-primary); margin:0; }
      .sp-leggi .et-testo { font-size:1.2rem; line-height:1.65; max-width:60ch; }
      .sp-copione .sp-leggi { background:color-mix(in oklch, var(--ac) 13%, var(--bg-card)); }
      .sp-copione .sp-dialogo { display:flex; gap:14px; align-items:flex-start; background:none; padding:4px 2px; } .sp-dialogo > div { flex:1; min-width:0; padding:12px 16px; border-radius:4px 16px 16px 16px; background:var(--bg-card); } .sp-dialogo .et-testo { font-size:1.08rem; }
      .sp-parla { flex:none; padding:0; border:0; border-radius:50%; background:none; cursor:pointer; }
      .sp-faccia { flex:none; width:44px; height:44px; border-radius:50%; object-fit:cover; object-position:center 20%; display:grid; place-items:center; background:color-mix(in oklch, var(--text-primary) 14%, transparent); color:var(--text-primary); font:400 1.1rem var(--font-titoli); }
      .sp-copione .sp-prova { display:flex; gap:16px; } .sp-prova > div:last-child { flex:1; min-width:0; } #modal-scena .sp-prova h3 { font-size:1.05rem; color:var(--text-primary); margin:0; } .sp-prova p { margin:2px 0 6px; color:var(--text-secondary); }
      .sp-cd { flex:none; width:64px; height:64px; display:flex; flex-direction:column; align-items:center; justify-content:center; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 10%, transparent); } .sp-cd small { font-size:0.8rem; color:var(--text-secondary); line-height:1; } .sp-cd b { font:400 1.8rem/1.05 var(--font-titoli); font-variant-numeric:lining-nums; }
      .sp-prova dl { margin:8px 0 0; } .sp-prova dt { font-weight:600; font-size:0.92rem; } .sp-prova dd { margin:0; } .sp-prova .sp-passivi { color:var(--text-primary); font-size:0.95rem; }
      .sp-copione .sp-segreto { display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start; } .sp-segreto > img { width:96px; height:128px; border-radius:12px; object-fit:cover; object-position:center 20%; } .sp-segreto > div { flex:1 1 200px; min-width:0; } #modal-scena .sp-segreto h3 { font-size:1.05rem; color:var(--text-primary); } .sp-segreto .btn { margin-top:12px; }
      .sp-musiche { display:grid; gap:8px; } .sp-musiche small { display:block; font-weight:500; font-size:0.84rem; color:var(--text-secondary); }
      #modal-scena .sp-se h3 { font-size:1.05rem; color:var(--text-primary); }
      .sp-lato { display:grid; gap:18px; } .sp-largo.btn { width:100%; display:flex; align-items:center; justify-content:flex-start; gap:10px; white-space:normal; text-align:left; }
      .sp-chip { display:flex; flex-wrap:wrap; gap:8px; align-items:center; } .sp-chip > button { display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:4px 14px 4px 4px; border:0; border-radius:999px; background:color-mix(in oklch, var(--text-primary) 9%, transparent); color:var(--text-primary); font:600 0.95rem var(--font-body); cursor:pointer; } .sp-chip > button:hover { background:color-mix(in oklch, var(--text-primary) 16%, transparent); }
      .sp-chip .sp-faccia { width:36px; height:36px; font-size:0.95rem; } .sp-chip .form-select { width:auto; flex:0 1 220px; }
      .sp-immagini { display:grid; grid-template-columns:repeat(auto-fill,minmax(110px,1fr)); gap:10px; margin-bottom:10px; } .sp-immagini .st-voce { position:relative; } .sp-immagini i { position:absolute; top:6px; right:6px; width:28px; height:28px; display:grid; place-items:center; border-radius:50%; background:var(--bg-primary); color:var(--text-primary); }
      #modal-scena .modal-footer { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:flex-end; } .sp-salvato { margin-right:auto; font-size:0.92rem; color:var(--text-secondary); }
      .sp-vai.btn { display:inline-flex; align-items:center; gap:12px; text-align:left; white-space:normal; line-height:1.25; } .sp-vai small { display:block; font-weight:500; font-size:0.84rem; }
      .sp-mod { display:grid; gap:28px; } .sp-mod > section { display:grid; gap:14px; }
      .sp-campo { display:block; min-width:0; } .sp-campo > span:first-child { display:block; margin-bottom:6px; font-weight:600; font-size:0.92rem; color:var(--text-secondary); } .sp-campo :is(.form-input, .form-select, .form-textarea) { width:100%; } .sp-campo .sp-chip .form-select { width:auto; }
      .sp-coppia { display:grid; grid-template-columns:minmax(0,1fr) 96px; gap:12px; } .sp-coppia.pari { grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); }
      .sp-blocco { display:grid; gap:12px; padding:14px 16px 16px; border-radius:16px; background:var(--bg-card); } .sp-blocco-testa { display:flex; align-items:center; gap:4px; } .sp-blocco-testa strong { flex:1; font-size:1.02rem; }
      .sp-aggiungi { display:flex; flex-wrap:wrap; gap:8px; align-items:center; } .sp-aggiungi > span { flex-basis:100%; font-weight:600; font-size:0.92rem; color:var(--text-secondary); }
      .sp-idee { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:10px; font-size:0.92rem; color:var(--text-secondary); } .sp-luogo { justify-self:start; }
      .sp-aiuto { margin:0; font-size:0.92rem; line-height:1.5; color:var(--text-secondary); font-weight:400; }
      .sp-altro { flex:1; min-width:0; display:grid; gap:8px; max-height:46dvh; overflow-y:auto; } .sp-altro p { margin:0; font:400 1.25rem var(--font-titoli); } .sp-altro .btn { width:100%; } .sp-altro .btn-ghost { min-height:44px; }
      .sp-uscita { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr) 44px; gap:10px; align-items:end; } @media (max-width:560px) { .sp-uscita { grid-template-columns:minmax(0,1fr) 44px; } .sp-uscita .sp-campo:first-child { grid-column:1 / -1; } }
      .sp-fondo { padding-top:4px; } .sp-rosso.btn { color:var(--danger-text); }
      #quick-view-panel { z-index:1100; }
      #lettore-musica { position:fixed; right:16px; bottom:16px; z-index:1050; width:280px; padding:10px; border-radius:20px; background:var(--bg-secondary); color:var(--text-primary); box-shadow:0 18px 40px -16px rgba(0,0,0,.55); }
      #lettore-musica iframe { display:block; width:100%; aspect-ratio:16/9; border:0; border-radius:12px; background:#000; } .lm-testa { display:flex; align-items:center; gap:6px; margin-bottom:8px; } .lm-testa strong { flex:1; min-width:0; font-size:0.92rem; line-height:1.25; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; } .lm-testa .btn { min-height:44px; padding:8px 12px; font-size:0.88rem; }
      #lettore-musica.ridotto { width:auto; max-width:calc(100vw - 32px); display:flex; align-items:center; gap:10px; padding:8px; } #lettore-musica.ridotto iframe { width:112px; order:-1; } #lettore-musica.ridotto .lm-testa { margin:0; } #lettore-musica.ridotto strong { max-width:130px; }
      #lettore-musica.con-cambio .lm-testa { flex-wrap:wrap; } #lettore-musica.con-cambio strong { flex:1 1 100%; max-width:none; } #lettore-musica.con-cambio .lm-testa .btn { flex:1; } #lettore-musica.ridotto.con-cambio .lm-testa { width:200px; } #lettore-musica.ridotto.con-cambio [data-lm="riduci"] { display:none; }
      @media (max-width:900px) { #lettore-musica { bottom:calc(var(--mobile-nav-height, 56px) + 12px); } }
      #modal-scena .modal { display:flex; flex-direction:column; overflow:hidden !important; padding-bottom:0 !important; } #modal-scena .modal-body { flex:1 1 auto; min-height:0; overflow-y:auto; } #modal-scena :is(.modal-header, .modal-footer) { flex:none; position:static; }
      @media (max-width:560px) { .sp-viste { display:flex; } .sp-viste button { flex:1; } .sp-copione section { padding:14px; } #modal-scena .modal-footer .btn { flex:1 1 100%; justify-content:space-between; } #modal-scena .modal-footer .btn:not(.sp-vai) { justify-content:center; } }
    `;
    document.head.appendChild(st);
  };

  const _eventi = () => {
    const nostro = (t) => t.closest?.('#scene-planner, #modal-scena');
    document.addEventListener('click', (e) => { const t = e.target.closest?.('[data-sp]'); if (!t || !nostro(t) || t.disabled) return; if (t.dataset.sp !== 'vista') _scrivi(); AZ[t.dataset.sp]?.(t.dataset.v); });
    document.addEventListener('change', (e) => { const t = e.target; if (!nostro(t)) return; if (t.dataset.spc) { _scrivi(); SCELTA[t.dataset.spc]?.(t.value); return; } if (!(t.dataset.sps || t.dataset.spb || t.dataset.spu)) return; clearTimeout(_attesa); if (_in === t) _in = null; if (_campo(t)) ridisegna(); else render(); });
    document.addEventListener('input', (e) => { const t = e.target; if (!nostro(t) || !(t.dataset.sps || t.dataset.spb || t.dataset.spu) || t.tagName === 'SELECT' || t.type === 'checkbox') return; _in = t; clearTimeout(_attesa); _attesa = setTimeout(_scrivi, 700); });
    document.addEventListener('campagna-cambiata', () => { clearTimeout(_attesa); _in = null; _dove = null; _aperta = null; _riordina = false; if ($('modal-scena')) Modal.close('scena'); });
  };
  _css(); _eventi();

  // Da altre pagine: prepara le scene di una sessione precisa
  const perSessione = (id) => { _dove = id; App.navigateTo('sessione'); setTimeout(() => { render(); $('scene-planner')?.scrollIntoView({ block: 'start' }); }, 350); };
  const elencoDi = (id) => scene(id).map((b) => ({ id: b.id, titolo: titolo(b), sotto: sotto(b), fatta: !!b.fatta }));
  const apriDi = (sessId, id) => { _dove = sessId; apri(id, 'tavolo'); };
  return { render, crea, apri, perSessione, elencoDi, apriDi };
})();
