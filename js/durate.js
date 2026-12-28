/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   DURATE.JS — Torce, lanterne ed effetti che finiscono da soli quando
   l'orologio di gioco va avanti (pulsanti del tempo, riposi, viaggi).
   Si vedono nel riquadro "Tempo" dello Schermo e in Sessione, nel loro
   riquadro. Avvisa quando qualcosa finisce.
   Dati: camp.durate = [{ id, nome, fine, totale }], fine in minuti
   assoluti del calendario della campagna.
   ============================================================ */

const Durate = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const camp = () => App.getActiveCampaign();
  const lista = () => camp()?.durate || [];
  const minuti = (cal) => Calendario.toAbsoluteDay(cal, { giorno: cal.giorno, mese: cal.mese, anno: cal.anno }) * 1440 + (cal.ora || 0) * 60 + (cal.minuti || 0);
  const quanto = (m) => {
    if (m >= 2880) return Math.round(m / 1440) + ' giorni';
    const h = Math.floor(m / 60), r = m % 60;
    return [h ? h + (h === 1 ? ' ora' : ' ore') : '', r ? r + ' min' : ''].filter(Boolean).join(' e ');
  };
  const PRONTE = [['Torcia', 60], ['Lanterna', 360]];
  const SCELTE = [10, 30, 60, 120, 240, 360, 480, 720, 1440, 10080];

  // Chiamata da Calendario.save, con l'ora di prima e quella nuova
  const passato = (prima, dopo) => {
    const l = lista();
    if (l.length && prima && dopo) {
      const a = minuti(prima), b = minuti(dopo), forma = (c) => JSON.stringify([c.mesi?.map((m) => m.giorni), c.bisestile]);
      if (forma(prima) !== forma(dopo)) App.saveActiveCampaign({ durate: l.map((d) => ({ ...d, fine: d.fine + b - a })) }); // calendario cambiato: resta lo stesso tempo
      else {
        const finite = l.filter((d) => d.fine > a && d.fine <= b);
        if (finite.length) Toast.show((finite.length > 1 ? 'Finiti: ' : 'Finisce: ') + finite.map((d) => d.nome).join(', '), 'warning', 6000);
      }
    }
    setTimeout(disegna, 0);
  };

  const _salva = (l) => { App.saveActiveCampaign({ durate: l }); disegna(); };
  const aggiungi = (nome, min) => {
    const cal = Calendario.get();
    if (!cal) return;
    _salva([...lista(), { id: 'du_' + Date.now() + Math.random().toString(36).slice(2, 5), nome, totale: min, fine: minuti(cal) + min }]);
  };
  const daCampo = (b) => { const box = b.closest('.du-nuova'), n = box.querySelector('input'), nome = n.value.trim(); if (!nome) { n.focus(); return; } aggiungi(nome, +box.querySelector('select').value); };
  const rinnova = (id) => { const ora = minuti(Calendario.get()); _salva(lista().map((d) => d.id === id ? { ...d, fine: ora + d.totale } : d)); };
  const togli = (id) => _salva(lista().filter((d) => d.id !== id));

  const html = () => {
    const cal = Calendario.get(); if (!cal) return '';
    const ora = minuti(cal);
    return '<div class="du">' + [...lista()].sort((a, b) => a.fine - b.fine).map((d) => {
      const r = d.fine - ora, finita = r <= 0;
      return '<div class="du-riga' + (finita ? ' finita' : r <= 10 ? ' quasi' : '') + '"><span class="du-nome">' + esc(d.nome) + '<small>' + (finita ? 'Tempo scaduto' : 'Ancora ' + quanto(r)) + '</small></span>' +
        (finita ? '<button type="button" class="btn btn-secondary btn-sm" onclick="Durate.rinnova(\'' + d.id + '\')">Di nuovo</button>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" onclick="Durate.togli(\'' + d.id + '\')" aria-label="Togli ' + esc(d.nome) + '">Togli</button></div>';
    }).join('') +
    '<div class="du-pronte">' + PRONTE.map(([n, m]) => '<button type="button" class="btn btn-secondary btn-sm" onclick="Durate.aggiungi(\'' + n + '\',' + m + ')">+ ' + n + ' (' + quanto(m) + ')</button>').join('') + '</div>' +
    '<details class="du-altro"><summary>Un altro effetto a tempo</summary><div class="du-nuova"><input class="form-input" autocomplete="off" placeholder="es. Invisibilità" aria-label="Nome dell\'effetto" onkeydown="if(event.key===\'Enter\')Durate.daCampo(this)">' +
    '<select class="form-select" aria-label="Quanto dura">' + SCELTE.map((m) => '<option value="' + m + '"' + (m === 60 ? ' selected' : '') + '>' + quanto(m) + '</option>').join('') + '</select>' +
    '<button type="button" class="btn btn-secondary btn-sm" onclick="Durate.daCampo(this)">Aggiungi</button></div></details></div>';
  };

  // ── Riquadro in Sessione ──
  let _chiave = '';
  const tessera = () => {
    const b = document.getElementById('du-tessera');
    if (!b || !camp()) return;
    const cal = Calendario.get(), k = cal ? camp().id + minuti(cal) + JSON.stringify(lista()) : 'no' + camp().id;
    if (k === _chiave && b.firstChild) return;
    _chiave = k;
    const t = (u, n, e, cosa) => '<button type="button" class="btn btn-secondary btn-sm" onclick="Schermo._avanzaTempo(\'' + u + '\',' + n + (cosa ? ',\'' + cosa + '\'' : '') + ')">' + e + '</button>';
    b.innerHTML = '<div class="card-header"><h2 class="card-title">Tempo di gioco</h2></div>' + (cal
      ? '<p class="du-ora"><strong>' + Calendario.getTimeStr(cal) + '</strong><span>' + esc(Calendario.getDateStr(cal)) + '</span></p><div class="du-passa" role="group" aria-label="Fai passare il tempo">' + t('minuti', 10, '+10 min') + t('ore', 1, '+1 ora') + t('ore', 1, 'Riposo breve', 'Riposo breve') + t('ore', 8, 'Riposo lungo', 'Riposo lungo') + '</div>' + html()
      : '<p class="st-spiega">Con il calendario della campagna attivo, qui fai passare il tempo e l\'app ti avvisa quando si spegne una torcia o finisce un incantesimo.</p><button type="button" class="btn btn-secondary btn-sm" onclick="App.navigateTo(\'calendario\')">Attiva il calendario</button>');
  };
  const disegna = () => { tessera(); try { Schermo._refreshTempo(); } catch (e) {} };

  const st = document.createElement('style');
  st.textContent = `
    .du { margin-top:14px; display:flex; flex-direction:column; gap:8px; text-align:left; }
    .du-passa { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; } @media (max-width:1100px) { .du-passa { grid-template-columns:1fr 1fr; } }
    .du-riga { display:flex; align-items:center; gap:8px; min-height:56px; padding:6px 6px 6px 16px; border-radius:16px; background:color-mix(in oklch, var(--text-primary) 7%, transparent); }
    .du-nome { flex:1; min-width:0; font-weight:600; font-size:1rem; line-height:1.3; overflow-wrap:anywhere; } .du-nome small { display:block; font-weight:400; font-size:0.88rem; color:var(--text-secondary); }
    .du-riga.quasi { background:color-mix(in oklch, var(--accent-primary) 20%, transparent); } .du-riga.quasi small { color:var(--text-primary); font-weight:600; } .du-riga.finita { background:color-mix(in srgb, var(--danger-text) 16%, transparent); } .du-riga.finita small { color:var(--danger-text); font-weight:600; }
    .du-pronte { display:flex; flex-wrap:wrap; gap:8px; } .du-ora { margin:0 0 12px; display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 12px; font-size:1rem; color:var(--text-secondary); line-height:1.4; } .du-ora strong { font:400 2.1rem/1 var(--font-titoli); color:var(--text-primary); font-variant-numeric:tabular-nums; }
    .du-nuova { display:flex; flex-wrap:wrap; gap:6px; } .du-nuova input { flex:1 1 130px; min-width:0; } .du-nuova select { width:auto; flex:0 0 auto; }`;
  document.head.appendChild(st);
  document.addEventListener('campagna-cambiata', () => setTimeout(tessera, 50));
  document.addEventListener('DOMContentLoaded', () => setInterval(tessera, 3000));

  // Per lo Schermo del tavolo: solo quelli ancora accesi
  const rimasti = () => { const cal = Calendario.get(); if (!cal) return []; const ora = minuti(cal); return lista().filter((x) => x.fine > ora).map((x) => ({ nome: x.nome, resta: 'ancora ' + quanto(x.fine - ora) })); };

  return { rimasti, passato, aggiungi, daCampo, rinnova, togli, html, tessera };
})();
