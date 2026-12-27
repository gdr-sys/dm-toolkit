/* Famiglia Pocket — © 2026 Noemi Marcolini. Tutti i diritti riservati. */
/* ============================================================
   CREA-IMMAGINE.JS — Lo stesso file in Pocket GM Screen e Pocket Hero.
   Una finestra che aiuta a descrivere un'immagine: a sinistra lo stile,
   scelto guardando un esempio vero; a destra poche domande su cosa si
   deve vedere, l'inquadratura e la luce. Il testo pronto si compone da
   solo e si copia in ChatGPT, Gemini o in un altro programma; quando
   l'immagine e' pronta si carica da qui.
   Nessuna IA nell'app: non parte niente verso l'esterno.
   CreaImmagine.apri({ tipo, nome, campi, stile, suStile, suCampo, carica })
   Esempi: img/stili/<png|luogo>-<stile>.webp
   ============================================================ */

const CreaImmagine = (() => {
  const STILI = [
    ['olio', 'Dipinto a olio', 'Luce calda e ombre profonde, come un quadro antico.', 'dipinto a olio su tela, pennellate visibili, colori terrosi e caldi, ombre profonde, come un quadro del Seicento', 'una candela fuori campo'],
    ['manuale', 'Manuale moderno', 'Colori ricchi e tanti dettagli, come nei manuali di oggi.', 'illustrazione fantasy dipinta in digitale, come nei manuali di gioco di oggi, dettagli curati, colori ricchi', 'cinematografica, calda da un lato e fredda dall\'altro'],
    ['inchiostro', 'Inchiostro', 'Bianco e nero, per avventure vecchio stile.', 'disegno a inchiostro nero su carta ingiallita, tratteggio incrociato fitto, nessun colore, come nei vecchi manuali di gioco degli anni Ottanta', ''],
    ['acquerello', 'Acquerello', 'Leggero e sfumato, per fiabe e viaggi.', 'acquerello su carta ruvida, contorni leggeri a matita, colori che sfumano e si mescolano, zone di carta lasciate bianche', 'diffusa e chiara'],
    ['fumetto', 'Fumetto', 'Contorni decisi, per avventure piene d\'azione.', 'illustrazione a fumetti, contorni neri decisi, colori piatti e vivaci, ombre nette', ''],
    ['cupo', 'Realistico cupo', 'Freddo e nebbioso, per storie dell\'orrore.', 'fotografia realistica dal tono cupo, colori spenti, nebbia, fango e materiali consumati, atmosfera dark fantasy', 'bassa e fredda'],
    ['miniatura', 'Miniatura medievale', 'Oro e pergamena, come in un antico manoscritto.', 'miniatura di un manoscritto medievale, figure piatte senza prospettiva, colori a tempera, dettagli in foglia d\'oro, pergamena antica', ''],
    ['anime', 'Animazione giapponese', 'Linee pulite e colori morbidi, per storie luminose.', 'fotogramma di un film di animazione giapponese, linee pulite, colori morbidi, fondale dipinto a mano', 'del tardo pomeriggio'],
  ];
  const LUCI = [['', 'Dello stile'], ['di una sola candela, calda, con ombre lunghe', 'Candela'], ['fredda della luna piena', 'Luna'], ['dorata dell\'alba, radente', 'Alba'], ['livida di un temporale, un lampo lontano', 'Temporale'], ['magica e colorata, che viene dal soggetto stesso', 'Magica']];
  const FORMATI = [['3:4', 'Verticale', 'M7 3h10v18H7z'], ['1:1', 'Quadrata', 'M4 4h16v16H4z'], ['16:9', 'Orizzontale', 'M2 7h20v10H2z']];
  // Per ogni soggetto: le domande [chiave, domanda, esempio, inizio frase], le inquadrature [nome, frase] e il formato di partenza
  const VOLTO = 'M12 11a4 4 0 100-8 4 4 0 000 8z';
  const TIPI = {
    persona: { esempio: 'png', formato: '3:4', apre: 'Ritratto di un personaggio fantasy', domande: [
      ['chi', 'Chi è', 'erborista girovaga, mezzelfa, sui cinquant\'anni', ''], ['aspetto', 'Che aspetto ha', 'capelli grigi raccolti, mantello verde rattoppato', 'Aspetto'], ['aria', 'Che aria ha', 'stanca ma gentile, di chi ne ha viste tante', 'Espressione e atteggiamento'], ['dettaglio', 'Cosa porta con sé', 'una lanterna di ottone e boccette di vetro', 'Con sé ha'], ['sfondo', 'Dove si trova', 'una bottega con mazzi di erbe appesi', 'Ambiente']],
      viste: [['Mezzo busto', 'a mezzo busto, sguardo verso chi guarda'], ['Primo piano', 'primo piano del volto, molto ravvicinato'], ['Figura intera', 'figura intera, dalla testa ai piedi'], ['In azione', 'figura in movimento, posa dinamica, vista leggermente dal basso'], ['Per un gettone', 'volto e spalle al centro, visti di fronte, dentro un cerchio, con spazio intorno']], senza: 'Sfondo semplice e sfumato, che non distragga dal personaggio.' },
    luogo: { esempio: 'luogo', formato: '16:9', apre: 'Luogo di un\'avventura fantasy', domande: [
      ['chi', 'Che posto è', 'un\'antica torre di guardia sopra una scogliera', ''], ['aspetto', 'Cosa si vede', 'mezza crollata, un ponte di pietra stretto che ci arriva', 'Cosa si vede'], ['dettaglio', 'Il particolare che resta in mente', 'una sola finestra illuminata', 'In evidenza'], ['sfondo', 'Che tempo fa', 'mare agitato, nuvole basse', 'Tempo e atmosfera']],
      viste: [['Veduta', 'veduta ampia, il luogo occupa il centro'], ['L\'ingresso', 'vista dell\'ingresso, ad altezza d\'uomo, come appare a chi arriva'], ['L\'interno', 'vista dell\'interno, come appare a chi è appena entrato'], ['Un dettaglio', 'dettaglio ravvicinato che racconta il luogo'], ['Dall\'alto', 'vista dall\'alto, come da una collina vicina']], senza: 'Nessuna persona in primo piano.' },
    gruppo: { esempio: 'png', formato: '1:1', apre: 'Un gruppo di un\'avventura fantasy', domande: [
      ['chi', 'Chi sono', 'i Custodi della Cenere, un culto del vulcano', ''], ['aspetto', 'Come si riconoscono', 'tuniche grigie, il viso segnato di cenere', 'Come si riconoscono'], ['dettaglio', 'Il loro simbolo', 'una fiamma dentro un anello spezzato', 'Simbolo'], ['sfondo', 'Dove si trovano', 'gallerie di roccia nera', 'Ambiente']],
      viste: [['Stemma', 'solo il loro stemma, al centro, simmetrico, su sfondo semplice'], ['Un membro', 'un membro del gruppo a mezzo busto, con i suoi abiti e i suoi segni'], ['Il gruppo', 'quattro membri insieme nel loro ambiente']] },
    oggetto: { esempio: 'png', formato: '1:1', apre: 'Un oggetto di un\'avventura fantasy', domande: [
      ['chi', 'Che oggetto è', 'un amuleto di bronzo', ''], ['aspetto', 'Com\'è fatto', 'tre anelli intrecciati, uno è spezzato', 'Com\'è fatto'], ['dettaglio', 'Il segno che lo rende unico', 'una brace che non si spegne al centro', 'Segno particolare'], ['sfondo', 'Dove si trova', 'su un panno scuro', 'Dove si trova']],
      viste: [['Da solo', 'l\'oggetto da solo al centro, visto di tre quarti'], ['Dove è stato trovato', 'l\'oggetto nel luogo in cui è stato trovato'], ['Tra le mani', 'l\'oggetto tra le mani di chi lo usa, volto fuori campo']], senza: 'Sfondo semplice, l\'oggetto ben staccato.' },
    mostro: { esempio: 'png', formato: '1:1', apre: 'Creatura di un\'avventura fantasy', domande: [
      ['chi', 'Che creatura è', 'un segugio di brace, grande come un cavallo', ''], ['aspetto', 'Che aspetto ha', 'pelo nero, crepe luminose sulla pelle', 'Aspetto'], ['aria', 'Cosa sta facendo', 'annusa l\'aria, pronto a scattare', 'Cosa sta facendo'], ['sfondo', 'Dove si trova', 'una vigna coperta di cenere', 'Ambiente']],
      viste: [['Figura intera', 'creatura intera, vista di tre quarti'], ['In agguato', 'creatura seminascosta nel suo ambiente, vista dal basso'], ['Primo piano', 'primo piano minaccioso del muso'], ['Per un gettone', 'creatura al centro dentro un cerchio, vista di fronte, con spazio intorno']] },
  };

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ico = (d, n = 18) => '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const pul = (v) => String(v || '').replace(/\s+/g, ' ').trim().replace(/[.,;:\s]+$/, '');
  const su = (s) => s ? s[0].toUpperCase() + s.slice(1) : '';
  let o = null, s = null, box = null, prima = null, fine = null;

  // Il testo, a pezzi: [chiave, frase]
  const frasi = () => {
    const t = TIPI[o.tipo], st = STILI.find((x) => x[0] === s.stile), v = t.viste[s.vista], f = [];
    const stemma = v[0] === 'Stemma';
    f.push(['chi', t.apre + (pul(s.campi.chi) ? ': ' + pul(s.campi.chi) : '') + '.']);
    t.domande.slice(1).forEach(([k, , , et]) => { const x = pul(s.campi[k]); if (x && !(stemma && k !== 'dettaglio')) f.push([k, et + ': ' + x + '.']); });
    f.push(['vista', 'Inquadratura: ' + v[1] + '.']);
    if (t.senza && !pul(s.campi.sfondo) && !['In azione', 'Dove è stato trovato', 'L\'interno'].includes(v[0])) f.push(['sfondo', t.senza]);
    const luce = s.luce || st[4]; if (luce && !stemma) f.push(['luce', 'Luce: ' + luce + '.']);
    f.push(['stile', 'Stile: ' + st[3] + '.']);
    f.push(['formato', 'Formato ' + s.formato + '.']);
    f.push(['no', 'Nessuna scritta, nessuna cornice, nessuna firma.']);
    return f;
  };
  const testo = () => frasi().map((x) => x[1]).join(' ');

  const scelte = (k, l, ora, disegno) => '<div class="ci-scelte" role="group">' + l.map(([v, n, d]) => '<button type="button" data-ci="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + (v === ora) + '">' + (disegno ? ico('<path d="' + d + '"/>', 20) : '') + esc(n) + '</button>').join('') + '</div>';
  const disegna = () => {
    const t = TIPI[o.tipo];
    box.innerHTML = '<div class="ci-finestra" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="ci-h"><header class="ci-testa"><h2 id="ci-h">' + (o.nome ? 'L\'immagine di ' + esc(o.nome) : 'Crea un\'immagine') + '</h2><button type="button" class="ci-chiudi" data-ci="chiudi" aria-label="Chiudi">' + ico('<path d="M18 6L6 18M6 6l12 12"/>') + '</button></header>' +
      '<div class="ci-corpo"><section class="ci-vetrina" aria-label="Stile"><figure><img id="ci-grande" alt=""><figcaption><strong id="ci-nome"></strong><span id="ci-detto"></span></figcaption></figure>' +
        '<div class="ci-stili" role="group" aria-label="Scegli lo stile">' + STILI.map((x) => '<button type="button" data-ci="stile" data-v="' + x[0] + '" aria-pressed="false" aria-label="' + x[1] + '" title="' + x[1] + '"><img src="img/stili/' + t.esempio + '-' + x[0] + '.webp" alt="" loading="lazy"></button>').join('') + '</div></section>' +
      '<section class="ci-domande"><h3>Cosa si deve vedere</h3><p>Bastano poche parole per riga. Quello che lasci vuoto lo decide chi disegna.</p>' +
        t.domande.map(([k, d, es]) => '<label class="ci-campo"><span>' + d + '</span><textarea rows="1" data-campo="' + k + '" data-no-editor placeholder="es. ' + esc(es) + '">' + esc(s.campi[k]) + '</textarea></label>').join('') +
        '<h3>Inquadratura</h3>' + scelte('vista', t.viste.map((x, i) => [String(i), x[0]]), String(s.vista)) + '<h3>Luce</h3>' + scelte('luce', LUCI, s.luce) + '<h3>Formato</h3>' + scelte('formato', FORMATI, s.formato, true) +
        '<div class="ci-pronto"><h3>Il testo pronto</h3><p id="ci-testo"></p></div>' +
        (o.carica ? '<div class="ci-carica"><p><strong>L\'immagine è pronta?</strong> Salvala dal programma che l\'ha disegnata e mettila nella scheda.</p><label class="ci-tasto">Carica l\'immagine<input type="file" accept="image/*" data-file></label></div>' : '') +
      '</section></div>' +
      '<footer class="ci-piede"><span id="ci-esito" role="status">Copialo in un programma che crea immagini</span><a class="ci-tasto" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT</a><a class="ci-tasto" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Gemini</a><button type="button" class="ci-tasto forte" data-ci="copia">Copia il testo</button></footer></div>';
    aggiorna(); box.querySelectorAll('textarea').forEach(alto);
  };
  const alto = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const aggiorna = (cambiato) => {
    const x = STILI.find((y) => y[0] === s.stile), q = (i) => box.querySelector(i);
    const src = 'img/stili/' + TIPI[o.tipo].esempio + '-' + x[0] + '.webp';
    if (q('#ci-grande').getAttribute('src') !== src) q('#ci-grande').setAttribute('src', src);
    q('#ci-nome').textContent = x[1]; q('#ci-detto').textContent = x[2];
    [['stile', s.stile], ['vista', String(s.vista)], ['luce', s.luce], ['formato', s.formato]].forEach(([k, v]) => box.querySelectorAll('[data-ci="' + k + '"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))));
    q('#ci-testo').innerHTML = frasi().map(([k, t]) => k === cambiato ? '<mark>' + esc(t) + '</mark>' : esc(t)).join(' ');
  };
  const chiudi = () => { if (!box) return; box.remove(); box = null; document.documentElement.classList.remove('ci-aperta'); document.removeEventListener('keydown', tasti, true); prima?.focus?.(); };
  const tasti = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); chiudi(); }
    if (e.key !== 'Tab') return;
    const l = [...box.querySelectorAll('button, a, textarea, input')].filter((x) => x.getClientRects().length), a = l[0], z = l[l.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  const detto = (t) => { const e = box?.querySelector('#ci-esito'); if (!e) return; e.textContent = t; e.classList.add('vivo'); clearTimeout(fine); fine = setTimeout(() => e.classList.remove('vivo'), 2500); };
  const copia = async () => {
    try { await navigator.clipboard.writeText(testo()); detto('Copiato. Ora incollalo in ChatGPT o Gemini'); }
    catch (e) { const r = document.createRange(); r.selectNodeContents(box.querySelector('#ci-testo')); const g = getSelection(); g.removeAllRanges(); g.addRange(r); detto('Testo selezionato: copialo da qui'); }
  };
  // Al massimo 1024 pixel: le foto intere riempirebbero lo spazio dell'app
  const riduci = async (f) => {
    const u = URL.createObjectURL(f);
    try { const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; }); const k = Math.min(1, 1024 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/webp', .84); return d.startsWith('data:image/webp') ? d : c.toDataURL('image/jpeg', .84); }
    finally { URL.revokeObjectURL(u); }
  };

  const apri = (opz) => {
    chiudi(); prima = document.activeElement; o = opz;
    s = { stile: STILI.some((x) => x[0] === opz.stile) ? opz.stile : 'olio', vista: 0, luce: '', formato: TIPI[opz.tipo].formato, campi: { ...(opz.campi || {}) } };
    box = document.createElement('div'); box.className = 'ci-velo'; document.body.appendChild(box); document.documentElement.classList.add('ci-aperta'); disegna();
    box.addEventListener('click', (e) => {
      if (e.target === box) { chiudi(); return; }
      const b = e.target.closest('[data-ci]'); if (!b) return; const k = b.dataset.ci, v = b.dataset.v;
      if (k === 'chiudi') chiudi(); else if (k === 'copia') copia(); else { s[k] = k === 'vista' ? +v : v; if (k === 'stile') { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); o.suStile?.(v); } aggiorna(k); }
    });
    box.addEventListener('input', (e) => { const k = e.target.dataset.campo; if (!k) return; s.campi[k] = e.target.value; alto(e.target); aggiorna(k); o.suCampo?.(k, e.target.value); });
    box.addEventListener('change', async (e) => { if (!('file' in e.target.dataset) || !e.target.files[0]) return; try { const d = await riduci(e.target.files[0]), c = o.carica; chiudi(); c(d); } catch (x) { detto('Questa immagine non si apre'); } });
    document.addEventListener('keydown', tasti, true);
    box.querySelector('.ci-finestra').focus({ preventScroll: true });
  };

  const st = document.createElement('style');
  st.textContent = `
  .ci-aperta body { overflow:hidden; }
  .ci-velo { --f:var(--fondo, var(--bg-primary)); --fa:var(--fondo-alto, var(--bg-secondary)); --tz:var(--tessera, var(--bg-card)); --cp:var(--campo-bg, var(--campo)); --t1:var(--testo, var(--text-primary)); --t2:var(--testo-medio, var(--text-secondary)); --bo:var(--filo, var(--border)); --sa:var(--sul-ac, var(--ac-t)); --ft1:var(--font-testo, var(--font-body));
    position:fixed; inset:0; z-index:2500; display:grid; place-items:center; padding:24px; background:color-mix(in oklch, var(--f) 72%, transparent); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); color:var(--t1); font-family:var(--ft1); }
  .ci-velo * { box-sizing:border-box; }
  .ci-finestra { width:100%; max-width:1120px; max-height:100%; display:flex; flex-direction:column; overflow:hidden; border-radius:24px; background:var(--fa); }
  .ci-testa { flex:none; display:flex; align-items:center; gap:12px; padding:20px 20px 14px 28px; } .ci-testa h2 { flex:1; min-width:0; margin:0; font:400 clamp(1.5rem, 3vw, 2.1rem)/1.1 var(--font-titoli); letter-spacing:-.01em; color:var(--t1); overflow-wrap:anywhere; }
  .ci-chiudi { flex:none; width:44px; height:44px; min-height:0; padding:0; display:grid; place-items:center; border:0; border-radius:50%; background:color-mix(in oklch, var(--t1) 11%, transparent); color:var(--t1); cursor:pointer; }
  .ci-corpo { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; display:grid; grid-template-columns:minmax(0, 46fr) minmax(0, 54fr); gap:36px; padding:6px 28px 28px; align-items:start; }
  .ci-vetrina { position:sticky; top:0; }
  .ci-vetrina figure { position:relative; margin:0; border-radius:20px; overflow:hidden; background:var(--tz); } .ci-vetrina figure img { display:block; width:100%; aspect-ratio:1; object-fit:cover; max-height:min(52vh, 520px); }
  .ci-vetrina figcaption { position:absolute; inset:auto 0 0; padding:72px 20px 18px; color:#fff; background:linear-gradient(to top, rgb(0 0 0 / .82), rgb(0 0 0 / .5) 45%, transparent); } .ci-vetrina strong { display:block; font:400 1.6rem/1.15 var(--font-titoli); } .ci-vetrina figcaption span { display:block; margin-top:4px; font-size:1rem; line-height:1.4; }
  .ci-stili { display:grid; grid-template-columns:repeat(8, minmax(0,1fr)); gap:8px; padding:12px 3px 3px; } .ci-stili button { min-height:0; padding:0; border:0; border-radius:12px; overflow:hidden; background:var(--tz); cursor:pointer; opacity:.72; } .ci-stili img { display:block; width:100%; aspect-ratio:1; object-fit:cover; } .ci-stili button:hover { opacity:1; } .ci-stili button[aria-pressed="true"] { opacity:1; box-shadow:0 0 0 3px var(--ac); }
  .ci-domande h3 { margin:26px 0 10px; font:400 1.3rem/1.2 var(--font-titoli); color:var(--t1); } .ci-domande > h3:first-child { margin-top:0; } .ci-domande > p { margin:-4px 0 14px; color:var(--t2); line-height:1.5; font-size:1rem; }
  .ci-campo { display:block; margin-bottom:12px; } .ci-campo span { display:block; margin-bottom:5px; font-weight:600; font-size:.95rem; color:var(--t2); }
  .ci-campo textarea { display:block; width:100%; min-height:48px; padding:12px 14px; border:1px solid var(--bo); border-radius:12px; background:var(--cp); color:var(--t1); font:400 1rem/1.45 var(--ft1); resize:none; overflow:hidden; } .ci-campo textarea::placeholder { color:color-mix(in oklch, var(--t2) 78%, transparent); opacity:1; } .ci-campo textarea:focus { outline:2px solid var(--ac); outline-offset:1px; }
  .ci-scelte { display:flex; flex-wrap:wrap; gap:8px; } .ci-scelte button { display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:8px 16px; border:0; border-radius:999px; background:color-mix(in oklch, var(--t1) 10%, transparent); color:var(--t1); font:600 .95rem var(--ft1); cursor:pointer; } .ci-scelte button:hover { background:color-mix(in oklch, var(--t1) 17%, transparent); } .ci-scelte button[aria-pressed="true"] { background:var(--t1); color:var(--f); }
  .ci-pronto { margin-top:28px; padding:20px 22px; border-radius:20px; background:color-mix(in oklch, var(--ac) 13%, var(--tz)); } .ci-pronto h3 { margin:0 0 8px; } .ci-pronto p { margin:0; font-size:1.06rem; line-height:1.65; user-select:text; -webkit-user-select:text; } .ci-pronto mark { background:color-mix(in oklch, var(--ac) 30%, transparent); color:inherit; border-radius:4px; box-decoration-break:clone; -webkit-box-decoration-break:clone; }
  .ci-carica { display:flex; flex-wrap:wrap; align-items:center; gap:12px 20px; margin-top:20px; } .ci-carica p { flex:1 1 240px; margin:0; line-height:1.5; color:var(--t2); } .ci-carica strong { color:var(--t1); } .ci-carica input { position:absolute; opacity:0; width:1px; height:1px; } .ci-carica label:focus-within { outline:2px solid var(--ac); outline-offset:3px; }
  .ci-tasto { position:relative; display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 20px; border:0; border-radius:999px; background:color-mix(in oklch, var(--t1) 11%, transparent); color:var(--t1); font:600 1rem var(--ft1); text-decoration:none; cursor:pointer; white-space:nowrap; } .ci-tasto:hover { background:color-mix(in oklch, var(--t1) 18%, transparent); color:var(--t1); } .ci-tasto.forte { background:var(--ac); color:var(--sa); } .ci-tasto.forte:hover { background:var(--ac); filter:brightness(1.08); }
  .ci-piede { flex:none; display:flex; align-items:center; gap:10px; padding:14px 28px max(14px, env(safe-area-inset-bottom)); background:var(--tz); } #ci-esito { flex:1; min-width:0; line-height:1.35; color:var(--t2); } #ci-esito.vivo { color:var(--t1); font-weight:600; }
  @media (min-width:821px) { .ci-vetrina figure img { max-height:min(44vh, 480px); object-position:center 20%; } .ci-stili { grid-template-columns:repeat(4, minmax(0,1fr)); gap:10px; } .ci-stili img { aspect-ratio:3/2; object-position:center 22%; } }
  .ci-velo :focus-visible { outline:2px solid var(--ac); outline-offset:3px; } .ci-velo .ci-finestra:focus { outline:none; }
  @media (max-width:820px) { .ci-corpo { grid-template-columns:minmax(0,1fr); gap:24px; } .ci-vetrina { position:static; } .ci-vetrina figure img { aspect-ratio:16/11; object-position:center 22%; max-height:none; } }
  @media (max-width:560px) { .ci-velo { padding:0; } .ci-finestra { height:100%; border-radius:0; } .ci-testa { padding:max(14px, env(safe-area-inset-top)) 12px 10px 18px; } .ci-corpo { padding:4px 16px 24px; } .ci-vetrina figure img { aspect-ratio:1/1; max-height:44vh; }
    .ci-stili { display:flex; overflow-x:auto; margin:0 -16px; padding:12px 16px 6px; scrollbar-width:none; scroll-snap-type:x proximity; } .ci-stili button { flex:0 0 72px; scroll-snap-align:center; } .ci-piede { flex-wrap:wrap; padding:10px 16px max(12px, env(safe-area-inset-bottom)); } #ci-esito { flex-basis:100%; text-align:center; font-size:.95rem; } .ci-piede .ci-tasto { padding:10px 16px; } .ci-piede .forte { flex:1; } }
  `;
  document.head.appendChild(st);
  return { apri, chiudi, testo };
})();
