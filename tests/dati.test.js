// I dati SRD che usa il master: mostri, incantesimi e oggetti.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const leggi = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const dati = (f) => JSON.parse(leggi('data/' + f + '.json'));
const EDIZIONI = ['srd_5_1', 'srd_5_2_1'];
const unici = (elenco, nome) => assert.equal(new Set(elenco.map((x) => x.id)).size, elenco.length, nome);
// Creature evocate da un incantesimo: PF e GS dipendono da chi le evoca.
const EVOCATE = ['cavalcatura_ultraterrena', 'insetto_gigante', 'oggetto_animato', 'spirito_draconico'];
// Mancanze note, da completare: quando si aggiunge il testo, si toglie la voce da qui.
const SENZA_DESCRIZIONE = { srd_5_1: [], srd_5_2_1: ['scudo', 'suggestione', 'trova_trappole', 'zona_di_verita', 'scudo_di_fuoco', 'trasmutare_roccia', 'sguardo_penetrante', 'visione_del_vero', 'tempesta_di_fuoco', 'vuoto_mentale'] };
const SENZA_RARITA = { srd_5_1: [], srd_5_2_1: ["bracciali_dell'arciere", 'sfera_annientatrice', 'talismano_del_bene_puro'] };

for (const ed of EDIZIONI) {
  test(ed + ': i mostri hanno i numeri che servono in combattimento', () => {
    const m = dati(ed + '_monsters');
    assert.ok(m.length >= 320);
    unici(m, 'mostri');
    for (const x of m.filter((y) => !EVOCATE.includes(y.id))) {
      assert.ok(x.nome, x.id);
      assert.ok(x.classe_armatura > 0 && x.punti_ferita.media > 0, x.id);
      const v = Number(x.grado_sfida.valore);
      assert.ok(v >= 0 && v <= 30, x.id);
    }
  });

  test(ed + ': gli incantesimi hanno livello da 0 a 9 e descrizione', () => {
    const s = dati(ed + '_spells');
    assert.ok(s.length > 300);
    unici(s, 'incantesimi');
    for (const x of s) assert.ok(x.nome && x.livello >= 0 && x.livello <= 9, x.id);
    assert.deepEqual(s.filter((x) => !x.descrizione).map((x) => x.id), SENZA_DESCRIZIONE[ed]);
  });

  test(ed + ': gli oggetti magici hanno nome e rarità', () => {
    const o = dati(ed + '_magic_items');
    assert.ok(o.length > 200);
    unici(o, 'oggetti');
    for (const x of o) assert.ok(x.nome, x.id);
    assert.deepEqual(o.filter((x) => !x.rarita).map((x) => x.id), SENZA_RARITA[ed]);
  });
}
