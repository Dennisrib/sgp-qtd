/* SGP_Qtd v1.5 - leitura SOMENTE LEITURA das quantidades dos relatorios no SGP+AR.
   Rodar na pagina https://web.sgpar.app/Checklist (logado), colando no console (F12).
   Le apenas os relatorios da lista colada, escolhe sempre a ULTIMA revisao e baixa SGP_Qtd.csv. */
(function () {
  var CFG = { projectId: (window.SelectedProject && window.SelectedProject.id) || 533, userId: parseInt(localStorage.getItem('sgpq_uid') || '8070', 10), workers: Math.min(6, Math.max(1, parseInt(localStorage.getItem('sgpq_workers') || '4', 10))), api: 'https://api.sgpar.app/api/Checklist/' };

  function ajax(o) {
    return new Promise(function (res) {
      $.ajax(Object.assign({ success: function (d) { res(d); }, error: function (e) { res({ __err: e.status || 'erro' }); } }, o));
    });
  }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  // ---------- numeros e unidades (pt-BR) ----------
  function parseNum(s) {
    var m = String(s).match(/-?\d[\d.]*(?:,\d+)?|-?\d+(?:\.\d+)?/);
    if (!m) return null;
    var t = m[0];
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    var v = parseFloat(t);
    return isNaN(v) ? null : v;
  }
  function unitFrom(s) {
    var t = norm(s);
    if (/m2|m²|metros? quadrad/.test(t) || /m²/.test(String(s).toLowerCase())) return 'm²';
    if (/m3|m³|metros? cubic/.test(t) || /m³/.test(String(s).toLowerCase())) return 'm³';
    if (/\d\s*kg|\bkg\b|quilo/.test(t)) return 'kg';
    if (/\bmetros?\b|\d\s*m\b|\[m\]|\(m\)/.test(t)) return 'm';
    if (/\bund\b|unidade|\bun\b|\bpc\b|pecas?/.test(t)) return 'un';
    return '';
  }
  function unitNear(a) { var m = String(a).match(/-?\d[\d.]*(?:,\d+)?\s*([^\d\s,;=(]{1,12})/); return m ? unitFrom(m[1]) : ''; }
  function resp(r) { return String(r.response == null ? '' : r.response).split('+-+')[0].trim(); }

  // ---------- revisao ----------
  function revRank(r) {
    var rv = String(r.revision == null ? '' : r.revision).trim();
    if (!rv) { var m = String(r.name).match(/_([0-9A-Za-z]+)$/); rv = m ? m[1] : ''; }
    if (/^\d+$/.test(rv)) return parseInt(rv, 10);
    if (/^[A-Za-z]+$/.test(rv)) return 100 + rv.toUpperCase().charCodeAt(0) - 64 + (rv.length - 1) * 26;
    return -1;
  }

  // ---------- motor de regras por tipo ----------
  function getType(name, hdr) {
    var h = hdr.filter(function (x) { return /d\.? do relat|digo do relat/i.test(x.header); })[0];
    if (h && h.value) return String(h.value).trim().toUpperCase();
    var parts = name.split('_');
    for (var i = 0; i < parts.length; i++) if (/^(RILTCI|RIFMI|RIMSI|RIMII|RIR|RARNF|RIIT|RARF|RAEM|LAC|LPISO|LARM|CONC|DCONC|MTEM|GRACIM|PJSI|DR|INSPL|PPT|RIPBE|CIME1|RID)$/.test(parts[i])) return parts[i];
    return '';
  }
  function pick(rows, re, unitHint) {
    var seen = {}, out = [];
    rows.forEach(function (r) {
      var q = r.question || '', a = resp(r);
      if (!a || r.isTable && r.fileURL) return;
      if (re.test(norm(q)) || re.test(q)) {
        var k = q + '|' + a;
        if (seen[k]) return; seen[k] = 1;
        var n = parseNum(a); if (n === null) return;
        out.push({ q: q, a: a, n: n, u: unitNear(a) || unitFrom(q) || unitFrom(a) || unitHint || '' });
      }
    });
    return out;
  }
  function volTotal(rows) {
    var re = /volume\s+total\s*[=:]?\s*(\d[\d.]*(?:,\d+)?)\s*(m\u00b3|m3)/i, i, j, f, m;
    for (i = 0; i < rows.length; i++) { f = [resp(rows[i]), rows[i].observation, rows[i].description]; for (j = 0; j < f.length; j++) { m = f[j] && String(f[j]).match(re); if (m) return { n: parseNum(m[1]), u: 'm\u00b3', q: 'Volume Total (texto)', a: m[0] }; } }
    return null;
  }
  function extract(type, hdr, rows) {
    var av = [], res = { qtd: '', unid: '', campo: '' };
    function amb(t) { var m = String(t).match(/(^|[^\d.,])(\d{1,3}\.\d{3})($|[^\d.,])/); if (m) av.push('VALOR AMBIGUO "' + m[2] + '": lido como milhar; se for decimal, ajustar a mao'); }
    function take(c, nota) { amb(c.a); res.qtd = c.n; res.unid = c.u; res.campo = c.q.slice(0, 60); if (nota) av.push(nota); }
    var c;
    if (type === 'RILTCI') {
      var h = hdr.filter(function (x) { return /^comprimento/i.test(x.header); })[0];
      if (h) { amb(h.value); var n = parseNum(h.value); if (n !== null) { res.qtd = n; res.unid = unitFrom(h.value) || 'm'; res.campo = 'COMPRIMENTO'; if (!unitFrom(h.value)) av.push('sem unidade, assumido m'); if (n === 345) av.push('345 m pode ser valor padrao do modelo (nao preenchido): conferir'); } }
      else av.push('sem COMPRIMENTO');
    } else if (type === 'RIFMI') { res.qtd = 1; res.unid = 'un'; res.campo = '1 un por relatorio';
    } else if (type === 'RIMSI' || type === 'RIMII') {
      var mem = rows.filter(function (r) { return /memoria de calculo/.test(norm(r.question)) && resp(r); })[0];
      if (mem) {
        var t = resp(mem); amb(t);
        var par = t.match(/\(\s*(\d[\d.]*(?:,\d+)?)\s*(kg|metros?|m)\s*\)/i);
        if (par) { res.qtd = parseNum(par[1]); res.unid = /^kg$/i.test(par[2]) ? 'kg' : 'm'; res.campo = 'memoria de calculo (valor entre parenteses)'; }
        else {
          var re = /(\d[\d.]*(?:,\d+)?)\s*(kg|metros?|m)\b/gi, m, all = [];
          while ((m = re.exec(t))) all.push({ n: parseNum(m[1]), u: /^kg$/i.test(m[2]) ? 'kg' : 'm' });
          if (all.length) { res.qtd = all[0].n; res.unid = all[0].u; res.campo = 'memoria de calculo'; if (all.length > 1) av.push('varios valores na memoria: conferir (' + t.slice(0, 80) + ')'); }
          else av.push('memoria sem kg/m: ' + t.slice(0, 80));
        }
      } else av.push('sem memoria de calculo');
    } else if (type === 'RIR') {
      c = pick(rows, /quantidade recebida/)[0] || pick(rows, /^quantidade$/)[0];
      if (c) { take(c, 'TOTAL DA NF (nao por item)'); if (!c.u) av.push('sem unidade'); }
    } else {
      var rules = {
        RARNF: /quantidade (de material )?aplicad|area (de )?aplicac|area aplicada/, RIIT: /quantidade (de material )?aplicad|area (de )?aplicac|area aplicada/, RARF: /quantidade (de material )?aplicad|area (de )?aplicac|area aplicada/,
        RAEM: /area executada/, LAC: /quantidade executada/, LPISO: /area aplicada/, LARM: /^peso total:?$/,
        CONC: /volume executado/, DCONC: /volume real demolido/, MTEM: /quantidade de elemento aplicada/,
        GRACIM: /quantidade de aplicacao.*graute cimenticio/, PJSI: /quantidade aplicada/, DR: /quantidade demolida/, INSPL: /qtd grelha instalada/
      };
      if (rules[type]) {
        var cs = pick(rows, rules[type]);
        if (!cs.length && type === 'LARM') cs = pick(rows, /peso total/);
        if (!cs.length && type === 'GRACIM') cs = pick(rows, /quantidade de aplicacao/);
        if (!cs.length && type === 'CONC') { var vt = volTotal(rows); if (vt) { cs = [vt]; av.push('usado Volume Total do texto (sem campo Volume Executado)'); } }
        if (cs.length) { take(cs[0]); if (cs.length > 1) av.push('mais de um campo: ' + cs.slice(1, 3).map(function (z) { return z.q.slice(0, 30) + '=' + z.a.slice(0, 15); }).join('; ')); }
        else av.push('campo de quantidade nao encontrado');
      } else if (/^(PPT|RIPBE|CIME1|RID)$/.test(type)) av.push('tipo sem campo de quantidade');
      else {
        var g = pick(rows, /quantidade|area|volume|peso|comprimento|metragem/).filter(function (z) { return !/projeto/.test(norm(z.q)); });
        if (g.length) { take(g[0], 'TIPO NAO MAPEADO: conferir'); } else av.push('tipo nao mapeado e sem campo de quantidade');
      }
    }
    return { res: res, av: av };
  }
  // frases de remanejamento: "foram medidos X no relatorio Y ... medir Z"
  function remanejamento(hdr, rows) {
    var txt = [], out = [], seen = {};
    hdr.forEach(function (h) { txt.push(String(h.value || '')); });
    var livres = [];
    rows.forEach(function (r) { [resp(r), r.description].forEach(function (s) { if (s && String(s).length > 8) livres.push(String(s)); }); if (r.observation && String(r.observation).length > 2) livres.push('@@' + String(r.observation)); });
    var temQtd = /\d[\d.,]*\s*(m\u00b2|m\u00b3|m2|m3|kg|un\b|und\b|unid|m\b|metros?)/i;
    var palavras = /(medi|relat|execut|apropri|total|quant|aplic)/;
    txt.forEach(function (t) { if (/(medid[oa]s?|medir|medicao)/i.test(norm(t)) && /relat/.test(norm(t)) && /\d/.test(t)) { var k = t.slice(0, 120); if (!seen[k]) { seen[k] = 1; out.push(t.replace(/\s+/g, ' ').slice(0, 220)); } } });
    livres.forEach(function (t) { var deObs = t.indexOf('@@') === 0; if (deObs) t = t.slice(2); if (temQtd.test(t) && (deObs || palavras.test(norm(t))) && !/^\+?-?\d[\d.,]*\s*[a-z\u00b2\u00b3]{0,3}\.?$/i.test(t.trim())) { var k = t.slice(0, 120); if (!seen[k]) { seen[k] = 1; out.push(t.replace(/\s+/g, ' ').slice(0, 220)); } } });
    return out;
  }

  // ---------- leitura de um relatorio ----------
  async function lerUm(nome) {
    var o = { relatorio: nome, nome_sgp: '', revisao: '', status_sgp: '', tipo: '', criterio: '', qtd: '', unid: '', campo: '', avisos: '', obs: '' };
    var l = await ajax({ type: 'POST', url: CFG.api + 'GetAllPaged', contentType: 'application/json',
      data: JSON.stringify({ ProjectId: CFG.projectId, Page: 1, PageSize: 50, UserId: CFG.userId, OnlyMine: false, IsMyApprovals: false, IsReleaseAppBatch: false,
        FilterJson: JSON.stringify([{ field: 'Name', logic: 'AND', op: 'contains', value: nome }]), SortField: '', SortDir: '', ExportAllRows: false, ShowAllRevisions: true }) });
    if (l.__err) { o.avisos = 'erro de consulta ' + l.__err; return o; }
    var c = (l.data || []).filter(function (r) { return r.name === nome || String(r.name).indexOf(nome + '_') === 0; });
    if (!c.length) { o.avisos = 'NAO ENCONTRADO NO SGP'; return o; }
    c.sort(function (a, b) { return revRank(b) - revRank(a) || b.id - a.id; });
    var r = c[0];
    o.nome_sgp = r.name; o.revisao = (String(r.name).match(/_([0-9A-Za-z]+)$/) || [])[1] || r.revision || ''; o.status_sgp = r.statusName || r.status;
    var av = [];
    if (c.length > 1) av.push(c.length + ' revisoes, usada a ultima (' + o.revisao + ')');
    var v = await ajax({ type: 'GET', url: CFG.api + 'GetViewDocument/', data: { ProjectId: CFG.projectId, ChecklistId: r.id, UserId: CFG.userId } });
    var g = String(v && v.url || '').match(/[0-9a-fA-F-]{36}/);
    if (!g) { o.avisos = 'sem acesso ao detalhe'; return o; }
    var d = await ajax({ type: 'GET', url: CFG.api + 'GetDetailsChecklistView/', data: { GUID: g[0] } });
    if (d.__err || !d.data) { o.avisos = 'erro no detalhe'; return o; }
    var hdr = d.data.headers || [], rows = d.data.data || [];
    o.tipo = getType(r.name, hdr);
    var ic = hdr.filter(function (x) { return /^item d[oe] crit/i.test(x.header); })[0];
    o.criterio = ic ? String(ic.value).trim() : '';
    var e = extract(o.tipo, hdr, rows);
    o.qtd = e.res.qtd; o.unid = e.res.unid; o.campo = e.res.campo;
    av = av.concat(e.av);
    var rem = remanejamento(hdr, rows);
    if (rem.length) { av.push('POSSIVEL REMANEJAMENTO DE QUANTIDADE: conferir texto'); o.obs = rem.slice(0, 3).join(' || '); }
    o.avisos = av.join(' | ');
    return o;
  }

  async function lerLista(nomes, onProg) {
    var q = nomes.slice(), out = [], done = 0;
    async function w() { while (q.length) { var n = q.shift(); var o; try { o = await lerUm(n); } catch (e) { o = { relatorio: n, avisos: 'erro: ' + e.message }; } out.push(o); done++; if (onProg) onProg(done, nomes.length); } }
    var ws = []; for (var i = 0; i < CFG.workers; i++) ws.push(w());
    await Promise.all(ws);
    var idx = {}; nomes.forEach(function (n, i) { idx[n] = i; });
    out.sort(function (a, b) { return idx[a.relatorio] - idx[b.relatorio]; });
    return out;
  }
  function fq(r) { var o = {}; for (var k in r) o[k] = r[k]; if (o.qtd !== '' && o.qtd != null) o.qtd = String(o.qtd).replace('.', ','); return o; }
  var COLS = ['relatorio', 'nome_sgp', 'revisao', 'status_sgp', 'tipo', 'criterio', 'qtd', 'unid', 'campo', 'avisos', 'obs'];
  function csv(rows) {
    function f(v) { v = String(v == null ? '' : v).replace(/[\r\n;]+/g, ' ').replace(/"/g, "'"); return v; }
    return '﻿' + COLS.join(';') + '\r\n' + rows.map(fq).map(function (r) { return COLS.map(function (c) { return f(r[c]); }).join(';'); }).join('\r\n');
  }
  function baixar(rows) {
    var b = new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'SGP_Qtd.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }
  window.SGPQ = { lerUm: lerUm, lerLista: lerLista, csv: csv, baixar: baixar, extract: extract };

  // ---------- janelinha ----------
  var old = document.getElementById('sgpq_box'); if (old) old.remove();
  var box = document.createElement('div'); box.id = 'sgpq_box';
  box.style.cssText = 'position:fixed;top:60px;right:20px;width:420px;z-index:99999;background:#fff;border:2px solid #1f4e79;border-radius:8px;padding:12px;font:13px Arial;box-shadow:0 4px 16px #0006';
  box.innerHTML = '<b>SGP Qtd v1.5 (somente leitura)</b><br>Clique em <b>Colar lista e ler</b> (a planilha ja copiou a lista) ou cole abaixo e clique em Ler.<br>' +
    'Codigo do usuario SGP: <input id="sgpq_u" size="8" value="' + CFG.userId + '"> (so muda se for outro usuario)<br>' +
    '<textarea id="sgpq_t" style="width:100%;height:150px;margin:6px 0"></textarea><button id="sgpq_c" style="font-weight:bold">Colar lista e ler</button> <button id="sgpq_b">Ler e baixar CSV</button> <button id="sgpq_x">Fechar</button><div id="sgpq_s" style="margin-top:6px"></div><div style="margin-top:8px;font-size:11px;color:#555">Elaborado por: Dennis Ribeiro</div>';
  document.body.appendChild(box);
  document.getElementById('sgpq_x').onclick = function () { box.remove(); };
  async function rodar(texto, auto) {
    var nomes = String(texto || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    nomes = nomes.filter(function (n, i) { return nomes.indexOf(n) === i; });
    var uid = parseInt((document.getElementById('sgpq_u') || {}).value, 10); if (uid > 0) { CFG.userId = uid; try { localStorage.setItem('sgpq_uid', String(uid)); } catch (e) {} }
    var s = document.getElementById('sgpq_s'); if (!nomes.length) { s.textContent = 'Lista vazia.'; return; }
    s.textContent = 'Lendo 0/' + nomes.length;
    var rows = await lerLista(nomes, function (d, t) { s.textContent = 'Lendo ' + d + '/' + t; });
    baixar(rows);
    var ok = rows.filter(function (r) { return r.qtd !== ''; }).length, nf = rows.filter(function (r) { return /NAO ENCONTRADO/.test(r.avisos); }).length;
    s.textContent = 'Pronto: ' + rows.length + ' lidos, ' + ok + ' com quantidade, ' + nf + ' nao encontrados. SGP_Qtd.csv baixado. Volte ao Excel e clique em SGP QTD 2.';
    window.SGPQ_RESULT = { pronto: true, lidos: rows.length, comQtd: ok, csv: csv(rows) };
    return rows;
  }
  document.getElementById('sgpq_b').onclick = function () { rodar(document.getElementById('sgpq_t').value); };
  document.getElementById('sgpq_c').onclick = async function () {
    var s = document.getElementById('sgpq_s');
    try { var t = await navigator.clipboard.readText(); document.getElementById('sgpq_t').value = t; rodar(t); }
    catch (e) { s.textContent = 'O navegador nao deixou ler a area de transferencia: clique na caixa, Ctrl+V e depois em Ler.'; document.getElementById('sgpq_t').focus(); }
  };
  window.SGPQ.rodar = rodar;
  // robo: se a pagina recebeu uma lista pronta (window.SGPQ_AUTO), le sozinho
  if (window.SGPQ_AUTO && window.SGPQ_AUTO.length) { window.SGPQ_RESULT = { pronto: false }; rodar(window.SGPQ_AUTO.join('\n'), true); }
})();
