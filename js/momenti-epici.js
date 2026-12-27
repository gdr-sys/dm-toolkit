/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   MOMENTI-EPICI.JS — Il contatore delle cose che a fine campagna
   fanno ridere tutti: 20 naturali, 1 naturali, colpi di grazia,
   volte a terra e quello che vuole il gruppo. In Sessione si sceglie
   cosa si conta e si tocca il personaggio: +1. Per chi ha uno
   schermo del tavolo collegato, la classifica si mostra lì.
   Dati: camp.epici = { tipi:[{id,nome}], conti:{ <tipo>:{ <pg>: n } } }.
   ============================================================ */

const MomentiEpici = (() => {
  const DI_SERIE = [['venti', '20 naturali'], ['uno', '1 naturali'], ['grazia', 'Colpi di grazia'], ['terra', 'Volte a terra']];
  const MAX = 12;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const camp = () => App.getActiveCampaign();
  const dati = () => camp()?.epici || {};
  const tipi = () => dati().tipi || DI_SERIE.map(([id, nome]) => ({ id, nome }));
  let _tipo = '', _ultimi = [], _nuovo = false;
  const tipo = () => tipi().find((t) => t.id === _tipo) || tipi()[0];
  const conto = (t, pg) => Number(dati().conti?.[t]?.[pg]) || 0;
  const salva = (p) => App.saveActiveCampaign({ epici: { tipi: tipi(), conti: dati().conti || {}, ...p } });
  const cambia = (t, pg, d) => { const c = JSON.parse(JSON.stringify(dati().conti || {})); (c[t] = c[t] || {})[pg] = Math.max(0, conto(t, pg) + d); salva({ conti: c }); };

  const disegna = () => {
    const el = document.getElementById('me-tessera'); if (!el) return;
    const c = camp(), party = c?.party || []; if (!c) { el.innerHTML = ''; return; }
    const t = tipo(), tot = t ? party.reduce((n, p) => n + conto(t.id, p.id), 0) : 0, sera = _ultimi.length;
    el.innerHTML = '<div class="card-header"><h2 class="card-title">Momenti epici</h2>' + (tot ? '<button type="button" class="btn btn-ghost btn-sm" onclick="MomentiEpici.classifica()">Classifica</button>' : '') + '</div>' +
      (!party.length ? '<p class="me-dice">Metti i personaggi nel Party: qui segni con un tocco i 20 naturali, i colpi di grazia e quello che vuoi ricordare.</p>' :
      '<div class="me-tipi" role="group" aria-label="Che cosa segni">' + tipi().map((x) => '<button type="button" aria-pressed="' + (x.id === t?.id) + '" onclick="MomentiEpici.scegli(\'' + esc(x.id) + '\')">' + esc(x.nome) + '</button>').join('') +
        (tipi().length < MAX ? '<button type="button" class="me-piu" aria-expanded="' + _nuovo + '" onclick="MomentiEpici.nuovo()">Altro da contare</button>' : '') + '</div>' +
      (_nuovo ? '<div class="me-nuovo"><input class="form-input" id="me-nome" maxlength="40" autocomplete="off" aria-label="Che cosa vuoi contare" placeholder="es. Trappole trovate con la faccia" onkeydown="if(event.key===\'Enter\'){event.preventDefault();MomentiEpici.aggiungi()}"><button type="button" class="btn btn-primary" onclick="MomentiEpici.aggiungi()">Aggiungi</button></div>' : '') +
      (t ? '<div class="me-pg">' + party.map((p) => '<button type="button" onclick="MomentiEpici.piu(\'' + esc(p.id) + '\')" aria-label="' + esc(p.nome) + ', ' + esc(t.nome) + ': ' + conto(t.id, p.id) + '. Tocca per aggiungerne uno"><b>' + conto(t.id, p.id) + '</b><span>' + esc(p.nome) + '</span></button>').join('') + '</div>' : '') +
      '<div class="me-piede">' + (sera ? '<button type="button" class="btn btn-ghost btn-sm" onclick="MomentiEpici.annulla()">Togli l’ultimo</button>' : '<span class="me-dice">Tocca un personaggio per aggiungerne uno.</span>') + (t && !DI_SERIE.some((x) => x[0] === t.id) ? '<button type="button" class="btn btn-ghost btn-sm" onclick="MomentiEpici.elimina()">Non contare più «' + esc(t.nome) + '»</button>' : '') + '</div>');
  };
  const scegli = (id) => { _tipo = id; _nuovo = false; disegna(); };
  const piu = (pg) => { const t = tipo(); if (!t) return; cambia(t.id, pg, 1); _ultimi.push([t.id, pg]); disegna(); const i = (camp().party || []).findIndex((p) => p.id === pg), b = document.querySelectorAll('.me-pg button')[i]; if (b) { b.focus({ preventScroll: true }); b.classList.add('me-su'); } };
  const annulla = () => { const u = _ultimi.pop(); if (!u) return; cambia(u[0], u[1], -1); _tipo = u[0]; disegna(); };
  const nuovo = () => { _nuovo = !_nuovo; disegna(); document.getElementById('me-nome')?.focus(); };
  const aggiungi = () => { const n = document.getElementById('me-nome').value.trim(); if (!n) return; const id = 't' + Date.now().toString(36); salva({ tipi: [...tipi(), { id, nome: n }] }); scegli(id); };
  const elimina = () => { const t = tipo(); openConfirmModal('Non contare più «' + t.nome + '»?', 'Si perdono anche i numeri segnati finora.', () => { const c = { ...(dati().conti || {}) }; delete c[t.id]; _ultimi = _ultimi.filter((u) => u[0] !== t.id); salva({ tipi: tipi().filter((x) => x.id !== t.id), conti: c }); scegli(''); }, 'Elimina'); };

  // ── Classifica: per ogni cosa contata, chi ne ha di più ──
  const righe = () => tipi().map((t) => [t.nome, (camp()?.party || []).map((p) => [p.nome, conto(t.id, p.id)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])]).filter((x) => x[1].length);
  const classifica = () => {
    let o = document.getElementById('modal-epici');
    if (!o) { o = document.createElement('div'); o.className = 'modal-overlay hidden'; o.id = 'modal-epici'; o.style.display = 'none'; document.body.appendChild(o); }
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="me-h" style="max-width:520px;"><div class="modal-header"><h2 class="modal-title" id="me-h">Classifica della campagna</h2><button type="button" class="btn btn-ghost btn-icon" onclick="Modal.close(\'epici\')" aria-label="Chiudi"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div><div class="modal-body me-classifica">' +
      righe().map(([n, l]) => '<h3>' + esc(n) + '</h3><ol>' + l.map(([p, x]) => '<li><span>' + esc(p) + '</span><b>' + x + '</b></li>').join('') + '</ol>').join('') + '</div><div class="modal-footer"><button type="button" class="btn btn-primary" onclick="MomentiEpici.alTavolo()">Mostra sullo schermo del tavolo</button></div></div>';
    Modal.open('epici');
  };
  const alTavolo = () => { SchermoTavolo.testo('Momenti epici', righe().map(([n, l]) => n + ': ' + l.map(([p, x]) => p + ' ' + x).join(', ')).join('\n')); Modal.close('epici'); if (SchermoTavolo.collegato()) Toast.show('La classifica è sullo schermo del tavolo', 'success'); else SchermoTavolo.apri(); };

  document.addEventListener('campagna-cambiata', () => { _ultimi = []; _tipo = ''; _nuovo = false; disegna(); });

  return { disegna, scegli, piu, annulla, nuovo, aggiungi, elimina, classifica, alTavolo };
})();
