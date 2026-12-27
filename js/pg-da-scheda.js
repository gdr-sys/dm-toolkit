/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
// ══════════════════════════════════════════════════════════════
// PG DA POCKET HERO
// Quando un giocatore collega la sua scheda di Pocket Hero al codice della campagna,
// la scheda scrive un riassunto in campagne/<codice>/pg_live/<nome>/scheda.
// Qui, sopra il Party di Sessione Live, il master vede quei personaggi e li aggiunge
// (o li aggiorna dopo un passaggio di livello) con un tocco.
// ══════════════════════════════════════════════════════════════
const PgDaScheda = (() => {
  let ref = null, handler = null, codiceAttivo = '', dati = {}, ultimaChiave = '';

  const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };

  // Cosa cambia tra la scheda e il PG già nel party (solo i numeri che contano al tavolo)
  const differenze = (sc, pg) => {
    const d = [];
    if ((Number(sc.livello) || 1) !== (Number(pg.livello) || 1)) d.push('livello ' + (pg.livello || 1) + ' → ' + sc.livello);
    if ((Number(sc.hpMax) || 0) !== (Number(pg.hpMax) || 0)) d.push('PF massimi ' + (pg.hpMax || 0) + ' → ' + sc.hpMax);
    if ((Number(sc.ca) || 10) !== (Number(pg.ca) || 10)) d.push('CA ' + (pg.ca || 10) + ' → ' + sc.ca);
    if ((Number(sc.percezione) || 10) !== (Number(pg.percezionePassiva) || 10)) d.push('Percezione passiva ' + (pg.percezionePassiva || 10) + ' → ' + sc.percezione);
    if ((sc.classe || '') !== (pg.classe || '')) d.push('classe');
    [['lingue', 'lingue'], ['scurovisione', 'scurovisione'], ['resistenze', 'resistenze'], ['immunita', 'immunità'], ['vulnerabilita', 'vulnerabilità']].forEach(([k, n]) => { if (typeof sc[k] === 'string' && sc[k] !== (pg[k] || '')) d.push(n); });
    return d;
  };

  const disegna = () => {
    const lista = document.getElementById('party-list');
    if (!lista) return;
    let box = document.getElementById('pg-da-scheda');
    const camp = typeof App !== 'undefined' ? App.getActiveCampaign() : null;
    const party = (camp && camp.party) || [];
    const slug = (typeof Sessione !== 'undefined' && Sessione.slugNome) || (n => (n || '').toLowerCase());
    const voci = Object.values(dati || {}).filter(v => v && v.scheda && v.scheda.nome).map(v => {
      const pg = party.find(p => slug(p.nome) === slug(v.scheda.nome));
      const sc = typeof v.hp === 'number' ? { ...v.scheda, hpAttuali: v.hp } : v.scheda; // PF attuali dal vivo
      return { sc, pg, diff: pg ? differenze(sc, pg) : null };
    }).filter(v => !v.pg || v.diff.length);
    const chiave = JSON.stringify(voci.map(v => [v.sc, v.diff]));
    if (box && chiave === ultimaChiave && box.parentNode === lista.parentNode) return; // niente di nuovo
    ultimaChiave = chiave;
    if (!voci.length) { if (box) box.remove(); return; }
    if (!box) { box = el('div', 'pgs-box'); box.id = 'pg-da-scheda'; lista.parentNode.insertBefore(box, lista); }
    box.textContent = '';
    box.appendChild(el('div', 'pgs-titolo', 'Dalle schede dei giocatori'));
    box.appendChild(el('p', 'pgs-spiega', 'Questi personaggi sono collegati alla campagna da Pocket Hero.'));
    voci.forEach(({ sc, pg, diff }) => {
      const riga = el('div', 'pgs-riga');
      const testo = el('div', 'pgs-testo');
      testo.appendChild(el('div', 'pgs-nome', sc.nome));
      testo.appendChild(el('div', 'pgs-info', pg
        ? 'Nella scheda è cambiato: ' + diff.join(', ') + '.'
        : [sc.classe, 'livello ' + (sc.livello || 1), 'CA ' + sc.ca, 'PF ' + sc.hpMax].filter(Boolean).join(' · ')));
      const b = el('button', 'btn btn-primary btn-sm', pg ? 'Aggiorna' : 'Aggiungi al party');
      b.type = 'button';
      b.addEventListener('click', () => {
        const esito = Sessione.importaDaScheda(sc);
        if (esito && typeof Toast !== 'undefined') Toast.show(sc.nome + (esito === 'aggiunto' ? ' aggiunto al party' : ' aggiornato'), 'success');
        disegna();
      });
      riga.appendChild(testo);
      riga.appendChild(b);
      box.appendChild(riga);
    });
  };

  // Ascolta pg_live della campagna attiva; se cambia campagna, cambia ascolto
  const controlla = () => {
    let codice = '';
    try { codice = (typeof FirebaseSync !== 'undefined' && FirebaseSync.getCampCode && FirebaseSync.getCampCode()) || ''; } catch (e) {}
    if (codice === codiceAttivo) { disegna(); return; }
    if (ref && handler) { try { ref.off('value', handler); } catch (e) {} }
    ref = null; handler = null; dati = {}; codiceAttivo = codice;
    if (!codice || typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) { codiceAttivo = ''; disegna(); return; }
    try {
      ref = firebase.database().ref('campagne/' + codice + '/pg_live');
      handler = snap => {
        dati = snap.val() || {};
        try { if (Sessione.vivoNelParty) Sessione.vivoNelParty(dati); } catch (e) {}
        disegna();
      };
      ref.on('value', handler, () => { dati = {}; disegna(); });
    } catch (e) { ref = null; }
  };

  // Il party si ridisegna spesso (renderParty riscrive la lista): ricontrollo leggero
  setInterval(controlla, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(); });

  // I giocatori che hanno collegato la scheda (per Mostra ai giocatori)
  const giocatori = () => { controlla(); return Object.entries(dati || {}).filter(([, v]) => v && v.scheda && v.scheda.nome).map(([slug, v]) => ({ slug, nome: v.scheda.nome })); };

  // Tutto il canale pg_live (anche il nodo _gruppo con riassunti e borsa del gruppo)
  const tutto = () => dati || {};

  return { controlla, disegna, giocatori, tutto };
})();
