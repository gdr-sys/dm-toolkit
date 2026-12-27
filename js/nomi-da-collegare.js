/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   NOMI-DA-COLLEGARE.JS — Trova nei testi della Wiki i nomi di altre voci
   scritti senza collegamento e propone di collegarli: si controlla
   l'elenco, si toglie la spunta a quelli sbagliati, si conferma.
   Per ogni scheda si propone solo la prima volta che un nome compare, e
   non se quella voce e' gia' collegata li'. I nomi scartati non tornano
   (camp.nomiScartati), ma si possono riproporre.
   ============================================================ */

const NomiDaCollegare = (() => {
  const TIPI = ['png', 'luoghi', 'fazioni', 'lore', 'sessioni', 'quest', 'pg'];
  const PREF = { png: 'png', luoghi: 'luogo', fazioni: 'fazione', quest: 'quest', pg: 'pg', lore: 'wiki' };
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n = (s) => String(s || '').trim().replace(/^@/, '').toLowerCase();
  const camp = () => App.getActiveCampaign();
  const cfg = (t) => WikiSections._getCfg(t);
  const lettera = (c) => !!c && /[\p{L}\p{N}]/u.test(c);
  // Parole che stanno davanti a un nome ma da sole non dicono di chi si parla
  const TITOLI = new Set(('fratello sorella madre padre capitano capitana comandante generale sergente signore signora signorina messer madama conte contessa duca duchessa barone baronessa principe principessa regina maestro maestra mastro dottore dottoressa zio nonno nonna vecchio vecchia gran grande piccolo sire lady lord santo santa dama cavaliere mago maga strega ' +
    'della delle dello degli dell dalla dalle nella nelle').split(/\s+/));

  // Le voci che si possono collegare, dal nome piu' lungo: "Ceneri di Valmora" prima di "Valmora"
  const _voci = () => {
    const c = camp(), v = [], parole = {};
    TIPI.filter((t) => PREF[t]).forEach((t) => (cfg(t)?.getData(c) || []).forEach((x) => {
      const nome = String(x.nome || '').trim();
      if (nome.length < 3) return;
      v.push({ t, id: x.id, nome, cerca: nome });
      // "Il Tino Rovesciato" nei testi diventa "al Tino Rovesciato"
      const senza = nome.replace(/^(il|lo|la|i|gli|le)\s+|^l['’]\s*/i, '');
      if (senza !== nome && /\S\s+\S/.test(senza)) v.push({ t, id: x.id, nome, cerca: senza, parte: true });
      if (t === 'png' || t === 'pg') nome.split(/[\s"“”«»(),]+/).filter((p) => p.length >= 4 && /^\p{Lu}/u.test(p) && !TITOLI.has(p.toLowerCase()) && p !== nome).forEach((p) => { (parole[p] = parole[p] || []).push({ t, id: x.id, nome, cerca: p, parte: true }); });
    }));
    (c.homebrew || []).forEach((x) => { const nome = String(x.nome || '').trim(); if (nome.length >= 3) v.push({ t: 'homebrew', id: x.id, nome, cerca: nome }); });
    // Solo nome o solo cognome: se porta a una voce sola
    const interi = new Set(v.map((x) => n(x.nome)));
    Object.entries(parole).forEach(([p, l]) => { if (l.length === 1 && !interi.has(n(p))) v.push(l[0]); });
    return v.sort((a, b) => b.cerca.length - a.cerca.length);
  };

  // Prima volta che la parola compare intera, con la maiuscola come nel nome, fuori da collegamenti e codice
  const _primo = (box, parola) => {
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    const minuscola = parola[0].toLowerCase() + parola.slice(1), articolo = /^(il|lo|la|i|gli|le|l'|l’)\s?/i.test(parola);
    while (w.nextNode()) {
      const nodo = w.currentNode, s = nodo.nodeValue;
      if (nodo.parentElement?.closest('[data-link],.nc-wikilink,.ws-link,.nc-tag,a,code,pre')) continue;
      for (const cerca of articolo ? [parola, minuscola] : [parola]) {
        for (let i = s.indexOf(cerca); i >= 0; i = s.indexOf(cerca, i + 1)) {
          if (lettera(s[i - 1]) || lettera(s[i + cerca.length]) || s[i - 1] === '@' || s[i - 1] === '#') continue;
          if (s.lastIndexOf('[[', i) > s.lastIndexOf(']]', i)) continue;
          return { nodo, i, lung: cerca.length };
        }
      }
    }
    return null;
  };

  const _campi = (t) => [...new Set([...(cfg(t).fields || []).filter((f) => f.type === 'long' || f.type === 'secret').map((f) => f.key), 'note'])];
  const _chiave = (t, id, v) => t + ':' + id + '>' + v.t + ':' + v.id;

  // Cerca in una scheda. Con "scelte" (insieme di chiavi) restituisce anche i testi collegati.
  const _scheda = (t, x, voci, scartati, scelte) => {
    const boxes = {}, trovati = [];
    _campi(t).forEach((k) => { if (typeof x[k] === 'string' && x[k].trim()) { const b = document.createElement('div'); b.innerHTML = Testo.html(x[k]); boxes[k] = b; } });
    const tutti = Object.values(boxes), testo = tutti.map((b) => b.textContent).join('\n').toLowerCase();
    if (!testo) return { trovati };
    const gia = new Set();
    tutti.forEach((b) => b.querySelectorAll('[data-link]').forEach((l) => { if (l.dataset.id) gia.add(l.dataset.id); gia.add(n(l.dataset.link.replace(/^[a-z]+:/, ''))); }));
    // Collegamenti scritti alla vecchia maniera: [[Nome]] e @Nome
    voci.forEach((v) => { const x = n(v.nome); if (testo.includes('@' + x) || testo.includes('[[' + x)) gia.add(v.id); });
    voci.forEach((v) => {
      if ((v.t === t && v.id === x.id) || gia.has(v.id) || gia.has(n(v.nome)) || !testo.includes(v.cerca.toLowerCase())) return;
      const ch = _chiave(t, x.id, v);
      if (scartati.has(ch)) return;
      for (const [k, b] of Object.entries(boxes)) {
        const p = _primo(b, v.cerca);
        if (!p) continue;
        const s = p.nodo.nodeValue, dopo = p.nodo.splitText(p.i); dopo.splitText(p.lung);
        const a = document.createElement('span');
        a.className = 'nc-wikilink'; a.dataset.link = (v.t === 'lore' ? '' : (PREF[v.t] || v.t) + ':') + v.nome; a.dataset.tipo = PREF[v.t] || v.t; a.dataset.id = v.id;
        a.style.color = 'color-mix(in srgb, ' + (v.t === 'homebrew' ? '#8f6bc8' : cfg(v.t).color) + ' 50%, var(--text-primary))';
        a.textContent = dopo.nodeValue; dopo.replaceWith(a);
        gia.add(v.id);
        trovati.push({ ch, v, k, a, prima: s.slice(Math.max(0, p.i - 45), p.i), parola: a.textContent, dopo: s.slice(p.i + p.lung, p.i + p.lung + 45) });
        break;
      }
    });
    if (scelte) {
      const nuovi = {};
      trovati.forEach((r) => { if (!scelte.has(r.ch)) r.a.replaceWith(...r.a.childNodes); });
      trovati.filter((r) => scelte.has(r.ch)).forEach((r) => { nuovi[r.k] = boxes[r.k].innerHTML; });
      return { trovati, nuovi };
    }
    return { trovati };
  };

  const trova = (tipo, id) => {
    const c = camp(); if (!c) return [];
    const voci = _voci(), sc = new Set(c.nomiScartati || []), r = [];
    (tipo ? [tipo] : TIPI).forEach((t) => (cfg(t)?.getData(c) || []).forEach((x) => {
      if (id && x.id !== id) return;
      const { trovati } = _scheda(t, x, voci, sc);
      if (trovati.length) r.push({ t, id: x.id, nome: x.nome || 'Senza nome', trovati });
    }));
    return r;
  };

  // ── Finestra ──
  let _dove = null, _annulla = null;
  const _finestra = (corpo, piede) => {
    let o = document.getElementById('modal-nomi-collegare');
    if (!o) {
      o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-nomi-collegare'; o.style.display = 'none';
      o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ndc-h" style="max-width:680px;"><div class="modal-header"><h2 id="ndc-h" style="font-family:var(--font-display);font-size:1.15rem;">Nomi da collegare</h2>' +
        '<button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'nomi-collegare\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div><div class="modal-body"></div><div class="modal-footer"></div></div>';
      document.body.appendChild(o);
    }
    o.querySelector('.modal-body').innerHTML = corpo; o.querySelector('.modal-footer').innerHTML = piede;
  };
  const apri = (tipo, id) => { _dove = { tipo, id }; _annulla = null; _elenco(); Modal.open('nomi-collegare'); };
  const _elenco = () => {
    const g = trova(_dove.tipo, _dove.id), tot = g.reduce((s, x) => s + x.trovati.length, 0), sc = (camp().nomiScartati || []).length;
    const rip = sc ? '<button type="button" class="btn btn-ghost btn-sm" onclick="NomiDaCollegare.riproponi()" style="margin-right:auto;">Riproponi gli scartati (' + sc + ')</button>' : '';
    if (!tot) { _finestra('<p style="line-height:1.6;padding:10px 0;">Nessun nome da collegare: i nomi delle tue voci che compaiono nei testi sono già collegati.</p>', rip + '<button type="button" class="btn btn-primary" onclick="Modal.close(\'nomi-collegare\')">Chiudi</button>'); return; }
    _finestra('<p style="margin:0 0 12px;line-height:1.55;color:var(--text-secondary);">Questi nomi sono scritti nei testi ma non portano alla loro scheda. Togli la spunta a quelli che non c\'entrano: non verranno più proposti.</p>' +
      g.map((x) => '<section class="ndc"><h3>' + esc(x.nome) + '</h3>' + x.trovati.map((r) =>
        '<label class="ndc-riga"><input type="checkbox" checked data-ch="' + esc(r.ch) + '" onchange="NomiDaCollegare._conta()"><span>' + esc(r.prima.replace(/^\S*\s/, (m) => r.prima.length < 45 ? m : '…')) + '<b>' + esc(r.parola) + '</b>' + esc(r.dopo.length < 45 ? r.dopo : r.dopo.replace(/\s\S*$/, '…')) +
        '<small>porta a ' + esc(r.v.nome) + '</small></span></label>').join('') + '</section>').join(''),
      rip + '<button type="button" class="btn btn-primary" id="ndc-ok" onclick="NomiDaCollegare.conferma()"></button>');
    _conta();
  };
  const _spunte = (si) => [...document.querySelectorAll('#modal-nomi-collegare [data-ch]')].filter((x) => x.checked === si).map((x) => x.dataset.ch);
  const _conta = () => { const k = _spunte(true).length; document.getElementById('ndc-ok').textContent = k === 1 ? 'Collega 1 nome' : k ? 'Collega ' + k + ' nomi' : 'Scarta tutti'; };

  const conferma = () => {
    const si = new Set(_spunte(true)), no = _spunte(false), c = camp(), voci = _voci(), sc = new Set(c.nomiScartati || []);
    const lista = trova(_dove.tipo, _dove.id);
    _annulla = [];
    lista.forEach((g) => {
      const x = cfg(g.t).getData(camp()).find((y) => y.id === g.id);
      const { nuovi } = _scheda(g.t, x, voci, sc, si);
      if (!nuovi || !Object.keys(nuovi).length) return;
      _annulla.push([g.t, g.id, Object.fromEntries(Object.keys(nuovi).map((k) => [k, x[k]]))]);
      cfg(g.t).saveItem(camp(), { ...x, ...nuovi });
    });
    if (no.length) App.saveActiveCampaign({ nomiScartati: [...sc, ...no] });
    _finestra('<p style="line-height:1.6;padding:10px 0;">' + (si.size ? (si.size === 1 ? 'Un nome collegato' : si.size + ' nomi collegati') + ' in ' + (_annulla.length === 1 ? 'una scheda' : _annulla.length + ' schede') + '.' : 'Nessun nome collegato: non li propongo più.') + '</p>',
      (_annulla.length ? '<button type="button" class="btn btn-ghost" onclick="NomiDaCollegare.annulla()">Annulla</button>' : '') + '<button type="button" class="btn btn-primary" onclick="Modal.close(\'nomi-collegare\')">Fatto</button>');
    _rinfresca();
  };
  const annulla = () => {
    (_annulla || []).forEach(([t, id, v]) => { const x = cfg(t).getData(camp()).find((y) => y.id === id); if (x) cfg(t).saveItem(camp(), { ...x, ...v }); });
    _annulla = null; _elenco(); _rinfresca();
  };
  const riproponi = () => { App.saveActiveCampaign({ nomiScartati: [] }); _elenco(); };
  const _rinfresca = () => { if (_dove.id) try { WikiSections.openCard(_dove.tipo, _dove.id); } catch (e) {} };

  // Nella scheda aperta, accanto a Modifica: compare solo se c'e' qualcosa
  const pulsante = (tipo, id) => {
    if (!TIPI.includes(tipo)) return '';
    let k = 0; try { k = trova(tipo, id)[0]?.trovati.length || 0; } catch (e) { return ''; }
    return k ? '<button type="button" class="btn btn-ghost btn-sm" onclick="NomiDaCollegare.apri(\'' + tipo + '\',\'' + id + '\')"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> ' + (k === 1 ? '1 nome da collegare' : k + ' nomi da collegare') + '</button>' : '';
  };

  const st = document.createElement('style');
  st.textContent = `
    .ndc h3 { font-family:var(--font-display); font-size:1rem; margin:14px 0 4px; }
    .ndc-riga { display:flex; gap:12px; align-items:flex-start; padding:10px 0; min-height:44px; border-bottom:1px solid var(--border); cursor:pointer; font-size:0.92rem; line-height:1.5; }
    .ndc-riga input { accent-color:var(--accent-primary); width:20px; height:20px; flex-shrink:0; margin-top:2px; } .ndc-riga > span { min-width:0; overflow-wrap:anywhere; color:var(--text-secondary); } .ndc-riga b { color:var(--text-primary); }
    .ndc-riga small { display:block; font-size:0.8rem; color:var(--text-secondary); } .ndc-riga:has(input:not(:checked)) > span { opacity:0.55; }
    #modal-nomi-collegare .modal-footer { flex-wrap:wrap; }`;
  document.head.appendChild(st);
  return { trova, apri, conferma, annulla, riproponi, pulsante, _conta, _voci };
})();
