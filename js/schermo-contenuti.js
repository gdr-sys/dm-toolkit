/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   SCHERMO-CONTENUTI.JS — Tutto quello che il master ha creato e puo'
   mandare sullo Schermo del tavolo (js/schermo-tavolo.js), oltre alle
   immagini: ogni scheda della Wiki con i campi che sceglie lui, i
   documenti dello Scrittoio ridisegnati com'erano (anche senza Drive,
   dalla ricetta salvata nella Lore) e i listini dei negozi.

   Qui si legge soltanto. Cosa e' in vista sta in camp.schermoTavolo:
     scheda  = { g, id, campi:[chiavi] }
     negozio = id del negozio
     scene   = [..., { tipo:'doc', id }]
   ============================================================ */

const ContenutiTavolo = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const camp = () => (typeof App !== 'undefined' ? App.getActiveCampaign() : null);
  const nomeDi = (x) => String(x?.nome || x?.titolo || x?.name || '').trim() || 'Senza nome';

  // Testo pulito: niente riquadri "Segreto DM", niente codice, i collegamenti restano come nomi
  const pulito = (v) => {
    if (v == null || typeof v === 'object') return '';
    const d = new DOMParser().parseFromString(String(v), 'text/html');
    d.querySelectorAll('.wiki-callout-secret, script, style').forEach((n) => n.remove());
    return Testo.semplice(d.body.innerHTML).replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1').replace(/(^|[\s,(])@(?=\S)/g, '$1').trim().slice(0, 4000);
  };

  // L'immagine di una scheda, ovunque sia: nel suo campo o dentro il testo (i documenti salvati su Drive stanno li').
  // Mai quelle nei riquadri segreti
  const figura = (x) => {
    if (x?.immagine) return x.immagine;
    for (const k of ['contenuto', 'descrizione', 'corpo']) {
      const t = String(x?.[k] || ''); if (!t.includes('<img')) continue;
      const d = new DOMParser().parseFromString(t, 'text/html'); d.querySelectorAll('.wiki-callout-secret').forEach((n) => n.remove());
      const u = d.querySelector('img[src]')?.getAttribute('src'); if (u) return u;
    }
    return '';
  };
  const _stemma = (x) => (camp()?.factions || []).find((f) => f.id === x.id)?.stemma || null; // la Wiki non lo passa
  // Come si vede in elenco: { doc } se va disegnato (documento o stemma), { src } se e' un'immagine, null se non ne ha
  const visiva = (g, x) => {
    const d = g === 'lore' && documento(x.id); if (d) return { doc: d };
    const src = figura(x); if (src) return { src };
    return _stemma(x) ? { doc: { id: 'st_' + x.id, nome: nomeDi(x), voce: 'stemma', op: _stemma(x) } } : null;
  };
  const _mini1 = (g, v) => {
    const f = visiva(g, v.x); if (!f) return '';
    if (f.src) return '<img data-da="' + g + '|' + esc(v.id) + '" alt="" loading="lazy" onerror="this.remove()">';
    const m = miniatura(f.doc); return '<img data-mini="' + esc(f.doc.id) + '" alt=""' + (m ? ' src="' + esc(m) + '"' : '') + '>';
  };

  // ── Schede della Wiki ──
  const SEZIONI = [['png', 'PNG'], ['luoghi', 'Luoghi'], ['fazioni', 'Fazioni'], ['quest', 'Quest'], ['lore', 'Lore'], ['homebrew', 'Oggetti e mostri'], ['pg', 'Personaggi'], ['sessioni', 'Sessioni'], ['trame', 'Trame'], ['incontri', 'Incontri']];
  // Da spuntare a mano: nei nomi dei campi si capisce che di solito i giocatori non devono saperlo
  const RISERVATI = /segret|^stato$|note|gancio|ganci|tattich|vero_|pericol|nemici|loot|svilupp|ostacol|teme|vuole|relazion|previst|prep|obiettivi$|xp|rilevanza|fonti|priorita|condizioni|cassa/i;
  const ETICHETTE = { tipo_base: 'Tipo', rarita: 'Rarità', descrizione: 'Descrizione', sintonia_con: 'Sintonia con', categoria: 'Categoria', corpo: 'Testo', stato: 'Stato', costo: 'Costo', prezzo: 'Prezzo', peso: 'Peso', danno: 'Danno', taglia: 'Taglia', allineamento: 'Allineamento' };
  // Oggetti, mostri e trame non hanno un elenco di campi nella Wiki: si prendono i testi che ci sono
  const _libera = (l) => (l || []).map((x) => ({ x, id: x.id, nome: nomeDi(x), immagine: !!(figura(x) || _stemma(x)), campi: Object.entries(x).filter(([k, v]) => !/^(id|nome|titolo|name|immagine|img.*|categoria|colore|icona|.*At|_.*)$/.test(k) && (typeof v === 'string' || typeof v === 'number')).map(([k]) => ({ key: k, label: ETICHETTE[k] || k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' '), type: 'long' })) }));
  const _dati = (g) => {
    const c = camp(); if (!c) return [];
    if (g === 'homebrew') return _libera(c.homebrew);
    if (g === 'trame') return _libera(c.trame);
    const cfg = WikiSections._getCfg(g); if (!cfg) return [];
    const extra = [...(g === 'lore' || g === 'sessioni' ? [{ key: 'contenuto', label: 'Il testo', type: 'long' }] : [{ key: 'note', label: 'Note', type: 'long' }])];
    return (cfg.getData(c) || []).map((x) => ({ x, id: x.id, nome: nomeDi(x), immagine: !!(figura(x) || _stemma(x)), campi: [...(g === 'lore' ? extra : []), ...cfg.fields.filter((f) => f.type !== 'separator' && f.type !== 'date_inworld'), ...(g === 'lore' ? [] : extra)] }));
  };
  const scheda = (g, id) => _dati(g).find((v) => v.id === id) || null;
  const campi = (v) => v.campi.map((f) => ({ k: f.key, et: f.label, testo: pulito(v.x[f.key]), segreto: f.type === 'secret' || /segret/i.test(f.key) })).filter((f) => f.testo);
  const diPartenza = (v) => campi(v).filter((f) => !f.segreto && !RISERVATI.test(f.k)).map((f) => f.k);

  // Cosa sta scegliendo il master: vale per l'app e per il telecomando
  let _scelta = null;
  const scegli = (g, id) => { const v = g && scheda(g, id), ora = camp()?.schermoTavolo?.scheda; _scelta = v ? { g, id, img: !!v.immagine, campi: ora && ora.g === g && ora.id === id ? [...ora.campi] : diPartenza(v) } : null; };
  const spunta = (k, si) => { if (!_scelta) return; if (k === '_img') _scelta.img = !!si; else _scelta.campi = si ? [...new Set([..._scelta.campi, k])] : _scelta.campi.filter((x) => x !== k); };
  const scelta = () => _scelta;

  // Una riga per riconoscerla: ruolo, tipo, classe
  const _sotto = (v) => { const t = ['ruolo', 'tipo', 'tipo_base', 'classe', 'categoria', 'stato'].map((k) => pulito(v.x[k])).find(Boolean) || campi(v).filter((f) => !f.segreto && !RISERVATI.test(f.k)).map((f) => f.testo)[0]; if (_inVista(v.id)) return '<small><b>Visibile ai giocatori</b></small>'; return t ? '<small>' + esc(t.slice(0, 70)) + '</small>' : ''; };
  const _inVista = (id) => (camp()?.schermoTavolo?.scene || []).some((s) => s.tipo === 'doc' && s.id === id);
  const wikiHTML = () => {
    if (_scelta) {
      const v = scheda(_scelta.g, _scelta.id);
      if (v) {
        const riga = (k, et, su, testo) => '<label class="st-campo"><input type="checkbox" ' + (su ? 'checked' : '') + ' onchange="SchermoTavolo.campoScheda(\'' + esc(k) + '\',this.checked)"><span><strong>' + esc(et) + '</strong>' + (testo ? '<small>' + esc(testo.slice(0, 150)) + (testo.length > 150 ? '…' : '') + '</small>' : '') + '</span></label>';
        const l = campi(v), su = camp().schermoTavolo?.scheda;
        return '<div class="st-scelta"><button type="button" class="btn btn-ghost" onclick="SchermoTavolo.scegliScheda()">Tutte le schede</button><div class="st-scelta-testa">' + _mini1(_scelta.g, v) + '<h3 class="st-gruppo">' + esc(v.nome) + '</h3></div><p>Spunta quello che i giocatori possono leggere.</p>' +
          (v.immagine ? riga('_img', 'Immagine', _scelta.img) : '') + l.map((f) => riga(f.k, f.et + (f.segreto ? ' (segreto)' : ''), _scelta.campi.includes(f.k), f.testo)).join('') +
          (l.length || v.immagine ? '' : '<p>Questa scheda è ancora vuota: si vede solo il nome.</p>') +
          '<div class="st-tasti"><button type="button" class="btn btn-primary" onclick="SchermoTavolo.mostraScheda()">' + (su && su.g === _scelta.g && su.id === _scelta.id ? 'Aggiorna' : 'Mostra') + '</button></div></div>';
      }
      _scelta = null;
    }
    const h = SEZIONI.map(([g, nome]) => { const l = _dati(g); return l.length ? '<details data-gruppo="' + g + '" class="st-testo"><summary>' + nome + ' (' + l.length + ')</summary>' + l.map((v) => '<button type="button" class="st-scheda" data-cerca="' + esc(v.nome.toLowerCase()) + '" ' + (g === 'lore' && documento(v.id) ? 'aria-pressed="' + _inVista(v.id) + '" onclick="SchermoTavolo.mostraDoc(\'' + esc(v.id) + '\')">' : 'onclick="SchermoTavolo.scegliScheda(\'' + g + '\',\'' + esc(v.id) + '\')">') + _mini1(g, v) + '<span>' + esc(v.nome) + _sotto(v) + '</span></button>').join('') + '</details>' : ''; }).join('');
    return h ? '<input type="search" class="form-input st-cercawiki" autocomplete="off" placeholder="Cerca nella Wiki" aria-label="Cerca nella Wiki" oninput="this.closest(\'[data-wiki]\').dispatchEvent(new CustomEvent(\'cerca\',{detail:this.value}))">' + h : '<p class="st-spiega">Le schede che crei nella Wiki compaiono qui, pronte da mostrare.</p>';
  };
  // Lo stesso filtro sta in js/telecomando.js, che non carica questo file
  const filtra = (e) => { const q = e.detail.trim().toLowerCase(); e.currentTarget.querySelectorAll('details[data-gruppo]').forEach((d) => { let n = 0; d.querySelectorAll('[data-cerca]').forEach((b) => { b.hidden = !b.dataset.cerca.includes(q); if (!b.hidden) n++; }); d.hidden = !n; d.open = !!q; }); };

  // ── Documenti dello Scrittoio ──
  // Anche quelli salvati prima che lo Scrittoio tenesse la ricetta: cominciano con la loro immagine
  const documenti = () => (camp()?.wiki?.lore || []).filter((n) => n.scrittoio?.op || /^\s*<p>\s*<img/.test(n.contenuto || '')).map((n) => ({ id: n.id, nome: nomeDi(n), voce: n.scrittoio?.voce, op: n.scrittoio?.op || null, contenuto: n.contenuto }));
  const documento = (id) => documenti().find((d) => d.id === id) || null;
  // Un documento salvato, oppure la bozza che si stava scrivendo (la ricetta sta nella scena)
  const diScena = (x) => x.tipo === 'bozza' ? { id: x.id, nome: x.nome || 'Documento', voce: x.voce, op: x.op } : x.tipo === 'doc' ? documento(x.id) : null;
  const _fatti = {}, _inCorso = {};
  const immagineDoc = (d, pronto) => {
    if (!d) return '';
    if (_salvata(d)) return _salvata(d);
    const id = d.id, k = id + JSON.stringify(d.op);
    if (_fatti[id]?.k === k) return _fatti[id].img;
    if (_inCorso[id] !== k) {
      _inCorso[id] = k;
      Scrittoio.rendi(d.voce, d.op).then((img) => { _fatti[id] = { k, img }; }).catch(() => { _fatti[id] = { k, img: '' }; Toast.show('Non riesco a disegnare "' + d.nome + '"', 'warning', 4000); }).finally(() => { delete _inCorso[id]; pronto?.(); });
    }
    return _fatti[id]?.img || '';
  };
  // Per lo schermo lontano: l'immagine gia' su Drive, se il documento e' stato salvato da collegati
  const linkDoc = (d) => { const m = String(d?.contenuto || '').match(/<img[^>]+src="(https?:[^"]+)"/); return m ? m[1].replace(/&amp;/g, '&') : ''; };

  // L'immagine salvata vince quando ridisegnarlo qui non basta: ritratto o stemma caricato, o nessuna ricetta
  const _salvata = (d) => { const l = linkDoc(d); return l && (!d.op || !Scrittoio.ricetta(d.voce, d.op).intera) ? DriveBackup.toEmbeddableUrl(l) : ''; };

  // Miniature: una alla volta, per non bloccare la pagina con tanti documenti
  const _mini = {}; let _coda = [], _lavora = false;
  const miniatura = (d) => {
    if (_salvata(d) || !d.op) return _salvata(d);
    const k = JSON.stringify(d.op);
    if (_mini[d.id]?.k === k) return _mini[d.id].img;
    if (!_coda.some((x) => x.id === d.id)) _coda.push(d);
    if (!_lavora) { _lavora = true; setTimeout(_prossima, 150); }
    return '';
  };
  const _prossima = async () => {
    const d = _coda[0]; if (!d) { _lavora = false; return; }
    let img = ''; try { img = await Scrittoio.rendi(d.voce, d.op, 320); } catch (e) {}
    _mini[d.id] = { k: JSON.stringify(d.op), img }; _coda.shift();
    if (img) SchermoTavolo.miniaturaPronta(d.id, img);
    setTimeout(_prossima, 30);
  };

  // ── Negozi ──
  const negozi = () => Negozi.tutti().map(({ n, loc }) => ({ id: n.id, nome: nomeDi(n), luogo: loc ? nomeDi(loc) : '', quanti: (n.oggetti || []).length, n }));
  const listino = (id) => {
    const x = negozi().find((v) => v.id === id); if (!x) return null;
    const vivo = Negozi.aperto(id) ? Negozi.vivo?.(id) : null;
    return { titolo: x.nome, sotto: x.luogo, testo: x.n.nota || '', righe: (x.n.oggetti || []).filter((o) => String(o.nome || '').trim()).slice(0, 60).map((o) => {
      const mr = Negozi._finale(Negozi.inRame(o.prezzo), x.n.variazione), q = vivo?.oggetti?.[o.id]?.qt ?? o.qta;
      return { nome: o.nome, prezzo: mr == null ? String(o.prezzo || '') : Negozi.daRame(mr), quanti: String(q ?? ''), nota: o.nota || '' };
    }) };
  };

  const docHTML = (inVista) => {
    const NOMI = Object.fromEntries(Object.entries(Documenti.TIPI).map(([k, v]) => [k, v.nome])), d = documenti(), n = negozi();
    const riga = (nome, sotto, su, fai) => '<div class="st-riga"><div><strong>' + esc(nome) + '</strong><p>' + esc(sotto) + '</p></div><button type="button" class="btn ' + (su ? 'st-attiva' : 'btn-secondary') + '" aria-pressed="' + !!su + '" onclick="SchermoTavolo.' + fai + '">' + (su ? 'Visibile' : 'Mostra') + '</button></div>';
    return '<h3 class="st-gruppo">Documenti dello Scrittoio</h3>' + (d.length ? '<div class="st-griglia st-fogli">' + d.map((x) => { const su = inVista.doc(x.id), m = miniatura(x); return '<button type="button" class="st-voce' + (su ? ' ora' : '') + '" aria-pressed="' + su + '" onclick="SchermoTavolo.mostraDoc(\'' + esc(x.id) + '\')"><img data-mini="' + esc(x.id) + '" alt=""' + (m ? ' src="' + m + '"' : '') + '><span>' + esc(x.nome) + '<small>' + esc(NOMI[x.voce] || 'Documento') + '</small></span></button>'; }).join('') + '</div>' : '<p class="st-spiega">Lettere, taglie, editti e mappe che salvi dallo Scrittoio compaiono qui.</p>') +
      '<h3 class="st-gruppo">Negozi</h3>' + (n.length ? n.map((x) => riga(x.nome, [x.luogo, x.quanti === 1 ? '1 oggetto' : x.quanti + ' oggetti'].filter(Boolean).join(', '), inVista.negozio === x.id, 'mostraNegozio(\'' + esc(x.id) + '\')')).join('') : '<p class="st-spiega">I negozi della campagna compaiono qui con prezzi e quantità.</p>');
  };

  // ── Altri testi gia' scritti ──
  const testi = () => {
    const c = camp(), l = [], r = SessioneZero.pacchetto?.();
    [...(c.previouslyOnArchive || [])].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5).forEach((x) => l.push({ gruppo: 'Riassunti', nome: 'Nelle puntate precedenti: ' + pulito(x.testo).slice(0, 40), titolo: 'Nelle puntate precedenti', testo: pulito(x.testo) }));
    [...(c.sessioni_log || [])].filter((x) => x.recap).sort((a, b) => (b.numero || 0) - (a.numero || 0)).forEach((x) => l.push({ gruppo: 'Riassunti', nome: 'Sessione ' + (x.numero || '') + ': ' + (x.titolo || ''), titolo: x.titolo || 'Sessione ' + (x.numero || ''), testo: pulito(x.recap) }));
    if (r) l.push({ gruppo: 'Regole del tavolo', nome: 'Regole del tavolo', titolo: 'Regole del tavolo', testo: [r.note, (r.aspettative || []).map((a) => a.nome + ': ' + a.valore).join('\n'), r.linee?.length && 'Linee: ' + r.linee.join(', '), r.veli?.length && 'Veli: ' + r.veli.join(', '), (r.strumenti || []).map((s) => s.nome + ': ' + s.testo).join('\n')].filter(Boolean).join('\n\n').slice(0, 4000) });
    return l.filter((x) => x.testo);
  };

  // I fogli di testo da mandare allo schermo, sempre aggiornati
  const foglioScheda = (s) => { const v = s && scheda(s.g, s.id); return v ? { titolo: v.nome, campi: campi(v).filter((f) => s.campi.includes(f.k)).map((f) => ({ et: f.et.split(' / ')[0].replace(/ DM$/, ''), testo: f.testo, solo: f.k === 'contenuto' })) } : null; };

  return { figura, visiva, SEZIONI, scheda, scegli, spunta, scelta, wikiHTML, filtra, documenti, documento, diScena, immagineDoc, linkDoc, listino, docHTML, testi, foglioScheda, pulito };
})();
