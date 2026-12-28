/* Pocket GM Screen — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ACCOUNT-GM.JS — «Elimina account»: toglie da Firebase le campagne di chi lo chiede, le viste per
   i giocatori e l'account. Le campagne restano nel browser. Se una campagna ha altri master, i dati
   restano a loro e chi elimina l'account ne esce. I file su Google Drive non si toccano. */
const AccountGM = (() => {
  const MESSAGGI = {
    'auth/invalid-credential': 'La password non è corretta.', 'auth/wrong-password': 'La password non è corretta.',
    'auth/popup-closed-by-user': 'Hai chiuso la finestra di Google prima di finire.',
    'auth/popup-blocked': 'Il browser ha bloccato la finestra di Google: permettila e riprova.',
    'auth/user-mismatch': 'Hai scelto un account diverso da quello con cui sei dentro.',
    'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto.',
    'auth/network-request-failed': 'Nessuna connessione: riprova quando torna internet.',
  };

  // Una campagna online: se è solo mia la cancello, se ci sono altri master esco e basta
  const _togli = async (db, uid, key) => {
    const base = db.ref('campagne/' + key);
    const prop = (await base.child('proprietario').once('value')).val();
    const mio = (await base.child('membri/' + uid).once('value')).exists();
    if (!mio && prop !== uid) return;
    if (!mio) await base.child('membri/' + uid).set({ invito: 'proprietario', nome: 'Co-master' }); // serve per poter cancellare i dati
    const membri = Object.keys((await base.child('membri').once('value')).val() || {});
    const soloMia = prop === uid && !membri.some(m => m !== uid);
    await base.child('presenza/' + uid).remove();
    if (soloMia) {
      await base.child('data').remove();
      await base.child('pg_live').remove();
    } else {
      // Ai co-master resta la campagna, senza il nome di chi se ne va
      const d = (await base.child('data/updatedBy').once('value')).val();
      if (d === uid) await base.child('data/updatedByName').set('Co-master');
    }
    if (prop === uid) await base.child('inviti').remove();
    await base.child('membri/' + uid).remove();
    if (prop === uid) await base.child('proprietario').remove();
  };

  const _esegui = async (password) => {
    const u = firebase.auth().currentUser, db = firebase.database(), uid = u.uid;
    await EliminaAccount.riconferma(u, password);
    await FirebaseSync.fermaPerEliminare();
    const locali = Storage.getCampaigns() || [];
    const chiavi = new Set(Object.keys((await db.ref('utenti/' + uid + '/campagne').once('value')).val() || {}));
    locali.forEach(c => {
      chiavi.add(FirebaseSync.chiaveDi(c));
      [c.vistaGiocatori, c.schermoTavolo].forEach(v => { if (v && v.id) chiavi.add(v.id); });
    });
    for (const k of chiavi) await _togli(db, uid, k);
    await db.ref('utenti/' + uid).remove();
    // Le copie sul dispositivo tornano "di nessuno": un account nuovo potrà sincronizzarle
    locali.forEach(c => {
      const n = { ...c }; delete n.ownerId;
      if (n.vistaGiocatori) n.vistaGiocatori = { ...n.vistaGiocatori, attiva: false, id: '' };
      if (n.schermoTavolo) n.schermoTavolo = { ...n.schermoTavolo, attivo: false, id: '' };
      Storage.saveCampaign(n);
      localStorage.removeItem('pgs_invito_' + FirebaseSync.chiaveDi(c));
    });
    ['dm_last_camp_id', 'dm_last_share_code'].forEach(k => localStorage.removeItem(k));
    localStorage.setItem('dm_auth_mode', 'local');
    try { await u.delete(); }
    catch (e) {
      // Un accesso anonimo vecchio non si può riconfermare: i dati sono già tolti, resta un codice vuoto
      if (!u.isAnonymous) throw e;
      await firebase.auth().signOut();
    }
  };

  const elimina = () => {
    const u = typeof firebase !== 'undefined' && firebase.apps?.length ? firebase.auth().currentUser : null;
    if (!u) { Toast.show('Non hai fatto l’accesso: le campagne sono solo su questo dispositivo', 'info', 4500); return; }
    Modal.close('settings');
    EliminaAccount.chiedi({
      cancella: ['L’account' + (u.email ? ' ' + u.email : ' anonimo') + '.', 'Le campagne salvate online, con le viste per i giocatori e quello che hanno mandato le schede.'],
      resta: ['Le campagne su questo dispositivo. Per sicurezza esporta prima un file.', 'I file sul tuo Google Drive, che elimini da Drive.', 'Le campagne condivise con altri master: restano a loro, tu ne esci.'],
      password: EliminaAccount.conPassword(u), esegui: _esegui,
      messaggio: (e) => MESSAGGI[e && e.code] || 'Non è riuscito del tutto: controlla la connessione e riprova.',
      // Si riparte puliti: nessun ascolto o salvataggio può tenere vivo il vecchio account
      fatto: () => location.reload(),
    });
  };
  return { elimina };
})();
