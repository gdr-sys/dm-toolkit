/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   NEWSLETTER-POPUP.JS — Invito all'iscrizione alla newsletter
   (form Brevo). Compare una sola volta per browser dopo un breve
   ritardo, poi non si ripropone piu' (localStorage) — ma resta
   sempre raggiungibile da una voce "Newsletter" in fondo al menu
   (sezione Supporto), per chi la chiude e vuole iscriversi dopo.
   Modulo autonomo: costruisce il proprio modale a runtime riusando
   le classi .modal-overlay/.modal/.btn* del sito, cosi' segue tema
   chiaro/scuro e tipografia senza markup statico in index.html.
   ============================================================ */

const NewsletterPopup = (() => {
  const STORAGE_KEY = 'dmToolkitNewsletterSeen';
  const DELAY_MS = 3000;
  const BREVO_URL = 'https://bda22242.sibforms.com/serve/MUIFANQD-R-fXZOh55Ed_3xjzfpFK5BftmRd_W_tvi687quPt8riLssWxvWLak7RyGwBbQmqxfGrRDskOgm4b80p_Ozpkp2IngdHuwIm-XMEbR5YW_5vgLwU3ElgBbuqzpyAjaFhw9hCjBbc1g0bg5R3cjwthicVm7uBTiF8Uykh5LE7_1HqGnSKaiFhgrWNlJvevQopjtyEVXRK2Q==';

  const _injectModal = () => {
    if (document.getElementById('modal-newsletter')) return;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay hidden';
    overlay.id = 'modal-newsletter';
    overlay.style.display = 'none';
    overlay.onclick = (e) => { if (e.target === overlay) Modal.close('newsletter'); };
    overlay.innerHTML =
      '<div class="modal" style="max-width:400px;">' +
        '<div class="modal-header">' +
          '<h3 class="modal-title">Novità di Pocket GM Screen</h3>' +
          '<button class="btn btn-ghost btn-icon-sm" onclick="Modal.close(\'newsletter\')" aria-label="Chiudi"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
        '</div>' +
        '<div class="modal-body" style="text-align:center;">' +
          '<div style="color:var(--accent-secondary-text);margin-bottom:12px;"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 21 8 21 16 12 22 3 16 3 8 Z"/><path d="M12 2 12 22"/><path d="M3 8 12 12 21 8"/><path d="M3 16 12 12 21 16"/></svg></div>' +
          '<p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.5;">Nuovi strumenti, aggiornamenti e funzioni per Pocket GM Screen, via email, senza spam.</p>' +
        '</div>' +
        '<div class="modal-footer" style="flex-direction:column;align-items:stretch;">' +
          '<a href="' + BREVO_URL + '" target="_blank" rel="noopener" class="btn btn-gold" style="width:100%;white-space:normal;" onclick="Modal.close(\'newsletter\')">Iscrivimi alla newsletter</a>' +
          '<button class="btn btn-ghost" style="width:100%;" onclick="Modal.close(\'newsletter\')">No grazie</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
  };

  const open = () => {
    _injectModal();
    Modal.open('newsletter');
  };

  const _tryShow = () => {
    if (localStorage.getItem(STORAGE_KEY)) return;
    // Chi arriva dal sito per provare la campagna di esempio deve vederla subito: l'invito aspetta la visita dopo
    if (new URLSearchParams(location.search).has('demo')) return;
    // L'invito aspetta che chi usa l'app si fermi: prima si apriva sopra a quello che stava toccando
    let tocco = 0;
    const segna = () => { tocco = Date.now(); };
    document.addEventListener('pointerdown', segna, true);
    document.addEventListener('keydown', segna, true);
    const occupato = () => Date.now() - tocco < 20000 || document.querySelector('[aria-haspopup="menu"][aria-expanded="true"]') ||
      [...document.querySelectorAll('.modal-overlay')].some((m) => getComputedStyle(m).display !== 'none');
    const mostra = () => {
      if (occupato()) { setTimeout(mostra, 5000); return; }
      document.removeEventListener('pointerdown', segna, true);
      document.removeEventListener('keydown', segna, true);
      // Segnato come visto all'apertura, non alla chiusura: cosi' il
      // popup non si ripropone qualunque sia il modo in cui viene
      // chiuso (X, "No grazie", CTA, ESC, click fuori).
      localStorage.setItem(STORAGE_KEY, '1');
      open();
    };
    setTimeout(mostra, DELAY_MS);
  };

  // Punto d'accesso permanente in sidebar: chi chiude il popup automatico
  // (o lo vede gia' una volta in una sessione precedente) puo' comunque
  // trovare l'iscrizione da qui. Inserita subito dopo "Segnala un bug",
  // stesso gruppo "Supporto", senza toccare il markup statico.
  const _injectTrigger = () => {
    if (document.getElementById('newsletter-trigger')) return;
    const bugBtn = document.querySelector('button[onclick*="BugReport.open"]');
    if (!bugBtn) return;
    const btn = document.createElement('button');
    btn.id = 'newsletter-trigger';
    btn.className = 'nav-item' + (bugBtn.classList.contains('nav-subitem') ? ' nav-subitem' : '');
    btn.onclick = () => { open(); closeMobileMenu?.(); };
    btn.innerHTML =
      '<span class="nav-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>' +
      '<span class="nav-label">Newsletter</span>';
    bugBtn.insertAdjacentElement('afterend', btn);
  };

  document.addEventListener('DOMContentLoaded', () => {
    _injectTrigger();
    setTimeout(_tryShow, 200);
  });

  return { open };
})();
