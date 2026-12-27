/* Pocket GM Screen (già DM Toolkit) — © 2026 Noemi Marcolini. Tutti i diritti riservati. Vedi LICENSE. */
/* ============================================================
   IMPORTA-LETTORI.JS — Legge i file delle altre app per "Importa da
   un'altra app" (js/importa-app.js): Markdown di Obsidian e Notion,
   Word (.docx, anche dai Google Documenti), pagine HTML, testo semplice
   e archivi .zip. Tutto sul dispositivo, senza librerie e senza inviare
   niente in rete.

   Ogni lettore restituisce { html, prop, tag, alias, imm }. L'html e'
   provvisorio: i collegamenti sono <span data-l="Nome">testo</span> e le
   immagini <img data-f="percorso">; importa-app li risolve alla fine.
   ============================================================ */

const LettoriNote = (() => {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const IMG = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;
  const decodifica = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };

  // ── Archivi .zip ──
  // Si legge l'indice in fondo al file e poi solo i pezzi che servono: un vault da 150 MB
  // non viene mai caricato tutto in memoria (conta sull'iPad).
  // I nomi con gli accenti negli .zip fatti da Windows usano ancora l'alfabeto del DOS (cp850)
  const DOS = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´­±‗¾¶§÷¸°¨·¹³²■ ';
  const _testoNome = (b) => {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return [...b].map((c) => c < 128 ? String.fromCharCode(c) : DOS[c - 128]).join(''); }
  };
  const zip = async (blob) => {
    const coda = Math.min(blob.size, 65557);
    const fine = new DataView(await blob.slice(blob.size - coda).arrayBuffer());
    let p = fine.byteLength - 22;
    while (p >= 0 && fine.getUint32(p, true) !== 0x06054b50) p--;
    if (p < 0) throw new Error('il file .zip è rovinato o incompleto');
    const n = fine.getUint16(p + 10, true), lung = fine.getUint32(p + 12, true), inizio = fine.getUint32(p + 16, true);
    if (n === 0xffff || inizio === 0xffffffff) throw new Error('il file .zip è troppo grande: dividilo in più parti');
    const buf = await blob.slice(inizio, inizio + lung).arrayBuffer();
    const dv = new DataView(buf);
    const voci = [];
    let o = 0;
    for (let i = 0; i < n && o + 46 <= buf.byteLength; i++) {
      if (dv.getUint32(o, true) !== 0x02014b50) break;
      const flag = dv.getUint16(o + 8, true), metodo = dv.getUint16(o + 10, true), comp = dv.getUint32(o + 20, true);
      const nl = dv.getUint16(o + 28, true), el = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true), pos = dv.getUint32(o + 42, true);
      const nome = _testoNome(new Uint8Array(buf, o + 46, nl)).replace(/\\/g, '/').normalize('NFC');
      o += 46 + nl + el + cl;
      if (nome.endsWith('/')) continue;
      voci.push({
        path: nome,
        blob: async () => {
          if (flag & 1) throw new Error('il file .zip è protetto da password');
          const t = new DataView(await blob.slice(pos, pos + 30).arrayBuffer());
          const da = pos + 30 + t.getUint16(26, true) + t.getUint16(28, true);
          const dati = blob.slice(da, da + comp);
          if (metodo === 0) return dati;
          if (metodo !== 8) throw new Error('tipo di compressione non supportato');
          if (typeof DecompressionStream === 'undefined') throw new Error('questo browser è troppo vecchio per aprire i file .zip: aggiornalo, oppure scegli i file senza comprimerli');
          return new Response(dati.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
        },
      });
    }
    return voci;
  };

  // ── Proprieta' in cima alle note (YAML di Obsidian) ──
  const _senzaVirgolette = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
  const _yaml = (righe) => {
    const prop = {};
    let chiave = null;
    righe.forEach((r) => {
      const voce = r.match(/^\s*-\s+(.*)$/);
      if (voce && chiave) { prop[chiave] = [].concat(prop[chiave] || [], _senzaVirgolette(voce[1])); return; }
      const m = r.match(/^([^\s:#][^:]*):\s*(.*)$/);
      if (!m) return;
      chiave = m[1].trim();
      const v = m[2].trim();
      prop[chiave] = /^\[(?!\[).*\]$/.test(v) ? v.slice(1, -1).split(',').map(_senzaVirgolette).filter(Boolean) : _senzaVirgolette(v);
    });
    return prop;
  };

  // ── Markdown ──
  const _riga = (testo, rif) => {
    const tenuti = [];
    const metti = (h) => '\u0001' + (tenuti.push(h) - 1) + '\u0002';
    const link = (url, t) => {
      url = url.replace(/^<|>$/g, '').trim();
      if (/^(https?:|mailto:)/i.test(url)) return metti('<a href="' + esc(url) + '">') + t + metti('</a>');
      if (url.startsWith('#')) return t;
      return metti('<span data-l="' + esc(decodifica(url)) + '">') + t + metti('</span>');
    };
    const imm = (url, alt) => metti('<img data-f="' + esc(/^(https?:|data:)/i.test(url) ? url : decodifica(url.replace(/^<|>$/g, ''))) + '" alt="' + esc(alt) + '">');
    let s = testo
      .replace(/(`+)(.+?)\1/g, (_, a, c) => metti('<code>' + esc(c.trim()) + '</code>'))
      .replace(/\\([\\`*_{}\[\]()#+\-.!|>~=<&$"'])/g, (_, c) => metti(esc(c)))
      .replace(/!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, f, a) => IMG.test(f.trim().replace(/#.*$/, '')) ? imm(f.trim().replace(/#.*$/, ''), '')
        : metti('<span data-l="' + esc(f.trim()) + '">' + esc(a || f.trim()) + '</span>'))
      .replace(/\[\[([^\]|]+)(?:\\?\|([^\]]*))?\]\]/g, (_, f, a) => metti('<span data-l="' + esc(f.replace(/\\$/, '').trim()) + '">' + esc((a || f.replace(/\\$/, '').replace(/^#+/, '').replace(/#\^?/g, ' › ')).trim()) + '</span>'))
      .replace(/!\[([^\]]*)\]\((<[^>]+>|[^()\s]*(?:\([^()]*\)[^()\s]*)*)(?:\s+"[^"]*")?\)/g, (_, a, u) => imm(u, a))
      .replace(/!\[([^\]]*)\]\[([^\]]*)\]/g, (t, a, k) => rif[(k || a).toLowerCase()] ? imm(rif[(k || a).toLowerCase()], a) : t)
      .replace(/\[([^\]]+)\]\((<[^>]+>|[^()\s]*(?:\([^()]*\)[^()\s]*)*)(?:\s+"[^"]*")?\)/g, (_, t, u) => link(u, t))
      .replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (tt, t, k) => rif[(k || t).toLowerCase()] ? link(rif[(k || t).toLowerCase()], t) : tt)
      .replace(/<(https?:\/\/[^\s>]+)>/g, (_, u) => link(u, metti(esc(u))))
      .replace(/(^|[\s(])(https?:\/\/[^\s<>)\u0001]+)/g, (_, a, u) => a + link(u, metti(esc(u))));
    s = esc(s)
      .replace(/&lt;(\/?)(br|u|b|i|em|strong|sub|sup|mark|s|del)\s*\/?&gt;/gi, '<$1$2>')
      .replace(/&lt;\/?(aside|div|span|p|center|font|details|summary|small|big|a|kbd)(\s(?:(?!&gt;).)*)?\/?&gt;/gi, '')
      .replace(/&amp;(nbsp|amp|lt|gt|quot|#\d+);/g, '&$1;')
      .replace(/\*\*\*(?=\S)(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(?=\S)(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^\p{L}\p{N}_])__(?=\S)(.+?)__(?![\p{L}\p{N}_])/gu, '$1<strong>$2</strong>')
      .replace(/\*(?=[^\s*])([^*]+?)\*/g, '<em>$1</em>')
      .replace(/(^|[^\p{L}\p{N}_])_(?=[^\s_])([^_]+?)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>')
      .replace(/~~(?=\S)(.+?)~~/g, '<s>$1</s>')
      .replace(/==(?=\S)(.+?)==/g, '<mark>$1</mark>');
    // I pezzi messi da parte possono contenerne altri (un link dentro un'etichetta)
    for (let i = 0; i < 4 && s.includes('\u0001'); i++) s = s.replace(/\u0001(\d+)\u0002/g, (_, k) => tenuti[+k]);
    return s;
  };

  const SEGRETO = /^(segret|secret|dm|gm|master)/i;
  const VOCE = /^(\s*)([-*+]|\d{1,4}[.)])(?:\s+(.*))?$/;
  const FILO = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
  const TITOLO = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
  const _rientro = (r) => r.match(/^ */)[0].length;
  const _celle = (r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

  const _blocchi = (righe, rif) => {
    let out = '', i = 0;
    const inl = (t) => _riga(t, rif);
    while (i < righe.length) {
      const r = righe[i];
      if (!r.trim()) { i++; continue; }
      let m = r.match(/^\s{0,3}(```+|~~~+)\s*(\S*)/);
      if (m) {
        const corpo = [];
        for (i++; i < righe.length && !righe[i].trim().startsWith(m[1]); i++) corpo.push(righe[i]);
        i++;
        if (!/^dataview/i.test(m[2])) out += '<pre>' + esc(corpo.join('\n')) + '</pre>'; // le interrogazioni di Dataview qui non dicono nulla
        continue;
      }
      if ((m = r.match(TITOLO))) { const l = Math.min(4, m[1].length); if (m[2]) out += '<h' + l + '>' + inl(m[2]) + '</h' + l + '>'; i++; continue; }
      if (FILO.test(r)) { out += '<hr>'; i++; continue; }
      if (/^\s{0,3}>/.test(r)) {
        const q = [];
        while (i < righe.length && /^\s{0,3}>/.test(righe[i])) q.push(righe[i++].replace(/^\s{0,3}>\s?/, ''));
        const c = q[0].match(/^\[!([^\]]+)\][+-]?\s*(.*)$/);
        if (c && (SEGRETO.test(c[1]) || SEGRETO.test(c[2]))) out += '<div class="wiki-callout wiki-callout-secret"><span class="wiki-callout-label">SEGRETO DM</span><div>' + _blocchi(q.slice(1), rif) + '</div></div>';
        else if (c) out += '<blockquote>' + (c[2] ? '<p><strong>' + inl(c[2]) + '</strong></p>' : '') + _blocchi(q.slice(1), rif) + '</blockquote>';
        else out += '<blockquote>' + _blocchi(q, rif) + '</blockquote>';
        continue;
      }
      if (r.includes('|') && righe[i + 1] && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(righe[i + 1]) && righe[i + 1].includes('|')) {
        out += '<table><thead><tr>' + _celle(r).map((c) => '<th>' + inl(c) + '</th>').join('') + '</tr></thead><tbody>';
        for (i += 2; i < righe.length && righe[i].trim() && righe[i].includes('|'); i++) out += '<tr>' + _celle(righe[i]).map((c) => '<td>' + inl(c) + '</td>').join('') + '</tr>';
        out += '</tbody></table>';
        continue;
      }
      if ((m = r.match(VOCE))) {
        const base = m[1].length, num = /\d/.test(m[2]);
        out += num ? '<ol>' : '<ul>';
        while (i < righe.length) {
          const v = righe[i].match(VOCE);
          if (!v || v[1].length > base + 1 || v[1].length < base || /\d/.test(v[2]) !== num || FILO.test(righe[i])) break;
          const figli = [];
          for (i++; i < righe.length; i++) {
            if (!righe[i].trim()) {
              // Una riga vuota resta nella voce solo se dopo il testo e' ancora rientrato
              let k = i; while (k < righe.length && !righe[k].trim()) k++;
              if (k < righe.length && _rientro(righe[k]) > base + 1) { figli.push(''); continue; }
              break;
            }
            if (_rientro(righe[i]) <= base + 1) break;
            figli.push(righe[i]);
          }
          const pieni = figli.filter((f) => f.trim());
          const togli = pieni.length ? Math.min(...pieni.map(_rientro)) : 0;
          const t = (v[3] || '').replace(/^\[ \]\s*/, '☐ ').replace(/^\[[xX]\]\s*/, '☑ ');
          out += '<li>' + inl(t) + (pieni.length ? _blocchi(figli.map((f) => f.slice(togli)), rif).replace(/^<p>(.*?)<\/p>/, '<br>$1') : '') + '</li>';
          let k = i; while (k < righe.length && !righe[k].trim()) k++;
          const poi = righe[k] && righe[k].match(VOCE);
          if (poi && poi[1].length >= base && poi[1].length <= base + 1 && /\d/.test(poi[2]) === num) i = k; else break;
        }
        out += num ? '</ol>' : '</ul>';
        continue;
      }
      const par = [];
      do { par.push(righe[i++].trim()); } while (i < righe.length && righe[i].trim() && !TITOLO.test(righe[i]) && !FILO.test(righe[i]) && !VOCE.test(righe[i]) && !/^\s{0,3}(>|```|~~~)/.test(righe[i]));
      out += '<p>' + par.map(inl).join('<br>') + '</p>';
    }
    return out;
  };

  const markdown = (testo, { notion } = {}) => {
    let righe = String(testo).replace(/^\uFEFF/, '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/%%/g, '').split('\n').map((r) => r.replace(/\t/g, '    ').replace(/\u00a0/g, ' '));
    let prop = {};
    if (/^---\s*$/.test(righe[0] || '')) {
      const f = righe.findIndex((r, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(r));
      if (f > 0) { prop = _yaml(righe.slice(1, f)); righe = righe.slice(f + 1); }
    }
    if (notion) {
      // Notion scrive le colonne della tabella sotto al titolo: "Razza: Elfo"
      let i = righe.findIndex((r) => r.trim());
      if (i >= 0 && /^#\s/.test(righe[i])) {
        for (i++; i < righe.length && !righe[i].trim(); i++);
        const da = i;
        for (; i < righe.length && /^[^\s:#>*|-][^:]{0,40}:\s+\S/.test(righe[i]); i++) { const k = righe[i].indexOf(':'); prop[righe[i].slice(0, k).trim()] = righe[i].slice(k + 1).trim(); }
        if (i < righe.length && righe[i].trim()) { for (let j = da; j < i; j++) delete prop[righe[j].slice(0, righe[j].indexOf(':')).trim()]; } // era un paragrafo normale
        else righe.splice(da, i - da);
      }
    }
    // Riferimenti "[image1]: <data:...>": e' cosi' che Google Documenti salva le immagini in Markdown
    const rif = {};
    righe = righe.filter((r) => { const m = r.match(/^\s{0,3}\[([^\]^]+)\]:\s*(\S+)/); if (!m) return true; rif[m[1].toLowerCase()] = m[2].replace(/^<|>$/g, ''); return false; });
    const prendi = (re) => { const k = Object.keys(prop).find((x) => re.test(x)); const v = k ? [].concat(prop[k]) : []; if (k) delete prop[k]; return v.flatMap((x) => String(x).split(/,\s*/)).map((x) => x.replace(/^#/, '').trim()).filter(Boolean); };
    const tag = prendi(/^tags?$/i), alias = prendi(/^alias(es)?$/i);
    Object.keys(prop).forEach((k) => { if (/^(cssclass(es)?|publish|permalink|position)$/i.test(k) || prop[k] === '' || prop[k] == null) delete prop[k]; });
    return { html: _blocchi(righe, rif), prop, tag, alias, imm: {} };
  };

  // ── Testo semplice ──
  const testo = (t) => ({
    html: String(t).replace(/^\uFEFF/, '').normalize('NFC').replace(/\r\n?/g, '\n').split(/\n{2,}/).filter((p) => p.trim()).map((p) => '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>').join(''),
    prop: {}, tag: [], alias: [], imm: {},
  });

  // ── Pagine HTML (Google Documenti "Pagina web", Notion "HTML", Kanka, LegendKeeper) ──
  const html = (t) => {
    const doc = new DOMParser().parseFromString(String(t).normalize('NFC'), 'text/html');
    // Google mette grassetti e corsivi nelle classi del foglio di stile
    const regole = {};
    doc.querySelectorAll('style').forEach((s) => { for (const m of (s.textContent || '').matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) regole[m[1]] = m[2]; });
    const titolo = (doc.querySelector('title')?.textContent || '').trim();
    doc.querySelectorAll('script,style,noscript,nav,header.site,footer').forEach((n) => n.remove());
    doc.body.querySelectorAll('span[class],p[class],li[class]').forEach((n) => {
      if (n.tagName !== 'SPAN') return;
      const st = [...n.classList].map((c) => regole[c] || '').join(';');
      const avvolgi = (tag) => { const e = doc.createElement(tag); e.append(...n.childNodes); n.append(e); };
      if (/font-weight:\s*(bold|[6-9]00)/.test(st) && !n.closest('h1,h2,h3,h4,h5,h6')) avvolgi('strong');
      if (/font-style:\s*italic/.test(st)) avvolgi('em');
      if (/text-decoration:\s*underline/.test(st) && !n.closest('a') && !n.querySelector('a')) avvolgi('u');
    });
    doc.body.querySelectorAll('[style],[class]').forEach((n) => { n.removeAttribute('style'); n.removeAttribute('class'); });
    doc.body.querySelectorAll('h5,h6').forEach((n) => { const h = doc.createElement('h4'); h.append(...n.childNodes); n.replaceWith(h); });
    doc.body.querySelectorAll('img').forEach((n) => { const u = n.getAttribute('src') || ''; const e = doc.createElement('img'); e.setAttribute('data-f', /^(https?:|data:)/i.test(u) ? u : decodifica(u)); e.setAttribute('alt', n.getAttribute('alt') || ''); n.replaceWith(e); });
    doc.body.querySelectorAll('a').forEach((n) => {
      let u = n.getAttribute('href') || '';
      const g = u.match(/^https?:\/\/www\.google\.com\/url\?q=([^&]+)/);
      if (g) { u = decodifica(g[1]); n.setAttribute('href', u); }
      if (/^(https?:|mailto:)/i.test(u)) return;
      if (!u || u.startsWith('#')) { n.replaceWith(...n.childNodes); return; }
      const e = doc.createElement('span'); e.setAttribute('data-l', decodifica(u)); e.append(...n.childNodes); n.replaceWith(e);
    });
    // Notion chiude la pagina in <article>: i titoli devono stare al primo livello
    let radice = doc.body;
    while (radice.children.length === 1 && /^(ARTICLE|DIV|MAIN|SECTION)$/.test(radice.children[0].tagName)) radice = radice.children[0];
    radice.querySelectorAll(':scope > header, :scope > div.page-body, :scope > div, :scope > section').forEach((n) => { if (n.querySelector('h1,h2,h3,h4')) n.replaceWith(...n.childNodes); });
    return { html: radice.innerHTML, titolo, prop: {}, tag: [], alias: [], imm: {} };
  };

  // ── Word e Google Documenti scaricati (.docx) ──
  const docx = async (blob) => {
    const voci = new Map((await zip(blob)).map((v) => [v.path, v]));
    if (!voci.has('word/document.xml')) throw new Error('non è un documento Word valido');
    const xml = async (p) => voci.has(p) ? new DOMParser().parseFromString(await (await voci.get(p).blob()).text(), 'application/xml') : null;
    const [d, rels, stili, num] = await Promise.all(['word/document.xml', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/numbering.xml'].map(xml));
    if (!d || d.getElementsByTagName('parsererror').length) throw new Error('il documento è rovinato');
    const figli = (n, nome) => n ? [...n.children].filter((c) => c.localName === nome) : [];
    const figlio = (n, nome) => figli(n, nome)[0] || null;
    const att = (n, nome) => { if (!n) return null; const a = [...n.attributes].find((x) => x.localName === nome); return a ? a.value : null; };
    const tutti = (n, nome) => n ? [...n.getElementsByTagNameNS('*', nome)] : [];
    const rel = {}; tutti(rels, 'Relationship').forEach((r) => { rel[att(r, 'Id')] = att(r, 'Target'); });
    const livello = {};
    tutti(stili, 'style').forEach((s) => {
      const nome = (att(figlio(s, 'name'), 'val') || '').toLowerCase(), m = nome.match(/^heading (\d)/), id = att(s, 'styleId');
      if (m) livello[id] = Math.min(4, +m[1]); else if (nome === 'title') livello[id] = 1;
    });
    const astratti = {}; tutti(num, 'abstractNum').forEach((a) => { astratti[att(a, 'abstractNumId')] = Object.fromEntries(figli(a, 'lvl').map((l) => [att(l, 'ilvl'), att(figlio(l, 'numFmt'), 'val')])); });
    const elenchi = {}; tutti(num, 'num').forEach((x) => { elenchi[att(x, 'numId')] = astratti[att(figlio(x, 'abstractNumId'), 'val')] || {}; });
    const imm = {};
    const acceso = (rpr, nome) => { const x = figlio(rpr, nome); return !!x && !/^(0|false|none)$/.test(att(x, 'val') || ''); };

    const corsa = (r, inTitolo) => {
      let t = '';
      [...r.children].forEach((c) => {
        if (c.localName === 't') t += esc(c.textContent);
        else if (c.localName === 'tab') t += ' ';
        else if (c.localName === 'br' || c.localName === 'cr') t += '<br>';
        else if (c.localName === 'drawing' || c.localName === 'pict') {
          const b = tutti(c, 'blip')[0] || tutti(c, 'imagedata')[0];
          const dove = b && rel[att(b, 'embed') || att(b, 'id')];
          if (dove && !/^https?:/.test(dove)) { const p = ('word/' + dove).replace(/^word\/\//, ''); if (voci.has(p)) { imm[p] = voci.get(p).blob; t += '<img data-f="' + esc(p) + '" alt="">'; } }
        }
      });
      if (!t.trim() || /^<img[^>]*>$/.test(t)) return t;
      const p = figlio(r, 'rPr');
      if (acceso(p, 'b') && !inTitolo) t = '<strong>' + t + '</strong>';
      if (acceso(p, 'i')) t = '<em>' + t + '</em>';
      if (acceso(p, 'strike')) t = '<s>' + t + '</s>';
      if (acceso(p, 'u')) t = '<u>' + t + '</u>';
      return t;
    };
    const dentro = (n, tit) => [...n.children].map((c) => {
      if (c.localName === 'r') return corsa(c, tit);
      if (c.localName === 'hyperlink') { const u = rel[att(c, 'id')] || ''; const t = dentro(c, tit).replace(/<\/?u>/g, ''); return /^(https?:|mailto:)/i.test(u) ? '<a href="' + esc(u) + '">' + t + '</a>' : t; }
      if (['ins', 'smartTag', 'sdt', 'sdtContent'].includes(c.localName)) return dentro(c, tit);
      return '';
    }).join('').replace(/<\/(strong|em|u|s)><\1>/g, '');

    const corpo = (n) => {
      let out = '';
      const aperti = []; // elenchi aperti, dal piu' esterno
      const chiudi = (fino) => { while (aperti.length > fino) out += '</li></' + aperti.pop() + '>'; };
      [...n.children].forEach((c) => {
        if (c.localName === 'sdt') { chiudi(0); out += corpo(figlio(c, 'sdtContent') || c); return; }
        if (c.localName === 'tbl') {
          chiudi(0);
          out += '<table><tbody>' + figli(c, 'tr').map((r) => '<tr>' + figli(r, 'tc').map((x) => '<td>' + corpo(x).replace(/^<p>([\s\S]*)<\/p>$/, (tt, t) => t.includes('<p>') ? tt : t) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
          return;
        }
        if (c.localName !== 'p') return;
        const pp = figlio(c, 'pPr');
        const liv = livello[att(figlio(pp, 'pStyle'), 'val')];
        const t = dentro(c, !!liv);
        const np = figlio(pp, 'numPr'), nid = np && att(figlio(np, 'numId'), 'val');
        if (nid && nid !== '0' && !liv) {
          const l = +(att(figlio(np, 'ilvl'), 'val') || 0), tag = (elenchi[nid]?.[l] || 'bullet') === 'bullet' ? 'ul' : 'ol';
          if (!t.trim()) return;
          if (aperti.length > l + 1) chiudi(l + 1);
          if (aperti.length === l + 1 && aperti[l] !== tag) chiudi(l);
          if (aperti.length === l + 1) out += '</li><li>' + t;
          else { while (aperti.length < l) { out += '<ul><li>'; aperti.push('ul'); } out += '<' + tag + '><li>' + t; aperti.push(tag); }
          return;
        }
        chiudi(0);
        if (!t.trim()) return;
        out += liv ? '<h' + liv + '>' + t + '</h' + liv + '>' : '<p>' + t + '</p>';
      });
      chiudi(0);
      return out;
    };
    return { html: corpo(tutti(d, 'body')[0]).normalize('NFC'), prop: {}, tag: [], alias: [], imm };
  };

  return { zip, markdown, testo, html, docx, IMG, esc };
})();
