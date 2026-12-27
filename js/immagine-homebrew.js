/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   IMMAGINE-HOMEBREW.JS — L'immagine delle voci homebrew (oggetti
   magici, mostri...): nella scheda, nell'elenco e nella finestra
   Modifica. Rimpicciolita e salvata come i ritratti della Wiki: su
   Drive se collegato, altrimenti sul dispositivo, mai su Firebase.
   ============================================================ */

const ImmagineHB = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let _ora = '';

  const rimpicciolisci = async (blob, lato = 1024) => {
    const url = URL.createObjectURL(blob);
    try {
      const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => no(new Error('immagine non leggibile')); x.src = url; });
      const w = im.naturalWidth || 800, h = im.naturalHeight || 800, k = Math.min(1, lato / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/webp', 0.82);
      return d.startsWith('data:image/webp') ? d : c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  };

  // In cima alla scheda aperta
  const scheda = (h) => h.immagine ? '<img src="' + esc(h.immagine) + '" alt="" onclick="ImageViewer.open(this.src)" onerror="this.remove()" style="display:block;max-width:100%;max-height:300px;margin:0 auto 14px;border-radius:14px;cursor:zoom-in;">' : '';
  // Nell'elenco
  const riga = (h) => h.immagine ? '<img src="' + esc(h.immagine) + '" alt="" loading="lazy" onerror="this.remove()" style="width:44px;height:44px;object-fit:cover;border-radius:10px;flex-shrink:0;margin-right:12px;">' : '';

  // Nella finestra Modifica
  const _dentro = () => (_ora ? '<img src="' + esc(_ora) + '" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:12px;">' : '') +
    '<label class="btn btn-secondary btn-sm" style="cursor:pointer;">' + (_ora ? 'Cambia' : 'Scegli immagine') + '<input type="file" accept="image/*" hidden onchange="ImmagineHB._scelta(this)"></label>' +
    (_ora ? '<button type="button" class="btn btn-ghost btn-sm" onclick="ImmagineHB._togli()">Togli</button>' : '<button type="button" class="btn btn-ghost btn-sm" onclick="ImmaginiSchede.modulo()">Crea un\'immagine</button>');
  const _disegna = () => { const el = document.getElementById('hb-immagine'); if (el) el.innerHTML = _dentro(); };
  const campo = (h) => { _ora = h?.immagine || ''; return '<div class="form-group"><div class="form-label">Immagine</div><div id="hb-immagine" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' + _dentro() + '</div></div>'; };
  const _scelta = async (input) => {
    const f = input.files?.[0];
    if (!f) return;
    try { _ora = await rimpicciolisci(f); _disegna(); } catch (e) { Toast.show('Questa immagine non si apre', 'error'); }
  };
  const _togli = () => { _ora = ''; _disegna(); };
  const valore = () => _ora;
  const metti = (img) => { _ora = img; _disegna(); };

  return { rimpicciolisci, scheda, riga, campo, valore, metti, _scelta, _togli };
})();
