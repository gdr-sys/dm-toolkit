/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
// ══════════════════════════════════════════════════════════════
// CONDIVIDI CON I GIOCATORI
// Dalla scheda di una voce della Wiki (PNG, luogo, fazione...) il master sceglie a quali
// giocatori collegati con Pocket Hero mostrarla, se con l'immagine e con quali campi,
// più una nota scritta per loro. Tutto resta qui: in Firebase va solo una copia di testo
// in campagne/<codice>/pg_live/<giocatore>/condivisi/<voce>, che Pocket Hero legge dal vivo
// (solo con internet, senza salvarla) e che sparisce quando il master smette di condividere.
// Le immagini non vanno mai su Firebase: si condivide il link di Google Drive, se c'è.
// ══════════════════════════════════════════════════════════════
const Condividi = (() => {
  let stato = null; // { type, id, item, cfg, scelta }

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const chiave = (type, id) => (type + '_' + id).replace(/[.#$\[\]\/]/g, '-');
  const codice = () => { try { return (typeof FirebaseSync !== 'undefined' && FirebaseSync.getCampCode && FirebaseSync.getCampCode()) || ''; } catch (e) { return ''; } };
  const db = () => (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length) ? firebase.database() : null;

  // Testo semplice da un campo (le note sono HTML dell'editor)
  const testo = (v) => {
    if (v == null || typeof v === 'object') return '';
    const d = document.createElement('div');
    d.innerHTML = String(v).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n');
    return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  };

  const scelte = () => { const c = App.getActiveCampaign(); return (c && c.condivisioni) || {}; };
  const salvaScelte = (tutte) => App.saveActiveCampaign({ condivisioni: tutte });

  // ── Finestra ──
  const finestra = () => {
    let o = document.getElementById('modal-condividi');
    if (o) return o;
    o = document.createElement('div');
    o.className = 'modal-overlay hidden'; o.id = 'modal-condividi'; o.style.display = 'none';
    o.innerHTML = '<div class="modal" style="max-width:520px;" role="dialog" aria-modal="true" aria-labelledby="cdv-titolo">' +
      '<div class="modal-header"><h2 id="cdv-titolo" style="font-family:var(--font-display);font-size:1.1rem;">Mostra ai giocatori</h2>' +
      '<button class="btn btn-ghost btn-icon" type="button" onclick="Modal.close(\'condividi\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
      '<div class="modal-body cdv-corpo"></div>' +
      '<div class="modal-footer cdv-piede"></div></div>';
    document.body.appendChild(o);
    return o;
  };

  // Un documento dello Scrittoio è una voce Lore con l'immagine dentro il testo
  const documento = (type, item) => {
    if (type !== 'lore') return null;
    const n = ((App.getActiveCampaign()?.wiki || {}).lore || []).find(x => x.id === item.id); if (!n) return null;
    const d = new DOMParser().parseFromString(n.contenuto || '', 'text/html');
    return { doc: !!n.scrittoio, img: n.scrittoio ? (d.querySelector('img')?.getAttribute('src') || '') : '' };
  };
  let ferma = false; // aperta da una lista: dopo non si va alla scheda della Wiki
  const apri = (type, id, daLista) => {
    ferma = !!daLista;
    const cfg = WikiSections._getCfg(type);
    const camp = App.getActiveCampaign();
    let item = cfg && cfg.getData(camp).find(x => x.id === id);
    if (!item) return;
    const doc = documento(type, item);
    if (doc && doc.img && !item.immagine) item = { ...item, immagine: doc.img };
    const prima = scelte()[chiave(type, id)];
    // Di partenza: nessun giocatore, immagine sì, i campi brevi e descrittivi, mai i segreti
    const campiOk = [...(type === 'lore' ? [{ key: 'contenuto', label: 'Il testo', type: 'long' }] : []), ...cfg.fields].filter(f => f.type !== 'separator' && testo(item[f.key]));
    stato = {
      type, id, item, cfg, campiOk, doc: !!(doc && doc.doc),
      scelta: prima ? { pg: [...(prima.pg || [])], img: prima.img !== false, campi: [...(prima.campi || [])], nota: prima.nota || '' }
        : doc && doc.doc ? { pg: [], img: true, campi: ['contenuto'], nota: '' }
        : { pg: [], img: true, campi: campiOk.filter(f => f.key !== 'contenuto').filter(f => ['short', 'select', 'long'].includes(f.type) && !/segret|note_dm|gancio|tattich/i.test(f.key)).slice(0, 3).map(f => f.key), nota: '' },
    };
    disegna();
    Modal.open('condividi');
  };

  const giocatori = () => (typeof PgDaScheda !== 'undefined' && PgDaScheda.giocatori) ? PgDaScheda.giocatori() : [];

  const disegna = () => {
    const o = finestra(), s = stato; if (!s) return;
    const corpo = o.querySelector('.cdv-corpo'), piede = o.querySelector('.cdv-piede');
    const pg = giocatori();
    o.querySelector('#cdv-titolo').textContent = 'Mostra ai giocatori: ' + (s.item.nome || 'senza nome');
    if (!codice()) {
      corpo.innerHTML = '<p class="text-secondary">Per mostrare le voci ai giocatori la campagna deve essere condivisa (Collabora) e i giocatori devono collegare la loro scheda di Pocket Hero con il codice della campagna.</p>';
      piede.innerHTML = '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'condividi\')">Chiudi</button>';
      return;
    }
    const img = s.item.immagine;
    const haImg = !!img;
    const imgLink = typeof img === 'string' && (/^https?:/.test(img) || (!/^(data:|blob:|idb)/.test(img) && /\.(webp|png|jpe?g|gif|avif|svg)(\?|$)/i.test(img)));
    const drive = typeof DriveBackup !== 'undefined' && DriveBackup.isConnected && DriveBackup.isConnected();
    corpo.innerHTML =
      '<div class="cdv-sez"><div class="cdv-et">A chi</div>' +
      (pg.length ? '<div class="cdv-scelte">' + pg.map(g => '<label class="cdv-check"><input type="checkbox" data-pg="' + esc(g.slug) + '"' + (s.scelta.pg.includes(g.slug) ? ' checked' : '') + '> ' + esc(g.nome) + '</label>').join('') + '</div>'
        : '<p class="text-muted text-sm">Nessun giocatore ha ancora collegato la sua scheda di Pocket Hero a questa campagna. Lo fa dalle Impostazioni di Pocket Hero con il codice ' + esc(codice()) + '.</p>') +
      '</div>' +
      (haImg ? '<div class="cdv-sez"><label class="cdv-check"><input type="checkbox" id="cdv-img"' + (s.scelta.img ? ' checked' : '') + '> Mostra l\'immagine</label>' +
        (!imgLink ? '<p class="text-muted text-sm" style="margin:4px 0 0;">' + (drive ? 'L\'immagine viene caricata su Google Drive e condivisa con il link.' : 'L\'immagine è solo su questo dispositivo: collega Google Drive (Impostazioni) per mostrarla. Le immagini non passano da Firebase.') + '</p>' : '') + '</div>' : '') +
      '<div class="cdv-sez"><div class="cdv-et">Cosa vedono</div>' +
      (s.campiOk.length ? '<div class="cdv-scelte cdv-campi">' + s.campiOk.map(f => '<label class="cdv-check' + (f.type === 'secret' ? ' cdv-segreto' : '') + '"><input type="checkbox" data-campo="' + esc(f.key) + '"' + (s.scelta.campi.includes(f.key) ? ' checked' : '') + '> ' + esc(f.label) + (f.type === 'secret' ? ' (segreto)' : '') + '</label>').join('') + '</div>' : '<p class="text-muted text-sm">Questa voce non ha campi compilati: si vede solo il nome.</p>') +
      '</div>' +
      '<div class="cdv-sez"><label class="cdv-et" for="cdv-nota">Nota per i giocatori (facoltativa)</label>' +
      '<textarea id="cdv-nota" class="form-input" rows="3" placeholder="Cosa sanno di questa voce, con parole tue">' + esc(s.scelta.nota) + '</textarea></div>';
    corpo.querySelectorAll('[data-pg]').forEach(c => c.addEventListener('change', () => { const k = c.dataset.pg; s.scelta.pg = c.checked ? [...new Set([...s.scelta.pg, k])] : s.scelta.pg.filter(x => x !== k); }));
    corpo.querySelectorAll('[data-campo]').forEach(c => c.addEventListener('change', () => { const k = c.dataset.campo; s.scelta.campi = c.checked ? [...new Set([...s.scelta.campi, k])] : s.scelta.campi.filter(x => x !== k); }));
    const ci = corpo.querySelector('#cdv-img'); if (ci) ci.addEventListener('change', () => { s.scelta.img = ci.checked; });
    corpo.querySelector('#cdv-nota').addEventListener('input', ev => { s.scelta.nota = ev.target.value; });
    const giaCondivisa = !!scelte()[chiave(s.type, s.id)];
    piede.innerHTML = (giaCondivisa ? '<button class="btn btn-ghost" type="button" id="cdv-togli" style="margin-right:auto;">Non mostrare più</button>' : '') +
      '<button class="btn btn-ghost" type="button" onclick="Modal.close(\'condividi\')">Annulla</button>' +
      '<button class="btn btn-primary" type="button" id="cdv-ok"' + (pg.length ? '' : ' disabled') + '>' + (giaCondivisa ? 'Aggiorna' : 'Mostra') + '</button>';
    piede.querySelector('#cdv-ok').addEventListener('click', conferma);
    const t = piede.querySelector('#cdv-togli'); if (t) t.addEventListener('click', () => { stato.scelta.pg = []; conferma(); });
  };

  // L'immagine da mostrare: un link (mai i dati dell'immagine)
  const linkImmagine = async (img, nome) => {
    if (typeof img !== 'string' || !img) return '';
    // Un file del sito (immagini della campagna di esempio): ha già un indirizzo pubblico
    if (!/^(https?:|data:|blob:|idb)/.test(img) && /\.(webp|png|jpe?g|gif|avif|svg)(\?|$)/i.test(img)) { try { return new URL(img, location.href).href; } catch (e) { return ''; } }
    if (/^https?:/.test(img)) return (typeof DriveBackup !== 'undefined' && DriveBackup.toEmbeddableUrl) ? DriveBackup.toEmbeddableUrl(img) : img;
    if (img.startsWith('data:image') && typeof DriveBackup !== 'undefined' && DriveBackup.isConnected && DriveBackup.isConnected()) {
      try {
        const u = await DriveBackup.uploadImage(img, nome || 'condivisa');
        if (typeof u === 'string' && /^https?:/.test(u)) return DriveBackup.toEmbeddableUrl ? DriveBackup.toEmbeddableUrl(u) : u;
      } catch (e) {}
    }
    return '';
  };

  const conferma = async () => {
    const s = stato; if (!s) return;
    const d = db(), code = codice();
    if (!d || !code) { Toast.show('Serve la campagna condivisa e internet', 'warning'); return; }
    const k = chiave(s.type, s.id);
    const tutte = { ...scelte() };
    const prima = (tutte[k] && tutte[k].pg) || [];
    const voce = {
      tipo: s.doc ? 'Documento' : (s.cfg.label || s.type),
      nome: s.item.nome || '',
      immagine: s.scelta.img ? await linkImmagine(s.item.immagine, s.item.nome) : '',
      campi: s.campiOk.filter(f => s.scelta.campi.includes(f.key)).map(f => ({ et: f.label, testo: testo(s.item[f.key]).replace(/(^|\s)@(\S)/g, '$1$2') })),
      nota: (s.scelta.nota || '').trim(),
      at: Date.now(),
    };
    try {
      // Chi non è più scelto la perde; chi è scelto riceve la versione aggiornata
      await Promise.all([
        ...prima.filter(p => !s.scelta.pg.includes(p)).map(p => d.ref('campagne/' + code + '/pg_live/' + p + '/condivisi/' + k).remove()),
        ...s.scelta.pg.map(p => d.ref('campagne/' + code + '/pg_live/' + p + '/condivisi/' + k).set(voce)),
      ]);
    } catch (e) { Toast.show('Non sono riuscito a condividere: controlla la connessione', 'error'); return; }
    if (s.scelta.pg.length) tutte[k] = { pg: s.scelta.pg, img: s.scelta.img, campi: s.scelta.campi, nota: s.scelta.nota, at: voce.at };
    else delete tutte[k];
    salvaScelte(tutte);
    Modal.close('condividi');
    const nomi = giocatori().filter(g => s.scelta.pg.includes(g.slug)).map(g => g.nome);
    Toast.show(nomi.length ? 'Ora ' + nomi.join(', ') + ' ' + (nomi.length > 1 ? 'vedono' : 'vede') + ' ' + voce.nome : voce.nome + ' non è più mostrato', 'success');
    if (!ferma) try { WikiSections.openCard(s.type, s.id); } catch (e) {}
  };

  // Per il pulsante nella scheda: "Condividi" oppure "Condiviso con 2"
  const etichetta = (type, id) => {
    const x = scelte()[chiave(type, id)];
    return x && x.pg && x.pg.length ? 'Mostrato a ' + x.pg.length : 'Mostra ai giocatori';
  };

  return { apri, etichetta, linkImmagine };
})();
