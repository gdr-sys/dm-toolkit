/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   PASSAGGIO.JS — Le voci homebrew vanno e vengono dalle altre app
   Pocket: mostri con Bestiary, oggetti con Inventory, incantesimi
   con Grimoire. Le due schede sono fatte in modo diverso: qui testo
   libero, là campi separati. Tutte le conversioni stanno in questo
   file; le altre app usano solo il loro formato (js/passaggio.js in
   Bestiary e Inventory, "Condividi" in Grimoire).
   I dati viaggiano nel link dopo il # (nessun server li riceve) o in
   un file. Chi riceve vede l'elenco e conferma. Quello che arriva
   può venire da altre persone: niente codice di pagina.
   ============================================================ */

const Passaggio = (() => {
  const APP = {
    bestiary: { nome: 'Pocket Bestiary', host: 'pocket-bestiary', cat: ['monsters'], uno: 'mostro', tanti: 'mostri', dove: 'Impostazioni, Ricevi da Pocket GM Screen' },
    inventory: { nome: 'Pocket Inventory', host: 'pocket-inventory', cat: ['magic_items', 'equipment'], uno: 'oggetto', tanti: 'oggetti', dove: 'Impostazioni, Ricevi da Pocket GM Screen' },
    grimoire: { nome: 'Pocket Grimoire', host: 'pocket-grimoire', cat: ['spells'], uno: 'incantesimo', tanti: 'incantesimi', dove: '' },
  };
  const MAX_CODICE = 400000, MAX_TESTO = 3000000, MAX_VOCI = 300, LINK_LUNGO = 60000;
  const CATEGORIE = { monsters: 'Mostro', magic_items: 'Oggetto magico', equipment: 'Equipaggiamento', spells: 'Incantesimo' };
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const normale = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const $ = (id) => document.getElementById(id);
  const camp = () => App.getActiveCampaign();
  const voci = () => camp()?.homebrew || [];
  const appDi = (h) => Object.keys(APP).find((k) => APP[k].cat.includes(h?.categoria)) || '';
  const quanti = (k, n) => n + ' ' + (n === 1 ? APP[k].uno : APP[k].tanti);
  const nudo = (v) => { try { return Testo.semplice(v).trim(); } catch (e) { return String(v || '').trim(); } };

  // Le anteprime di un ramo si parlano tra loro: ramo.pocketgmscreen.pages.dev → ramo.pocket-….pages.dev
  const indirizzo = (k) => { const m = location.hostname.match(/^([\w-]+)\.pocketgmscreen\.pages\.dev$/); return 'https://' + (m ? m[1] + '.' : '') + APP[k].host + '.pages.dev/'; };

  // ── Il codice nel link: z = compresso, j = testo semplice (uguale nelle altre app) ──
  const inBase64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const daBase64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const codifica = async (dati) => {
    const b = new TextEncoder().encode(JSON.stringify(dati));
    if (typeof CompressionStream === 'undefined') return 'j' + inBase64(b);
    return 'z' + inBase64(new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
  };
  const decodifica = async (codice) => {
    if (codice.length > MAX_CODICE) throw Error('lungo');
    const b = daBase64(codice.slice(1));
    if (codice[0] === 'j') return JSON.parse(new TextDecoder().decode(b));
    if (codice[0] !== 'z') throw Error('codice');
    const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), pezzi = [];
    for (let n = 0; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX_TESTO) { r.cancel(); throw Error('grande'); } pezzi.push(value); }
    return JSON.parse(await new Blob(pezzi).text());
  };

  // ── Pezzi di testo ↔ campi ──
  const numero = (s, d = 0) => { const m = String(s ?? '').match(/\d+/); return m ? Number(m[0]) : d; };
  const lista = (s) => nudo(s).split(/,\s+|,(?!\d)|;\s*/).map((x) => x.trim()).filter(Boolean);
  const gsNumero = (v) => { const m = String(v ?? '').replace(',', '.').match(/(\d+)\s*\/\s*(\d+)|\d+(\.\d+)?/); return !m ? null : m[2] ? Number(m[1]) / Number(m[2]) : Number(m[0]); };
  const gsTesto = (v) => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[v] || String(v ?? '');
  const PE = [10, 200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000];
  const pe = (gs) => ({ 0.125: 25, 0.25: 50, 0.5: 100 })[gs] || PE[gs] || 0;
  const segno = (n) => (n >= 0 ? '+' : '−') + Math.abs(n);
  const mod = (p) => Math.floor((p - 10) / 2);
  const CAR = [['forza', 'FOR'], ['destrezza', 'DES'], ['costituzione', 'COS'], ['intelligenza', 'INT'], ['saggezza', 'SAG'], ['carisma', 'CAR']];
  const ABILITA = { acrobazia: 'Acrobazia', addestrare_animali: 'Addestrare animali', arcano: 'Arcano', atletica: 'Atletica', furtivita: 'Furtività', indagare: 'Indagare', inganno: 'Inganno', intimidire: 'Intimidire', intrattenere: 'Intrattenere', intuizione: 'Intuizione', medicina: 'Medicina', natura: 'Natura', percezione: 'Percezione', persuasione: 'Persuasione', rapidita_di_mano: 'Rapidità di mano', religione: 'Religione', sopravvivenza: 'Sopravvivenza', storia: 'Storia' };
  const TAGLIE = [['Minuscola', 'Minuscolo'], ['Piccola', 'Piccolo'], ['Media', 'Medio'], ['Grande', 'Grande'], ['Enorme', 'Enorme'], ['Mastodontica', 'Mastodontico']];
  const taglia = (v, verso) => (TAGLIE.find((t) => normale(v).startsWith(normale(t[0]).slice(0, 4))) || TAGLIE[2])[verso];
  const MOTI = [['volo', /vol/], ['nuoto', /nuot/], ['scalata', /scal|arramp/], ['scavare', /scav/]], NOMI_MOTI = { volo: 'volare', nuoto: 'nuotare', scalata: 'scalare', scavare: 'scavare' };
  const SENSI = { vista_cieca: 'vista cieca', scurovisione: 'scurovisione', percezione_tellurica: 'percezione tellurica', vista_pura: 'vista pura' };

  // "Morso. +5 per colpire…" una riga per voce ↔ [{ nome, descrizione }]. Una riga senza nome continua la voce prima
  const aVoci = (t) => {
    const out = [];
    nudo(t).split('\n').map((r) => r.trim()).filter(Boolean).forEach((r) => {
      const m = r.match(/^([^.:]{1,60})[.:]\s*(.*)$/);
      if (m && m[2]) out.push({ nome: m[1].trim(), descrizione: m[2].trim() });
      else if (out.length) out[out.length - 1].descrizione += '\n' + r;
      else out.push({ nome: 'Nota', descrizione: r });
    });
    return out;
  };
  const daVoci = (l) => (Array.isArray(l) ? l : []).map((x) => (String(x?.nome || '').replace(/[.:]\s*/g, ' ').trim() || 'Nota') + '. ' + String(x?.descrizione || '').replace(/\*+/g, '').replace(/\s*\n+\s*/g, ' ').trim()).join('\n');

  // ── GM Screen → le altre app ──
  const formato = () => (camp()?.system === '5e2014' ? '2014' : '2024');
  const comuni = (h) => ({ id: /^hb[\w-]{1,60}$/.test(h.id) ? h.id : 'hb' + String(h.id).replace(/[^\w-]/g, '').slice(0, 50), nome: h.nome, formato: h.formato || formato(), ...(h.origine ? { origine: h.origine } : {}), ...(/^https:/.test(h.immagine || '') ? { immagine: h.immagine } : {}) });
  const versoMostro = (h) => {
    const gs = gsNumero(h.gs ?? h.grado_sfida?.valore) ?? 1, punti = ((h.stat1 || '') + '/' + (h.stat2 || '')).split('/'), ts = {}, ab = {}, sensi = {}, vel = {};
    String(h.ts || '').replace(/(for|des|cos|int|sag|car)[a-zà]*\.?\s*([+\-−]?)\s*(\d+)/gi, (_, c, s, n) => { ts[c.toUpperCase()] = (s === '-' || s === '−' ? -1 : 1) * n; });
    lista(h.abilita).forEach((x) => { const m = x.match(/^(.+?)\s*([+\-−]?)\s*(\d+)$/), k = m && Object.keys(ABILITA).find((a) => normale(ABILITA[a]) === normale(m[1])); if (k) ab[k] = (m[2] === '-' || m[2] === '−' ? -1 : 1) * m[3]; });
    lista(h.velocita).forEach((x) => { const k = (MOTI.find((m) => m[1].test(normale(x))) || ['camminata'])[0], v = x.match(/\d[\d.,]*\s*(m|km|metri|ft|piedi)?.*$/); if (v) vel[k] = v[0].replace(/(\d)\s*m(etri)?\b/, '$1 m').trim(); });
    lista(h.sensi).forEach((x) => {
      if (/passiva/i.test(x)) { sensi.percezione_passiva = numero(x, 10); return; }
      const m = x.match(/^(.*?)\s*(\d.*)$/), nome = normale(m ? m[1] : x), k = Object.keys(SENSI).find((s) => SENSI[s] === nome) || nome.replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
      if (k) sensi[k] = m ? m[2].replace(/(\d)\s*m\b/, '$1 m') : true;
    });
    const car = {}; CAR.forEach(([k, s], i) => { const p = numero(punti[i], 10); car[k] = { punteggio: p, modificatore: mod(p), tiro_salvezza: ts[s] ?? mod(p) }; });
    if (sensi.percezione_passiva == null) sensi.percezione_passiva = 10 + (ab.percezione ?? car.saggezza.modificatore);
    const pf = String(h.pf ?? h.punti_ferita?.media ?? ''), ca = String(h.ca ?? h.classe_armatura ?? ''), leg = [], bonus = aVoci(h.bonus), rea = aVoci(h.reazioni);
    // Nel campo delle leggendarie una volta si scrivevano anche bonus e reazioni
    aVoci(h.legact).forEach((v) => { const m = v.nome.match(/^(reazion[ei]|azion[ei] bonus)\b\s*[-–(]?\s*(.*?)\)?$/i); if (!m) leg.push(v); else (/^rea/i.test(m[1]) ? rea : bonus).push({ ...v, nome: m[2] || v.nome }); });
    const note = nudo(h.descrizione);
    return { ...comuni(h), tipo: h.tipo || 'Mostruosità', dimensione: taglia(h.dimensione, 1), allineamento: h.allineamento || '',
      classe_armatura: numero(ca, 10), armatura: (ca.match(/\(([^)]+)\)/) || [])[1] || '', punti_ferita: { media: numero(pf, 1), formula: ((pf.match(/\d+d\d+\s*([+\-−]\s*\d+)?/) || [''])[0]).replace(/\s*([+\-−])\s*/, ' $1 ') },
      velocita: Object.keys(vel).length ? vel : { camminata: '9 m' }, caratteristiche: car, abilita: ab, sensi,
      resistenze: lista(h.resistenze), vulnerabilita: lista(h.vulnerabilita), immunita_danni: lista(h.immunitaDanni), immunita_condizione: lista(h.immunitaCond), lingue: lista(h.lingue), ...(h.equipaggiamento ? { equipaggiamento: lista(h.equipaggiamento) } : {}),
      grado_sfida: { valore: gs, punti_esperienza: pe(gs) }, bonus_competenza: gs < 5 ? 2 : 2 + Math.floor((gs - 1) / 4),
      tratti: [...aVoci(h.tratti), ...(note ? [{ nome: 'Descrizione', descrizione: note }] : [])], azioni: aVoci(h.azioni), azioni_bonus: bonus, reazioni: rea,
      ...(leg.length ? { azioni_leggendarie: { utilizzi: String((leg.map((v) => v.descrizione.match(/(\d) azioni leggendarie/)).find(Boolean) || [])[1] || 3), descrizione_utilizzi: '', azioni: leg } } : {}) };
  };
  // Campi che Pocket GM Screen non mostra ma che tornano uguali in Pocket Inventory
  const EXTRA = ['sottotipo', 'padronanza', 'forza', 'furtivita', 'caratteristica', 'velocita', 'capacita', 'equipaggio', 'passeggeri', 'carico', 'pf', 'soglia', 'nota', 'tabelle', 'cat', 'sotto'];
  const ARMI = ['Mischia semplice', 'Mischia da guerra', 'Distanza semplice', 'Distanza da guerra'], PESI = { Leggera: 'Armatura leggera', Media: 'Armatura media', Pesante: 'Armatura pesante' };
  const versoOggetto = (h) => {
    const x = h.extra || {}, o = { ...comuni(h), ...x, descrizione: nudo(h.descrizione) }, mette = (k, v) => { if (v) o[k] = v; };
    mette('peso', h.peso);
    if (h.categoria === 'magic_items') {
      o.cat = 'magico'; o.sotto = h.tipo_base === 'Scudo' ? 'Armatura' : h.tipo_base || 'Oggetto meraviglioso'; if (h.tipo_base === 'Scudo') o.sottotipo = 'scudo';
      o.rarita = { comune: 'comune', 'non comune': 'non_comune', rara: 'raro', 'molto rara': 'molto_raro', leggendaria: 'leggendario', manufatto: 'artefatto' }[normaleRarita(h.rarita)] || 'variabile';
      o.sintonia = h.sintonia ? (h.sintonia_con ? 'con ' + nudo(h.sintonia_con).replace(/^(solo\s+)?(da|con)\s+/i, '') : true) : false;
      const p = Negozi.inRame(h.costo); if (p) o.prezzo = p / 100;
      if (numero(h.cariche)) o.cariche = numero(h.cariche);
    } else {
      const c = h.categoria_eq || '';
      if (ARMI.includes(c)) { o.cat = 'arma'; o.sotto = c; } else if (PESI[c]) { o.cat = 'armatura'; o.sotto = PESI[c]; } else if (c === 'Scudo') { o.cat = 'scudo'; o.sotto = 'Scudo'; }
      else if (c === 'Strumenti') { o.cat = 'strumento'; o.sotto = 'Strumenti'; } else { o.cat = ['cavalcatura', 'veicolo'].includes(x.cat) ? x.cat : 'equip'; o.sotto = x.sotto || (c === 'Altro' ? '' : c) || 'Equipaggiamento d’avventura'; }
      mette('costo', h.costo);
    }
    if (o.cat === 'armatura' || o.cat === 'scudo' || o.sotto === 'Armatura') mette('ca', nudo(h.danni).replace(/^CA\s+/i, '')); else mette('danni', nudo(h.danni));
    const p = lista(h.proprieta); if (p.length) o.proprieta = p;
    return o;
  };
  const normaleRarita = (r) => { r = normale(r); return /leggend/.test(r) ? 'leggendaria' : /molto rar/.test(r) ? 'molto rara' : /rar[oa]/.test(r) ? 'rara' : /non comune/.test(r) ? 'non comune' : /comune/.test(r) ? 'comune' : /manufatto|artefatto/.test(r) ? 'manufatto' : 'variabile'; };
  const LIVELLI = 'Ai livelli superiori. ';
  const versoIncantesimo = (h) => {
    const c = String(h.componenti || ''), lettere = c.replace(/\([^)]*\)?/g, ''), [effetto, ...sup] = nudo(h.descrizione).split(/\n*(?:Ai|A) livelli superiori[.:]\s*/);
    return { nameIta: h.nome, nameEng: '', edition: 'homebrew', level: Number(h.livello) || 0, school: h.scuola || 'Invocazione', ritual: !!h.rituale, conc: /concentrazione/i.test(h.durata || ''),
      cast: h.tempo_lancio || '', range: h.gittata || '', duration: h.durata || '', comp: { v: /v/i.test(lettere), s: /s/i.test(lettere), m: /m/i.test(lettere) }, mats: (c.match(/\(([^)]*)\)?/) || [])[1] || '', classes: lista(h.classi), effect: effetto, higher: sup.join(' ') };
  };
  const pacco = (k, l) => k === 'bestiary' ? { app: 'Pocket GM Screen', versione: 1, mostri: l.map(versoMostro) } : k === 'inventory' ? { app: 'Pocket GM Screen', versione: 1, oggetti: l.map(versoOggetto) } : { t: 'compendio-arcano', v: 1, name: '', spells: l.map(versoIncantesimo) };

  // ── Le altre app → GM Screen. Solo testo semplice, senza segni che la pagina leggerebbe come codice ──
  const t1 = (v, max = 300) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[<>]/g, '').replace(/"([^"]*)"/g, '“$1”').replace(/"/g, '”').replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const tn = (v, max = 20000) => (typeof v === 'string' ? v.replace(/[<>]/g, '').replace(/\*+/g, '').trim().slice(0, max) : '');
  const lt = (l) => (Array.isArray(l) ? l.slice(0, 40).map((x) => t1(x)).filter(Boolean).join(', ') : t1(l));
  const vs = (l) => tn(daVoci((Array.isArray(l) ? l : []).slice(0, 60)), 40000);
  const base = (v) => ({ ...(/^hb[\w-]{1,60}$/.test(v.id || '') ? { id: v.id } : {}), nome: t1(v.nome, 120), formato: v.formato === '2014' ? '2014' : '2024', ...(/^\w{1,60}$/.test(v.origine || '') ? { origine: v.origine } : {}), ...(/^https:\/\/[^\s"'()\\<>]{4,500}$/.test(v.immagine || '') ? { immagine: v.immagine } : {}) });
  const daMostro = (v) => {
    const c = v.caratteristiche || {}, p = CAR.map(([k]) => numero(c[k]?.punteggio, 10)), gs = Number(v.grado_sfida?.valore) || 0, pf = numero(v.punti_ferita?.media, 10), ca = numero(v.classe_armatura, 10), f = t1(v.punti_ferita?.formula);
    const tratti = (Array.isArray(v.tratti) ? v.tratti : []), note = tratti.find((x) => x?.nome === 'Descrizione'), sensi = Object.entries(v.sensi || {}).slice(0, 12).map(([k, x]) => k === 'percezione_passiva' ? 'Percezione passiva ' + numero(x, 10) : (SENSI[k] || t1(k).replace(/_/g, ' ')) + (typeof x === 'string' ? ' ' + t1(x) : ''));
    return { ...base(v), categoria: 'monsters', dimensione: taglia(v.dimensione, 0), tipo: t1(v.tipo), allineamento: t1(v.allineamento), gs: gsTesto(gs), pf: pf + (f ? ' (' + f + ')' : ''), ca: ca + (v.armatura ? ' (' + t1(v.armatura) + ')' : ''),
      velocita: ['camminata', ...Object.keys(NOMI_MOTI)].filter((k) => v.velocita?.[k]).map((k) => (NOMI_MOTI[k] ? NOMI_MOTI[k] + ' ' : '') + t1(v.velocita[k])).join(', '),
      ts: CAR.filter(([k]) => Number.isFinite(c[k]?.tiro_salvezza) && c[k].tiro_salvezza !== mod(numero(c[k].punteggio, 10))).map(([k, s]) => s + ' ' + segno(c[k].tiro_salvezza)).join(', '),
      abilita: Object.entries(v.abilita || {}).filter(([k, x]) => ABILITA[k] && Number.isFinite(x)).map(([k, x]) => ABILITA[k] + ' ' + segno(x)).join(', '),
      stat1: p.slice(0, 3).join(' / '), stat2: p.slice(3).join(' / '), resistenze: lt(v.resistenze), vulnerabilita: lt(v.vulnerabilita), immunitaDanni: lt(v.immunita_danni), immunitaCond: lt(v.immunita_condizione), sensi: sensi.join(', '), lingue: lt(v.lingue), equipaggiamento: lt(v.equipaggiamento),
      tratti: vs(tratti.filter((x) => x !== note)), azioni: vs(v.azioni), bonus: vs(v.azioni_bonus), reazioni: vs(v.reazioni), legact: vs(v.azioni_leggendarie?.azioni), descrizione: tn(note?.descrizione),
      classe_armatura: ca, punti_ferita: { media: pf }, grado_sfida: { valore: gs } };
  };
  const daOggetto = (v) => {
    const x = {}, mag = v.cat === 'magico', ca = v.cat === 'armatura' || v.cat === 'scudo' || (mag && v.sotto === 'Armatura');
    EXTRA.forEach((k) => { if (k === 'tabelle') { if (Array.isArray(v.tabelle)) try { x.tabelle = JSON.parse(JSON.stringify(v.tabelle.slice(0, 10)).slice(0, 20000).replace(/[<>]/g, '')); } catch (e) {} } else { const s = t1(v[k]); if (s) x[k] = s; } });
    const c = { ...base(v), descrizione: tn(v.descrizione), danni: ca ? t1(v.ca) && 'CA ' + t1(v.ca) : t1(v.danni), proprieta: lt(v.proprieta), peso: t1(v.peso), extra: x };
    if (mag) return { ...c, categoria: 'magic_items', tipo_base: /^scudo/i.test(v.sottotipo || '') ? 'Scudo' : t1(v.sotto) || 'Oggetto meraviglioso', rarita: ({ non_comune: 'non comune', molto_raro: 'molto raro' })[v.rarita] || t1(v.rarita) || 'comune', sintonia: !!v.sintonia, sintonia_con: typeof v.sintonia === 'string' ? t1(v.sintonia) : '', costo: Number(v.prezzo) > 0 ? (Number.isInteger(Number(v.prezzo)) ? String(Number(v.prezzo)).replace(/\B(?=(\d{3})+$)/g, '.') : Number(v.prezzo).toLocaleString('it-IT')) + ' mo' : '', cariche: numero(v.cariche) ? String(numero(v.cariche)) : '' };
    const s = t1(v.sotto);
    return { ...c, categoria: 'equipment', costo: t1(v.costo), categoria_eq: v.cat === 'arma' ? (ARMI.includes(s) ? s : ARMI[0]) : v.cat === 'armatura' ? Object.keys(PESI).find((k) => PESI[k] === s) || 'Media' : v.cat === 'scudo' ? 'Scudo' : v.cat === 'strumento' ? 'Strumenti' : v.cat === 'equip' ? "Equipaggiamento d'avventura" : 'Altro' };
  };
  const daIncantesimo = (v) => {
    const c = v.comp || {}, m = t1(v.mats, 600), sup = tn(v.higher), d = t1(v.duration);
    return { nome: t1(v.nameIta, 120), categoria: 'spells', livello: Math.max(0, Math.min(9, Number(v.level) || 0)), scuola: t1(v.school, 40), tempo_lancio: t1(v.cast), gittata: t1(v.range), durata: v.conc && !/concentrazione/i.test(d) ? 'Concentrazione, ' + d : d, rituale: !!v.ritual,
      componenti: [c.v && 'V', c.s && 'S', c.m && 'M' + (m ? ' (' + m + ')' : '')].filter(Boolean).join(', '), classi: lt(v.classes), descrizione: tn(v.effect) + (sup ? '\n\n' + LIVELLI + sup : '') };
  };
  // Un pacco di una delle tre app (link o file) → voci homebrew
  const leggi = (d) => {
    if (!d || typeof d !== 'object') return [];
    const l = [], ogg = (a, f) => (Array.isArray(a) ? a.slice(0, MAX_VOCI) : []).forEach((x) => { if (x && typeof x === 'object') try { const v = f(x); if (v.nome) l.push(v); } catch (e) { Debug.warn('passaggio: ' + e.message); } });
    ogg(d.mostri, daMostro); ogg(d.oggetti, daOggetto); if (d.t === 'compendio-arcano') ogg(d.spells, daIncantesimo);
    return l;
  };
  const gia = (v, l = voci()) => l.find((x) => v.id && x.id === v.id && x.categoria === v.categoria) || l.find((x) => x.categoria === v.categoria && normale(x.nome) === normale(v.nome)) || null;

  // ── Finestra ──
  let _k = '', _pronto = null, _giro = 0, _arrivate = [];
  const finestra = () => {
    if ($('modal-passaggio')) return;
    const st = document.createElement('style');
    st.textContent = `
    #modal-passaggio .modal { max-width:600px; }
    #modal-passaggio p { margin:0 0 14px; line-height:1.55; color:var(--text-secondary); }
    #modal-passaggio h3 { margin:26px 0 10px; font:400 1.35rem var(--font-titoli); color:var(--text-primary); }
    #modal-passaggio .ps-voce { width:100%; display:flex; align-items:center; gap:14px; min-height:60px; margin-bottom:8px; padding:12px 18px; border:0; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 7%, transparent); color:var(--text-primary); font:inherit; text-align:left; white-space:normal; cursor:pointer; }
    #modal-passaggio .ps-voce:hover:not(:disabled) { background:color-mix(in oklch, var(--text-primary) 12%, transparent); }
    #modal-passaggio .ps-voce:disabled { cursor:default; opacity:.6; }
    #modal-passaggio .ps-voce span { flex:1; min-width:0; }
    #modal-passaggio .ps-voce strong { display:block; font-size:1.05rem; overflow-wrap:anywhere; }
    #modal-passaggio .ps-voce small { display:block; margin-top:2px; font-size:.92rem; color:var(--text-secondary); }
    #modal-passaggio .ps-voce input { width:22px; height:22px; flex:none; margin:0; accent-color:var(--accent-primary); }
    #modal-passaggio .ps-riga { display:flex; gap:8px; flex-wrap:wrap; } #modal-passaggio .ps-riga .form-input { flex:1; min-width:min(100%, 200px); min-height:44px; }
    #modal-passaggio .btn { min-height:44px; }
    #modal-passaggio .modal-footer { flex-wrap:wrap; gap:8px; } #modal-passaggio a.btn { text-decoration:none; } #modal-passaggio a.btn:not([href]) { opacity:.5; }
    #modal-passaggio .ps-nota { margin-top:14px; font-size:.95rem; }`;
    document.head.appendChild(st);
    const o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-passaggio'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ps-h"><div class="modal-header"><h2 class="modal-title" id="ps-h"></h2><button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'passaggio\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div><div class="modal-body" id="ps-corpo"></div><div class="modal-footer" id="ps-piede"></div></div>';
    document.body.appendChild(o);
    o.addEventListener('change', (e) => { if (e.target.matches('[data-ps-voce]')) (_arrivate.length ? contaArrivi : prepara)(); if (e.target.id === 'ps-file') daFile(e.target); });
    o.addEventListener('keydown', (e) => { if (e.target.id === 'ps-link' && e.key === 'Enter') { e.preventDefault(); daTesto(e.target.value); } });
  };
  const mostra = (titolo, corpo, piede) => { finestra(); $('ps-h').textContent = titolo; $('ps-corpo').innerHTML = corpo; $('ps-piede').innerHTML = piede; $('ps-piede').style.display = piede ? '' : 'none'; $('ps-corpo').scrollTop = 0; if ($('modal-passaggio').style.display !== 'flex') Modal.open('passaggio'); };

  const apri = () => {
    if (!camp()) { Toast.show('Apri prima una campagna', 'warning'); return; }
    _arrivate = [];
    mostra('Altre app Pocket', '<p>I mostri, gli oggetti e gli incantesimi creati da te passano da un’app all’altra senza riscriverli.</p><h3>Manda</h3>' +
      Object.keys(APP).map((k) => { const n = voci().filter((h) => appDi(h) === k).length; return '<button type="button" class="ps-voce" ' + (n ? '' : 'disabled ') + 'onclick="Passaggio.manda(\'' + k + '\')"><span><strong>' + APP[k].nome + '</strong><small>' + (n ? quanti(k, n) + ' da mandare' : 'Nessun ' + APP[k].uno + ' tuo in questa campagna') + '</small></span></button>'; }).join('') +
      '<h3>Ricevi</h3><p>Nell’altra app usa «Manda a Pocket GM Screen»: si apre da sola questa pagina. Se hai un link o un file, mettilo qui.</p><div class="ps-riga"><input class="form-input" id="ps-link" autocomplete="off" inputmode="url" aria-label="Link dell’altra app" placeholder="Incolla il link"><button type="button" class="btn btn-primary" onclick="Passaggio.daTesto(document.getElementById(\'ps-link\').value)">Leggi</button><label class="btn btn-ghost" style="cursor:pointer;">Scegli un file<input type="file" id="ps-file" accept="application/json,.json" hidden></label></div>', '');
  };

  // ── Mandare: il link si prepara prima del tocco, così il browser non blocca la nuova pagina ──
  const manda = (k, id) => {
    const l = voci().filter((h) => id ? h.id === id : appDi(h) === k); if (!l.length) return;
    _k = id ? appDi(l[0]) : k; _arrivate = [];
    const a = APP[_k];
    mostra('Manda a ' + a.nome, (id ? '<p>«' + esc(l[0].nome) + '» arriva tra i tuoi ' + a.tanti + ' di ' + a.nome + '. Se c’è già, si aggiorna.</p>' : '<p>Scegli cosa mandare. Quello che c’è già si aggiorna.</p>') +
      '<div' + (id ? ' hidden' : '') + '>' + l.map((h) => '<label class="ps-voce"><input type="checkbox" data-ps-voce="' + esc(h.id) + '" checked><span><strong>' + esc(h.nome) + '</strong><small>' + esc(CATEGORIE[h.categoria]) + '</small></span></label>').join('') + '</div><p class="ps-nota" id="ps-nota"></p>',
      '<button type="button" class="btn btn-ghost" onclick="Passaggio._file()">Scarica il file</button><button type="button" class="btn btn-ghost" id="ps-copia" onclick="Passaggio._copia()">Copia il link</button><a class="btn btn-primary" id="ps-apri" target="_blank" rel="noopener">Apri ' + a.nome + '</a>');
    prepara();
  };
  const prepara = async () => {
    const giro = ++_giro, a = APP[_k], ids = [...document.querySelectorAll('[data-ps-voce]:checked')].map((x) => x.dataset.psVoce), l = voci().filter((h) => ids.includes(h.id));
    $('ps-apri').removeAttribute('href'); _pronto = null;
    if (!l.length) { $('ps-nota').textContent = 'Scegline almeno uno.'; return; }
    const dati = pacco(_k, l), link = indirizzo(_k) + (_k === 'grimoire' ? '#mazzo=' : '#ricevi=') + await codifica(dati);
    if (giro !== _giro) return;
    const lungo = link.length > LINK_LUNGO; _pronto = { dati, link: lungo ? '' : link };
    if (!lungo) $('ps-apri').href = link;
    $('ps-copia').disabled = lungo;
    $('ps-nota').textContent = lungo ? 'Sono troppi per un link solo: scarica il file e caricalo in ' + a.nome + ', oppure mandane meno alla volta.'
      : (_k === 'grimoire' ? 'Se hai messo Pocket Grimoire sulla schermata Home, scarica il file e caricalo lì con Importa.' : 'Se hai messo ' + a.nome + ' sulla schermata Home, copia il link e incollalo lì: ' + a.dove + '.') + (l.some((h) => h.immagine && !/^https:/.test(h.immagine)) ? ' Le immagini salvate solo su questo dispositivo restano qui.' : '');
  };
  const _copia = async () => { if (!_pronto?.link) return; try { await navigator.clipboard.writeText(_pronto.link); Toast.show('Link copiato', 'success'); } catch (e) { Toast.show('Il browser non ha permesso la copia: usa il file', 'warning'); } };
  const _file = () => {
    if (!_pronto) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(_pronto.dati, null, 2)], { type: 'application/json' }));
    a.download = 'per-' + APP[_k].host + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  // ── Ricevere ──
  const ricevi = (d) => {
    const l = leggi(d);
    if (!l.length) { Toast.show(d?.t === 'compendio-arcano' && d.spells?.length ? 'Questi incantesimi sono del manuale: sono già nel Compendio' : 'Qui dentro non ho trovato mostri, oggetti o incantesimi', 'warning', 4500); return; }
    const tutte = Storage.getCampaigns();
    if (!tutte.length) { Toast.show('Crea prima una campagna, poi riapri il link', 'warning', 5000); return; }
    _arrivate = l; const qui = camp()?.id || tutte[0].id;
    mostra(l.length === 1 ? 'È arrivata una voce' : 'Sono arrivate ' + l.length + ' voci', (tutte.length > 1 ? '<div class="form-group"><label class="form-label" for="ps-camp">In quale campagna</label><select class="form-select" id="ps-camp" onchange="Passaggio._elenca()">' + tutte.map((c) => '<option value="' + esc(c.id) + '"' + (c.id === qui ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></div>' : '') + '<div id="ps-arrivi"></div>',
      '<button type="button" class="btn btn-ghost" onclick="Modal.close(\'passaggio\')">Annulla</button><button type="button" class="btn btn-primary" id="ps-salva" onclick="Passaggio._salva()"></button>');
    _elenca();
  };
  const scelta = () => Storage.getCampaign($('ps-camp')?.value || camp()?.id || Storage.getCampaigns()[0].id);
  const _elenca = () => { const l = scelta()?.homebrew || []; $('ps-arrivi').innerHTML = _arrivate.map((v, i) => '<label class="ps-voce"><input type="checkbox" data-ps-voce="' + i + '" checked><span><strong>' + esc(v.nome) + '</strong><small>' + CATEGORIE[v.categoria] + (gia(v, l) ? ', c’è già: si aggiorna' : '') + '</small></span></label>').join(''); contaArrivi(); };
  const contaArrivi = () => { const n = document.querySelectorAll('[data-ps-voce]:checked').length, b = $('ps-salva'); b.disabled = !n; b.textContent = n ? 'Aggiungi ' + (n === 1 ? 'la voce' : n + ' voci') : 'Scegline almeno una'; };
  const piatto = (t) => nudo(t).toLowerCase().replace(/perc\. passiva/g, 'percezione passiva').replace(/−/g, '-').replace(/[“”]/g, '"').replace(/\s+/g, '');
  const _salva = () => {
    const c = scelta(), prese = [...document.querySelectorAll('[data-ps-voce]:checked')].map((x) => _arrivate[+x.dataset.psVoce]); if (!c || !prese.length) return;
    if (camp()?.id !== c.id) App.setActiveCampaign(c);
    const l = [...voci()];
    prese.forEach((v, n) => {
      const p = gia(v, l);
      // Un testo rimasto uguale tiene i colori, i collegamenti e la forma che aveva qui
      if (p) { const uguale = (k) => typeof p[k] === 'string' && typeof v[k] === 'string' && piatto(p[k]) === piatto(v[k]); l[l.indexOf(p)] = { ...p, ...Object.fromEntries(Object.entries(v).filter(([k]) => !uguale(k))), id: p.id, immagine: p.immagine || v.immagine || '' }; }
      else l.push({ ...v, id: v.id && !l.some((x) => x.id === v.id) ? v.id : 'hb_' + Date.now() + '_' + n });
    });
    App.saveActiveCampaign({ homebrew: l });
    Modal.close('passaggio'); App.navigateTo('compendio'); Compendio.switchTab('homebrew');
    Toast.show(prese.length === 1 ? '"' + prese[0].nome + '" è tra i tuoi homebrew' : prese.length + ' voci tra i tuoi homebrew', 'success', 3500); _arrivate = [];
  };
  const daTesto = async (t) => {
    t = String(t || '').trim(); if (!t) return;
    const m = t.match(/#(?:ricevi|mazzo)=([\w-]+)/);
    let d; try { d = m ? await decodifica(m[1]) : JSON.parse(t); } catch (e) { Toast.show('Non riesco a leggerlo: copia di nuovo il link, tutto intero', 'error', 4500); return; }
    ricevi(d);
  };
  const daFile = async (input) => { const f = input.files?.[0]; input.value = ''; if (!f) return; if (f.size > 20e6) { Toast.show('Questo file è troppo grande', 'error'); return; } daTesto(await f.text()); };

  // Pulsante nella scheda di una voce
  const pulsante = (h) => { const k = appDi(h); return k ? '<button type="button" class="btn btn-ghost btn-sm" onclick="Modal.close(\'comp-detail\');Passaggio.manda(\'\',\'' + esc(h.id) + '\')">Manda a ' + APP[k].nome + '</button>' : ''; };

  // Aperti dal link di un'altra app: si aspetta che la campagna sia pronta
  const _daIndirizzo = () => {
    if (!location.hash.startsWith('#ricevi=')) return;
    const h = location.hash; history.replaceState(null, '', location.pathname + location.search); setTimeout(() => daTesto(h), 900);
  };
  document.addEventListener('DOMContentLoaded', _daIndirizzo);
  window.addEventListener('hashchange', _daIndirizzo);

  return { apri, manda, ricevi, daTesto, pulsante, gsNumero, _elenca, _salva, _copia, _file, _pacco: pacco, _leggi: leggi, _codifica: codifica };
})();
