/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   CAMPAGNA-DEMO.JS — "Le Ceneri di Valmora": una campagna di
   esempio gia' piena (PNG, luoghi, fazioni, quest, PG, sessioni,
   calendario, tabelle casuali, Sessione Zero, note Wiki, clock),
   creata dal pulsante nella Home vuota per far vedere subito cosa
   sa fare l'app.

   Le schede passano dalle stesse funzioni di salvataggio della
   Wiki (WikiSections TYPES.saveItem), cosi' hanno esattamente la
   forma che l'app si aspetta e i PG finiscono anche nel Party.
   Tutti i contenuti sono originali.
   ============================================================ */

const CampagnaDemo = (() => {
  const NOME = 'Le Ceneri di Valmora';

  // Le cose nuove dell'app dentro la campagna di esempio: scene con piu' strade, uno scontro pronto,
  // negozi, un documento dello Scrittoio, un oggetto e un mostro inventati.
  const novita = (ora) => ({
    homebrew: [
      { id: 'hb_demo1', categoria: 'magic_items', nome: 'Amuleto della Brace', rarita: 'non comune', tipo_base: 'Oggetto meraviglioso', sintonia: true, sintonia_con: '', creatoAt: ora,
        descrizione: 'Un disco di ferro nero, sempre tiepido, con al centro una scheggia di brace che non si spegne. Lo portano i Custodi della Cenere sotto la camicia.\n\nChi lo indossa ha resistenza ai danni da fuoco. Una volta al giorno, come azione, può far tacere una fiamma grande al massimo quanto un falò.\n\nMadre Cinerea sente dove si trova ogni amuleto, entro un chilometro.' },
      { id: 'hb_demo2', categoria: 'monsters', nome: 'Ombra di Cenere', dimensione: 'Media', tipo: 'Elementale', allineamento: 'Neutrale Malvagio', ca: '13', pf: '27', velocita: '9 m, volare 9 m (fluttuare)', gs: '1', stat1: '10/16/14', stat2: '6/10/8', ts: '', sensi: 'Scurovisione 18 m, Percezione passiva 10', lingue: 'Capisce l\'Ignan ma non parla', immunitaDanni: 'Fuoco, veleno', immunitaCond: 'Avvelenato, prono', creatoAt: ora,
        tratti: 'Corpo di cenere. L\'ombra può passare da qualsiasi fessura larga almeno 2 centimetri.\nTeme l\'acqua. Se riceve almeno un secchio d\'acqua, ha svantaggio ai tiri per colpire fino alla fine del suo turno successivo.',
        azioni: 'Artiglio rovente. Tiro per colpire in mischia: +5, portata 1,5 m. Colpito: 6 (1d6 + 3) danni taglienti più 3 (1d6) danni da fuoco.\nNube soffocante (ricarica 5-6). Ogni creatura entro 3 metri fa un tiro salvezza su Costituzione CD 12 o è accecata fino alla fine del suo prossimo turno.',
        descrizione: 'Quello che resta di chi è morto nella cripta con un amuleto al collo.' },
    ],
    combatSessions: [
      { id: 'cs_demo1', nome: 'Le ombre della cripta', status: 'salvato', round: 1, currentTurn: 0, createdAt: ora, savedAt: ora, combatants: [1, 2, 3].map((n) => (
        { id: 'c_demo' + n, nome: 'Ombra di Cenere #' + n, tipo: 'mostro', hp: 27, maxHp: 27, ca: 13, gs: '1', iniziativa: [17, 12, 8][n - 1], iniziativaBonus: 3, condizioni: [], concentrazione: false, note: '', homebrewId: 'hb_demo2' })) },
    ],
    // Un listino libero (non sta in nessun Luogo) e una bottega dentro Corvara
    negozi: [
      { id: 'neg_demo1', nome: 'Il carro di Rocco', nota: 'Si ferma dove capita. Se i cavalli sono nervosi, sta per succedere qualcosa.', variazione: 10, creatoAt: ora, oggetti: [
        { id: 'og_demo1', nome: 'Razioni (1 giorno)', qta: '20', prezzo: '5 ma' },
        { id: 'og_demo2', nome: 'Corda di canapa (15 m)', qta: '3', prezzo: '1 mo' },
        { id: 'og_demo3', nome: 'Panno bagnato per il viso', qta: '8', prezzo: '2 ma', nota: 'Vantaggio ai tiri salvezza contro fumo e cenere, finché resta umido.' },
        { id: 'og_demo4', nome: 'Vino di Valmora, bottiglia', qta: '12', prezzo: '3 mo', nota: 'Sa un po\' di zolfo. A Corvara vale il triplo.' } ] },
    ],
    bottega: { id: 'neg_demo2', nome: 'La fucina di Dalia', nota: 'Toccate pure le lame. Dalla parte del manico.', variazione: 0, creatoAt: ora, oggetti: [
      { id: 'og_demo5', nome: 'Pozione di guarigione', qta: '4', prezzo: '50 mo', nota: 'Rossa, sa di ciliegia: 2d4 + 2 punti ferita.' },
      { id: 'og_demo6', nome: 'Spada corta della guardia', qta: '2', prezzo: '10 mo' },
      { id: 'og_demo7', nome: 'Scudo annerito', qta: '1', prezzo: '10 mo', nota: 'Ha già fermato una fiammata. Si vede.' },
      { id: 'og_demo8', nome: 'Amuleto della Brace', qta: '1', prezzo: '180 mo', nota: 'Sequestrato a un pellegrino. Dalia non sa cosa sia.' },
      { id: 'og_demo9', nome: 'Lasciapassare per la valle', qta: '', prezzo: '', nota: 'Non è in vendita. Si può meritare.' } ] },
    lore: [
      { id: 'n_demo5', titolo: 'La lettera di Elio', categoria: 'Documenti', tags: ['documenti'], creatoAt: ora, aggiornatoAt: ora,
        contenuto: '<p><strong>Mamma,</strong></p><p>non cercarmi. Ho preso il mantello buono perché lassù di notte fa freddo, anche se la montagna brucia.</p><p>Lei dice che chi porta l\'amuleto non avrà paura quando succederà. Io ce l\'ho, la paura. Ma ho visto la chiave di bronzo, e so quale porta apre.</p><p>Se torna quel monaco vecchio, digli che gli anelli sono due, ormai.</p><p><em>Elio</em></p>',
        scrittoio: { voce: 'lettera', op: { seme: 742814, carta: 'pergamena', eta: 'vissuta', effetto: 'nessuno', sigillo: '', titolo: 'Mamma,',
          corpo: 'non cercarmi. Ho preso il mantello buono perché lassù di notte fa freddo, anche se la montagna brucia.\n\nLei dice che chi porta l\'amuleto non avrà paura quando succederà. Io ce l\'ho, la paura. Ma ho visto la chiave di bronzo, e so quale porta apre.\n\nSe torna quel monaco vecchio, digli che gli anelli sono due, ormai.', firma: 'Elio' } } },
    ],
  });
  // La terza sessione, da giocare: ogni scena ha piu' strade, secondo quello che decide il gruppo
  const sessioneTre = ({ locanda, cripta, ardegna, tessa, orsino, cinerea, rocco }, ora) => ({ id: 'sess_demo3', numero: 3, titolo: 'Sotto la cenere', data: new Date(ora + 2 * 864e5).toISOString().slice(0, 10), stato: 'pianificata',
      obiettivi: 'Scoprire chi ha spezzato il primo anello. Far incontrare Madre Cinerea.', luoghi_previsti: '@Il Tino Rovesciato, @Cripta della Fiamma Quieta', png_previsti: '@Tessa Brunvento, @Fratello Orsino, @Madre Cinerea',
      beats: [
        { id: 'sc_demo1', titolo: 'Tessa chiude la locanda', tipo: 'sociale', luogoId: locanda, pngIds: [tessa], mostra: ['luoghi|' + locanda, 'png|' + tessa], brano: 'tr_demo1', note: '',
          copione: [
            { id: 'b_demo1', t: 'leggi', testo: '<p>Il Tino Rovesciato è vuoto per la prima volta da quando siete arrivati. Tessa gira le sedie sui tavoli, una dopo l\'altra, senza guardarvi. Fuori la cenere continua a cadere, piano, come neve.</p>' },
            { id: 'b_demo2', t: 'dialogo', pngId: tessa, testo: '<p>«Elio non è tornato. Stavolta ha preso il mantello buono. Uno non prende il mantello buono per fare un giro nei campi.»</p>' },
            { id: 'b_demo3', t: 'prova', abilita: 'Intuizione', cd: '13', per: 'Capire che Tessa non sta dicendo tutto', si: '<p>Ha trovato un amuleto dei Custodi sotto il letto del figlio, e si vergogna a dirlo.</p>', no: '<p>Sembra solo stanca e spaventata.</p>' },
            { id: 'b_demo4', t: 'se', se: 'promettono di proteggere Elio', testo: '<p>Tessa racconta che Elio ha visto Madre Cinerea uscire dalla cripta con una chiave di bronzo.</p>' },
          ], uscite: [{ se: 'partono subito per la cripta', verso: 'sc_demo2' }, { se: 'cercano Elio nella sua stanza', verso: 'sc_demo4' }, { se: 'aspettano il mattino e partono con Rocco', verso: 'sc_demo5' }] },
        { id: 'sc_demo4', titolo: 'La stanza di Elio', tipo: 'esplorazione', luogoId: locanda, pngIds: [tessa], mostra: [], brano: 'tr_demo2', note: '',
          copione: [
            { id: 'b_demo11', t: 'leggi', testo: '<p>Il letto è rifatto con troppa cura. Sul davanzale la cenere ha coperto tutto, tranne il segno di due mani: qualcuno è uscito da qui, non dalla porta.</p>' },
            { id: 'b_demo12', t: 'prova', abilita: 'Indagare', cd: '12', per: 'Trovare la lettera sotto il materasso', si: '<p>Un foglio piegato in quattro, con un sigillo di cera verde. È nella Lore: «La lettera di Elio», da mandare ai giocatori.</p>', no: '<p>La trova Tessa, più tardi. E la legge prima di loro.</p>' },
            { id: 'b_demo13', t: 'dialogo', pngId: tessa, testo: '<p>«Quella è la sua scrittura. Leggetela voi. Io non ci riesco.»</p>' },
          ], uscite: [{ se: 'capiscono che è salito alla cripta', verso: 'sc_demo2' }, { se: 'vogliono parlare con chi lo ha portato via', verso: 'sc_demo3' }] },
        { id: 'sc_demo5', titolo: 'Il carro di Rocco', tipo: 'libero', luogoId: '', pngIds: [rocco], mostra: ['png|' + rocco], brano: 'tr_demo6', note: '',
          copione: [
            { id: 'b_demo14', t: 'leggi', testo: '<p>All\'alba il carro è già pronto. Rocco fischietta, e i cavalli tengono le orecchie basse. La strada sale verso il monte, grigia come il cielo.</p>' },
            { id: 'b_demo15', t: 'dialogo', pngId: rocco, testo: '<p>«Se vi serve qualcosa, compratelo adesso. Dopo la curva non mi fermo più.»</p>' },
            { id: 'b_demo16', t: 'nota', testo: '<p>Il listino «Il carro di Rocco» è pronto in Wiki, Strumenti, Negozi.</p>' },
            { id: 'b_demo17', t: 'se', se: 'chiedono di Madre Cinerea', testo: '<p>Smette di fischiettare. L\'ha vista parlare con un mercante di Corvara che compra vino a metà prezzo.</p>' },
          ], uscite: [{ se: 'si fanno lasciare alla cripta', verso: 'sc_demo2' }] },
        { id: 'sc_demo2', titolo: 'Le impronte nella cripta', tipo: 'esplorazione', principale: true, luogoId: cripta, pngIds: [orsino], mostra: ['luoghi|' + cripta], brano: 'tr_demo9', branoLotta: 'tr_demo4', scontro: 'salvato|cs_demo1', note: '',
          copione: [
            { id: 'b_demo5', t: 'leggi', testo: '<p>Le pareti sono calde al tatto. In fondo alla scala, tre anelli di ferro grandi come ruote pendono dal soffitto. Il primo è spezzato, e sul pavimento sotto di esso la polvere è stata calpestata da poco.</p>' },
            { id: 'b_demo6', t: 'prova', abilita: 'Percezione', cd: '14', per: 'Notare le impronte nella polvere', si: '<p>Sono zoccoli, non stivali. Entrano ed escono molte volte.</p>', no: '<p>Un rumore di pietra, alle loro spalle: qualcuno li sta seguendo.</p>' },
            { id: 'b_demo7', t: 'dialogo', pngId: orsino, testo: '<p>«Non toccate gli altri due. Se cadono, cado anch\'io.»</p>' },
            { id: 'b_demo18', t: 'segreto', per: 'Ilaria', img: cinerea ? 'png|' + cinerea : '', testo: '<p>Per un attimo la cripta sparisce. Davanti a te c\'è una donna con una chiave di bronzo. Ti guarda come se ti conoscesse, poi mette un dito sulle labbra.</p>' },
            { id: 'b_demo8', t: 'nota', testo: '<p>Orsino lo dice alla lettera: è legato al sigillo.</p>' },
          ], uscite: [{ se: 'seguono le impronte fino al cratere', verso: 'sc_demo3' }, { se: 'toccano il secondo anello', verso: 'sc_demo3' }] },
        { id: 'sc_demo3', titolo: 'Madre Cinerea offre un patto', tipo: 'cliffhanger', luogoId: ardegna, pngIds: [cinerea], mostra: ['png|' + cinerea], brano: 'tr_demo8', note: '',
          copione: [
            { id: 'b_demo9', t: 'dialogo', pngId: cinerea, testo: '<p>«Ho aspettato che arrivaste. Potevo chiudere quella porta, e non l\'ho fatto. Chiedetevi perché.»</p>' },
            { id: 'b_demo10', t: 'se', se: 'la attaccano', testo: '<p>Non si difende. Alza la chiave di bronzo sopra la crepa e aspetta che si fermino.</p>' },
          ] },
      ], creatoAt: ora, aggiornatoAt: ora });

  const crea = () => {
    if (typeof Storage === 'undefined' || typeof WikiSections === 'undefined') return;
    const esistente = (Storage.getCampaigns() || []).find(c => c.name === NOME);
    if (esistente) {
      // Chi l'aveva gia' creata riceve i ritratti aggiunti dopo, senza toccare quelli che ha cambiato
      const RITRATTI = { 'Tessa Brunvento': 'tessa', 'Fratello Orsino': 'orsino', 'Madre Cinerea': 'cinerea', 'Bertrando Viti': 'bertrando', 'Capitano Dalia Ferraguto': 'dalia' };
      Object.assign(RITRATTI, { 'Valmora': 'valmora', 'Monte Ardegna': 'ardegna', 'Il Tino Rovesciato': 'tino', 'Cripta della Fiamma Quieta': 'cripta', 'Corvara': 'corvara',
        'Custodi della Cenere': 'custodi', 'Gilda dei Vignaioli': 'gilda', 'Ilaria del Pozzo': 'ilaria', 'Grun Pietrafonda': 'grun', 'Selvaggia': 'selvaggia', 'Mirto Lanterna': 'mirto' });
      const agg = {};
      ['npcs', 'locations', 'factions', 'pg'].forEach((k) => {
        const prima = esistente[k] || [];
        const dopo = prima.map(x => (x && !x.immagine && RITRATTI[x.nome]) ? { ...x, immagine: 'img/demo/' + RITRATTI[x.nome] + '.webp' } : x);
        if (dopo.some((x, i) => x !== prima[i])) agg[k] = dopo;
      });
      // ...e le novita', una volta sola: quello che ha gia' non si tocca
      if (!esistente.demoNovita) {
        const ora = Date.now(), nov = novita(ora), id = (k, n) => (esistente[k] || []).find((x) => (x.nome || x.name) === n)?.id;
        agg.demoNovita = 2;
        const unisci = (k) => { agg[k] = [...(esistente[k] || []), ...nov[k].filter((x) => !(esistente[k] || []).some((y) => y.id === x.id))]; };
        ['homebrew', 'combatSessions', 'negozi'].forEach(unisci);
        const luoghi = agg.locations || esistente.locations || [], corv = id('locations', 'Corvara');
        if (corv) agg.locations = luoghi.map((l) => l.id === corv && !(l.negozi || []).length ? { ...l, negozi: [nov.bottega] } : l);
        const lore = esistente.wiki?.lore || [];
        if (!lore.some((n) => n.id === 'n_demo5')) agg.wiki = { ...(esistente.wiki || {}), lore: [...nov.lore, ...lore] };
        const sess = esistente.sessioni_log || [], tre = sess.find((x) => x.id === 'sess_demo3');
        const nuova = sessioneTre({ locanda: id('locations', 'Il Tino Rovesciato') || '', cripta: id('locations', 'Cripta della Fiamma Quieta') || '', ardegna: id('locations', 'Monte Ardegna') || '',
          tessa: id('npcs', 'Tessa Brunvento') || '', orsino: id('npcs', 'Fratello Orsino') || '', cinerea: id('npcs', 'Madre Cinerea') || '', rocco: id('npcs', 'Rocco Sassobianco') || '' }, ora);
        // Solo se la terza sessione non c'e' o e' rimasta com'era
        if (!tre && !sess.some((x) => x.numero === 3)) agg.sessioni_log = [...sess, nuova];
        else if (tre && tre.stato === 'pianificata' && tre.aggiornatoAt === tre.creatoAt) agg.sessioni_log = sess.map((x) => x.id === 'sess_demo3' ? { ...nuova, data: x.data } : x);
      }
      // Chi aveva gia' la scena della cripta: musica di battaglia e messaggio segreto, senza toccare il resto
      else if (esistente.demoNovita === 1) {
        agg.demoNovita = 2;
        const cin = (esistente.npcs || []).find((x) => (x.nome || x.name) === 'Madre Cinerea')?.id || '';
        const mod = sessioneTre({ cinerea: cin }, 0).beats.find((b) => b.id === 'sc_demo2'), segreto = mod.copione.find((x) => x.t === 'segreto');
        agg.sessioni_log = (esistente.sessioni_log || []).map((x) => x.id !== 'sess_demo3' ? x : { ...x, beats: (x.beats || []).map((b) => b.id !== 'sc_demo2' ? b : { ...b, branoLotta: b.branoLotta || mod.branoLotta, copione: [...(b.copione || []), segreto] }) });
      }
      if (Object.keys(agg).length) Storage.updateCampaign(esistente.id, agg);
      App.openCampaign(esistente.id); return;
    }

    const camp = Storage.createCampaign(NOME, 'campagna');
    Storage.updateCampaign(camp.id, {
      system: '5e2024',
      description: 'Il vulcano Ardegna, spento da tre secoli, si è risvegliato. Cenere sulla valle di Valmora, raccolti perduti, e dalle crepe della montagna escono creature che nessuno ricordava. Una campagna d\'esempio per scoprire Pocket GM Screen: guarda, modifica, elimina quando vuoi.',
      demo: true,
    });
    App.openCampaign(camp.id);
    const cfg = (t) => WikiSections._getCfg(t);
    const nuovo = (t, campi) => { const c = cfg(t); const item = { ...c.newItem(), ...campi }; c.saveItem(App.getActiveCampaign(), item); return item.id; };
    // Un collegamento come lo scrive l'editor della Wiki: cliccabile, e visto dal Grafo e dai collegamenti inversi
    const link = (chiave, testo) => '<span class="nc-wikilink" data-link="' + chiave + '" onclick="wikiNavigateLink(\'' + chiave.replace(/'/g, "\\'") + '\')">[[' + testo + ']]</span>';

    // ── Luoghi ──
    const valmora = nuovo('luoghi', { nome: 'Valmora', immagine: 'img/demo/valmora.webp', tipo: 'Villaggio', clima: 'Temperato, ora coperto di cenere',
      atmosfera: 'Un villaggio di vignaioli ai piedi del vulcano. Le case di pietra grigia hanno i tetti coperti da un velo di cenere che la gente spazza ogni mattina, e l\'aria sa di zolfo e mosto.',
      storia: 'Fondato dai monaci dell\'Ordine della Fiamma Quieta, che giurarono di vegliare sul vulcano. L\'ordine si è sciolto un secolo fa.',
      pericoli: 'Scosse di terremoto, crepe che si aprono nei campi, creature di fuoco che scendono di notte.' });
    const ardegna = nuovo('luoghi', { nome: 'Monte Ardegna', immagine: 'img/demo/ardegna.webp', tipo: 'Regione', regione: '',
      atmosfera: 'Il vulcano domina la valle. Dal cratere sale una colonna di fumo che di notte si tinge di rosso. Sui fianchi, vigneti abbandonati e antichi eremi scavati nella roccia.',
      pericoli: 'Gas velenosi nelle gallerie, colate di lava improvvise, elementali del fuoco.',
      segreto: 'Il vulcano non si è svegliato da solo: qualcuno ha spezzato il sigillo dei monaci nella Cripta della Fiamma.' });
    const locanda = nuovo('luoghi', { nome: 'Il Tino Rovesciato', immagine: 'img/demo/tino.webp', tipo: 'Taverna',
      atmosfera: 'L\'unica locanda di Valmora, ricavata in una vecchia cantina. Botti enormi fanno da tavoli e il vino rosso della casa è famoso in tutta la regione.',
      punti: 'La botte più grande nasconde una scala verso le cantine dimenticate.' });
    const cripta = nuovo('luoghi', { nome: 'Cripta della Fiamma Quieta', immagine: 'img/demo/cripta.webp', tipo: 'Dungeon',
      atmosfera: 'Scavata nel fianco del vulcano, la cripta custodisce le tombe dei monaci e il sigillo che teneva addormentato l\'Ardegna. Le pareti sono calde al tatto.',
      pericoli: 'Trappole dei monaci ancora attive, non morti che proteggono il sigillo.',
      segreto: 'Il sigillo è stato spezzato dall\'interno: uno dei monaci non è mai morto davvero.' });
    const corvara = nuovo('luoghi', { nome: 'Corvara', immagine: 'img/demo/corvara.webp', tipo: 'Città',
      atmosfera: 'La città mercantile a due giorni di strada, sul fiume. Qui si vende il vino di Valmora e si decide il destino della valle.' });

    // ── Fazioni ──
    nuovo('fazioni', { nome: 'Custodi della Cenere', immagine: 'img/demo/custodi.webp', tipo: 'Religiosa', attitudine: 'Sospettosa',
      obiettivo: 'Dicono di voler placare il vulcano con preghiere e offerte.',
      vero_obiettivo: 'Vogliono che il vulcano erutti: credono che dal fuoco rinascerà il loro dio dimenticato.',
      sede: '@Monte Ardegna', risorse: 'Una ventina di fedeli, conoscenza delle gallerie del vulcano.' });
    nuovo('fazioni', { nome: 'Gilda dei Vignaioli', immagine: 'img/demo/gilda.webp', tipo: 'Mercantile', attitudine: 'Amichevole',
      obiettivo: 'Salvare la vendemmia e il commercio con Corvara.', sede: '@Valmora',
      risorse: 'Denaro, carri, il rispetto di tutto il villaggio.' });

    // ── PNG ──
    const tessa = nuovo('png', { nome: 'Tessa Brunvento', immagine: 'img/demo/tessa.webp', ruolo: 'Ostessa del Tino Rovesciato', razza: 'Umana', stato: 'Vivo', sede: '@Il Tino Rovesciato',
      personalita: 'Schietta, ride forte, ricorda il nome di ogni cliente.', vuole: 'Che il villaggio resti unito.', teme: 'Che suo figlio si unisca ai Custodi.',
      segreto: 'Suo figlio Elio frequenta già i Custodi della Cenere di nascosto.' });
    const orsino = nuovo('png', { nome: 'Fratello Orsino', immagine: 'img/demo/orsino.webp', ruolo: 'Ultimo monaco della Fiamma Quieta', razza: 'Nano', stato: 'Vivo', sede: '@Monte Ardegna',
      personalita: 'Vecchio, distratto, parla per enigmi.', vuole: 'Riparare il sigillo prima che sia tardi.',
      segreto: 'Ha più di trecento anni: è legato al sigillo, e se il sigillo si spezza del tutto morirà.' });
    const cinerea = nuovo('png', { nome: 'Madre Cinerea', immagine: 'img/demo/cinerea.webp', ruolo: 'Guida dei Custodi della Cenere', razza: 'Umana', stato: 'Vivo', fazione: '@Custodi della Cenere',
      personalita: 'Calma, gentile, convincente. Non alza mai la voce.', vuole: 'L\'eruzione.',
      segreto: 'È stata lei a guidare i Custodi nella cripta e a spezzare il primo dei tre anelli del sigillo.' });
    nuovo('png', { nome: 'Bertrando Viti', immagine: 'img/demo/bertrando.webp', ruolo: 'Capo della Gilda dei Vignaioli', razza: 'Umano', stato: 'Vivo', fazione: '@Gilda dei Vignaioli',
      personalita: 'Elegante anche sotto la cenere, agitato, generoso, sempre con un bicchiere in mano.', vuole: 'Salvare la vendemmia, a qualsiasi costo.', teme: 'La rovina.' });
    nuovo('png', { nome: 'Capitano Dalia Ferraguto', immagine: 'img/demo/dalia.webp', ruolo: 'Comandante della guardia di Corvara, ex fabbra', razza: 'Mezzelfa', stato: 'Vivo', sede: '@Corvara',
      personalita: 'Pratica e diffidente. Si forgia da sola le lame della guardia.', vuole: 'Evacuare la valle prima che il fuoco arrivi al fiume.' });
    const rocco = nuovo('png', { nome: 'Rocco Sassobianco', immagine: 'img/demo/rocco.webp', ruolo: 'Carrettiere della Gilda dei Vignaioli', razza: 'Umano', stato: 'Vivo', fazione: '@Gilda dei Vignaioli', sede: '@Valmora',
      personalita: 'Taciturno, fischietta quando è nervoso. Conosce ogni buca della strada per Corvara.', vuole: 'Portare i carri a destinazione e tornare a casa intero.', teme: 'Le creature di fuoco che scendono di notte sulla strada.',
      segreto: 'Ha visto Madre Cinerea parlare con un mercante di Corvara che compra vino a metà prezzo.' });

    // ── Quest ──
    nuovo('quest', { nome: 'Il sigillo spezzato', tipo: 'Principale', stato: 'Attiva', priorita: 'Alta', committente: '@Fratello Orsino',
      luoghi: '@Cripta della Fiamma Quieta', obiettivo: 'Scoprire chi ha spezzato il sigillo nella cripta e riparare i tre anelli prima dell\'eruzione.',
      ricompensa: 'La gratitudine della valle, e il bastone di Fratello Orsino', ostacoli: 'I Custodi della Cenere sorvegliano la cripta.' });
    nuovo('quest', { nome: 'La vendemmia di cenere', tipo: 'Secondaria', stato: 'Attiva', priorita: 'Media', committente: '@Bertrando Viti',
      obiettivo: 'Scortare i carri di vino fino a Corvara prima che la strada venga chiusa.', ricompensa: '200 mo e una botte del vino migliore' });
    nuovo('quest', { nome: 'Il figlio dell\'ostessa', tipo: 'Personale', stato: 'In sospeso', priorita: 'Bassa', committente: '@Tessa Brunvento',
      obiettivo: 'Capire dove sparisce Elio, il figlio di Tessa, ogni notte.' });

    // ── PG (finiscono anche nel Party di Sessione Live) ──
    nuovo('pg', { nome: 'Ilaria del Pozzo', immagine: 'img/demo/ilaria.webp', classe: 'Chierica', razza: 'Umana', livello: 3, hp_max: 24, ca: 18, perc_pass: 13, giocatore: 'Giocatrice 1', motivazione: 'Ritrovare il tempio dove è cresciuta, sepolto dalla cenere.' });
    nuovo('pg', { nome: 'Grun Pietrafonda', immagine: 'img/demo/grun.webp', classe: 'Guerriero', razza: 'Nano', livello: 3, hp_max: 31, ca: 17, perc_pass: 11, giocatore: 'Giocatore 2', motivazione: 'Ripagare un debito con Fratello Orsino.' });
    nuovo('pg', { nome: 'Selvaggia', immagine: 'img/demo/selvaggia.webp', classe: 'Ranger', razza: 'Elfa dei boschi', livello: 3, hp_max: 26, ca: 15, perc_pass: 15, giocatore: 'Giocatrice 3', motivazione: 'Proteggere gli animali che fuggono dal vulcano.' });
    nuovo('pg', { nome: 'Mirto Lanterna', immagine: 'img/demo/mirto.webp', classe: 'Bardo', razza: 'Halfling', livello: 3, hp_max: 20, ca: 14, perc_pass: 12, giocatore: 'Giocatore 4', motivazione: 'Scrivere la ballata dell\'eruzione, possibilmente da vivo.' });

    // ── Calendario, eventi, sessioni, tabelle, Sessione Zero, Wiki, clock ──
    const mesi = ['Gelo', 'Brina', 'Germoglio', 'Fioritura', 'Messe', 'Sole Alto', 'Calura', 'Vendemmia', 'Mosto', 'Nebbia', 'Brace', 'Lunga Notte'].map(n => ({ nome: n, giorni: 30, it: '' }));
    const ora = Date.now(), nov = novita(ora);
    App.saveActiveCampaign({
      demoNovita: 2, homebrew: nov.homebrew, combatSessions: nov.combatSessions, negozi: nov.negozi, stileImmagini: 'olio',
      locations: App.getActiveCampaign().locations.map((l) => l.id === corvara ? { ...l, negozi: [nov.bottega] } : l),
      calendario: { tipo: 'custom', nome: 'Calendario di Valmora', mesi, giorni_settimana: ['Primo', 'Secondo', 'Terzo', 'Quarto', 'Quinto', 'Sesto', 'Riposo'], anno_base: 1, prefisso_anno: 'Anno', festivita: [], anno: 742, mese: 8, giorno: 14, ora: 18, minuti: 0 },
      calendarioEventi: [
        { id: 'cev_demo1', titolo: 'Prima scossa sull\'Ardegna', data: { anno: 742, mese: 8, giorno: 2 }, tipo: 'evento', categoria: 'disastro', layer: 'mondo', descrizione: 'La terra trema per tutta la notte. Al mattino, dal cratere sale fumo.', entita: [{ tipo: 'luoghi', id: ardegna, nome: 'Monte Ardegna' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo2', titolo: 'Il party arriva a Valmora', data: { anno: 742, mese: 8, giorno: 9 }, tipo: 'evento', categoria: 'sociale', layer: 'campagna', descrizione: 'Prima sera al Tino Rovesciato.', entita: [{ tipo: 'luoghi', id: valmora, nome: 'Valmora' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo3', titolo: 'Scontro nella cripta', data: { anno: 742, mese: 8, giorno: 12 }, tipo: 'evento', categoria: 'combattimento', layer: 'campagna', descrizione: 'Il party respinge i Custodi all\'ingresso della cripta.', entita: [{ tipo: 'luoghi', id: cripta, nome: 'Cripta della Fiamma Quieta' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo4', titolo: 'Ultimi carri per Corvara', data: { anno: 742, mese: 8, giorno: 17 }, tipo: 'deadline', categoria: '', layer: 'campagna', descrizione: 'Dopo questa data la strada verrà chiusa dalla guardia.', entita: [{ tipo: 'luoghi', id: corvara, nome: 'Corvara' }], promemoriaGiorni: 5, conseguenza: 'La guardia chiude la strada: il vino resta a Valmora, Bertrando rischia la rovina e la Gilda dei Vignaioli diventa sospettosa verso il party.', completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo6', titolo: 'Inizia la vendemmia', data: { anno: 742, mese: 7, giorno: 24 }, tipo: 'evento', categoria: 'sociale', layer: 'mondo', descrizione: 'Tutta Valmora è nelle vigne. Bertrando promette a Corvara il raccolto migliore da anni.', entita: [{ tipo: 'luoghi', id: valmora, nome: 'Valmora' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo7', titolo: 'Le crepe nei campi', data: { anno: 742, mese: 8, giorno: 5 }, tipo: 'evento', categoria: 'disastro', layer: 'mondo', descrizione: 'Si aprono le prime crepe tra i filari. Dall\'Ardegna scende odore di zolfo.', entita: [{ tipo: 'luoghi', id: ardegna, nome: 'Monte Ardegna' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo8', titolo: 'L\'amuleto tra le braci', data: { anno: 742, mese: 8, giorno: 10 }, tipo: 'evento', categoria: 'scoperta', layer: 'campagna', descrizione: 'Tra i resti della creatura di fuoco il party trova un amuleto dei Custodi della Cenere.', entita: [{ tipo: 'luoghi', id: valmora, nome: 'Valmora' }], promemoriaGiorni: 3, completata: false, creatoAt: ora, aggiornatoAt: ora },
        { id: 'cev_demo9', titolo: 'Consiglio di guerra a Corvara', data: { anno: 742, mese: 8, giorno: 22 }, tipo: 'evento', categoria: 'politico', layer: 'campagna', descrizione: 'Il capitano Dalia Ferraguto decide se evacuare la valle.', entita: [{ tipo: 'luoghi', id: corvara, nome: 'Corvara' }], promemoriaGiorni: 5, completata: false, creatoAt: ora, aggiornatoAt: ora },
      ],
      sessioni_log: [
        { id: 'sess_demo1', numero: 1, titolo: 'Cenere sul vino', data: new Date(ora - 14 * 864e5).toISOString().slice(0, 10), data_inworld: { anno: 742, mese: 8, giorno: 9 }, stato: 'giocata',
          recap: 'Il party arriva a Valmora mentre cade la prima cenere. Al Tino Rovesciato conosce Tessa e Bertrando, che offre un lavoro: scortare i carri a Corvara. Nella notte, una creatura di fuoco attacca le vigne: Grun la abbatte, ma tra le sue braci il gruppo trova un amuleto dei Custodi della Cenere.',
          creatoAt: ora, aggiornatoAt: ora },
        { id: 'sess_demo2', numero: 2, titolo: 'La cripta', data: new Date(ora - 7 * 864e5).toISOString().slice(0, 10), data_inworld: { anno: 742, mese: 8, giorno: 12 }, stato: 'giocata',
          recap: 'Fratello Orsino porta il party alla Cripta della Fiamma Quieta. All\'ingresso, i Custodi attaccano. Dentro, il primo dei tre anelli del sigillo è spezzato, e sul pavimento c\'è un\'impronta di zoccolo. Selvaggia nota che qualcuno è entrato e uscito molte volte.',
          creatoAt: ora, aggiornatoAt: ora },
        sessioneTre({ locanda, cripta, ardegna, tessa, orsino, cinerea, rocco }, ora),
      ],
      tabelleCasuali: [
        { id: 'tab_demo1', nome: 'Incontri sul Monte Ardegna', dado: '20', categoria: 'Viaggio & Incontri', luoghi: [ardegna],
          sorgente: '1-6 Una colata di lava improvvisa taglia il sentiero\n7-10 {1d4+1} Custodi della Cenere in pellegrinaggio\n11-14 Un elementale del fuoco minore che vaga confuso\n15-17 Un eremita che chiede di riportare il suo mulo a valle\n18-19 Una galleria di gas: TS su Costituzione CD 13\n20 Qualcosa di strano: [[Segni del vulcano]]', creatoAt: ora, aggiornatoAt: ora },
        { id: 'tab_demo2', nome: 'Segni del vulcano', dado: 'pesi', categoria: 'Ambiente & Atmosfera', luoghi: [],
          sorgente: '3 La cenere forma per un istante un volto nel cielo\n2 Tutti gli uccelli della valle tacciono di colpo\n2 Le botti del Tino Rovesciato si scaldano da sole\n1 Una scossa apre una crepa che mostra un\'antica scalinata', creatoAt: ora, aggiornatoAt: ora },
        { id: 'tab_demo3', nome: 'Voci al Tino Rovesciato', dado: '6', categoria: 'Strumenti Narrativi', luoghi: [locanda],
          sorgente: 'Bertrando ha venduto metà della vendemmia prima ancora di raccoglierla\nDi notte si vedono torce salire verso il cratere\nFratello Orsino non invecchia: mia nonna lo conosceva già vecchio\nA Corvara pagano il triplo per il vino che sa di cenere\nElio, il figlio di Tessa, porta un amuleto nuovo\nNella cripta c\'è un tesoro dei monaci, e nessuno ha il coraggio di prenderlo', creatoAt: ora, aggiornatoAt: ora },
      ],
      segreti: [
        { id: 'seg_demo1', titolo: 'Madre Cinerea ha spezzato il primo anello', scoperto: false, creatoAt: ora, aggiornatoAt: ora,
          descrizione: 'Madre Cinerea è entrata nella cripta tre mesi fa con i Custodi e ha spezzato il primo anello del sigillo. Le impronte di zoccolo sono sue.',
          indizi: [
            { id: 'ind_demo1', testo: 'Le impronte di zoccolo nella cripta: chi ha sangue infernale ha i piedi caprini', dove: { tipo: 'luoghi', id: cripta, nome: 'Cripta della Fiamma Quieta' }, condizione: 'Indagare CD 13 nella cripta', trovato: true },
            { id: 'ind_demo2', testo: 'Elio ha visto Madre Cinerea uscire dalla cripta con una chiave di bronzo', dove: { tipo: 'png', id: tessa, nome: 'Tessa Brunvento' }, condizione: 'Tessa lo dice solo se il party promette di proteggere Elio', trovato: false },
            { id: 'ind_demo3', testo: 'La chiave di bronzo della cripta manca dal reliquiario dei monaci', dove: { tipo: 'png', id: orsino, nome: 'Fratello Orsino' }, condizione: 'Persuasione CD 14, oppure aiutarlo a riordinare il reliquiario', trovato: false },
          ] },
      ],
      sessioneZero: { aspettative: { tono: 'Avventura classica', morte: 'Possibile', pvp: 'Solo con il consenso di entrambi', combattimento: 'Bilanciato', esplorazione: 'Molta', interazione: 'Bilanciata', note: 'Ogni due venerdì alle 21. I tiri si fanno in vista.' },
        linee: ['Violenza su bambini'], veli: ['Tortura esplicita'], strumenti: ['cartaX', 'linee', 'porta', 'stelle'], aggiornatoAt: ora },
      clocks: [{ nome: 'Eruzione dell\'Ardegna', max: 8, current: 3, nota: 'L\'Ardegna erutta: la cenere copre la valle e Valmora va evacuata (avanza di 1 per ogni anello spezzato o settimana passata)' },
               { nome: 'Pazienza della guardia di Corvara', max: 6, current: 1, nota: 'La guardia chiude la valle: nessuno entra o esce senza un lasciapassare' }],
      // Video verificati il 2026-11-07 (oEmbed di YouTube): musica e ambienti pensati per il gioco di ruolo
      playlist: [
        { id: 'pl_demo1', nome: 'Taverna', descrizione: 'Serate alla locanda di Valmora', tracce: [
          { id: 'tr_demo1', nome: 'Locanda affollata, con musica', url: 'https://www.youtube.com/watch?v=RUn1dJY6syc' },
          { id: 'tr_demo2', nome: 'Taverna medievale', url: 'https://www.youtube.com/watch?v=vyg5jJrZ42s' } ] },
        { id: 'pl_demo2', nome: 'Battaglia', descrizione: 'Scontri con i Custodi della Cenere', tracce: [
          { id: 'tr_demo3', nome: 'Combattimento, un\'ora', url: 'https://www.youtube.com/watch?v=t3B802PIuB0' },
          { id: 'tr_demo4', nome: 'Scontro teso', url: 'https://www.youtube.com/watch?v=378jfMSW8V4' } ] },
        { id: 'pl_demo3', nome: 'Esplorazione', descrizione: 'In viaggio sui fianchi dell\'Ardegna', tracce: [
          { id: 'tr_demo5', nome: 'Foresta misteriosa', url: 'https://www.youtube.com/watch?v=4Y6n-1XQSfE' },
          { id: 'tr_demo6', nome: 'Terre selvagge', url: 'https://www.youtube.com/watch?v=RQJiDxIiWAc' },
          { id: 'tr_demo7', nome: 'Ambienti di Tabletop Audio', url: 'https://tabletopaudio.com/' } ] },
        { id: 'pl_demo4', nome: 'La cripta', descrizione: 'Il rituale di Madre Cinerea', tracce: [
          { id: 'tr_demo8', nome: 'Rituale oscuro', url: 'https://www.youtube.com/watch?v=5Y7oXb_Vmsc' },
          { id: 'tr_demo9', nome: 'Sotterraneo', url: 'https://www.youtube.com/watch?v=wScEFaoqwPM' } ] },
      ],
      wiki: { ...(App.getActiveCampaign().wiki || {}), lore: [
        ...nov.lore,
        { id: 'n_demo1', titolo: 'L\'Ordine della Fiamma Quieta', categoria: 'Storia', tags: ['storia', 'ordine'], creatoAt: ora, aggiornatoAt: ora,
          contenuto: '<p>Tre secoli fa i monaci dell\'Ordine incatenarono il fuoco del ' + link('luogo:Monte Ardegna', 'Monte Ardegna') + ' con un sigillo di tre anelli, nascosto nella ' + link('luogo:Cripta della Fiamma Quieta', 'Cripta della Fiamma Quieta') + '.</p>' +
            '<h3>La regola</h3><p>Ogni monaco vegliava sul ' + link('Il sigillo dei tre anelli', 'sigillo') + ' per un anno intero, senza scendere a valle. In cambio ' + link('luogo:Valmora', 'Valmora') + ', il villaggio fondato dall\'Ordine, mandava pane e vino agli eremi sul vulcano. Da quei carri nasce il commercio che oggi la ' + link('fazione:Gilda dei Vignaioli', 'Gilda dei Vignaioli') + ' porta fino a ' + link('luogo:Corvara', 'Corvara') + '.</p>' +
            '<h3>La fine</h3><p>L\'ordine si sciolse un secolo fa: il vulcano taceva da così tanto che nessuno credeva più al pericolo. Ne resta solo ' + link('png:Fratello Orsino', 'Fratello Orsino') + '. #storia</p>' +
            '<div class="wiki-callout wiki-callout-read"><span class="wiki-callout-label">DA LEGGERE AD ALTA VOCE</span><p>Sopra la porta dell\'eremo, consumate dal vento, restano poche parole: «Finché uno veglia, tutti dormono».</p></div>' },
        { id: 'n_demo2', titolo: 'Il sigillo dei tre anelli', categoria: 'Magia', tags: ['magia'], creatoAt: ora, aggiornatoAt: ora,
          contenuto: '<p>Ogni anello trattiene un terzo del fuoco. Quando il terzo si spezza, il vulcano erutta.</p><p>Il primo anello è già rotto: il party lo ha visto nella ' + link('luogo:Cripta della Fiamma Quieta', 'Cripta della Fiamma Quieta') + '. Chi lo ha spezzato è ' + link('png:Madre Cinerea', 'Madre Cinerea') + ', ma i personaggi non lo sanno ancora.</p><div class="wiki-callout wiki-callout-secret"><span class="wiki-callout-label">SEGRETO DM</span><p>Il sigillo si ripara solo con il sacrificio volontario di chi lo ha creato: ' + link('png:Fratello Orsino', 'Fratello Orsino') + ' lo sa, e non lo dice.</p></div>' },
        { id: 'n_demo3', titolo: 'Chi sono i Custodi', categoria: 'Fazioni', tags: ['fazioni'], creatoAt: ora, aggiornatoAt: ora,
          contenuto: '<p>I ' + link('fazione:Custodi della Cenere', 'Custodi della Cenere') + ' sono arrivati a valle con le prime scosse, offrendo preghiere e pane a chi ha perso il raccolto. Li guida ' + link('png:Madre Cinerea', 'Madre Cinerea') + ', e al ' + link('luogo:Il Tino Rovesciato', 'Tino Rovesciato') + ' c\'è già chi li difende.</p><div class="wiki-callout wiki-callout-clue"><span class="wiki-callout-label">INDIZIO</span><p>Elio, il figlio di ' + link('png:Tessa Brunvento', 'Tessa Brunvento') + ', porta il loro amuleto sotto la camicia.</p></div>' },
        { id: 'n_demo4', titolo: 'La strada per Corvara', categoria: 'Luoghi', tags: ['viaggio'], creatoAt: ora, aggiornatoAt: ora,
          contenuto: '<p>Due giorni di carro da ' + link('luogo:Valmora', 'Valmora') + ' a ' + link('luogo:Corvara', 'Corvara') + ', lungo il fiume. ' + link('png:Bertrando Viti', 'Bertrando Viti') + ' deve far passare la vendemmia prima che ' + link('png:Capitano Dalia Ferraguto', 'il capitano Ferraguto') + ' chiuda la strada.</p>' },
      ], sessioni: [] },
    });

    Toast.show('Campagna di esempio pronta: esplora Dashboard, Wiki, Calendario e Generatori', 'success', 5000);
    App.navigateTo('campagna');
  };

  // Dalla pagina di presentazione (?demo=1) si arriva direttamente nella campagna di esempio
  document.addEventListener('DOMContentLoaded', () => {
    if (!new URLSearchParams(location.search).has('demo')) return;
    setTimeout(() => {
      try { crea(); } catch (e) {}
      history.replaceState(null, '', location.pathname);
    }, 700);
  });

  return { crea, NOME };
})();
