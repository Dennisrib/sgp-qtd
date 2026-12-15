/* SGP_Nomes v1.0 - encontra os nomes dos relatorios do SGP+AR a partir dos componentes (SOMENTE LEITURA).
   Rodar na pagina https://web.sgpar.app/Checklist (logado), pelo favorito "SGP Nomes" ou colando no console (F12).
   Cole os componentes (um por linha). Para cada um ele busca no SGP, compara palavra por palavra
   (os numeros tem que bater) e devolve os relatorios na ULTIMA revisao, com nota e situacao.
   Tabela De-Para: nomes que mudam entre componente e relatorio (ex.: GROU=GRACIM).
   Elaborado por: Dennis Ribeiro */
(function () {
  var VERSAO = '1.0';
  var NOTA_OK = 85, NOTA_MIN = 50;
  var IGNORAR = { DE: 1, DA: 1, DO: 1, DAS: 1, DOS: 1, E: 1 };

  // ================= nucleo (sem tela) =================
  function up(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); }
  function toks(s) { return up(s).split(/[^A-Z0-9]+/).filter(Boolean); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function num(t) { return String(parseInt(t, 10)); }

  // De-Para: linhas "DE=PARA" (aceita = ; tab)
  function lerDePara(txt) {
    return String(txt || '').split(/\r?\n/).map(function (l) {
      var p = l.split(/\s*[=;\t]\s*/);
      return p.length >= 2 && up(p[0]) && up(p[1]) ? [up(p[0]), up(p[1])] : null;
    }).filter(Boolean);
  }
  function aplicarDePara(s, dp) {
    var t = up(s);
    dp.forEach(function (p) {
      t = t.replace(new RegExp('(^|[^A-Z0-9])' + esc(p[0]) + '(?=[^A-Z0-9]|$)', 'g'), '$1' + p[1]);
    });
    return t;
  }

  // Componente: tira o prefixo curto (REM_PIN_) e fica com o miolo
  function corpoComp(c) {
    var s = up(c), p = s.split('_');
    while (p.length > 1 && /^[A-Z]{1,4}$/.test(p[0])) p.shift();
    return p.join('_');
  }

  // Relatorio: CZ6_RNEST_U22_6.10.4.1_CVL_RAEM_<corpo>-003_0
  function revDe(r) {
    var rv = String(r.revision == null ? '' : r.revision).trim();
    if (!rv) { var m = String(r.name).match(/_([0-9A-Za-z]+)$/); rv = m ? m[1] : ''; }
    return rv;
  }
  function revRank(r) {
    var rv = revDe(r);
    if (/^\d+$/.test(rv)) return parseInt(rv, 10);
    if (/^[A-Za-z]+$/.test(rv)) return 100 + rv.toUpperCase().charCodeAt(0) - 64 + (rv.length - 1) * 26;
    return -1;
  }
  function baseName(r) {
    var rv = revDe(r), n = String(r.name);
    if (rv && n.slice(-(rv.length + 1)).toUpperCase() === ('_' + rv).toUpperCase()) return n.slice(0, -(rv.length + 1));
    return n;
  }
  function partesRel(base) {
    var s = up(base), seq = '', m = s.match(/-(\d{3})$/);
    if (m) { seq = m[1]; s = s.slice(0, -4); }
    var p = s.split('_'), i = -1;
    for (var k = 0; k < p.length; k++) if (/^\d+(\.\d+)+$/.test(p[k])) { i = k; break; }
    var corpo, tipo = '';
    if (i >= 0 && p.length > i + 3) { corpo = p.slice(i + 3).join('_'); tipo = p[i + 2]; }
    else corpo = p[p.length - 1];
    return { familia: s, corpo: corpo, seq: seq, tipo: tipo };
  }

  // ---------- nota ----------
  function lev(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function simPal(a, b) {
    if (a === b) return 1;
    if (a.replace(/S$/, '') === b.replace(/S$/, '')) return 0.97;
    if (a.length < 4 || b.length < 4) return 0;
    var s = 1 - lev(a, b) / Math.max(a.length, b.length);
    return s >= 0.8 ? s : 0;
  }
  function separa(ts) {
    var n = [], w = [];
    ts.forEach(function (t) { if (/^\d+$/.test(t)) n.push(num(t)); else if (!IGNORAR[t]) w.push(t); });
    return { n: n, w: w };
  }
  // compara o miolo do componente com o miolo do relatorio
  function nota(corpoC, rel) {
    var C = separa(toks(corpoC)), R = separa(toks(rel.corpo));
    var nOk = C.n.join('-') === R.n.join('-') || (rel.seq && C.n.join('-') === R.n.concat([num(rel.seq)]).join('-'));
    var semC = [], usado = {}, m = 0;
    if (C.w.join('') === R.w.join('')) m = R.w.length; // CABLE-RACK x CABLERACK
    else {
      R.w.forEach(function (wr) {
        var best = -1, bs = 0;
        C.w.forEach(function (wc, k) { if (!usado[k]) { var s = simPal(wc, wr); if (s > bs) { bs = s; best = k; } } });
        if (best >= 0) { usado[best] = 1; m += bs; }
      });
    }
    var wScore;
    if (!C.w.length && !R.w.length) wScore = 1;
    else if (C.w.join('') === R.w.join('')) wScore = 1;
    else wScore = 0.5 * (2 * m / (C.w.length + R.w.length)) + 0.5 * (R.w.length ? m / R.w.length : 0);
    var sobraC = C.w.filter(function (w, k) { return !usado[k]; });
    var sobraR = R.w.filter(function (wr) { return !C.w.some(function (wc) { return simPal(wc, wr) > 0; }); });
    var v = Math.round(100 * wScore * (nOk ? 1 : 0.5));
    return { nota: v, numOk: nOk, sobraC: sobraC, sobraR: sobraR };
  }

  // agrupa por relatorio (ultima revisao) e depois por familia (corpo sem -001/-002)
  function avaliar(corpoC, lista, filtroNome) {
    var g = {};
    lista.forEach(function (r) {
      if (filtroNome && up(r.name).indexOf(filtroNome) < 0) return;
      var k = up(baseName(r));
      if (!g[k]) g[k] = [];
      g[k].push(r);
    });
    var fam = {};
    Object.keys(g).forEach(function (k) {
      var c = g[k].sort(function (a, b) { return revRank(b) - revRank(a) || b.id - a.id; });
      var p = partesRel(k);
      if (!fam[p.familia]) fam[p.familia] = { familia: p.familia, corpo: p.corpo, tipo: p.tipo, seq: p.seq, rels: [] };
      fam[p.familia].rels.push({ r: c[0], nRev: c.length, seq: p.seq });
    });
    return Object.keys(fam).map(function (k) {
      var f = fam[k];
      f.av = nota(corpoC, f);
      f.rels.sort(function (a, b) { return a.r.name < b.r.name ? 1 : -1; });
      return f;
    }).filter(function (f) { return f.av.nota >= NOTA_MIN || f.av.numOk; })
      .sort(function (a, b) { return b.av.nota - a.av.nota; });
  }

  // decide a situacao a partir das familias avaliadas
  function decidir(fams) {
    var todas = fams;
    fams = fams.filter(function (f) { return f.av.numOk && f.av.nota >= NOTA_MIN; }); // numeros tem que bater
    if (!fams.length) return { sit: 'NAO ENCONTRADO', escolhidas: [], cand: todas.slice(0, 3) };
    var top = fams[0].av.nota;
    var escolhidas = fams.filter(function (f) { return f.av.nota === top; });
    var corpos = {}; escolhidas.forEach(function (f) { corpos[f.corpo] = 1; });
    var proximas = fams.filter(function (f) { return f.av.nota < top && f.av.nota >= top - 5 && !corpos[f.corpo]; });
    var sit = top >= NOTA_OK ? 'OK' : 'REVISAR';
    if (Object.keys(corpos).length > 1 || (sit === 'OK' && proximas.length)) sit = 'AMBIGUO';
    return { sit: sit, escolhidas: escolhidas, cand: proximas.slice(0, 3) };
  }

  // sugestao de De-Para: uma palavra sobrando de cada lado, numeros iguais
  function sugestao(f) {
    var a = f.av;
    return a.numOk && a.sobraC.length === 1 && a.sobraR.length === 1 ? a.sobraC[0] + '=' + a.sobraR[0] : '';
  }

  // termos de busca: miolo inteiro, palavras mais longas, trecho numerico
  function termos(corpoC) {
    var C = separa(toks(corpoC));
    var pals = C.w.filter(function (w) { return w.length >= 4; }).sort(function (a, b) { return b.length - a.length; }).slice(0, 2);
    var mn = (corpoC.match(/\d+(?:[-_]\d+)*/g) || []).sort(function (a, b) { return b.length - a.length; })[0] || '';
    return { inteiro: corpoC, palavras: pals, numeros: mn.length >= 2 ? mn : '' };
  }

  var NUCLEO = { up: up, toks: toks, lerDePara: lerDePara, aplicarDePara: aplicarDePara, corpoComp: corpoComp,
    partesRel: partesRel, nota: nota, avaliar: avaliar, decidir: decidir, sugestao: sugestao, termos: termos, baseName: baseName };
  if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = NUCLEO; return; }

  // ================= SGP =================
  var CFG = {
    projectId: (window.SelectedProject && window.SelectedProject.id) || 533,
    userId: parseInt(localStorage.getItem('sgpq_uid') || '8070', 10),
    api: 'https://api.sgpar.app/api/Checklist/',
    maxPaginas: 15
  };
  var parar = false, cache = {}, ultimo = null;

  function ajax(o) {
    return new Promise(function (res) {
      $.ajax(Object.assign({ success: function (d) { res(d); }, error: function (e) { res({ __err: e.status || 'erro' }); } }, o));
    });
  }
  async function buscar(termo) {
    var k = up(termo);
    if (cache[k]) return cache[k];
    var out = [], page = 1, tot = 1;
    while (page <= tot && page <= CFG.maxPaginas && !parar) {
      var l = await ajax({ type: 'POST', url: CFG.api + 'GetAllPaged', contentType: 'application/json',
        data: JSON.stringify({ ProjectId: CFG.projectId, Page: page, PageSize: 100, UserId: CFG.userId, OnlyMine: false, IsMyApprovals: false, IsReleaseAppBatch: false,
          FilterJson: JSON.stringify([{ field: 'Name', logic: 'AND', op: 'contains', value: termo }]), SortField: '', SortDir: '', ExportAllRows: false, ShowAllRevisions: true }) });
      if (l.__err) throw new Error('erro de consulta ' + l.__err);
      out = out.concat(l.data || []);
      tot = l.totalPages || 1; page++;
    }
    if (tot > CFG.maxPaginas) out.__cortado = true;
    cache[k] = out;
    return out;
  }

  async function procurar(comp, dp, filtroNome) {
    var corpoOrig = corpoComp(comp), corpoC = aplicarDePara(corpoOrig, dp);
    var t = termos(corpoC), vistos = {}, lista = [], usados = [], cortado = false;
    async function junta(termo) {
      if (!termo || usados.indexOf(termo) >= 0) return;
      usados.push(termo);
      var l = await buscar(termo);
      if (l.__cortado) cortado = true;
      l.forEach(function (r) { if (!vistos[r.id]) { vistos[r.id] = 1; lista.push(r); } });
    }
    var etapas = [[t.inteiro], t.palavras, [t.numeros]], fams = [], d = null;
    for (var e = 0; e < etapas.length && !parar; e++) {
      for (var j = 0; j < etapas[e].length; j++) await junta(etapas[e][j]);
      fams = avaliar(corpoC, lista, filtroNome);
      d = decidir(fams);
      if (d.sit === 'OK') break;
    }
    d.depara = corpoC !== corpoOrig;
    d.busca = usados.join(' | ');
    d.cortado = cortado;
    return d;
  }

  var COLS = ['componente', 'relatorio', 'revisao', 'revisoes', 'status_sgp', 'tipo', 'nota', 'situacao', 'sugestao_depara', 'obs'];
  function csv(rows) {
    function f(v) { return String(v == null ? '' : v).replace(/[\r\n;]+/g, ' ').replace(/"/g, "'"); }
    return '﻿' + COLS.join(';') + '\r\n' + rows.map(function (r) { return COLS.map(function (c) { return f(r[c]); }).join(';'); }).join('\r\n');
  }
  function linhas(comp, d) {
    var obs = [];
    if (d.depara) obs.push('De-Para aplicado');
    if (d.cortado) obs.push('busca grande, resultado pode estar incompleto');
    if (d.sit === 'AMBIGUO') obs.push('mais de um relatorio com nota parecida - conferir');
    if (d.cand.length && d.sit !== 'OK') obs.push('candidatos: ' + d.cand.map(function (f) { return f.familia + ' (' + f.av.nota + ')'; }).join(', '));
    if (!d.escolhidas.length) return [{ componente: comp, situacao: d.sit, obs: obs.concat(['buscado: ' + d.busca]).join('; '),
      sugestao_depara: d.cand.length ? sugestao(d.cand[0]) : '' }];
    var out = [];
    d.escolhidas.forEach(function (f) {
      f.rels.forEach(function (x) {
        out.push({ componente: comp, relatorio: x.r.name, revisao: revDe(x.r), revisoes: x.nRev, status_sgp: x.r.statusName || x.r.status,
          tipo: f.tipo, nota: f.av.nota, situacao: d.sit, sugestao_depara: d.sit === 'OK' ? '' : sugestao(f), obs: obs.join('; ') });
      });
    });
    return out;
  }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function baixar(nome, txt) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function copiar(txt) {
    try { await navigator.clipboard.writeText(txt); return true; }
    catch (e) { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; }
  }

  // ================= janelinha =================
  var old = document.getElementById('sgpn_box'); if (old) old.remove();
  var box = document.createElement('div'); box.id = 'sgpn_box';
  box.style.cssText = 'position:fixed;top:60px;right:20px;width:500px;z-index:99999;background:#fff;border:2px solid #1f4e79;border-radius:8px;padding:12px;font:13px Arial;box-shadow:0 4px 16px #0006;max-height:85vh;overflow:auto';
  var dpSalvo = localStorage.getItem('sgpn_depara');
  if (dpSalvo == null) dpSalvo = 'GROU=GRACIM';
  box.innerHTML = '<b>SGP Nomes v' + VERSAO + ' (somente leitura)</b><br>Cole os componentes (um por linha).<br>' +
    '<textarea id="sgpn_t" style="width:100%;height:130px;margin:6px 0" placeholder="REM_PIN_EM-CABLERACK-PIPERACK-EIXO-29-30"></textarea>' +
    '<div>De-Para (um por linha, <i>nome no componente=nome no relatorio</i>). Fica salvo neste PC.</div>' +
    '<textarea id="sgpn_dp" style="width:100%;height:60px;margin:4px 0">' + dpSalvo.replace(/</g, '&lt;') + '</textarea>' +
    '<div>So relatorios contendo (opcional): <input id="sgpn_f" size="14" placeholder="ex.: _RAEM_"></div>' +
    '<div>Codigo do usuario SGP: <input id="sgpn_u" size="8" value="' + CFG.userId + '"></div>' +
    '<div style="margin-top:6px"><button id="sgpn_go">Buscar nomes</button> <button id="sgpn_p">Parar</button> ' +
    '<button id="sgpn_c">Copiar nomes OK</button> <button id="sgpn_csv">Baixar CSV</button> <button id="sgpn_x">Fechar</button></div>' +
    '<div id="sgpn_s" style="margin-top:6px;white-space:pre-wrap;font-size:12px"></div>' +
    '<div style="margin-top:8px;font-size:11px;color:#555">Elaborado por: Dennis Ribeiro</div>';
  document.body.appendChild(box);
  var $s = document.getElementById('sgpn_s');
  function st(t) { $s.textContent = t; }
  document.getElementById('sgpn_x').onclick = function () { parar = true; box.remove(); };
  document.getElementById('sgpn_p').onclick = function () { parar = true; st($s.textContent + '\nParando...'); };

  document.getElementById('sgpn_go').onclick = async function () {
    parar = false;
    var comps = document.getElementById('sgpn_t').value.split(/\r?\n/).map(function (s) { return s.split('\t')[0].trim(); }).filter(Boolean);
    comps = comps.filter(function (n, i) { return comps.indexOf(n) === i; });
    if (!comps.length) { st('Lista vazia.'); return; }
    var dpTxt = document.getElementById('sgpn_dp').value;
    try { localStorage.setItem('sgpn_depara', dpTxt); } catch (e) {}
    var dp = lerDePara(dpTxt), filtro = up(document.getElementById('sgpn_f').value);
    var uid = parseInt(document.getElementById('sgpn_u').value, 10);
    if (uid > 0) { CFG.userId = uid; try { localStorage.setItem('sgpq_uid', String(uid)); } catch (e) {} }

    var rows = [], cont = { OK: 0, REVISAR: 0, AMBIGUO: 0, 'NAO ENCONTRADO': 0, ERRO: 0 };
    for (var i = 0; i < comps.length && !parar; i++) {
      st('Buscando ' + (i + 1) + '/' + comps.length + ': ' + comps[i]);
      try {
        var d = await procurar(comps[i], dp, filtro);
        cont[d.sit]++;
        rows = rows.concat(linhas(comps[i], d));
      } catch (e) { cont.ERRO++; rows.push({ componente: comps[i], situacao: 'ERRO', obs: e.message }); }
    }
    ultimo = rows;
    var conf = rows.filter(function (r) { return r.situacao !== 'OK'; });
    var vistos = {};
    var txt = (parar ? 'PARADO. ' : 'Pronto. ') + comps.length + ' componente(s): OK ' + cont.OK + ', revisar ' + cont.REVISAR +
      ', ambiguo ' + cont.AMBIGUO + ', nao encontrado ' + cont['NAO ENCONTRADO'] + (cont.ERRO ? ', erro ' + cont.ERRO : '') + '\n' +
      rows.filter(function (r) { return r.situacao === 'OK'; }).length + ' relatorio(s) OK. Use "Copiar nomes OK" ou "Baixar CSV".';
    if (conf.length) txt += '\n\nConferir:\n' + conf.filter(function (r) { var k = r.componente + r.situacao; if (vistos[k]) return false; vistos[k] = 1; return true; })
      .map(function (r) { return '- ' + r.componente + ': ' + r.situacao + (r.relatorio ? ' -> ' + r.relatorio + ' (nota ' + r.nota + ')' : '') +
        (r.sugestao_depara ? ' | sugestao De-Para: ' + r.sugestao_depara : '') + (r.obs ? ' | ' + r.obs : ''); }).join('\n');
    st(txt);
  };
  document.getElementById('sgpn_c').onclick = async function () {
    if (!ultimo) { st('Clique primeiro em "Buscar nomes".'); return; }
    var n = ultimo.filter(function (r) { return r.situacao === 'OK' && r.relatorio; }).map(function (r) { return r.relatorio; });
    n = n.filter(function (x, i) { return n.indexOf(x) === i; });
    var ok = await copiar(n.join('\r\n'));
    st((ok ? n.length + ' nome(s) copiados. Cole no SGP PDF ou no SGP Qtd.' : 'Nao consegui copiar. Use o CSV.') + '\n\n' + $s.textContent);
  };
  document.getElementById('sgpn_csv').onclick = function () {
    if (!ultimo) { st('Clique primeiro em "Buscar nomes".'); return; }
    baixar('SGP_Nomes_' + hoje() + '.csv', csv(ultimo));
  };

  window.SGPN = Object.assign({ buscar: buscar, procurar: procurar }, NUCLEO);
})();
