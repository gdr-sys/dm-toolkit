/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   WIKI-STRUMENTI.JS — Grafo e Template della Wiki con le card.
   Grafo: tutte le voci e i legami fra loro (collegamenti nei testi e
   campi come sede, fazione, luogo). Template: testi gia' impostati da
   mettere nelle note libere di qualunque scheda; stanno in wiki.templates
   della campagna, come nella vecchia pagina.
   ============================================================ */

const WikiGrafo = (() => {
  const TIPI = [['png', 'PNG'], ['luoghi', 'Luoghi'], ['fazioni', 'Fazioni'], ['lore', 'Lore'], ['sessioni', 'Sessioni'], ['quest', 'Quest'], ['pg', 'PG'], ['homebrew', 'Oggetti e mostri']];
  const PREFISSI = { png: 'png', luogo: 'luoghi', fazione: 'fazioni', sessione: 'sessioni', quest: 'quest', pg: 'pg', wiki: 'lore', lore: 'lore', homebrew: 'homebrew' };
  const _spenti = new Set();
  let _sim = null;
  const $ = (id) => document.getElementById(id);
  const _n = (s) => String(s || '').trim().replace(/^@/, '').toLowerCase();
  const _esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const _colore = (t) => t === 'homebrew' ? '#8f6bc8' : WikiSections._getCfg(t).color;
  const _voci = (t, camp) => t === 'homebrew' ? (camp.homebrew || []) : (WikiSections._getCfg(t).getData(camp) || []);

  const _build = () => {
    const camp = App.getActiveCampaign() || {};
    const nodi = [], legami = [], perId = {}, perNome = {}, voci = [];
    TIPI.forEach(([t]) => _voci(t, camp).forEach((x) => {
      const n = { id: t + ':' + x.id, tipo: t, ref: x.id, nome: x.nome || 'Senza nome', deg: 0 };
      nodi.push(n); perId[n.id] = n; voci.push([n, x]);
      if (_n(x.nome)) { perNome[t + ':' + _n(x.nome)] = n; if (!perNome[_n(x.nome)]) perNome[_n(x.nome)] = n; }
    }));
    const visti = new Set();
    const lega = (a, b) => {
      if (!a || !b || a === b || _spenti.has(a.tipo) || _spenti.has(b.tipo)) return;
      const k = [a.id, b.id].sort().join('|');
      if (visti.has(k)) return;
      visti.add(k); legami.push({ source: a, target: b }); a.deg++; b.deg++;
    };
    const box = document.createElement('template');
    voci.forEach(([n, x]) => {
      // Collegamenti scritti nei testi, in qualunque campo della scheda
      const testi = new Set(Object.values(x).filter((v) => typeof v === 'string' && v.includes('data-link=')));
      testi.forEach((v) => {
        box.innerHTML = v;
        box.content.querySelectorAll('[data-link]').forEach((l) => {
          const chiave = l.dataset.link, i = chiave.indexOf(':');
          const pref = i > 0 ? PREFISSI[chiave.slice(0, i)] : null;
          const t = PREFISSI[l.dataset.tipo] || pref || 'lore', nome = _n(pref ? chiave.slice(i + 1) : chiave);
          lega(n, (l.dataset.id && perId[t + ':' + l.dataset.id]) || perNome[t + ':' + nome] || perNome[nome]);
        });
      });
      // Campi che nominano altre voci: sede, fazione, luoghi visitati...
      if (n.tipo !== 'homebrew') (WikiSections._getCfg(n.tipo).fields || []).forEach((f) => {
        if (!/^mentions?$/.test(f.type) || typeof x[f.key] !== 'string') return;
        x[f.key].replace(/<[^>]+>/g, ' ').split(/[,;\n]/).forEach((nome) => { if (_n(nome)) lega(n, perNome[_n(nome)]); });
      });
    });
    return { nodi: nodi.filter((n) => !_spenti.has(n.tipo)), legami, conta: TIPI.map(([t]) => nodi.filter((n) => n.tipo === t).length) };
  };

  const _open = (d) => {
    if (d.tipo === 'homebrew') { Compendio.openHomebrew(d.ref); return; }
    WikiSections.goto(d.tipo);
    setTimeout(() => WikiSections.openCard(d.tipo, d.ref), 150);
  };

  const _vuoto = (testo) => { $('grafo-vuoto').textContent = testo; $('grafo-vuoto').hidden = !testo; };

  const render = () => {
    const svg = $('wiki-grafo-svg');
    if (!svg) return;
    if (!svg.clientWidth) { if ($('page-wiki-grafo').classList.contains('active')) setTimeout(render, 100); return; }
    const { nodi, legami, conta } = _build();
    $('grafo-filtri').innerHTML = TIPI.map(([t, nome], i) => conta[i] ? '<button type="button" class="ws-filtro" aria-pressed="' + !_spenti.has(t) + '" onclick="WikiGrafo.filtra(\'' + t + '\')"><i style="background:' + _colore(t) + '"></i>' + nome + '</button>' : '').join('');
    if (_sim) _sim.stop();
    svg.replaceChildren();
    if (typeof d3 === 'undefined') { _vuoto('Per disegnare il grafo serve la connessione a internet.'); return; }
    if (!nodi.length) { _vuoto('Ancora nessuna voce da mostrare. Crea un PNG, un luogo o una nota e comparirà qui.'); return; }
    _vuoto('');
    const W = svg.clientWidth, H = svg.clientHeight, raggio = (d) => Math.min(34, 13 + d.deg * 2);
    const s = d3.select(svg), g = s.append('g');
    const zoom = d3.zoom().scaleExtent([0.15, 4]).on('zoom', (e) => { g.attr('transform', e.transform); svg.style.setProperty('--ws-testo', Math.max(12, 9.5 / e.transform.k) + 'px'); });
    s.call(zoom).on('dblclick.zoom', null);
    const linee = g.append('g').selectAll('line').data(legami).enter().append('line').style('stroke', 'var(--text-muted)').attr('stroke-width', 1.5).attr('opacity', 0.55);
    const punti = g.append('g').selectAll('g').data(nodi).enter().append('g').attr('class', 'ws-nodo').attr('tabindex', 0).attr('role', 'button').attr('aria-label', (d) => d.nome)
      .call(d3.drag()
        .on('start', (e, d) => { if (!e.active) _sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on('end', (e, d) => { if (!e.active) _sim.alphaTarget(0); d.fx = null; d.fy = null; }))
      .on('click', (e, d) => _open(d))
      .on('keydown', (e, d) => { if (e.key === 'Enter') _open(d); });
    punti.append('circle').attr('r', raggio).attr('fill', (d) => _colore(d.tipo)).style('stroke', 'var(--bg-primary)').attr('stroke-width', 2);
    punti.append('text').attr('text-anchor', 'middle').attr('dy', (d) => raggio(d) + 15).text((d) => d.nome.length > 22 ? d.nome.slice(0, 20) + '…' : d.nome);
    const muovi = () => {
      linee.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      punti.attr('transform', (d) => 'translate(' + d.x + ',' + d.y + ')');
    };
    _sim = d3.forceSimulation(nodi)
      .force('link', d3.forceLink(legami).distance(110).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-380).distanceMax(500))
      .force('x', d3.forceX(0).strength(W < H ? 0.12 : 0.05))
      .force('y', d3.forceY(0).strength(W < H ? 0.05 : 0.12))
      .force('collision', d3.forceCollide((d) => raggio(d) + 24))
      .stop();
    // Si dispone prima di mostrarlo, poi si inquadra tutto
    _sim.tick(220);
    muovi();
    _sim.on('tick', muovi);
    const xs = nodi.map((d) => d.x), ys = nodi.map((d) => d.y), x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 45, y1 = Math.max(...ys) + 60;
    const k = Math.min(1.3, W / (x1 - x0), H / (y1 - y0));
    s.call(zoom.transform, d3.zoomIdentity.translate(W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2).scale(k));
  };

  const filtra = (t) => { _spenti.has(t) ? _spenti.delete(t) : _spenti.add(t); render(); };
  const apri = () => { App.navigateTo('wiki-grafo'); for (let e = $('page-wiki-grafo'); e; e = e.parentElement) e.scrollTop = 0; render(); };
  document.addEventListener('campagna-cambiata', () => { if (_sim) _sim.stop(); $('wiki-grafo-svg')?.replaceChildren(); });

  return { apri, render, filtra, _build };
})();

const WikiTemplate = (() => {
  const _esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let _aperto = null;   // id del template che si sta modificando
  let _scelta = false;  // finestra aperta da una scheda, per scegliere

  const _pred = () => WikiDM._predefiniti();
  const _miei = () => App.getActiveCampaign()?.wiki?.templates || [];
  const lista = () => { const m = _miei(); return [...m.filter((t) => !t.builtin), ..._pred().map((b) => m.find((t) => t.id === b.id) || b)]; };
  const _salva = (templates) => { const c = App.getActiveCampaign(); App.saveActiveCampaign({ wiki: { ...(c.wiki || { lore: [], sessioni: [] }), templates } }); };
  // Nella scheda il nome c'e' gia': via il titolo iniziale e i collegamenti vuoti
  const _pulito = (html) => String(html || '').replace(/^\s*<h1>[\s\S]*?<\/h1>\s*/i, '').replace(/\[\[[^\]]*\]\]/g, '');

  const _finestra = (titolo, corpo, piede) => {
    chiudi();
    const m = document.createElement('div');
    m.className = 'modal-overlay'; m.id = 'wt-modal'; m.style.display = 'flex';
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + _esc(titolo) + '" style="max-width:640px;"><div class="modal-header"><h2 style="font-family:var(--font-display);font-size:1.1rem;">' + _esc(titolo) + '</h2>' +
      '<button type="button" class="btn btn-ghost btn-icon" onclick="WikiTemplate.chiudi()" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
      '<div class="modal-body" style="max-height:66vh;overflow-y:auto;">' + corpo + '</div><div class="modal-footer">' + piede + '</div></div>';
    document.body.appendChild(m);
  };
  const chiudi = () => { document.getElementById('wt-modal')?.remove(); };

  const _righe = (azione) => lista().map((t) => '<button type="button" class="ws-riga" onclick="WikiTemplate.' + azione + '(\'' + _esc(t.id) + '\')"><strong>' + _esc(t.nome) + '</strong><span>' + (t.builtin ? 'Già pronto' : 'Tuo') + '</span></button>').join('');

  const apri = () => {
    _scelta = false;
    _finestra('Template', '<p class="text-muted text-sm" style="margin:0 0 12px;line-height:1.55;">Testi già impostati per le tue note. Toccane uno per cambiarlo. Per usarli: apri una scheda della Wiki, premi Modifica e poi "Usa un template" nelle Note libere.</p>' + _righe('modifica'),
      '<button type="button" class="btn btn-primary" onclick="WikiTemplate.nuovo()">+ Nuovo template</button>');
  };
  const scegli = () => { _scelta = true; _finestra('Scegli un template', _righe('usa'), '<button type="button" class="btn btn-ghost" onclick="WikiTemplate.chiudi()">Annulla</button>'); };

  const usa = (id) => {
    const t = lista().find((x) => x.id === id), ed = document.getElementById('ws-editor-free');
    chiudi();
    if (!t || !ed) return;
    // Se c'e' gia' del testo il template va sotto, non al suo posto
    const vuoto = !ed.textContent.trim() && !ed.querySelector('img');
    ed.innerHTML = (vuoto ? '' : ed.innerHTML) + _pulito(t.contenuto);
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    Toast.show(vuoto ? 'Template inserito' : 'Template aggiunto sotto al testo che c\'era', 'success');
  };

  const _editor = (t) => {
    _aperto = t.id;
    const base = _pred().find((b) => b.id === t.id), cambiato = base && _miei().some((x) => x.id === t.id && (x.contenuto !== base.contenuto || x.nome !== base.nome));
    _finestra(t.id ? 'Modifica template' : 'Nuovo template',
      '<div class="form-group"><label class="form-label" for="wt-nome">Nome</label><input id="wt-nome" class="form-input" autocomplete="off" value="' + _esc(t.nome) + '" placeholder="es. Taverna, Prigioniero, Rituale"></div>' +
      '<div class="form-group"><div class="form-label">Testo</div><div id="wt-corpo" contenteditable="true" spellcheck="true" data-placeholder="Scrivi titoli e voci da riempire ogni volta" style="min-height:200px;padding:12px 16px;font-size:0.9rem;line-height:1.7;outline:none;border:1px solid var(--border);border-radius:var(--radius-md);">' + _pulito(t.contenuto) + '</div></div>',
      (t.id && !base ? '<button type="button" class="btn btn-ghost" style="color:var(--danger-text);margin-right:auto;" onclick="WikiTemplate.elimina()">Elimina</button>' : '') +
      (cambiato ? '<button type="button" class="btn btn-ghost" style="margin-right:auto;" onclick="WikiTemplate.ripristina()">Riporta all\'originale</button>' : '') +
      '<button type="button" class="btn btn-ghost" onclick="WikiTemplate.apri()">Annulla</button><button type="button" class="btn btn-primary" onclick="WikiTemplate.salva()">Salva</button>');
  };
  const modifica = (id) => { const t = lista().find((x) => x.id === id); if (t) _editor(t); };
  const nuovo = () => _editor({ id: '', nome: '', contenuto: '' });
  const salva = () => {
    const nome = document.getElementById('wt-nome').value.trim(), contenuto = document.getElementById('wt-corpo').innerHTML;
    if (!nome) { Toast.show('Dai un nome al template', 'warning'); document.getElementById('wt-nome').focus(); return; }
    const m = [..._miei()], i = m.findIndex((t) => t.id === _aperto), prima = lista().find((t) => t.id === _aperto);
    const t = { id: 'tpl_' + Date.now(), icona: '', builtin: false, ...prima, nome, contenuto, aggiornatoAt: Date.now() };
    if (i >= 0) m[i] = t; else m.push(t);
    _salva(m);
    Toast.show('Template salvato', 'success');
    apri();
  };
  const elimina = () => {
    const id = _aperto, t = _miei().find((x) => x.id === id);
    openConfirmModal('Eliminare "' + (t?.nome || '') + '"?', 'Le note in cui l\'hai già usato restano come sono.', () => { _salva(_miei().filter((x) => x.id !== id)); apri(); });
  };
  const ripristina = () => { const b = _pred().find((x) => x.id === _aperto); _salva(_miei().map((x) => x.id === b.id ? { ...b, aggiornatoAt: Date.now() } : x)); modifica(b.id); Toast.show('Template riportato all\'originale', 'success'); };

  return { apri, scegli, usa, modifica, nuovo, salva, elimina, ripristina, chiudi, lista };
})();

(() => {
  const st = document.createElement('style');
  st.textContent = `
    #page-wiki-grafo.active { display:flex; flex-direction:column; align-items:stretch; text-align:left; gap:12px; padding:20px; height:calc(100vh - var(--header-height)); height:auto; min-height:calc(100dvh - var(--header-height)); }
    #page-wiki-grafo > * { width:100%; max-width:none; margin:0; padding:0; }
    .ws-testa { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
    .ws-testa h1 { font-family:var(--font-display); font-size:1.6rem; margin:0; margin-right:auto; }
    #grafo-filtri { display:flex; flex-wrap:wrap; gap:6px; }
    .ws-filtro { display:inline-flex; align-items:center; gap:7px; min-height:36px; padding:0 13px; border:1px solid var(--border); border-radius:999px; background:var(--bg-card); color:var(--text-primary); font:inherit; font-size:0.84rem; cursor:pointer; }
    .ws-filtro i { width:11px; height:11px; border-radius:50%; }
    .ws-filtro[aria-pressed="false"] { background:transparent; color:var(--text-muted); text-decoration:line-through; }
    .ws-filtro[aria-pressed="false"] i { opacity:0.3; }
    .ws-tela { position:relative; flex:1; min-height:min(480px, 70vh); border:1px solid var(--border); border-radius:18px; overflow:hidden; background:var(--bg-card); }
    #wiki-grafo-svg { position:absolute; inset:0; width:100%; height:100%; display:block; cursor:grab; touch-action:none; }
    .ws-nodo { cursor:pointer; }
    .ws-nodo text { fill:var(--text-primary); font-size:var(--ws-testo, 12px); paint-order:stroke; stroke:var(--bg-card); stroke-width:4px; stroke-linejoin:round; }
    #grafo-vuoto { position:absolute; inset:0; display:grid; place-items:center; padding:24px; text-align:center; color:var(--text-secondary); }
    #grafo-vuoto[hidden] { display:none; }
    @media (max-width:600px) { #page-wiki-grafo.active { padding:14px; } .ws-testa h1 { flex-basis:100%; } }
    .ws-riga { display:flex; align-items:center; justify-content:space-between; gap:12px; width:100%; min-height:48px; padding:8px 14px; margin-bottom:6px; border:1px solid var(--border); border-radius:12px; background:var(--bg-card); color:var(--text-primary); font:inherit; text-align:left; cursor:pointer; }
    .ws-riga:hover { background:var(--bg-tertiary); }
    .ws-riga span { font-size:0.78rem; color:var(--text-muted); flex-shrink:0; }`;
  document.head.appendChild(st);
})();
