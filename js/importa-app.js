/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   IMPORTA-APP.JS — "Importa da un'altra app": porta nella Wiki le note
   scritte in Obsidian, Notion, Google Documenti, Word o semplici file di
   testo. Si sceglie una cartella, dei file o uno .zip; l'app propone per
   ogni nota che cosa e' (PNG, luogo, sessione...) e il master corregge
   prima di confermare. I file originali non vengono mai toccati.

   - i file li legge js/importa-lettori.js, sul dispositivo;
   - i collegamenti fra le note ([[Nome]]) restano collegamenti;
   - la prima immagine di una nota diventa la copertina della scheda,
     rimpicciolita; va su Drive se collegato, altrimenti resta sul
     dispositivo. Mai su Firebase;
   - si salva tutto insieme alla fine, con un solo salvataggio.
   ============================================================ */

const ImportaApp = (() => {
  const L = LettoriNote;
  const esc = L.esc;
  const $ = (id) => document.getElementById(id);

  // etichetta, sezione della Wiki, chiave dei collegamenti, copertina
  const TIPI = {
    png:      ['PNG', 'png', 'png', true],
    luoghi:   ['Luogo', 'luoghi', 'luogo', true],
    fazioni:  ['Fazione', 'fazioni', 'fazione', true],
    pg:       ['Personaggio giocante', 'pg', 'pg', true],
    sessioni: ['Sessione', 'sessioni', 'sessione', false],
    quest:    ['Quest', 'quest', 'quest', false],
    incontri: ['Incontro', 'incontri', 'incontro', false],
    oggetto:  ['Oggetto magico', 'magic_items', 'homebrew', true],
    mostro:   ['Mostro', 'monsters', 'homebrew', true],
    lore:     ['Nota di lore', 'lore', 'wiki', true],
  };

  // Oggetti magici e mostri non stanno nella Wiki ma fra le voci homebrew del Compendio
  const _homebrew = (cat) => ({
    fields: [],
    getData: (camp) => (camp?.homebrew || []).filter((h) => h.categoria === cat),
    newItem: () => ({ id: 'hb_', nome: '', categoria: cat }),
    saveItem: (camp, item) => App.saveActiveCampaign({ homebrew: [...(camp.homebrew || []), item] }),
  });
  const _cfg = (sez) => sez === 'magic_items' || sez === 'monsters' ? _homebrew(sez) : WikiSections._getCfg(sez);

  let _voci = [];       // le note trovate
  let _imm = new Map(); // percorso -> funzione che da' il file
  let _immNome = new Map(); // solo nome del file -> percorso
  let _problemi = [];
  let _dest = 'nuova', _nomeNuova = '', _occupato = false, _annullati = [];

  // Confronto fra nomi: maiuscole, accenti composti e apostrofi curvi non contano
  const _n = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
  const _nudo = (s) => _n(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const _senzaId = (s) => s.replace(/\s+[0-9a-f]{32}(?=\.\w+$|$)/i, '');
  const _base = (p) => p.split('/').pop();
  const _togliEst = (s) => s.replace(/\.(md|markdown|txt|html?|docx)$/i, '');

  // ── Che cos'e' questa nota? ──
  // Si guarda prima il tipo scritto nella nota, poi la cartella piu' vicina, i tag e il nome.
  const PAROLE = [
    ['pg', /^(pg|pcs?|party|player characters?|personaggi giocanti|giocatori|players?|eroi)$/],
    ['png', /^(png|npcs?|personagg\w*|characters?|non player characters?|personnages?|personajes?|people|persone|villains?|antagonist\w*|cattivi)$/],
    ['luoghi', /^(luog\w*|locations?|places?|geografi\w*|geography|citta|cities|city|villagg\w*|region\w*|regn[oi]|mappe|maps?|dungeons?|settlements?|lieux|lugares|taverne)$/],
    ['fazioni', /^(fazion\w*|factions?|gild[ae]|guilds?|organizzazion\w*|organi[sz]ations?|ordini)$/],
    ['sessioni', /^(session\w*|recaps?|riassunt\w*|diario|journal|session (notes?|logs?))$/],
    ['quest', /^(quests?|mission\w*|incarich\w*|side quests?)$/],
    ['incontri', /^(incontr\w*|encounters?|scontr\w*|combattiment\w*|battaglie)$/],
    ['oggetto', /^(oggett\w*|items?|magic items?|artefatt\w*|artifacts?|equipaggiament\w*|tesor\w*|loot|objects?)$/],
    ['mostro', /^(mostr\w*|monsters?|bestiari\w*|creatur\w*|bestiary|stat ?blocks?|nemici)$/],
    ['lore', /^(lore|stori\w*|history|tram[ae]|capitol\w*|chapters?|plot|world ?building|religion\w*|dei|pantheon|leggend\w*|magia|index|indice|note|notes|timeline)$/],
  ];
  const _daParole = (testo) => {
    const t = _nudo(testo).replace(/^\d+\s*[-–—.)_]*\s*/, '').replace(/[_-]+/g, ' ').trim();
    if (!t) return null;
    const intero = PAROLE.find(([, re]) => re.test(t));
    if (intero) return intero[0];
    const parole = t.split(/[^\p{L}\p{N}]+/u);
    const una = PAROLE.find(([, re]) => parole.some((p) => re.test(p)));
    return una ? una[0] : null;
  };
  const _numeroSessione = (nome) => {
    const m = _nudo(nome).match(/(?:session\w*|recap|puntata|seduta)\s*(?:n\.?|#|-|_)?\s*(\d{1,3})\b/) || _nudo(nome).match(/^(\d{1,3})\s*[ªa°.]?\s*(?:session\w*|puntata|seduta)\b/);
    return m ? +m[1] : null;
  };

  const _classifica = (v) => {
    const eSess = _numeroSessione(v.nome) !== null;
    if (eSess) return 'sessioni';
    const p = v.prop, chiave = (re) => Object.keys(p).find((k) => re.test(_nudo(k)));
    const kt = chiave(/^(tipo|type|categoria|category|kind)$/);
    const daTipo = kt && _daParole([].concat(p[kt]).join(' '));
    if (daTipo) return daTipo;
    const daTag = v.tag.map((t) => _daParole(t.replace(/\//g, ' '))).find((t) => t && t !== 'sessioni');
    const cartelle = v.cartella.split('/').filter(Boolean).reverse();
    let c = null;
    for (const x of cartelle) { c = _daParole(x); if (c) break; }
    // Nella cartella delle sessioni ci sono spesso anche appunti che non sono sessioni
    if (c === 'sessioni') return chiave(/^(data|date|sessione|session)$/) ? 'sessioni' : (daTag || _daParole(v.nome) || 'lore');
    if (c && !(c === 'lore' && daTag)) return c;
    if (daTag) return daTag;
    const campi = v.campi || {};
    if (campi.giocatore) return 'pg';
    if (campi.allineamento && campi.razza) return 'png';
    return _daParole(v.nome) || 'lore';
  };

  // ── Righe "Nome: valore" della nota (e proprieta' in cima) ──
  const CAMPI = {
    razza: /^(razza|specie|race|species|stirpe)$/, ruolo: /^(ruolo|professione|classe\s*\/\s*professione|occupazione|mestiere|role|job|occupation)$/,
    classe: /^(classe|class|classe\s*\/\s*livello)$/, livello: /^(livello|level|lv)$/, allineamento: /^(allineamento|alignment)$/,
    stato: /^(stato|status)$/, sede: /^(luogo|sede|residenza|dimora|location|home|dove si trova|base)$/, fazione: /^(fazione|gruppo|faction|affiliazione|organizzazione)$/,
    giocatore: /^(giocatore|giocatrice|player|nome (del )?giocatore|nome giocatrice)$/, hp_max: /^(pf|hp|punti ferita|hit points|pf massimi)$/, ca: /^(ca|ac|classe armatura|armor class)$/,
    background: /^background$/, velocita: /^(velocita|speed)$/, iniziativa: /^(iniziativa|initiative|bonus iniziativa)$/, perc_pass: /^(percezione passiva|passive perception)$/,
    tipo: /^(tipo|tipo di luogo|type)$/, clima: /^(clima|climate)$/, regione: /^(regione|region|zona)$/, simbolo: /^(simbolo|motto|symbol)$/, leader: /^(leader|capo|guida)$/,
    ricompensa: /^(ricompensa|premio|reward)$/, committente: /^(committente|mandante|quest giver)$/, difficolta: /^(difficolta|difficulty)$/, data: /^(data|date|giocata il)$/,
  };
  const _leggiCampi = (corpo, prop) => {
    const out = {};
    const metti = (k, val) => {
      k = _nudo(k); val = String(val || '').trim();
      if (!val || val.length > 140) return;
      for (const c in CAMPI) if (!out[c] && CAMPI[c].test(k)) { out[c] = val.replace(/^\[\[|\]\]$/g, ''); return; }
    };
    Object.keys(prop).forEach((k) => metti(k, [].concat(prop[k]).join(', ')));
    corpo.querySelectorAll('p, li, td').forEach((n) => {
      const c = n.cloneNode(true);
      c.querySelectorAll('ul,ol,table').forEach((x) => x.remove());
      c.querySelectorAll('br').forEach((x) => x.replaceWith('\n'));
      c.textContent.split('\n').forEach((r) => { const m = r.match(/^\s*([^:]{2,32}?)\s*:\s+(\S.*)$/); if (m) metti(m[1], m[2]); });
    });
    return out;
  };

  // ── Titoli che hanno gia' un posto nelle schede ──
  const SEGRETO = /^(segret|secret|cosa nasconde|note (del |per il |private )?(dm|master|gm)|(dm|gm|master) (notes?|only))/;
  const SEZIONI = {
    png: { segreto: SEGRETO, apparenza: /^(aspetto|apparenza|descrizione fisica|appearance|looks?\b)/, personalita: /^(personalita|carattere|tratti|personality|traits)/, vuole: /^(obiettiv|motivazion|cosa vuole|desideri|goals?\b|motivations?|wants?\b)/, teme: /^(paur|teme\b|debolezz|fears?\b|weakness|difetti|flaws)/, gancio: /^(ganci|hooks?\b|spunti)/ },
    luoghi: { segreto: SEGRETO, atmosfera: /^(descrizion|atmosfera|aspetto|description|panoramica|overview)/, storia: /^(storia|history|leggend|origin)/, pericoli: /^(pericol|trappol|minacc|dangers?|hazards?|mostri)/ },
    fazioni: { vero_obiettivo: /^(vero obiettivo|obiettiv\w+ segret)/, segreto: SEGRETO, obiettivo: /^(obiettiv|scop[oi]|goals?\b)/, risorse: /^(risorse|influenza|resources)/ },
    pg: { note_dm: SEGRETO, motivazione: /^(motivazion|obiettiv|goals?\b|motivations?)/ },
    quest: { segreto: SEGRETO, obiettivo: /^(obiettiv|goals?\b|objective)/, ostacoli: /^(ostacol|complicazion|complications?|obstacles?)/, sviluppi: /^(svilupp|developments?)/ },
    sessioni: { segreto: SEGRETO, recap: /^(recap|riassunto|summary)/, successo: /^(cosa e successo|com'e andata|come e andata|svolgimento)/, decisioni: /^(decision[ie] )/, ganci: /^(ganci prossim|prossima sessione|cliffhanger|next session)/ },
    incontri: { note_dm: SEGRETO, nemici: /^(nemici|mostri|enem(y|ies)|creature)/, loot: /^(loot|bottino|tesor|ricompens|treasure)/, tattiche: /^(tattic|strategi|tactics)/ },
  };
  const _liv = (n) => /^H[1-4]$/.test(n.tagName || '') ? +n.tagName[1] : 0;

  const _corpo = (html) => new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body;
  const _pulisciVuoti = (b) => {
    // Titoli rimasti senza testo, linee doppie e paragrafi vuoti dopo gli spostamenti
    b.querySelectorAll('p').forEach((p) => { if (!p.textContent.trim() && !p.querySelector('img')) p.remove(); });
    [...b.children].forEach((n) => { if (n.tagName === 'HR' && (!n.nextElementSibling || !n.previousElementSibling || n.previousElementSibling.tagName === 'HR')) n.remove(); });
  };

  // ── Lettura dei file ──

  const _salta = (p) => p.split('/').some((x) => /^(\.|__MACOSX$)/.test(x)) || /\.excalidraw\.md$/i.test(p);

  // file: [{path, blob}] — apre gli zip (anche quelli dentro gli zip, come fa Notion)
  const _espandi = async (file, prof = 0) => {
    const out = [];
    for (const f of file) {
      if (_salta(f.path)) continue;
      if (/\.zip$/i.test(f.path) && prof < 3) {
        try {
          const dentro = await L.zip(await f.blob());
          const radice = prof ? '' : _togliEst(_base(f.path)).replace(/\.zip$/i, '');
          const comune = dentro.length && dentro.every((x) => x.path.includes('/') && x.path.split('/')[0] === dentro[0].path.split('/')[0]);
          out.push(...await _espandi(dentro.map((x) => ({ ...x, path: (radice && !comune ? radice + '/' : '') + x.path })), prof + 1));
        } catch (e) { _problemi.push(_base(f.path) + ': ' + e.message); }
      } else out.push(f);
    }
    return out;
  };

  const _nuovaVoce = (d, nome, cartella, percorso) => {
    const v = { id: 'v' + Math.random().toString(36).slice(2, 10), nome, nomi: [nome], cartella, percorso, html: d.html, prop: d.prop, tag: d.tag, alias: d.alias, scelta: true };
    _completa(v);
    v.tipo = _classifica(v);
    // Modelli vuoti e note senza testo: si vedono, ma non sono scelti
    if (!v.parole && !v.immagini) { v.vuota = true; v.scelta = false; }
    else if (/\b(template|modello)\b/i.test(nome)) { v.modello = true; v.scelta = false; }
    return v;
  };
  const _completa = (v) => {
    const b = _corpo(v.html);
    v.testo = _corpo(v.html.replace(/<(\/?(p|li|ul|ol|h\d|td|th|div)|br)>/g, ' <$1>')).textContent.replace(/\s+/g, ' ').trim();
    v.parole = v.testo ? v.testo.split(' ').length : 0;
    v.immagini = b.querySelectorAll('img').length;
    v.campi = _leggiCampi(b, v.prop);
    v.parti = _parti(b).length;
  };

  const _leggi = async (file) => {
    _problemi = []; _annullati = [];
    const tutti = await _espandi(file);
    _voci = []; _imm = new Map(); _immNome = new Map();
    const note = [];
    tutti.forEach((f) => {
      f.path = f.path.normalize('NFC');
      if (L.IMG.test(f.path)) { _imm.set(f.path, f.blob); const k = _n(_base(f.path)); if (!_immNome.has(k)) _immNome.set(k, f.path); }
      else if (/\.(md|markdown|txt|html?|docx)$/i.test(f.path)) note.push(f);
    });
    // Un export di Notion si riconosce dal codice di 32 caratteri in fondo ai nomi
    const notion = note.some((f) => /\s[0-9a-f]{32}\.(md|html)$/i.test(f.path));
    for (let i = 0; i < note.length; i++) {
      const f = note[i], est = f.path.split('.').pop().toLowerCase();
      if (i % 10 === 0) { _attesa('Leggo le note… ' + (i + 1) + ' di ' + note.length); await new Promise((r) => setTimeout(r)); }
      try {
        const blob = await f.blob();
        const d = est === 'docx' ? await L.docx(blob) : est === 'txt' ? L.testo(await blob.text()) : /^html?$/.test(est) ? L.html(await blob.text()) : L.markdown(await blob.text(), { notion });
        // Le immagini dentro un .docx hanno tutte gli stessi nomi: il percorso le distingue
        Object.keys(d.imm).forEach((k) => { _imm.set(f.path + '!' + k, d.imm[k]); });
        if (Object.keys(d.imm).length) { const b = _corpo(d.html); b.querySelectorAll('img').forEach((n) => n.setAttribute('data-f', f.path + '!' + n.getAttribute('data-f'))); d.html = b.innerHTML; }
        const nome = _togliEst(_senzaId(_base(f.path)).replace(/_/g, ' ')).trim() || 'Senza nome';
        const cartella = f.path.split('/').slice(0, -1).map((x) => _senzaId(x)).join('/');
        _voci.push(_nuovaVoce(d, nome, cartella, f.path));
      } catch (e) { _problemi.push(_base(f.path) + ': ' + (e?.message || 'non leggibile')); }
    }
    // La cartella che contiene tutto da' il nome alla campagna nuova e non serve ripeterla
    const primi = new Set(_voci.map((v) => v.cartella.split('/')[0]));
    if (primi.size === 1 && [...primi][0]) {
      _nomeNuova = [...primi][0];
      while (_voci.length && _voci.every((v) => v.cartella && v.cartella.split('/')[0] === _voci[0].cartella.split('/')[0])) {
        const via = _voci[0].cartella.split('/')[0].length + 1;
        _voci.forEach((v) => { v.cartella = v.cartella.slice(via); });
      }
      if (_nomeNuova === _nomeNuova.toUpperCase()) _nomeNuova = _nomeNuova[0] + _nomeNuova.slice(1).toLowerCase();
    } else _nomeNuova = _voci.length === 1 ? _voci[0].nome : '';
    if (/^(takeout|export\b.*|drive-download.*)$/i.test(_nomeNuova)) _nomeNuova = '';
    _voci.sort((a, b) => a.cartella.localeCompare(b.cartella, 'it', { numeric: true }) || a.nome.localeCompare(b.nome, 'it', { numeric: true }));
  };

  // ── Una nota lunga con dentro tante cose: si divide ai titoli ──
  const _parti = (b) => {
    const nodi = [...b.childNodes];
    const conta = [0, 0, 0, 0, 0];
    nodi.forEach((n) => { conta[_liv(n)]++; });
    const l = [1, 2, 3, 4].find((x) => conta[x] > 1);
    if (!l) return [];
    const parti = [];
    let ora = null;
    nodi.forEach((n) => { if (_liv(n) === l) { ora = { nome: n.textContent.trim(), nodi: [] }; parti.push(ora); } else if (ora) ora.nodi.push(n); });
    return parti;
  };
  const dividi = (id) => {
    const i = _voci.findIndex((v) => v.id === id), v = _voci[i];
    if (!v) return;
    const b = _corpo(v.html);
    const pulito = (s) => s.replace(/^\s*\d+\s*[.)]\s*/, '').trim() || 'Senza nome';
    const figlie = _parti(b).map((p) => {
      const d = document.createElement('div');
      p.nodi.forEach((n) => d.append(n));
      const f = _nuovaVoce({ html: d.innerHTML, prop: {}, tag: [...v.tag], alias: [] }, pulito(p.nome).slice(0, 90), v.cartella, v.percorso);
      const corto = f.nome.split(/\s+[–—-]\s+/)[0].trim(); // "Thaumasia – La Città degli Alchimisti" si collega anche come "Thaumasia"
      if (corto && corto !== f.nome) f.alias.push(corto);
      if (v.tipo !== 'sessioni' && f.tipo !== 'sessioni') f.tipo = v.tipo;
      f.da = v.nome;
      return f;
    });
    // Quello che c'era prima del primo titolo resta nella nota di partenza
    const resto = _corpo(b.innerHTML);
    [...resto.children].filter((n) => _liv(n)).forEach((n) => n.remove());
    const intro = { ...v, html: resto.innerHTML };
    _completa(intro);
    _annullati.push({ madre: v, figlie: figlie.map((f) => f.id), intro: intro.id });
    _voci.splice(i, 1, ...(intro.parole || intro.immagini ? [intro] : []), ...figlie);
    _disegna();
  };
  const annullaDivisione = () => {
    const a = _annullati.pop();
    if (!a) return;
    const i = _voci.findIndex((v) => v.id === a.intro || a.figlie.includes(v.id));
    _voci = _voci.filter((v) => v.id !== a.intro && !a.figlie.includes(v.id));
    _voci.splice(Math.max(0, i), 0, a.madre);
    _disegna();
  };

  // ── Salvataggio ──

  const _rimpicciolisci = (b) => ImmagineHB.rimpicciolisci(b);
  const _trovaImm = (f, v) => {
    if (_imm.has(f)) return f;
    const cart = v.percorso.split('/').slice(0, -1);
    const pezzi = [...cart];
    f.replace(/^\.\//, '').split('/').forEach((x) => { if (x === '..') pezzi.pop(); else if (x !== '.') pezzi.push(x); });
    const p = pezzi.join('/').normalize('NFC');
    return _imm.has(p) ? p : _immNome.get(_n(_base(f))) || null;
  };

  const _scegliOpzione = (cfg, key, val) => {
    const f = cfg.fields.find((x) => x.key === key);
    if (!f?.options) return '';
    const v = _nudo(val);
    return f.options.find((o) => o && _nudo(o) === v) || f.options.find((o) => o && o.length > 3 && (v.startsWith(_nudo(o).slice(0, -1)) || v.split(/[\s,(/]+/).some((p) => p.length > 3 && p.slice(0, -1) === _nudo(o).slice(0, -1)))) || '';
  };

  const importa = async () => {
    if (_occupato) return;
    const scelte = _voci.filter((v) => v.scelta && !v.presente);
    if (!scelte.length) { Toast.show('Scegli almeno una nota', 'warning'); return; }
    const nuova = _dest === 'nuova';
    if (nuova) _nomeNuova = ($('ia-nome')?.value || '').trim();
    if (nuova && !_nomeNuova) { Toast.show('Dai un nome alla campagna', 'warning'); $('ia-nome')?.focus(); return; }
    if (!nuova && !App.getActiveCampaign()) return;
    _occupato = true;
    let creata = null;
    try {
      const drive = typeof DriveBackup !== 'undefined' && DriveBackup.isConnected();
      const conto = { immagini: 0, mancanti: 0, dentro: 0, una: 0, link: 0 };

      // Prima gli id di tutte le schede, cosi' i collegamenti puntano anche a quelle non ancora scritte
      const camp0 = nuova ? { wiki: {} } : App.getActiveCampaign();
      const indice = new Map();
      const segna = (k, dove) => { k = _n(k); if (k && !indice.has(k)) indice.set(k, dove); };
      const usati = new Set((camp0.sessioni_log || []).map((s) => s.numero || 0));
      const opere = scelte.map((v) => {
        const [, sez, chiave, copertina] = TIPI[v.tipo];
        const cfg = _cfg(sez);
        const item = cfg.newItem();
        item.id = item.id.replace(/[^_]*$/, '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        if (item._origId) item._origId = item.id;
        item.nome = v.nome.trim() || 'Senza nome';
        const o = { v, sez, chiave, copertina, cfg, item, corpo: _corpo(v.html) };
        if (sez === 'sessioni') _titoloSessione(o, usati);
        const dove = { link: chiave === 'wiki' ? item.nome : chiave + ':' + item.nome, tipo: chiave, id: chiave === 'wiki' ? '' : item.id };
        [v.nome, ...v.nomi, ...v.alias].forEach((x) => segna(x, dove));
        segna(_togliEst(_senzaId(v.percorso)), v.da ? null : dove);
        return o;
      });
      indice.forEach((d, k) => { if (!d) indice.delete(k); });
      Object.values(TIPI).forEach(([, sez, chiave]) => (_cfg(sez).getData(camp0) || []).forEach((x) => segna(x.nome, { link: chiave === 'wiki' ? x.nome : chiave + ':' + x.nome, tipo: chiave, id: chiave === 'wiki' ? '' : x.id })));

      const pronte = new Map();
      const immagine = async (percorso, nome) => {
        if (!pronte.has(percorso)) {
          let d = '';
          try {
            d = await _rimpicciolisci(await _imm.get(percorso)());
            if (drive) d = await DriveBackup.uploadImage(d, nome);
          } catch (e) { conto.mancanti++; }
          pronte.set(percorso, d);
        }
        return pronte.get(percorso);
      };

      for (let i = 0; i < opere.length; i++) {
        const o = opere[i], { v, item, cfg, corpo } = o;
        _attesa((o.v.immagini ? 'Preparo testi e immagini… ' : 'Preparo i testi… ') + (i + 1) + ' di ' + opere.length, i / opere.length);
        await new Promise((r) => setTimeout(r));

        // Il titolo in cima ripete il nome della scheda
        const primo = [...corpo.children].find((n) => n.tagName !== 'IMG' && !(n.tagName === 'P' && !n.textContent.trim()));
        if (primo && _liv(primo) && [_nudo(v.nome), _nudo(item.titolo || '')].some((x) => x && _nudo(primo.textContent).endsWith(x))) primo.remove();

        // Collegamenti
        corpo.querySelectorAll('span[data-l]').forEach((n) => {
          const m = n.getAttribute('data-l').replace(/[#^].*$/, '').replace(/^(\.\.?\/)+/, '');
          const cart = v.percorso.split('/').slice(0, -1).join('/');
          const d = m && [_togliEst(_senzaId(_base(m))), _base(m), _togliEst(_senzaId((cart ? cart + '/' : '') + m))].map((x) => indice.get(_n(x))).find(Boolean);
          if (!d || d.id === item.id) { n.replaceWith(...n.childNodes); return; }
          const s = document.createElement('span');
          s.className = 'nc-wikilink';
          s.setAttribute('data-link', d.link); s.setAttribute('data-tipo', d.tipo);
          if (d.id) s.setAttribute('data-id', d.id);
          s.textContent = n.textContent.replace(/\.(md|html)$/i, '') || d.link.replace(/^[a-z]+:/, '');
          n.replaceWith(s); conto.link++;
        });

        // Immagini: la prima e' la copertina, le altre restano nel testo solo se stanno su Drive
        // (dentro una nota un'immagine salvata sul dispositivo finirebbe anche nel cloud)
        for (const n of [...corpo.querySelectorAll('img')]) {
          const f = n.getAttribute('data-f') || '', alt = n.getAttribute('alt') || '';
          let src = '';
          if (/^https?:/i.test(f)) src = f;
          else {
            let p = null;
            if (f.startsWith('data:image')) { p = 'dati:' + f.length + f.slice(-60); if (!_imm.has(p)) _imm.set(p, async () => (await fetch(f)).blob()); }
            else p = _trovaImm(f, v);
            if (!p) { conto.mancanti++; n.remove(); continue; }
            if (o.chiave === 'homebrew' && item.immagine) { conto.una++; n.remove(); continue; }
            if (!drive && (!o.copertina || item.immagine)) { conto.dentro++; n.remove(); continue; }
            src = await immagine(p, item.nome);
          }
          if (!src) { n.remove(); continue; }
          if (o.copertina && !item.immagine) { item.immagine = src; conto.immagini++; n.remove(); continue; }
          if (src.startsWith('data:')) { conto.dentro++; n.remove(); continue; }
          const e = document.createElement('img');
          e.setAttribute('src', src); if (alt) e.setAttribute('alt', alt);
          n.replaceWith(e); conto.immagini++;
        }

        if (o.chiave === 'homebrew') { _schedaHomebrew(o); continue; }

        // Le parti che hanno gia' un campo nella scheda
        const mappa = SEZIONI[o.sez === 'lore' ? '' : o.sez] || {};
        for (const h of [...corpo.children]) {
          const l = _liv(h);
          if (!l || !h.isConnected) continue;
          const campo = Object.keys(mappa).find((k) => !item[k] && mappa[k].test(_nudo(h.textContent)));
          if (!campo) continue;
          const pezzi = [];
          for (let n = h.nextSibling; n && !(_liv(n) && _liv(n) <= l); n = n.nextSibling) pezzi.push(n);
          const d = document.createElement('div');
          pezzi.forEach((n) => d.append(n));
          _pulisciVuoti(d);
          if (d.textContent.trim()) { item[campo] = Testo.html(d.innerHTML); h.remove(); }
          else pezzi.forEach((n) => h.after(n));
        }

        _campiBrevi(o);

        // Proprieta' che non hanno un campo: in fondo al testo, cosi' non si perde niente
        const noti = Object.values(CAMPI);
        const extra = Object.keys(v.prop).filter((k) => !noti.some((re) => re.test(_nudo(k))) && String(v.prop[k]).trim());
        if (extra.length) corpo.insertAdjacentHTML('beforeend', '<p>' + extra.map((k) => '<strong>' + esc(k) + ':</strong> ' + esc([].concat(v.prop[k]).join(', ').replace(/\[\[|\]\]/g, ''))).join('<br>') + '</p>');

        _pulisciVuoti(corpo);
        const testo = Testo.html(corpo.innerHTML);
        if (o.sez === 'sessioni') item.obiettivi = testo;
        else item.note = item.contenuto = testo;
        item.tags = [...new Set([...(item.tags || []), ...v.tag.map((t) => t.toLowerCase().replace(/[\s/]+/g, '_'))])];
        if (o.sez === 'lore' && /\b(stori\w*|history|tram[ae]|capitol\w*)\b/.test(_nudo(v.cartella))) item.categoria = 'Storia';
      }

      // Un solo salvataggio: le schede scrivono in "raccolta" invece che una alla volta
      _attesa('Salvo…', 1);
      await new Promise((r) => setTimeout(r));
      if (nuova) creata = Storage.createCampaign(_nomeNuova, 'campagna');
      const camp = nuova ? creata : App.getActiveCampaign();
      const raccolta = {}, vero = App.saveActiveCampaign;
      App.saveActiveCampaign = (p) => { Object.assign(raccolta, p); Object.assign(camp, p); return camp; };
      try { opere.forEach((o) => o.cfg.saveItem(camp, o.item)); } finally { App.saveActiveCampaign = vero; }
      if (nuova) { if (!Storage.updateCampaign(camp.id, raccolta)) throw new Error('spazio sul dispositivo esaurito'); App.openCampaign(camp.id); }
      else App.saveActiveCampaign(raccolta);
      try { WikiSections.renderCounters(); if (WikiSections._currentType) WikiSections.renderList(WikiSections._currentType); } catch (e) {}
      _fine(opere, conto, drive);
    } catch (e) {
      console.warn('[ImportaApp]', e);
      if (creata) Storage.deleteCampaign(creata.id); // appena creata qui sopra e rimasta a meta'
      _disegna();
      Toast.show('Importazione non riuscita: ' + (e?.message || 'errore sconosciuto') + '. Non è stato aggiunto niente.', 'error', 6000);
    } finally { _occupato = false; }
  };

  // ── Oggetti magici e mostri: testo semplice, come nella finestra Homebrew ──
  const _semplice = (nodi) => { const d = document.createElement('div'); nodi.forEach((n) => d.append(n.cloneNode(true))); return Testo.semplice(d.innerHTML).trim(); };
  const RARITA = [['molto raro', /molto rar|very rare/], ['non comune', /non comun|uncommon/], ['leggendario', /leggendari|legendary/], ['raro', /\brar[oae]\b/], ['comune', /\bcomun[ei]\b|\bcommon\b/]];
  const BASI = [['Anello', /\banell|\bring\b/], ['Pozione', /\bpozion|\bpotion/], ['Pergamena', /\bpergamen|\bscroll/], ['Bacchetta', /\bbacchett|\bwand\b/], ['Bastone', /\bbaston|\bstaff\b/], ['Verga', /\bverga\b|\brod\b/], ['Scudo', /\bscudo|\bshield/], ['Armatura', /\barmatur|\bcorazz|\barmou?r\b/], ['Arma', /\barma\b|\bspad|\blama\b|\bpugnal|\bascia|\barco\b|\bmartell|\blancia|\bmazza|\bsciabol|\bsword|\bdagger|\bblade|\baxe\b|\bbow\b|\bhammer|\bspear|\bmace\b/]];
  const TAGLIE = [['Minuscola', /^(minuscol\w*|tiny)$/], ['Piccola', /^(piccol\w*|small)$/], ['Media', /^(medi[oa]|medium)$/], ['Grande', /^(grande|large)$/], ['Enorme', /^(enorme|huge)$/], ['Mastodontica', /^(mastodontic\w*|gargantuan)$/]];
  const RIGHE = {
    ca: /^(?:classe armatura|armor class|ca|ac)\b[\s:]+(.+)$/i, pf: /^(?:punti ferita|hit points|pf|hp)\b[\s:]+(.+)$/i, velocita: /^(?:velocità|velocita'?|speed)[\s:]+(.+)$/i,
    ts: /^(?:tiri salvezza|saving throws)\b[\s:]+(.+)$/i, sensi: /^(?:sensi|senses)\b[\s:]+(.+)$/i, lingue: /^(?:lingue|linguaggi|languages)\b[\s:]+(.+)$/i,
    gs: /^(?:grado (?:di )?sfida|gs|challenge(?: rating)?|cr)\b[\s:]+(.+)$/i, immunitaDanni: /^(?:immunità (?:ai |al )?dann[oi]|damage immunities)[\s:]+(.+)$/i, immunitaCond: /^(?:immunità (?:alle )?condizioni|condition immunities)[\s:]+(.+)$/i,
  };
  const _schedaHomebrew = ({ v, item, corpo }) => {
    // Prima i nomi dei collegamenti: qui il testo e' semplice
    const extra = Object.keys(v.prop).filter((k) => String(v.prop[k]).trim()).map((k) => k + ': ' + [].concat(v.prop[k]).join(', ').replace(/\[\[|\]\]/g, ''));
    const testa = _nudo(Object.values(v.prop).flat().join(' ') + ' ' + v.testo.slice(0, 400));
    if (v.tipo === 'oggetto') {
      const cr = Object.keys(v.prop).find((k) => /^(rarita|rarity)$/.test(_nudo(k)));
      const riga = (v.testo.match(/(?:rarità|rarity)\s*:?\s*([^.;,\n]{3,24})/i) || [])[1];
      const dove = _nudo(cr ? String(v.prop[cr]) : riga || (v.testo.match(/^[^.]{0,160}/) || [''])[0]);
      item.rarita = (RARITA.find(([, re]) => re.test(dove)) || ['variabile'])[0];
      item.tipo_base = (BASI.find(([, re]) => re.test(_nudo(v.nome))) || BASI.find(([, re]) => re.test(_nudo(v.campi.tipo || ''))) || ['Oggetto meraviglioso'])[0];
      item.sintonia = /richiede (la )?sintonia|requires attunement|sintonia: (si|richiesta)/.test(testa);
      item.sintonia_con = '';
      item.descrizione = [_semplice([...corpo.childNodes]), ...extra].filter(Boolean).join('\n');
      return;
    }
    // Mostro: numeri dalle righe, tratti e azioni dai titoli, il resto nella descrizione
    const righe = _semplice([...corpo.childNodes]).split('\n').map((x) => x.replace(/^[^\p{L}]+/u, '').trim());
    extra.forEach((x) => righe.push(x));
    righe.forEach((x) => { for (const k in RIGHE) if (!item[k]) { const m = x.match(RIGHE[k]); if (m && m[1].trim().length < 160) item[k] = m[1].trim(); } });
    if (/^[—–-]+$/.test(item.lingue || '')) item.lingue = '';
    for (const x of righe) {
      const m = x.match(/^(\p{L}+)\s+([^,]{3,60}),\s*(.{4,120})$/u), t = m && TAGLIE.find(([, re]) => re.test(_nudo(m[1])));
      if (t) { item.dimensione = t[0]; item.tipo = m[2].trim(); item.allineamento = (m[3].match(/^\p{L}+(?: (?:buon[oa]|neutrale|malvagi[oa]|good|neutral|evil|allineat[oa]))?/iu) || [''])[0]; break; }
    }
    if (!item.tipo && v.campi.tipo) item.tipo = v.campi.tipo.replace(/\s*\(.*$/, '');
    if (!item.allineamento && v.campi.allineamento) item.allineamento = v.campi.allineamento.replace(/\s*\(.*$/, '');
    let stat = null;
    corpo.querySelectorAll('table').forEach((t) => {
      const r = [...t.querySelectorAll('tr')];
      if (!stat && r[1] && /^(for|str)/.test(_nudo(r[0].textContent.trim())) && r[1].children.length >= 6) { stat = [...r[1].children].slice(0, 6).map((c) => parseInt(c.textContent, 10)); t.setAttribute('data-via', ''); }
    });
    if (!stat) {
      const t = righe.join(' ');
      const s = ['for(?:za)?|str(?:ength)?', 'des(?:trezza)?|dex(?:terity)?', 'cos(?:tituzione)?|con(?:stitution)?', 'int(?:elligenza|elligence)?', 'sag(?:gezza)?|wis(?:dom)?', 'car(?:isma)?|cha(?:risma)?'].map((n) => { const m = t.match(new RegExp('(?:^|[^\\p{L}])(?:' + n + ')\\s*:?\\s*(\\d{1,2})(?!\\d|d)', 'iu')); return m ? +m[1] : NaN; });
      if (s.filter(Number.isFinite).length >= 4) stat = s;
    }
    if (stat && stat.some(Number.isFinite)) { stat = stat.map((n) => Number.isFinite(n) ? n : 10); item.stat1 = stat.slice(0, 3).join(' / '); item.stat2 = stat.slice(3).join(' / '); }
    corpo.querySelectorAll('[data-via]').forEach((n) => n.remove());
    // Una riga per voce, "Nome. Testo": e' cosi' che lo scontro ne fa azioni da toccare
    const parti = { tratti: /^(tratti|tratti speciali|capacita|abilita speciali|traits?|special traits)$/, azioni: /^(azioni|attacchi|actions?)$/, legact: /^(azioni leggendarie|azioni bonus|reazioni|azioni di tana|legendary actions|bonus actions|reactions)$/ };
    for (const h of [...corpo.children]) {
      const l = _liv(h);
      if (!l || !h.isConnected && !corpo.contains(h)) continue;
      const nome = _nudo(h.textContent).replace(/[^\p{L}\s].*$/u, '').trim();
      const campo = Object.keys(parti).find((k) => parti[k].test(nome));
      if (!campo) continue;
      const pezzi = [];
      for (let n = h.nextSibling; n && !(_liv(n) && _liv(n) <= l); n = n.nextSibling) pezzi.push(n);
      const voci = [];
      pezzi.forEach((n) => {
        if (_liv(n)) { voci.push({ nome: n.textContent.trim().replace(/[.:]$/, ''), testo: [] }); return; }
        const t = _semplice([n]);
        if (!t) return;
        const u = voci[voci.length - 1];
        if (u && u.nome) u.testo.push(t.replace(/\s*\n\s*/g, ' ')); else t.split('\n').forEach((x) => voci.push({ nome: '', testo: [x.replace(/^[-•]\s*/, '').trim()] }));
      });
      const testo = voci.map((x) => (x.nome ? x.nome + '. ' : '') + x.testo.join(' ')).filter((x) => x.trim()).join('\n');
      if (!testo) continue;
      item[campo] = [item[campo], testo].filter(Boolean).join('\n');
      pezzi.forEach((n) => n.remove()); h.remove();
    }
    if (item.ca) item.classe_armatura = parseInt((item.ca.match(/\d+/) || [])[0], 10) || 10;
    if (item.pf) item.punti_ferita = { media: parseInt((item.pf.match(/\d+/) || [])[0], 10) || 10 };
    // Le righe gia' finite nei campi non si ripetono
    const usate = new Set(Object.keys(RIGHE).filter((k) => item[k]).map((k) => item[k]));
    item.descrizione = _semplice([...corpo.childNodes]).split('\n').filter((x) => ![...usate].some((u) => x.trim().endsWith(u) && Object.values(RIGHE).some((re) => re.test(x.replace(/^[^\p{L}]+/u, '').trim())))).concat(extra).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };

  const _titoloSessione = (o, usati) => {
    const { v, item, corpo } = o;
    let num = _numeroSessione(v.nome);
    if (!num || usati.has(num)) { num = num || 1; while (usati.has(num)) num++; }
    usati.add(num);
    let titolo = v.nome.replace(/(sessione|session|recap|puntata|seduta)\s*(n\.?|#|-|_)?\s*\d{1,3}|^\d{1,3}\s*[ªa°.]?\s*(sessione|session|puntata|seduta)/i, '').replace(/^[\s\-–—:._]+|[\s\-–—:._]+$/g, '');
    if (!titolo) { const h = [...corpo.children].find((n) => n.tagName !== 'P' || n.textContent.trim()); if (h && _liv(h)) titolo = h.textContent.trim().slice(0, 90); }
    item.numero = String(num); item.titolo = titolo;
    item.nome = 'Sessione ' + num + (titolo ? ' — ' + titolo : '');
    item.data = /^\d{4}-\d{2}-\d{2}/.test(v.campi.data || '') ? v.campi.data.slice(0, 10) : '';
  };

  const LUOGHI = [['Villaggio', /villaggi|village|borgo/], ['Città', /citta\b|city|town/], ['Foresta', /bosc|forest|selva|wood/], ['Taverna', /tavern|locand|\binn\b/], ['Castello', /castell|fortezza|rocca|castle|\bkeep\b/], ['Tempio', /tempio|santuario|chiesa|temple/], ['Torre', /torre|tower/], ['Porto', /\bport[oi]?\b|harbor/], ['Dungeon', /dungeon|cripta|rovin|cavern|grott|catacomb|ruins|crypt/], ['Regione', /region|geograf|valle|terre\b|regno/]];
  const _tipoLuogo = (nome) => (LUOGHI.find(([, re]) => re.test(_nudo(nome))) || ['Altro'])[0];

  const _campiBrevi = ({ v, sez, cfg, item }) => {
    const c = v.campi;
    const chiavi = new Set(cfg.fields.map((f) => f.key));
    if (sez === 'png' && !c.ruolo && c.classe) c.ruolo = c.classe;
    if (sez === 'luoghi') item.tipo = _tipoLuogo(v.nome);
    if (sez === 'sessioni') { if (item.recap || item.successo) item.stato = 'Giocata'; return; }
    Object.keys(c).forEach((k) => {
      if (!chiavi.has(k) || k === 'data') return;
      const f = cfg.fields.find((x) => x.key === k);
      if (f.type === 'select') { const o = _scegliOpzione(cfg, k, c[k]); if (o) item[k] = o; }
      else if (f.type === 'mention') { if (!item[k] && c[k].length < 60) item[k] = '@' + c[k].replace(/^@/, ''); }
      else if (f.type === 'short' && !item[k]) item[k] = c[k];
    });
  };

  // ── Google Drive: si scelgono i documenti nella finestra di Google ──
  const daDrive = async () => {
    try {
      if (!DriveBackup.isConnected()) {
        Toast.show('Collega Google Drive nella finestra che si apre, poi tocca di nuovo "Scegli da Google Drive"', 'info', 6000);
        DriveBackup.connect(); return;
      }
      const file = await DriveBackup.scegliDocumenti();
      if (file && file.length) await _apriFile(file);
    } catch (e) { _scegli(); Toast.show('Google Drive non ha risposto: ' + (e?.message || 'errore'), 'error', 5000); }
  };

  // ── Finestra ──

  const _assicura = () => {
    if ($('modal-importa-app')) return;
    const st = document.createElement('style');
    st.textContent = `
      #modal-importa-app .modal { max-width: 860px; }
      .ia-testo { font-size: .95rem; line-height: 1.55; color: var(--text-secondary); margin: 0 0 16px; }
      .ia-scelte { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
      .ia-scelta { display: flex; flex-direction: column; gap: 4px; text-align: left; min-height: 84px; padding: 14px 16px; border-radius: 16px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-primary); font: inherit; cursor: pointer; }
      .ia-scelta:hover { border-color: var(--border-strong); background: var(--bg-card-hover, var(--bg-tertiary)); }
      .ia-scelta strong { font-size: 1rem; } .ia-scelta span { font-size: .85rem; line-height: 1.4; color: var(--text-muted); }
      .ia-guida { margin-top: 18px; border-top: 1px solid var(--border); }
      .ia-guida details { border-bottom: 1px solid var(--border); }
      .ia-guida summary { cursor: pointer; padding: 12px 2px; font-weight: 600; font-size: .95rem; }
      .ia-guida p { margin: 0 0 14px; font-size: .9rem; line-height: 1.55; color: var(--text-secondary); max-width: 68ch; }
      .ia-dest { display: grid; gap: 8px; padding: 14px 16px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border); margin-bottom: 16px; font-size: .95rem; }
      .ia-dest label { display: flex; align-items: center; gap: 10px; min-height: 32px; cursor: pointer; }
      .ia-dest .form-input { max-width: 340px; }
      .ia-cart { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 20px 0 4px; padding-bottom: 8px; border-bottom: 1px solid var(--border); }
      .ia-cart h4 { margin: 0; flex: 1 1 200px; min-width: 0; font-size: 1rem; overflow-wrap: anywhere; }
      .ia-cart h4 span { font-weight: 400; color: var(--text-muted); font-size: .85rem; }
      .ia-voce { display: grid; grid-template-columns: 28px minmax(0, 1fr) 200px; gap: 2px 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent); }
      .ia-voce input[type=checkbox], .ia-dest input[type=radio] { width: 20px; height: 20px; margin: 0; accent-color: var(--accent-primary); flex-shrink: 0; }
      .ia-voce .form-input { border-color: transparent; background: transparent; padding: 6px 8px; font-weight: 600; font-size: .95rem; width: 100%; }
      .ia-voce .form-input:hover, .ia-voce .form-input:focus { background: var(--bg-card); border-color: var(--border); }
      .ia-voce .form-select, .ia-cart .form-select { font-size: .88rem; padding-top: 6px; padding-bottom: 6px; width: 200px; }
      .ia-sotto { grid-column: 2 / -1; padding-left: 9px; font-size: .82rem; line-height: 1.45; color: var(--text-muted); overflow-wrap: anywhere; }
      .ia-sotto button { background: none; border: 0; padding: 4px 0; margin-left: 8px; font: inherit; font-weight: 600; color: var(--accent-text); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
      .ia-voce.spenta .form-input, .ia-voce.spenta .ia-sotto { opacity: .62; }
      .ia-barra { height: 8px; border-radius: 99px; background: var(--bg-tertiary); overflow: hidden; margin-top: 14px; }
      .ia-barra i { display: block; height: 100%; background: var(--accent-primary); transition: width .2s; }
      .ia-avviso { font-size: .9rem; line-height: 1.55; padding: 12px 14px; border-radius: 12px; background: var(--bg-tertiary); color: var(--text-primary); margin: 12px 0; }
      .ia-fatte { list-style: none; margin: 0 0 14px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
      .ia-fatte li { padding: 6px 12px; border-radius: 99px; background: var(--bg-tertiary); font-size: .9rem; }
      #modal-importa-app .modal-footer { position: sticky; bottom: 0; background: var(--bg-secondary); z-index: 1; align-items: center; }
      #modal-importa-app .modal { padding-bottom: 0 !important; }
      #modal-importa-app .modal-header .btn { flex: 0 0 auto; width: 40px; min-width: 40px; height: 40px; }
      @media (max-width: 620px) {
        .ia-voce .form-select, .ia-cart .form-select { font-size: 1rem; }
        #modal-importa-app .modal-footer { padding-bottom: max(12px, env(safe-area-inset-bottom)); }
        .ia-voce { grid-template-columns: 28px minmax(0, 1fr); }
        .ia-voce .form-select { grid-column: 2; width: 100%; }
        .ia-voce .form-input { font-size: 1rem; }
        .ia-cart .form-select { width: 100%; }
        #modal-importa-app .modal-footer > span { flex-basis: 100%; }
      }`;
    document.head.appendChild(st);
    const o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-importa-app'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-labelledby="ia-titolo"><div class="modal-header"><h3 class="modal-title" id="ia-titolo">Importa da un\'altra app</h3>' +
      '<button type="button" class="btn btn-ghost btn-icon-sm" onclick="ImportaApp.chiudi()" aria-label="Chiudi"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
      '<div class="modal-body" id="ia-corpo"></div><div class="modal-footer" id="ia-piede"></div>' +
      '<input type="file" id="ia-cartella" webkitdirectory multiple hidden><input type="file" id="ia-file" multiple hidden accept=".md,.markdown,.txt,.html,.htm,.docx,.zip,.png,.jpg,.jpeg,.webp,.gif"></div>';
    document.body.appendChild(o);
    ['ia-cartella', 'ia-file'].forEach((id) => $(id).addEventListener('change', (e) => {
      const f = [...e.target.files].map((x) => ({ path: x.webkitRelativePath || x.name, blob: async () => x }));
      e.target.value = '';
      if (f.length) _apriFile(f);
    }));
    // Righe: un solo ascoltatore per tutte
    $('ia-corpo').addEventListener('change', (e) => {
      const r = e.target.closest('[data-v]'), g = e.target.closest('[data-cart]');
      if (r) {
        const v = _voci.find((x) => x.id === r.dataset.v);
        if (!v) return;
        if (e.target.type === 'checkbox') { v.scelta = e.target.checked; r.classList.toggle('spenta', !v.scelta); }
        else if (e.target.tagName === 'SELECT') { v.tipo = e.target.value; _presenti(); _disegna(); return; }
        else { v.nome = e.target.value.trim() || v.nome; e.target.value = v.nome; _presenti(); _disegna(); return; }
      } else if (g && e.target.tagName === 'SELECT') {
        if (!e.target.value) return;
        _voci.filter((v) => v.cartella === g.dataset.cart).forEach((v) => { v.tipo = e.target.value; });
        _presenti(); _disegna(); return;
      } else if (e.target.name === 'ia-dest') {
        _nomeNuova = $('ia-nome').value; _dest = e.target.value; _presenti(); _disegna(); return;
      }
      _conto();
    });
    $('ia-corpo').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-az]');
      if (!b) return;
      if (b.dataset.az === 'dividi') dividi(b.closest('[data-v]').dataset.v);
      if (b.dataset.az === 'annulla') annullaDivisione();
      if (b.dataset.az === 'tutte') {
        const g = _voci.filter((v) => v.cartella === b.closest('[data-cart]').dataset.cart && !v.presente && !v.vuota), su = !g.every((v) => v.scelta);
        g.forEach((v) => { v.scelta = su; }); _disegna();
      }
    });
  };

  const _scegli = () => {
    // Sull'iPad non sempre si puo' scegliere una cartella: li' si comprime e si sceglie lo .zip
    const cart = 'webkitdirectory' in document.createElement('input') && !/iPhone|iPad|Android/i.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('ia-corpo').innerHTML =
      '<p class="ia-testo">Porta qui le note che hai già scritto altrove. Prima di aggiungerle vedi l’elenco e decidi cosa è ognuna: PNG, luogo, sessione, oggetto. I tuoi file non vengono modificati.</p>' +
      '<div class="ia-scelte">' +
        (cart ? '<button type="button" class="ia-scelta" onclick="document.getElementById(\'ia-cartella\').click()"><strong>Scegli una cartella</strong><span>Per esempio il tuo archivio di Obsidian, o solo la cartella della campagna.</span></button>' : '') +
        '<button type="button" class="ia-scelta" onclick="document.getElementById(\'ia-file\').click()"><strong>Scegli file o uno .zip</strong><span>Word (.docx), Markdown (.md), pagine .html, testo .txt.</span></button>' +
        '<button type="button" class="ia-scelta" onclick="ImportaApp.daDrive()"><strong>Scegli da Google Drive</strong><span>I tuoi Google Documenti, senza scaricarli prima.</span></button>' +
      '</div>' +
      '<div class="ia-guida">' +
        '<details><summary>Da Obsidian</summary><p>Non serve esportare niente: le note sono già file in una cartella del computer. ' + (cart ? 'Tocca “Scegli una cartella” e indica quella della campagna.' : 'Su iPad e telefono apri l’app File, tieni premuta la cartella della campagna, scegli “Comprimi” e poi carica qui lo .zip.') + ' Se le immagini stanno in un’altra cartella, scegli l’archivio intero e togli le note che non ti servono.</p></details>' +
        '<details><summary>Da Notion</summary><p>Apri la pagina principale della campagna, tocca i tre puntini in alto a destra, poi Esporta. Scegli il formato “Markdown e CSV”, includi le sottopagine e carica qui lo .zip.</p></details>' +
        '<details><summary>Da Google Documenti</summary><p>Con “Scegli da Google Drive” selezioni i documenti direttamente. In alternativa scarica la cartella da Drive: arriva uno .zip con i documenti in Word, che puoi caricare così com’è. Se la campagna è in un solo documento lungo, qui sotto potrai dividerlo ai titoli.</p></details>' +
        '<details><summary>Da un’altra app</summary><p>Va bene tutto quello che esporta in Markdown, Word, HTML o testo: per esempio Kanka, Word, Bear, Joplin. Per Excel e Fogli Google c’è “Importa da foglio” nella Wiki.</p></details>' +
      '</div>';
    $('ia-piede').innerHTML = '<button type="button" class="btn btn-ghost" onclick="ImportaApp.chiudi()">Annulla</button>';
  };

  const _attesa = (t, quota) => {
    $('ia-corpo').innerHTML = '<div role="status" style="padding:28px 0;"><strong>' + esc(t) + '</strong><div class="ia-barra"><i style="width:' + Math.round((quota ?? 0.05) * 100) + '%"></i></div></div>';
    $('ia-piede').innerHTML = '';
  };

  const _apriFile = async (file) => {
    if (_occupato) return;
    _occupato = true;
    try { _attesa('Apro i file…'); await _leggi(file); } finally { _occupato = false; }
    if (!_voci.length) {
      _scegli();
      $('ia-corpo').insertAdjacentHTML('afterbegin', '<div class="ia-avviso">Qui dentro non ho trovato note da leggere. Vanno bene .docx, .md, .html, .txt oppure uno .zip che li contiene.' + (_problemi.length ? '<br>' + _problemi.slice(0, 5).map(esc).join('<br>') : '') + '</div>');
      return;
    }
    _presenti(); _disegna();
  };

  // Nella campagna aperta, le schede con lo stesso nome non si toccano
  const _presenti = () => {
    const camp = _dest === 'nuova' ? null : App.getActiveCampaign();
    const nomi = {};
    _voci.forEach((v) => {
      const sez = TIPI[v.tipo][1];
      if (camp && !nomi[sez]) nomi[sez] = new Set((_cfg(sez).getData(camp) || []).map((x) => _n(x.nome)));
      v.presente = !!camp && sez !== 'sessioni' && nomi[sez].has(_n(v.nome));
    });
  };

  const _opzioni = (sel) => Object.keys(TIPI).map((k) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + TIPI[k][0] + '</option>').join('');

  const _disegna = () => {
    const corpo = $('ia-corpo'), alto = corpo.closest('.modal'), scorri = alto.scrollTop;
    const camp = App.getActiveCampaign();
    const cartelle = [...new Set(_voci.map((v) => v.cartella))];
    const drive = typeof DriveBackup !== 'undefined' && DriveBackup.isConnected();
    corpo.innerHTML =
      '<div class="ia-dest" role="radiogroup" aria-label="Dove aggiungerle">' +
        '<label><input type="radio" name="ia-dest" value="nuova"' + (_dest === 'nuova' ? ' checked' : '') + '> In una campagna nuova</label>' +
        '<input type="text" class="form-input" id="ia-nome" aria-label="Nome della campagna nuova" placeholder="Nome della campagna" value="' + esc(_nomeNuova) + '"' + (_dest === 'nuova' ? '' : ' style="display:none"') + '>' +
        (camp ? '<label><input type="radio" name="ia-dest" value="aperta"' + (_dest === 'aperta' ? ' checked' : '') + '> <span>Dentro <strong>' + esc(camp.name) + '</strong></span></label>' : '') +
      '</div>' +
      '<p class="ia-testo" style="margin-bottom:0;">Controlla che ogni nota sia al posto giusto. Puoi cambiare nome e tipo, o togliere quelle che non vuoi.</p>' +
      (!drive && _voci.some((v) => v.immagini) ? '<div class="ia-avviso">Google Drive non è collegato: ogni scheda terrà la sua prima immagine, salvata solo su questo dispositivo. Le altre immagini dentro i testi non vengono copiate. Se le vuoi tutte, collega Drive prima di importare.</div>' : '') +
      (_problemi.length ? '<div class="ia-avviso">Questi file non si aprono:<br>' + _problemi.slice(0, 8).map(esc).join('<br>') + (_problemi.length > 8 ? '<br>e altri ' + (_problemi.length - 8) : '') + '</div>' : '') +
      (_annullati.length ? '<div class="ia-avviso">“' + esc(_annullati[_annullati.length - 1].madre.nome) + '” divisa in ' + _annullati[_annullati.length - 1].figlie.length + ' schede. <button type="button" class="btn btn-secondary btn-sm" data-az="annulla">Annulla la divisione</button></div>' : '') +
      cartelle.map((c) => {
        const g = _voci.filter((v) => v.cartella === c);
        return '<section data-cart="' + esc(c) + '"><div class="ia-cart"><h4>' + esc(c ? c.replace(/\//g, ' › ') : 'Note sciolte') + ' <span>' + g.length + (g.length === 1 ? ' nota' : ' note') + '</span></h4>' +
          (g.length > 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-az="tutte">Tutte o nessuna</button><select class="form-select" aria-label="Tipo per tutta la cartella"><option value="">Tutte come…</option>' + _opzioni() + '</select>' : '') + '</div>' +
          g.map((v) => {
            const info = [v.presente ? 'c’è già nella campagna, non viene toccata' : v.vuota ? 'nota vuota' : v.parole + (v.parole === 1 ? ' parola' : ' parole'), v.immagini && v.immagini + (v.immagini === 1 ? ' immagine' : ' immagini'), v.modello && 'sembra un modello vuoto', v.da && 'da “' + v.da + '”'].filter(Boolean).join(' · ');
            return '<div class="ia-voce' + (v.scelta && !v.presente ? '' : ' spenta') + '" data-v="' + v.id + '"><input type="checkbox" aria-label="Importa ' + esc(v.nome) + '"' + (v.scelta && !v.presente ? ' checked' : '') + (v.presente ? ' disabled' : '') + '>' +
              '<input type="text" class="form-input" aria-label="Nome" value="' + esc(v.nome) + '"><select class="form-select" aria-label="Che cosa è ' + esc(v.nome) + '">' + _opzioni(v.tipo) + '</select>' +
              '<div class="ia-sotto">' + esc(info) + (v.parti > 1 ? '<button type="button" data-az="dividi">Dividi in ' + v.parti + ' schede</button>' : '') + (v.testo ? '<br>' + esc(v.testo.slice(0, 110)) + (v.testo.length > 110 ? '…' : '') : '') + '</div></div>';
          }).join('') + '</section>';
      }).join('');
    $('ia-piede').innerHTML = '<span id="ia-conto" style="font-size:.9rem;color:var(--text-secondary);margin-right:auto;"></span><button type="button" class="btn btn-ghost" onclick="ImportaApp.indietro()">Indietro</button><button type="button" class="btn btn-primary" id="ia-vai" onclick="ImportaApp.importa()">Importa</button>';
    _conto();
    alto.scrollTop = scorri;
  };
  const _conto = () => {
    const n = _voci.filter((v) => v.scelta && !v.presente).length;
    if ($('ia-conto')) $('ia-conto').textContent = n + ' di ' + _voci.length + ' scelte';
    if ($('ia-vai')) $('ia-vai').disabled = !n;
  };

  const _fine = (opere, c, drive) => {
    const per = {};
    opere.forEach((o) => { per[o.v.tipo] = (per[o.v.tipo] || 0) + 1; });
    const PL = { png: 'PNG', luoghi: 'luoghi', fazioni: 'fazioni', pg: 'personaggi giocanti', sessioni: 'sessioni', quest: 'quest', incontri: 'incontri', oggetto: 'oggetti magici', mostro: 'mostri', lore: 'note di lore' };
    const righe = [
      c.immagini && (c.immagini === 1 ? 'Una immagine copiata' : c.immagini + ' immagini copiate') + (drive ? ' sul tuo Google Drive.' : ' su questo dispositivo.'),
      c.link && (c.link === 1 ? 'Un collegamento tra le note è rimasto cliccabile.' : c.link + ' collegamenti tra le note sono rimasti cliccabili.'),
      c.dentro && (c.dentro === 1 ? 'Una immagine dentro i testi non è stata copiata' : c.dentro + ' immagini dentro i testi non sono state copiate') + ': serve Google Drive collegato.',
      c.mancanti && (c.mancanti === 1 ? 'Una immagine citata nelle note non era' : c.mancanti + ' immagini citate nelle note non erano') + ' tra i file scelti, o non si apriva.',
      per.sessioni && 'Il testo delle sessioni è nelle note di preparazione.',
      (per.oggetto || per.mostro) && (per.oggetto && per.mostro ? 'Oggetti magici e mostri sono' : per.oggetto ? 'Gli oggetti magici sono' : 'I mostri sono') + ' nel Compendio, nella scheda Homebrew.' + (per.mostro ? ' I mostri si possono aggiungere allo scontro da lì.' : ''),
      c.una && 'Oggetti e mostri tengono una sola immagine: ' + (c.una === 1 ? 'una in più non è stata copiata.' : c.una + ' in più non sono state copiate.'),
    ].filter(Boolean);
    $('ia-corpo').innerHTML = '<p class="ia-testo"><strong style="color:var(--text-primary);font-size:1.1rem;">' + (opere.length === 1 ? 'Una scheda aggiunta' : opere.length + ' schede aggiunte') + ' alla campagna.</strong></p>' +
      '<ul class="ia-fatte">' + Object.keys(TIPI).filter((k) => per[k]).map((k) => '<li>' + per[k] + ' ' + (per[k] === 1 && k !== 'png' ? TIPI[k][0].toLowerCase() : PL[k]) + '</li>').join('') + '</ul>' +
      righe.map((r) => '<p class="ia-testo" style="margin-bottom:8px;">' + r + '</p>').join('');
    $('ia-piede').innerHTML = '<button type="button" class="btn btn-primary" onclick="ImportaApp.chiudi();App.navigateTo(\'wiki\')">Apri la Wiki</button>';
    if (per.oggetto || per.mostro) $('ia-piede').insertAdjacentHTML('afterbegin', '<button type="button" class="btn btn-secondary" onclick="ImportaApp.chiudi();App.navigateTo(\'compendio\');setTimeout(() => Compendio.switchTab(\'homebrew\'), 200)">Apri ' + (per.oggetto && per.mostro ? 'oggetti e mostri' : per.oggetto ? 'gli oggetti' : 'i mostri') + '</button>');
    _voci = []; _imm = new Map(); _immNome = new Map(); _annullati = [];
  };

  const apri = (dove) => {
    if (_occupato) return;
    _assicura();
    _dest = dove === 'nuova' || !App.getActiveCampaign() ? 'nuova' : 'aperta';
    _voci = []; _scegli();
    Modal.open('importa-app');
  };
  const chiudi = () => { if (_occupato) { Toast.show('Sto finendo di importare, un momento', 'info'); return; } Modal.close('importa-app'); };
  const indietro = () => { _voci = []; _scegli(); };

  // ── Dove si trova: menu della Wiki e strumenti della Wiki (nella Home e' in "Importa e backup") ──
  const ICONA = (l) => '<svg aria-hidden="true" width="' + l + '" height="' + l + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/><path d="M12 10v6"/><path d="M9 13l3 3 3-3"/></svg>';
  const _inietta = () => {
    const menu = $('wiki-import-trigger');
    if (menu && !$('importa-app-trigger')) {
      const b = document.createElement('button');
      b.id = 'importa-app-trigger'; b.className = 'nav-item nav-subitem'; b.style.cssText = 'padding:5px 8px;font-size:0.78rem;';
      b.onclick = () => { apri(); try { closeMobileMenu?.(); } catch (e) {} };
      b.innerHTML = '<span style="color:var(--text-muted);">' + ICONA(14) + '</span><span class="nav-label">Importa da un\'altra app</span>';
      menu.insertAdjacentElement('afterend', b);
    }
    const card = document.querySelector('[onclick="WikiImport.open()"]');
    if (card && !$('importa-app-card')) {
      const c = document.createElement('div');
      c.id = 'importa-app-card'; c.className = 'card'; c.setAttribute('role', 'button'); c.tabIndex = 0;
      c.style.cssText = 'cursor:pointer;padding:12px 16px;display:flex;align-items:center;gap:10px;border-style:dashed;';
      c.onclick = () => apri();
      c.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } };
      c.innerHTML = '<span style="color:var(--text-muted);">' + ICONA(18) + '</span><div><div style="font-weight:600;font-size:0.82rem;">Importa da un\'altra app</div><div style="font-size:0.7rem;color:var(--text-muted);">Note di Obsidian, Notion, Google Documenti, Word</div></div>';
      card.insertAdjacentElement('beforebegin', c);
    }
  };
  document.addEventListener('DOMContentLoaded', () => setTimeout(_inietta, 350));

  return { apri, chiudi, indietro, importa, daDrive, dividi, annullaDivisione, _apriFile, _stato: () => _voci };
})();
