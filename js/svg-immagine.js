/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   SVG-IMMAGINE.JS — I caratteri dentro un disegno SVG: usato come
   immagine non vede quelli della pagina. Serve al Cartografo, allo
   Scrittoio e allo schermo dei giocatori (js/schermo-tavolo.js), che
   ridisegna i documenti dalla ricetta senza caricare l'app.
   ============================================================ */

const SvgImmagine = (() => {
  const _fontCache = new Map();
  const fontDa = (indirizzo) => {
    if (_fontCache.has(indirizzo)) return _fontCache.get(indirizzo);
    const promessa = (async () => {
      try {
        const css = await (await fetch(indirizzo)).text();
        const blocchi = css.match(/\/\*\s*latin\s*\*\/\s*@font-face\s*\{[^}]*\}/g) || [];
        const dati = new Map();
        const leggi = async (url) => {
          if (!dati.has(url)) {
            dati.set(url, fetch(url).then((r) => r.blob()).then((b) => new Promise((ok, no) => {
              const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b);
            })));
          }
          return dati.get(url);
        };
        const out = await Promise.all(blocchi.map(async (b) => {
          const m = b.match(/url\(([^)]+)\)/);
          if (!m) return '';
          const assoluto = new URL(m[1].replace(/['"]/g, ''), new URL(indirizzo, location.href)).href;
          return b.replace(/\/\*[^*]*\*\//, '').replace(m[1], await leggi(assoluto));
        }));
        return out.join('');
      } catch (e) {
        _fontCache.delete(indirizzo); // senza rete si riprova la prossima volta; intanto i font di riserva
        return '';
      }
    })();
    _fontCache.set(indirizzo, promessa);
    return promessa;
  };
  const conFont = (svg, css) => (css ? svg.replace('<defs>', '<defs><style>' + css + '</style>') : svg);
  return { fontDa, conFont };
})();
