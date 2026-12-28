<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-orizzontale-scuro.svg">
  <img src="brand/logo-orizzontale-chiaro.svg" alt="Pocket GM Screen" width="372" height="60">
</picture>

# Pocket GM Screen

**Tutta la campagna, in tasca.** Prima si chiamava DM Toolkit: le campagne salvate restano dove sono.

[![Scopri](https://img.shields.io/badge/scopri-il%20sito%20di%20presentazione-8B2635?style=flat-square)](https://pocketgmscreen.pages.dev/scopri/)
[![Live](https://img.shields.io/badge/apri-l'app-crimson?style=flat-square)](https://pocketgmscreen.pages.dev/)
[![Trailer](https://img.shields.io/badge/guarda-il%20trailer-FF0000?style=flat-square&logo=youtube&logoColor=white)](https://youtu.be/VDOrEB4ioKI)
[![D&D 5e](https://img.shields.io/badge/D%26D-5e%202014%20%2F%202024-8B2635?style=flat-square)](https://pocketgmscreen.pages.dev/)
[![Vanilla JS](https://img.shields.io/badge/stack-Vanilla%20JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://pocketgmscreen.pages.dev/)
[![Firebase](https://img.shields.io/badge/sync-Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License](https://img.shields.io/badge/game%20data-SRD%20CC--BY--4.0-lightgrey?style=flat-square)](https://www.dndbeyond.com/srd)

Web app per Dungeon Master di D&D 5e (edizioni 2014 e 2024) per gestire una campagna dalla preparazione della sessione al combattimento al tavolo, da qualsiasi dispositivo e senza installare nulla.

![Pocket GM Screen in azione: Dashboard, percorso a tappe sulla mappa, tempi di viaggio, combat tracker e musica](docs/img/demo.gif)

### [Scopri Pocket GM Screen](https://pocketgmscreen.pages.dev/scopri/)

Il sito di presentazione, con le funzioni mostrate passo per passo. Se vuoi andare subito al sodo, [apri l'app](https://pocketgmscreen.pages.dev/).

Per vederla in azione: apri l'app e, nella Home vuota, scegli **"Prova con una campagna di esempio"**. Si crea *Le Ceneri di Valmora*, già piena di PNG, luoghi, sessioni, tabelle e calendario.

<table>
  <tr>
    <td width="50%"><img src="scopri/img/app-dashboard.jpg" alt="La Dashboard della campagna"><br><b>Dashboard</b>: l'ultima sessione, i fili in sospeso, le scadenze</td>
    <td width="50%"><img src="docs/img/png.jpg" alt="La scheda di un PNG con il segreto del DM e cosa sa"><br><b>Scheda di un PNG</b>: segreto del DM e cosa può rivelare</td>
  </tr>
  <tr>
    <td><img src="docs/img/schermo.jpg" alt="Lo Schermo del DM con party, dadi, tempo e condizioni"><br><b>Schermo del DM</b>: i blocchi che ti servono al tavolo</td>
    <td><img src="docs/img/mappa.jpg" alt="Un regno generato nella pagina Mappa, con i luoghi segnati dai pin"><br><b>Mappa</b>: un regno generato, con i luoghi già segnati</td>
  </tr>
  <tr>
    <td><img src="scopri/img/app-tiro.jpg" alt="Una tabella casuale tirata nella pagina Generatori"><br><b>Generatori</b>: le tue tabelle casuali, a un clic</td>
    <td><img src="docs/img/scrittoio.jpg" alt="Uno stemma creato nello Scrittoio"><br><b>Scrittoio</b>: stemmi e documenti per i giocatori</td>
  </tr>
  <tr>
    <td><img src="docs/img/esagoni.jpg" alt="Un regno con la griglia di esagoni, gli esagoni esplorati e il segnalino del gruppo"><br><b>Esagoni</b>: esplorazione esagono per esagono, con i tempi di viaggio</td>
    <td><img src="docs/img/calendario.jpg" alt="Il calendario con le fasi della luna, il meteo di ogni giorno e un mercato che si ripete ogni mese"><br><b>Calendario</b>: lune, stagioni e meteo legati alla data</td>
  </tr>
</table>

---

## In breve

| Area | Cosa offre |
|---|---|
| Wiki | Editor completo, [[collegamenti]], @menzioni, tag, grafo, modelli, import da foglio di calcolo |
| Mondo | PNG, Luoghi, Fazioni, Quest, PG, Trame, Incontri |
| Mappe | Mappe interattive con segnaposto, mappe annidate, percorsi e tempi di viaggio, esagoni ed esplorazione, zoom con due dita |
| Cartografo | Genera regni (con i confini tra i regni), città, villaggi, caverne, dungeon su più livelli ed edifici; ritocchi, tavolo virtuale, stampa in scala |
| Scrittoio | Stemmi con la blasonatura; lettere, taglie, editti, avvisi, gazzette, contratti, menu e mappe del tesoro, scritti con i nomi della campagna o da te |
| Calendario | Calendario in-world personalizzabile con lune, stagioni, meteo, anni bisestili ed ere; eventi anche ricorrenti, scadenze, timeline |
| Sessioni | Combat tracker, scene planner, diario delle sessioni, clock |
| Generatori | 22 generatori pronti + **le tue tabelle casuali**, con tiri multipli e variabili |
| Compendio | SRD 5.1 e 5.2.1, homebrew |
| Schermo del DM | Blocchi personalizzabili, trascinabili |
| Sincronizzazione | Google Drive per i dati, Firebase come segnale in tempo reale |
| App installabile | Su PC, tablet e telefono, funziona anche offline |

---

## Funzionalità

### Wiki

![Dalla nota della Wiki alla scheda del luogo, poi Entra in scena e il grafo dei legami](docs/img/demo-wiki.gif)

Editor con barra di formattazione (titoli, grassetto, corsivo, colori, evidenziatore) e riquadri speciali: Da leggere ad alta voce, Segreto DM, Bottino, Indizio, Trappola, Idea al volo. Le note supportano:

- **Collegamenti** — `[[Nome PNG]]`, `[[location:Castello]]`, `[[faction:Gilda]]`, con navigazione diretta all'elemento collegato
- **@menzioni** — scrivi `@` in qualsiasi editor per scegliere un elemento della campagna, o crearne uno nuovo al volo
- **Tag** — `#tag` colorati, con barra e filtro
- **Collegamenti inversi** — ogni nota sa chi la cita
- **Grafo** — tutti i legami della campagna, cliccabili: i collegamenti nelle note e i campi delle schede, come la sede di un PNG o la sua fazione
- **Modelli** — Sessione, Lore, PNG, Luogo, Oggetto magico, Dungeon/Stanza, Evento/Segreto, Negozio, più i tuoi
- **Import da foglio di calcolo** — PNG, luoghi e altro da CSV (compatibile con Excel in italiano)
- **Cestino** — le voci eliminate si possono recuperare

La ricerca globale `Ctrl+K` cerca in note, PNG, luoghi, fazioni e Compendio, anche nel contenuto dei campi.

![Il grafo della campagna di esempio](docs/img/grafo.jpg)

### Mondo

PNG, Luoghi, Fazioni, Quest, PG, Trame e Incontri hanno ciascuno la propria sezione nella Wiki, con campi dedicati (per esempio ruolo, obiettivi, segreto DM, attitudine della fazione verso il party) e date in-world di nascita, fondazione o creazione.

- **Ritratti** da link o caricati dal dispositivo. Con Google Drive collegato finiscono sul tuo Drive. Si possono incollare anche i link di condivisione di Drive: l'app li trasforma da sola nell'immagine, e se non si vede spiega il perché (per esempio se il file non è condiviso con "Chiunque abbia il link").
- **Statistiche complete** per PNG e PG: caratteristiche, CA, PF, tiri salvezza, azioni.
- **Momenti dei personaggi** — cronologia degli eventi importanti di ogni PNG e PG.
- **Reputazione con le fazioni** — una scala da Nemica giurata a Devota, con la cronologia di cosa l'ha fatta cambiare e quando (anche in data in-world).
- Rinominare un elemento aggiorna tutti i `[[collegamenti]]` nelle note.
- **"Entra in scena"** — nella scheda di un luogo, un pulsante compone la scena con quello che hai già scritto: i PNG che stanno lì, le quest in gioco, il tempo secondo la stagione del calendario, rumori e odori, un evento in corso, una voce di corridoio con schede vere e un tiro su ogni tabella collegata. Si può rigenerare, copiare o aggiungere alle note della sessione.
- **Segreti e indizi** — ogni segreto ha i suoi indizi, e ogni indizio sta in un PNG, un luogo o una quest, con la condizione per ottenerlo (per esempio "Persuasione CD 14"). La scheda di un PNG mostra **cosa sa** e come farselo dire; la Dashboard mostra i segreti non ancora rivelati e avvisa quando un segreto ha meno di tre indizi.
- **Importa da un'altra campagna** — copia luoghi, fazioni, PNG, note Lore e tabelle da un'altra campagna, per una one shot o un secondo gruppo nello stesso mondo.
- Una nota creata da un modello PNG o Luogo crea anche l'elemento corrispondente e resta collegata. Salvare un elemento invece **non** crea più note doppie nella Lore.

![La scheda di un luogo](scopri/img/app-luogo.jpg)

![Entra in scena: la scena composta con quello che hai già scritto](scopri/img/app-scena.jpg)

### Mappe

Carica un'immagine come mappa interattiva. Puoi spostarla trascinando e ingrandirla con la rotella o, su tablet e telefono, **con due dita**.

- **Segnaposto** collegabili a PNG, luoghi, fazioni o note; le coordinate sono in percentuale, quindi restano giuste su ogni schermo.
- **Mappe annidate** — un segnaposto può aprire un'altra mappa (regione → città → taverna), con il pulsante per tornare indietro.
- **Distanze e percorsi** — con **Percorso** clicchi una tappa dopo l'altra, segnaposto o punti qualsiasi della mappa: la linea si disegna sulla mappa con i km di ogni tratto e il totale. In **Tempi di viaggio** ogni tratto ha il suo terreno (strada, colline, montagna, mare aperto…): sulla terraferma si va a piedi o a cavallo, in mare in barca o in nave, con il passo lento, normale o veloce. I tratti in mare si vedono azzurri sulla mappa. Una giornata di viaggio è di 8 ore, e **Fai passare il viaggio nel Calendario** fa avanzare la data e l'ora della campagna.
- **Esagoni ed esplorazione** — con **Esagoni** la mappa si copre di una griglia esagonale, che si accende e si spegne per ogni mappa. Tocchi un esagono per segnarlo come esplorato, per spostarci il gruppo o per scriverci una nota che vedi solo tu. Spostando il gruppo l'app calcola il tempo di viaggio secondo il terreno e, se vuoi, fa avanzare il Calendario. La griglia ha il lato in km, si mette con il lato o con la punta in alto, mostra i numeri degli esagoni (0101, 0102…) e si sposta per allinearla a una griglia già disegnata sulla mappa.

![Un regno con la griglia di esagoni: gli esagoni esplorati sono velati di giallo e il segnalino del gruppo sta nel suo esagono](docs/img/esagoni.jpg)

### Cartografo

![I sei tipi di mappa del Cartografo: regno, città, villaggio, caverna, dungeon e abitazione](docs/img/cartografo-mappe.jpg)

Crea una mappa da zero, senza caricare nulla: **regno** (isola, continente, arcipelago o costa, con strade, rotte via mare e distanze), **città**, **villaggio**, **caverna o radura**, **dungeon** (con le stanze descritte) e **abitazione** (un disegno per ogni piano, più il tetto).

![Il Cartografo genera un regno, poi una città, un dungeon e una casa su più piani](docs/img/demo-cartografo.gif)

- **Tre colori** per ogni mappa: **Carta** (chiara, da stampare), **Colori** (prati, boschi e mari colorati) e **Notte** (su blu notte). Montagne, colline, boschi e città sono disegnati in modo da riconoscerli a colpo d’occhio. I **nomi** possono essere all’italiana, elfici, nanici, orcheschi o nordici, e una mappa creata da un segnaposto eredita quelli della regione.
- Scegli forma, dimensione, colori e cosa mostrare, oppure lascia fare al caso con **A caso**: resta nel tipo di mappa scelto e, con **Tieni i miei colori**, non cambia il tuo stile. **Mappa precedente** ti riporta a quella di prima.
- **Metti nelle mappe** la porta nella pagina Mappa con la scala già impostata e i luoghi segnati dai pin con le loro note. A richiesta crea anche le schede Luogo nella Wiki.
- **Genera la sua mappa**: clicca un pin e crea la mappa di quel luogo, già collegata. La città nata da un regno eredita ciò che lì si vede, come il mare e il fiume. Così si scende dal regno alla città fino alla locanda, e si torna indietro.
- **Scarica PNG o SVG** per stamparla o usarla altrove. Il codice della mappa, con le stesse opzioni, ridà la stessa mappa.
- **Ritocca** — dopo averla generata, rinomini o nascondi ogni nome scritto sulla mappa e aggiungi scritte tue toccando il punto giusto. I segnaposto seguono i nomi nuovi, e i ritocchi restano anche cambiando colori o opzioni.
- **Confini tra i regni** — da 2 a 6 regni, ognuno con la sua capitale: i confini seguono creste e fiumi, ogni regno ha il suo nome sulla mappa e, a scelta, una tinta leggera.
- **Città** con mura, castello, fiume, mare, **cimitero** fuori dalle porte (o camposanto dentro le mura) e **baraccopoli** addossata alle mura.
- **Dungeon su più livelli** — fino a 3, uno accanto all'altro, con le scale che scendono al livello dopo.
- **Tavolo virtuale** — dungeon e case si esportano in Universal VTT (.dd2vtt) con muri e porte già pronti, per Foundry, Roll20, Fantasy Grounds e gli altri tavoli virtuali.
- **Stampa in scala** — dungeon e case su fogli A4 numerati da unire, un quadretto = 1,5 m = 2,5 cm, la misura delle miniature, con la griglia di combattimento a scelta. I fogli vuoti non si stampano.

I generatori sono scritti apposta per il toolkit e funzionano senza servizi esterni. Senza Google Drive collegato, l'immagine messa nelle mappe resta solo sul dispositivo.

### Scrittoio

![Lo Scrittoio crea stemmi, poi una lettera, una taglia, un editto e una mappa del tesoro con i nomi della campagna](docs/img/demo-scrittoio.gif)

- **Stemmi** con forma, colori, simbolo, corona, mantello e motto, e sotto la **blasonatura** in araldica italiana ("D'azzurro, al leone d'oro"), scritta da sola e modificabile. Assegnato a una Fazione o a un Luogo, diventa l'immagine della sua scheda; quello di una Fazione diventa anche il sigillo dei suoi documenti. Se hai già uno stemma tuo, caricalo come immagine nella scheda della Fazione: finisce su editti e lettere.
- **Documenti da consegnare ai giocatori**: lettere sigillate, taglie, editti, avvisi da bacheca, mappe del tesoro, **gazzette** su due colonne, **contratti** con clausole numerate e due firme, **menu della locanda** con i prezzi. Il testo nasce con i nomi di PNG, luoghi e fazioni della campagna e si può sempre modificare, così come la carta, il suo stato e gli **effetti** (sangue, vino, cera di candela, foglio bagnato).
- **Foglio bianco** per scrivere quello che vuoi, e **Riapri** per modificare un documento salvato nella Wiki o lo stemma di una Fazione.
- **Mostra ai giocatori** apre il documento a schermo intero, da girare verso il tavolo.

![Una gazzetta nello Scrittoio, con il riquadro In breve e le macchie di vino](docs/img/scrittoio-gazzetta.jpg)
- **Salva nella Wiki** lo mette tra le schede Lore e, con una spunta, anche nella **Vista giocatori**. L'immagine si salva nella scheda solo con Google Drive collegato; altrimenti resta il testo e puoi scaricare il PNG.

### Calendario e Timeline

![Il calendario della campagna di esempio](docs/img/calendario.jpg)

- Calendario in-world con preset (Forgotten Realms, Greyhawk…) o **completamente personalizzato**: mesi, giorni della settimana, festività, data e ora di oggi, **anni bisestili** ed **ere** ("Anno 12, Seconda Era").
- **Lune, stagioni e meteo** legati alla data: una o più lune con le loro fasi, le stagioni, e il meteo di ogni giorno secondo il clima scelto, sempre uguale per la stessa data e con cambi graduali. Si vedono nella griglia del mese, nel giorno aperto e nel blocco Meteo dello Schermo del DM, e ognuno si accende e si spegne.
- **Il tempo passa** con i pulsanti dello Schermo del DM (minuti, ore, giorni, **riposo breve** e **riposo lungo**) e con i viaggi della pagina Mappe.
- **Eventi e scadenze** con promemoria; le scadenze vicine compaiono nella Dashboard. Un evento può **ripetersi** ogni anno (feste, anniversari) o ogni mese (mercati, tributi).
- **Conseguenze programmate** — una scadenza può dire cosa succede se il party non interviene: prima della data compare come "Se scade…", dopo come "È successo…". Anche un clock pieno mostra la sua conseguenza.
- **Timeline** di eventi e sessioni: gli eventi vicini nel tempo vanno su righe diverse, così i nomi non si sovrappongono mai. Lo zoom allarga solo il tempo, le scritte restano leggibili.

![La timeline della campagna di esempio](docs/img/timeline.jpg)

### Sessioni

![Chiudi la sessione in 5 domande](scopri/img/app-chiusura.jpg)

- **Combat tracker** — iniziativa, PF, CA, condizioni, concentrazione con CD automatica, effetti con conto alla rovescia dei round, riposi brevi e lunghi.
- **Schermo sempre acceso** — su tablet e telefono lo schermo non si spegne durante uno scontro (oppure sempre, o mai: si sceglie nelle Impostazioni).
- **Scene planner** — la sequenza di momenti di ogni sessione (apertura, combattimento, sociale, esplorazione, rivelazione, cliffhanger…), riordinabile.
- **Diario delle sessioni** — numero, titolo, date reale e in-world, stato, PNG coinvolti, preparazione e riassunto. Ogni sessione può avere la sua nota nella Wiki.
- **Chiudi la sessione in 5 domande** — cosa è successo, XP e bottino, fili rimasti aperti, gancio per la prossima volta, momento migliore. Dalle risposte l'app compila da sola il diario della sessione, i ganci in Dashboard, la prossima sessione pianificata, un Momento del PG e il "Previously On…".
- **Avvio guidato della sessione** (facoltativo, si attiva da Impostazioni) — prima di iniziare, in un colpo d'occhio: il "Previously On…" da leggere, la sessione pianificata, clock e ganci aperti, segreti da far emergere, linee e veli della Sessione Zero.
- **Il mondo si muove** — dopo ogni sessione ogni fazione fa una mossa fuori scena (con un pulsante Idea che usa i nomi della tua campagna) e avanza sul suo orologio verso l'obiettivo. Le mosse restano nella scheda della fazione e compaiono in Dashboard e nell'avvio guidato.
- **"Previously On…"** — il riassunto dell'ultima sessione, pronto da leggere al tavolo.
- **Party** — i PG con classe, livello, PF, CA, punteggi passivi e ispirazione, sincronizzati con la sezione PG della Wiki.
- **Clock** — per rituali, inseguimenti, pressione delle fazioni.

### Generatori

![Una tabella personale tirata, un PNG generato e le voci di corridoio con i nomi della campagna](docs/img/demo-generatori.gif)


22 generatori per improvvisare: PNG completo, meteo, rumori e odori, descrizione di luoghi, nomi di luoghi, negozio (con i prezzi degli oggetti magici), biblioteca, bottino, viaggio, incontri, incontro bilanciato, voci di corridoio, accenti, nomi, follia, ganci, oracolo, missioni. Sono divisi in **schede per categoria** (PNG, ambiente, negozio, bottino, viaggio, strumenti narrativi, dungeon) con una **ricerca per nome**, così vedi solo quello che ti serve. Tutti, comprese "Le mie tabelle", si possono nascondere da **Personalizza** e riordinare. Il **Generatore Nomi** non propone nomi già usati dai tuoi PNG, e le **Voci di corridoio** aggiungono due voci costruite con PNG, luoghi e fazioni della tua campagna, cliccabili.

- **Trappole ed enigmi** — trappole con innesco, CD e danni adatti al livello del party e alla pericolosità scelta, come accorgersene e disinnescarle; enigmi con suggerimento e soluzione; indovinelli con risposta. Soluzioni e risposte restano nascoste finché non le apri.
- **Dungeon e stanze** — una stanza alla volta per tema (rovina, cripta, caverna, fortezza, tempio, tana di mostri) con dimensioni, sensazioni, uscite, contenuto e complicazioni, oppure un intero **dungeon in cinque stanze**.
- **Taverne e insediamenti** — taverne con oste, clientela, specialità, voci e problemi; villaggi, paesi e città con popolazione, chi comanda, PNG chiave e problema del momento. Un clic e diventano un Luogo della tua campagna.
- **Eventi di viaggio e riposo** — cosa succede lungo la strada o al campo, per ambiente (foresta, montagna, palude, deserto, pianura, costa, sotterraneo, città).

**Le mie tabelle** — le tabelle casuali del tuo mondo: le scrivi tu, l'app le tira.

- Dado d4, d6, d8, d10, d12, d20, d100 oppure **pesi liberi**.
- Una voce per riga: con l'intervallo davanti (`1-3 Goblin`), solo il testo (le voci si dividono il dado), o con il peso (`3 Goblin`, esce tre volte più spesso).
- Dentro una voce, `{2d6+1}` tira dei dadi, `[[Altra tabella]]` tira su un'altra delle tue tabelle e `{PNG}`, `{Luogo}`, `{Fazione}`, `{PG}` pescano un nome della tua campagna.
- **Variabili**: una riga come `$capo = {PNG}` si tira una volta sola, e ogni `$capo` nelle voci diventa lo stesso nome.
- **Più tiri insieme**, da 1 a 10, senza doppioni (o con, se la tabella lo chiede).
- **Nelle note** mette il risultato nelle Note di sessione.
- L'anteprima mostra gli intervalli e avvisa di numeri scoperti, doppi o tabelle richiamate che non esistono.
- **Import da CSV** (anche da Excel, Google Fogli e Numbers), sempre rivisto prima di salvare, con la guida **Come fare il file** e un file d'esempio da scaricare.
- **Import da un'altra app** — note di Obsidian, Notion, Google Documenti, Word, Markdown, HTML o testo: l'app propone cosa è ogni nota (PNG, luogo, sessione, oggetto…), tu correggi e confermi. Collegamenti e copertine vengono mantenuti.
- Ogni tabella può avere una **categoria**: compare anche nella scheda dei generatori corrispondente (per esempio gli incontri in "Viaggio & Incontri").
- **Collegabili ai Luoghi**: "Incontri nella Foresta di Velmor" compare nella scheda della foresta, con il suo pulsante Tira.

### Compendio

![Nel Compendio un lupo feroce diventa un lupo di cenere a GS 5 con danni da fuoco](docs/img/demo-compendio.gif)


Mostri SRD 5.1 e 5.2.1 con GS normalizzato (comprese le frazioni 1/8, 1/4, 1/2), oggetti magici, equipaggiamento, incantesimi, regole, velocità di cavalcature e veicoli. Homebrew integrato: le note Wiki con tag `#oggetto` o `#mostro` finiscono nel Compendio. Preferiti per campagna, ricerca, filtri per tipo e GS.

**Mostri modificabili** — nella scheda di ogni mostro puoi cambiare il **Grado di Sfida** (come su 5e.tools): PF, CA, bonus di competenza, tiri salvezza, abilità, bonus per colpire, danni e CD si ricalcolano con la tabella della Guida del DM. Puoi anche dargli un nuovo nome e cambiare il tipo di danno (il goblin di fuoco, il lupo gelido) e mandare la variante direttamente al combattimento. Su schermi larghi l'elenco va su più colonne.

### Sessione Zero e sicurezza

![Sessione Zero: aspettative del tavolo, linee e veli dagli spunti, strumenti di sicurezza](docs/img/demo-sessionezero.gif)

- **Aspettative del tavolo** — tono, morte dei personaggi, conflitto tra PG, quanto combattimento, esplorazione e dialoghi, regole della casa.
- **Linee e veli** — cosa non comparirà mai e cosa resterà fuori scena, con gli spunti più comuni da aggiungere in un clic.
- **Strumenti al tavolo** — carta X, porta aperta, pausa, stelle e desideri, ciascuno spiegato.

### Schermo del DM

Griglia di blocchi trascinabili e ridimensionabili: percezioni passive del party, dadi rapidi, meteo, condizioni, mini combat tracker, calcolatore di incontri (2014/2024), data e ora in-world, note libere. Con il blocco **"Generatore o tabella"** puoi mettere sullo schermo qualsiasi generatore o una delle tue tabelle, con il suo pulsante. Il blocco **"Musica e atmosfere"** mostra le tue playlist. I blocchi si spostano trascinando l'intestazione (anche con le dita) e si allargano da 1 a 5 colonne con − e +.

### Musica e atmosfere

Una pagina per preparare **più playlist** — Battaglia, Taverna, Esplorazione, il tema di un nemico — con i link ai brani: YouTube, Spotify, Tabletop Audio, file su Google Drive. I video di YouTube si ascoltano direttamente nella pagina e la musica continua mentre usi il resto dell'app. Si salvano solo i link: nessun file audio passa dall'app.

### Dashboard e strumenti

- **Pagina della campagna** — clicca il nome della campagna in cima al menu: tutto a card con i conteggi, diviso in "Al tavolo", "Il mondo" e "Prepara".
- **La mia dashboard** — accanto alla Panoramica, una seconda vista dove scegli tu quali card vedere e in che ordine.

- **Primi passi** — in una campagna nuova, cinque cose da fare per partire (Sessione Zero, primo PNG, primo luogo, prima sessione, un generatore) che si spuntano da sole.

- **Fili in sospeso** — PNG, luoghi, fazioni, quest e trame non toccati da un po', per non perdere i ganci.
- **Prossime scadenze** dal calendario.
- **Scheda rapida PNG** dalla barra in alto, per consultare un PNG a metà sessione.
- **Blocco note** sempre a portata di mano.
- **Segnala un bug** e **Suggerisci una funzione**, direttamente dall'app.
- **Lanciadadi** sempre a portata di mano, con formule (`4d6kh3`, `2d8+5`) e il registro degli ultimi 50 tiri, con l'ora e i singoli dadi.
- Backup e ripristino in JSON, per campagna o completo, e backup automatico su Google Drive.

### Aspetto: tema e sfondo

- **Tema scuro o chiaro** — si cambia al volo con il pulsante luna/sole nella barra in alto, oppure da **Impostazioni > Aspetto**. La scelta resta salvata.
- **Colore di sfondo** — sempre in Impostazioni > Aspetto: Default, Grigio scuro, Grigio medio, Grigio chiaro, Ardesia e Pergamena. Lo sfondo scelto è una tinta che segue il tema: cambiando da scuro a chiaro resta la stessa tonalità, con la luminosità adatta al tema, e tutta l'interfaccia (pagina, sezioni, card) si adegua insieme.
- **Leggibilità garantita** — ogni combinazione di sfondo e tema è controllata perché i testi restino sopra la soglia di contrasto WCAG AA.
- **Dimensione del testo** — per ingrandire o ridurre il testo dell'interfaccia.

---

## Vista giocatori

Un link da mandare ai giocatori, che apre una pagina di sola lettura con **solo ciò che scegli tu**: il "Previously On…", i riassunti delle sessioni, i luoghi, i PNG, i documenti della Wiki e le mappe che selezioni. Si aggiorna da sola mentre giochi.

I giocatori non vedono mai la campagna: l'app pubblica una copia separata e ridotta sotto un codice lungo e non indovinabile, e da quella copia restano sempre esclusi i riquadri "Segreto DM", i campi segreti, motivazioni e personalità dei PNG e i punti ferita dei mostri. Serve aver fatto l'accesso (Google o anonimo).

## Sincronizzazione e collaborazione

Tre modalità, scelte al primo accesso:

```
Solo locale    ->  dati solo su questo dispositivo, nessun account
Anonimo        ->  Firebase, dati sul cloud senza credenziali
Google / Email ->  Firebase, più dispositivi e co-autori in tempo reale
```

Un account anonimo si può trasformare in account Google in qualsiasi momento senza perdere dati.

**Google Drive come archivio principale.** Con Drive collegato, i dati veri della campagna e le immagini stanno sul tuo Drive, in un file per campagna nella cartella "DM Toolkit". Firebase conserva solo un piccolo riferimento per campagna, usato come segnale istantaneo "qualcosa è cambiato" per aggiornare gli altri dispositivi.

- I dati restano privati nel tuo Drive. Il Client ID OAuth dell'app è condiviso e serve solo a identificare l'app presso Google: basta cliccare "Collega Drive" e scegliere il proprio account.
- **Su un dispositivo nuovo** le campagne si scaricano da sole appena colleghi Drive, anche se lo colleghi dopo aver fatto l'accesso.
- Ogni campagna ha **un solo file** su Drive, anche usandola da più dispositivi, e ogni immagine viene caricata **una volta sola**.
- **Ripristina da Drive** elenca i backup con data e peso, così si riconoscono subito quelli vuoti.
- Senza Drive collegato, Firebase porta i dati della campagna, ma **mai le immagini e i file pesanti**: quelli restano sul dispositivo e passano su Drive appena lo colleghi. Così Firebase resta leggero e dentro la quota gratuita.

**Collaborazione in tempo reale.** Chi ha creato la campagna copia un invito (es. `ABC234-XYZ567`) e lo manda a un altro master, che entra con il suo account Google e vede e modifica la stessa campagna, anche se i dati stanno sul Drive di chi l'ha creata. Gli inviti si possono annullare, e ogni co-autore si può togliere. Le modifiche partono 2 secondi dopo ogni cambiamento; le modifiche dei due lati vengono unite voce per voce, senza sovrascriversi. Cancellare una campagna vale per tutti i dispositivi, anche quelli offline in quel momento. La presenza online è mostrata nella barra in alto.

---

## App installabile e offline

Pocket GM Screen si installa come un'app: "Installa app" in Chrome o Edge su PC, "Aggiungi alla schermata Home" su iPad, iPhone e Android.

<p>
  <img src="docs/img/telefono-dashboard.jpg" width="260" alt="La Dashboard su telefono">
  <img src="docs/img/telefono-png.jpg" width="260" alt="La scheda di un PNG su telefono">
  <img src="docs/img/telefono-combat.jpg" width="260" alt="Il combat tracker su telefono">
</p>

- **Funziona offline** in tutte le sue parti: al primo avvio con internet scarica dati, Compendio, generatori, font e librerie. Le immagini delle mappe già viste si vedono anche senza connessione. Le modifiche fatte offline si sincronizzano al ritorno della rete.
- **Aggiornamenti** — all'apertura arriva sempre la versione più recente. Se l'app resta aperta a lungo (succede spesso su tablet) e nel frattempo esce un aggiornamento, compare un banner "È disponibile una nuova versione" con il pulsante Aggiorna, che prima aspetta la fine dei salvataggi in corso.
- Le pagine si adattano alla larghezza dello schermo, dal telefono al monitor grande.

---

## Tecnologie

Il cuore dell'app è un unico file HTML: niente framework, niente bundler, nessuna dipendenza NPM. Alcune funzioni autonome stanno in file separati nella cartella `js/`, caricati con normali tag `<script src>`, così il file principale non deve crescere a ogni aggiunta.

| Libreria | Uso | Caricamento |
|---|---|---|
| Firebase 10 compat | Accesso + Realtime Database | CDN (opzionale) |
| d3 v7 | Grafo della Wiki, timeline | CDN |
| SortableJS 1.15 | Trascinamento nello Schermo del DM | CDN |

---

## Licenza

© 2026 Noemi Marcolini. Tutti i diritti riservati.

Il codice, la grafica, i testi originali e il logo di Pocket GM Screen sono protetti dal diritto d'autore. Puoi usare gratuitamente [l'app pubblicata](https://pocketgmscreen.pages.dev/) per le tue campagne, ma non copiare, modificare o ripubblicare il codice senza permesso scritto. Leggere il codice su GitHub non concede una licenza. Testo completo in [LICENSE](LICENSE).

### Dati di gioco

I dati di gioco provengono dal System Reference Document (SRD) di D&D 5e di Wizards of the Coast LLC, [disponibile qui](https://www.dndbeyond.com/srd): SRD 5.1 con licenze OGL 1.0a e [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode), SRD 5.2.1 con licenza CC-BY-4.0.

## Della stessa famiglia

- [Pocket Bestiary](https://pocket-bestiary.pages.dev/): tutti i mostri di D&D 5e, 2014 e 2024, con cambio del GS e carte da stampare.
- [Pocket Inventory](https://pocket-inventory.pages.dev/): oggetti magici ed equipaggiamento di D&D 5e, 2014 e 2024, con carte da dare ai giocatori.
- [Pocket Hero](https://pocket-hero.pages.dev/): la scheda del personaggio per chi gioca, D&D 5e 2014 e 2024, collegata dal vivo alla campagna.
- [Pocket Grimoire](https://pocket-grimoire.pages.dev/): gli incantesimi, anche homebrew, come carte da stampare.
- [Pocket Scribe](https://pocket-scribe.pages.dev/): manuali e avventure impaginati, scritti direttamente sulla pagina, con PDF.

## Sostieni il progetto

Pocket GM Screen è gratuito e senza pubblicità. Se ti è utile al tavolo, puoi [offrirmi un caffè su Ko-fi](https://ko-fi.com/noemimarcolini): aiuta a pagare il dominio e il server.
