/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   TELECOMANDO.JS — La finestra a parte con cui il master comanda lo
   Schermo del tavolo (js/schermo-tavolo.js) mentre nell'app fa altro.

   Non carica l'app e non salva niente: una seconda copia aperta potrebbe
   salvare sopra la campagna. Riceve dall'app i pezzi gia' disegnati e le
   rimanda i comandi (BroadcastChannel, stesso browser, senza internet).
   ============================================================ */
(() => {
  const $ = (id) => document.getElementById(id);
  const bc = new BroadcastChannel('pgs-telecomando');
  let app = '', ultimo = 0, collegato = false, scheda = 'mostra', attesa = null;

  $('tc').innerHTML = '<div id="tc-stacco" class="st-esito" role="status">Apri la tua campagna in Pocket GM Screen, nello stesso browser: il telecomando si collega da solo.</div>' +
    '<div id="tc-tutto" hidden><h1 id="tc-nome"></h1><div class="st-anteprima"><iframe title="Anteprima di quello che vedono i giocatori" tabindex="-1" src="tavolo/anteprima/"></iframe></div><div id="tc-vedono"></div><p id="tc-esito" class="st-esito" role="status" hidden></p>' +
    '<div class="st-schede"><span role="tablist">' + [['mostra', 'Immagini'], ['wiki', 'Wiki'], ['doc', 'Documenti e negozi'], ['testo', 'Testo'], ['orologi', 'Orologi'], ['altro', 'Turni e tempo']].map(([k, t]) => '<button type="button" role="tab" class="btn" data-scheda="' + k + '">' + t + '</button>').join('') + '</span></div>' +
    '<div data-parte="mostra"><div class="st-strumenti"><input id="tc-cerca" class="form-input" autocomplete="off" placeholder="Cerca un\'immagine" aria-label="Cerca un\'immagine"><label class="btn btn-secondary" style="cursor:pointer;">Dal dispositivo<input id="tc-file" type="file" accept="image/*" hidden></label></div>' +
    '<label class="st-check"><input type="checkbox" id="tc-connome"> Scrivi anche il nome sotto l\'immagine</label><label class="st-check"><input type="checkbox" id="tc-piu"> Più immagini insieme, fino a 4</label><div id="tc-elenco"></div><p id="tc-niente" hidden>Nessuna immagine con questo nome.</p></div>' +
    '<div data-parte="testo"><select id="tc-testi" class="form-select" aria-label="Riprendi un testo già scritto"></select><input id="tc-titolo" class="form-input" autocomplete="off" placeholder="Titolo (facoltativo)" aria-label="Titolo"><textarea id="tc-testo" class="form-input" rows="7" placeholder="Una lettera, un indovinello, un\'iscrizione..." aria-label="Testo da mostrare"></textarea><button type="button" class="btn btn-primary" id="tc-manda">Mostra</button></div>' +
    '<div data-parte="orologi" id="tc-orologi"></div><div data-parte="wiki" data-wiki id="tc-wiki"></div><div data-parte="doc" id="tc-doc"></div><div data-parte="altro" id="tc-altro"></div></div>';
  const st = document.createElement('style');
  st.textContent = `
    body { min-height:100vh; } #tc { max-width:900px; margin:0 auto; padding:16px 16px 40px; }
    #tc [hidden] { display:none !important; }
    #tc h1 { margin:0 0 12px; font-size:1.7rem; line-height:1.15; }
    #tc .btn { min-height:44px; padding:10px 16px; font-size:0.92rem; } #tc .btn.ot-via { min-height:36px; padding:0; }
    #tc .form-input, #tc .form-select { min-height:44px; font-size:1rem; }
    #tc-vedono { position:sticky; top:0; z-index:5; padding:8px 0; background:var(--bg-primary); }
    #tc-vedono .st-visti { max-height:34vh; overflow-y:auto; }
    [data-parte="testo"] { display:grid; gap:10px; justify-items:start; } [data-parte="testo"] :is(.form-input, .form-select) { width:100%; }`;

  const vai = (k) => { scheda = k; document.querySelectorAll('[data-parte]').forEach((e) => { e.hidden = e.dataset.parte !== k; }); document.querySelectorAll('[data-scheda]').forEach((b) => { const s = b.dataset.scheda === k; b.className = 'btn ' + (s ? 'st-attiva' : 'btn-ghost'); b.setAttribute('aria-selected', s); }); };
  document.querySelectorAll('[data-scheda]').forEach((b) => { b.onclick = () => vai(b.dataset.scheda); });

  const stacco = () => { collegato = false; app = ''; ultimo = 0; $('tc-stacco').hidden = false; $('tc-tutto').hidden = true; };
  const fai = (nome, ...con) => {
    bc.postMessage({ per: app, fai: nome, con });
    // Ogni comando torna indietro come nuovo stato: se non torna, l'app e' chiusa
    clearTimeout(attesa); attesa = setTimeout(stacco, nome === 'daFileScelto' ? 15000 : 4000);
  };
  const cerca = () => {
    const q = $('tc-cerca').value.trim().toLowerCase(); let n = 0;
    $('tc-elenco').querySelectorAll('[data-gruppo]').forEach((g) => { let m = 0; g.querySelectorAll('.st-voce').forEach((b) => { b.hidden = !b.textContent.toLowerCase().includes(q); if (!b.hidden) m++; }); g.hidden = !m; n += m; });
    $('tc-niente').hidden = !q || n > 0;
  };

  // I pezzi arrivano con gli stessi pulsanti dell'app: qui ogni chiamata diventa un comando
  let daEliminare = '';
  const qui = {
    nuovoOrologio: (dove) => { const n = $(dove + '-nome'), nome = n.value.trim(); if (!nome) { n.focus(); return; } const max = $(dove + '-max').value; n.value = ''; fai('aggiungiOrologio', nome, max); },
    // Due tocchi: la finestra di conferma si aprirebbe nell'app, dove non si vede
    elimina: (id) => {
      if (daEliminare === id) { daEliminare = ''; fai('eliminaSubito', id); return; }
      daEliminare = id; const b = [...document.querySelectorAll('.ot-via')].find((x) => x.getAttribute('onclick').includes("'" + id + "'"));
      if (b) { b.style.cssText = 'width:auto;padding:0 12px;border-radius:999px;background:var(--text-primary);color:var(--bg-primary);'; b.textContent = 'Elimina?'; b.setAttribute('aria-label', 'Conferma: elimina'); const h = b; setTimeout(() => { if (daEliminare === id && h.isConnected) { daEliminare = ''; $('tc-orologi').innerHTML = orologiHTML; } }, 4000); }
    },
  };
  window.SchermoTavolo = new Proxy({}, { get: (_, k) => qui[k] || ((...a) => fai(k, ...a)) });

  let orologiHTML = '', testi = [];
  bc.onmessage = (e) => {
    const m = e.data;
    if (m?.via || m?.vuoto) { if (m.da === app) { clearTimeout(attesa); stacco(); } return; }
    if (m?.mini) { if (m.da === app) $('tc-doc').querySelectorAll('[data-mini]').forEach((e) => { if (e.dataset.mini === m.mini) e.src = m.img; }); return; }
    if (!m || !m.vedono) return;
    // Due schede dell'app aperte: si segue quella usata per ultima
    if (m.da !== app) { if (m.quando < ultimo) return; app = m.da; if (m.elenco === undefined) bc.postMessage('ciao'); }
    ultimo = m.quando;
    clearTimeout(attesa);
    if (m.css) st.textContent = m.css + st.textContent.slice(st.textContent.indexOf('\n    body {'));
    Object.entries(m.tema).forEach(([k, v]) => { if (v) document.documentElement.dataset[k] = v; });
    if (!collegato) { collegato = true; $('tc-stacco').hidden = true; $('tc-tutto').hidden = false; }
    $('tc-nome').textContent = m.nome; document.title = 'Telecomando: ' + m.nome;
    $('tc-vedono').innerHTML = m.vedono;
    $('tc-esito').textContent = m.esito; $('tc-esito').hidden = !m.esito;
    if (m.orologi !== orologiHTML) {
      const nome = $('tco-nome')?.value || '', max = $('tco-max')?.value;
      orologiHTML = m.orologi; daEliminare = ''; $('tc-orologi').innerHTML = m.orologi;
      const i = $('tco-nome'); if (i) i.value = nome; if (max) $('tco-max').value = max;
    }
    if (m.elenco !== undefined) { $('tc-elenco').innerHTML = m.elenco; cerca(); }
    $('tc-elenco').querySelectorAll('.st-voce').forEach((b) => b.classList.toggle('ora', m.ora.includes(b.dataset.voce)));
    $('tc-connome').checked = m.conNome; $('tc-piu').checked = m.piu;
    if ($('tc-altro').innerHTML !== m.altro) $('tc-altro').innerHTML = m.altro;
    if (m.doc !== undefined) $('tc-doc').innerHTML = m.doc;
    if (m.wiki !== undefined) {
      const v = $('tc-wiki').querySelector('.st-cercawiki'), q = v?.value || '', fuoco = v && document.activeElement === v;
      $('tc-wiki').innerHTML = m.wiki;
      const n = $('tc-wiki').querySelector('.st-cercawiki'); if (n && q) { n.value = q; n.dispatchEvent(new Event('input')); } if (n && fuoco) n.focus();
    }
    // Le miniature delle schede sono le stesse immagini gia' arrivate con l'elenco
    if (m.wiki !== undefined || m.elenco !== undefined) $('tc-wiki').querySelectorAll('[data-da]').forEach((e) => { const i = [...$('tc-elenco').querySelectorAll('.st-voce')].find((b) => b.dataset.voce === e.dataset.da)?.querySelector('img'); if (i) e.src = i.src; });
    if (m.testi) { testi = m.testi; $('tc-testi').innerHTML = m.testiHTML; }
  };

  $('tc-cerca').oninput = cerca;
  $('tc-wiki').addEventListener('cerca', (e) => { const q = e.detail.trim().toLowerCase(); e.currentTarget.querySelectorAll('details[data-gruppo]').forEach((d) => { let n = 0; d.querySelectorAll('[data-cerca]').forEach((b) => { b.hidden = !b.dataset.cerca.includes(q); if (!b.hidden) n++; }); d.hidden = !n; d.open = !!q; }); });
  $('tc-connome').onchange = (e) => fai('nomeSiNo', e.target.checked);
  $('tc-piu').onchange = (e) => fai('piuSiNo', e.target.checked);
  $('tc-testi').onchange = (e) => { const t = testi[e.target.value]; if (t) { $('tc-titolo').value = t.titolo; $('tc-testo').value = t.testo; } };
  $('tc-file').onchange = (e) => { const f = e.target.files[0]; if (f) fai('daFileScelto', f); e.target.value = ''; };
  $('tc-manda').onclick = () => { const t = $('tc-testo').value.trim(); if (!t) { $('tc-testo').focus(); return; } fai('testo', $('tc-titolo').value.trim(), t); };
  document.head.appendChild(st);
  vai('mostra');
  addEventListener('pagehide', () => bc.postMessage('addio'));
  addEventListener('pageshow', () => bc.postMessage('ciao'));
  setInterval(() => { if (!collegato) bc.postMessage('ciao'); }, 2000);
})();
