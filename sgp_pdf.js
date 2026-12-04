/* SGP_PDF v1.0 - baixa os PDFs dos relatorios do SGP+AR (SOMENTE LEITURA).
   Rodar na pagina https://web.sgpar.app/Checklist (logado), pelo favorito "SGP PDF" ou colando no console (F12).
   Cole as TAGs (ou nomes de relatorio), escolha o periodo e a pasta: salva a ULTIMA revisao de cada relatorio.
   Elaborado por: Dennis Ribeiro */
(function () {
  var CFG = {
    projectId: (window.SelectedProject && window.SelectedProject.id) || 533,
    userId: parseInt(localStorage.getItem('sgpq_uid') || '8070', 10),
    api: 'https://api.sgpar.app/api/Checklist/',
    workers: 2
  };
  var parar = false;

  function ajax(o) {
    return new Promise(function (res) {
      $.ajax(Object.assign({ success: function (d) { res(d); }, error: function (e) { res({ __err: e.status || 'erro' }); } }, o));
    });
  }

  // ---------- revisao ----------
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

  // ---------- busca por TAG (todas as paginas) ----------
  async function buscar(tag) {
    var out = [], page = 1, tot = 1;
    while (page <= tot && !parar) {
      var l = await ajax({ type: 'POST', url: CFG.api + 'GetAllPaged', contentType: 'application/json',
        data: JSON.stringify({ ProjectId: CFG.projectId, Page: page, PageSize: 100, UserId: CFG.userId, OnlyMine: false, IsMyApprovals: false, IsReleaseAppBatch: false,
          FilterJson: JSON.stringify([{ field: 'Name', logic: 'AND', op: 'contains', value: tag }]), SortField: '', SortDir: '', ExportAllRows: false, ShowAllRevisions: true }) });
      if (l.__err) throw new Error('erro de consulta ' + l.__err);
      out = out.concat(l.data || []);
      tot = l.totalPages || 1; page++;
    }
    return out;
  }

  // agrupa por relatorio e fica com a ultima revisao
  function ultimas(lista, tag) {
    var exato = lista.filter(function (r) { return baseName(r).toUpperCase() === tag.toUpperCase(); });
    if (exato.length) lista = exato; // nome completo colado: nao pega -10, -11...
    var g = {};
    lista.forEach(function (r) {
      var k = baseName(r).toUpperCase();
      if (!g[k]) g[k] = [];
      g[k].push(r);
    });
    return Object.keys(g).map(function (k) {
      var c = g[k].sort(function (a, b) { return revRank(b) - revRank(a) || b.id - a.id; });
      return { r: c[0], nRev: c.length };
    });
  }

  function dataDe(r, campo) {
    var d = r[campo] || r.finishDate || r.insertDate || '';
    return String(d).slice(0, 10); // YYYY-MM-DD
  }
  function br(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function limpaNome(s) { return String(s).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim(); }

  // ---------- PDF ----------
  async function baixarPdf(r, anexos) {
    var u = '/Checklist/GetChecklistTRDX/?Id=' + r.id + '&IsAttachment=' + anexos + '&IsNonCompliance=false&IsActionItem=false&IsLegacy=false&IsObservation=false&IsCertified=false';
    var resp = await fetch(u, { credentials: 'include' });
    if (resp.status === 404) throw new Error('SGP nao gerou o PDF (relatorio nao finalizado?)');
    if (resp.status === 401) throw new Error('sem autorizacao');
    if (!resp.ok) throw new Error('erro ' + resp.status);
    var blob = await resp.blob();
    var head = await blob.slice(0, 5).text();
    if (head !== '%PDF-') throw new Error('resposta nao e PDF (sessao expirou?)');
    return { blob: blob, aviso: resp.headers.get('X-Attachment-Warnings') || '' };
  }

  async function existe(dir, nome) {
    try { await dir.getFileHandle(nome); return true; } catch (e) { return false; }
  }
  async function salvar(dir, nome, blob) {
    if (dir) {
      var fh = await dir.getFileHandle(nome, { create: true });
      var w = await fh.createWritable(); await w.write(blob); await w.close();
    } else {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      await new Promise(function (ok) { setTimeout(ok, 800); }); // da tempo ao Chrome entre downloads
    }
  }

  var COLS = ['tag', 'relatorio', 'revisao', 'revisoes', 'status_sgp', 'data', 'resultado', 'arquivo', 'obs'];
  function csv(rows) {
    function f(v) { return String(v == null ? '' : v).replace(/[\r\n;]+/g, ' ').replace(/"/g, "'"); }
    return '﻿' + COLS.join(';') + '\r\n' + rows.map(function (r) { return COLS.map(function (c) { return f(r[c]); }).join(';'); }).join('\r\n');
  }

  // ---------- janelinha ----------
  var old = document.getElementById('sgpp_box'); if (old) old.remove();
  var box = document.createElement('div'); box.id = 'sgpp_box';
  box.style.cssText = 'position:fixed;top:60px;right:20px;width:460px;z-index:99999;background:#fff;border:2px solid #1f4e79;border-radius:8px;padding:12px;font:13px Arial;box-shadow:0 4px 16px #0006;max-height:85vh;overflow:auto';
  var hoje = new Date(), m1 = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1), m2 = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  box.innerHTML = '<b>SGP PDF v1.0 (somente leitura)</b><br>Cole as TAGs ou nomes de relatorio (um por linha).<br>' +
    '<textarea id="sgpp_t" style="width:100%;height:130px;margin:6px 0"></textarea>' +
    '<div>Periodo: de <input type="date" id="sgpp_d1" value="' + iso(m1) + '"> ate <input type="date" id="sgpp_d2" value="' + iso(m2) + '"></div>' +
    '<div>Data usada: <select id="sgpp_dc"><option value="finishDate">Data de finalizacao do relatorio</option><option value="insertDate">Data de criacao no SGP</option></select></div>' +
    '<div><label><input type="checkbox" id="sgpp_sp"> Sem filtro de periodo (todos)</label></div>' +
    '<div><label><input type="checkbox" id="sgpp_an" checked> Incluir anexos no PDF (como o SGP faz por padrao)</label></div>' +
    '<div><label><input type="checkbox" id="sgpp_sub"> Uma subpasta por TAG</label></div>' +
    '<div><label><input type="checkbox" id="sgpp_sk" checked> Pular PDF que ja existe na pasta</label></div>' +
    '<div>Codigo do usuario SGP: <input id="sgpp_u" size="8" value="' + CFG.userId + '"></div>' +
    '<div style="margin-top:6px"><button id="sgpp_v">1) Ver lista</button> <button id="sgpp_b">2) Escolher pasta e baixar</button> <button id="sgpp_p">Parar</button> <button id="sgpp_x">Fechar</button></div>' +
    '<div id="sgpp_s" style="margin-top:6px;white-space:pre-wrap"></div>' +
    '<div style="margin-top:8px;font-size:11px;color:#555">Elaborado por: Dennis Ribeiro</div>';
  document.body.appendChild(box);
  var $s = document.getElementById('sgpp_s');
  function st(t) { $s.textContent = t; }
  document.getElementById('sgpp_x').onclick = function () { parar = true; box.remove(); };
  document.getElementById('sgpp_p').onclick = function () { parar = true; st($s.textContent + '\nParando...'); };

  function lerOpcoes() {
    var tags = document.getElementById('sgpp_t').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    tags = tags.filter(function (n, i) { return tags.indexOf(n) === i; });
    var uid = parseInt(document.getElementById('sgpp_u').value, 10);
    if (uid > 0) { CFG.userId = uid; try { localStorage.setItem('sgpq_uid', String(uid)); } catch (e) {} }
    return {
      tags: tags,
      d1: document.getElementById('sgpp_d1').value, d2: document.getElementById('sgpp_d2').value,
      campo: document.getElementById('sgpp_dc').value,
      semPeriodo: document.getElementById('sgpp_sp').checked,
      anexos: document.getElementById('sgpp_an').checked,
      sub: document.getElementById('sgpp_sub').checked,
      pular: document.getElementById('sgpp_sk').checked
    };
  }

  // monta a lista (TAG -> relatorios na ultima revisao dentro do periodo)
  async function montar(op) {
    var itens = [], log = [], i;
    for (i = 0; i < op.tags.length && !parar; i++) {
      var tag = op.tags[i];
      st('Buscando TAG ' + (i + 1) + '/' + op.tags.length + ': ' + tag);
      var lista;
      try { lista = await buscar(tag); } catch (e) { log.push({ tag: tag, resultado: 'ERRO', obs: e.message }); continue; }
      if (!lista.length) { log.push({ tag: tag, resultado: 'NAO ENCONTRADO NO SGP' }); continue; }
      var us = ultimas(lista, tag), dentro = 0;
      us.forEach(function (u) {
        var d = dataDe(u.r, op.campo);
        var ok = op.semPeriodo || (d && d >= op.d1 && d <= op.d2);
        if (ok) { dentro++; itens.push({ tag: tag, r: u.r, nRev: u.nRev, data: d }); }
      });
      if (!dentro) log.push({ tag: tag, resultado: 'SEM RELATORIO NO PERIODO', obs: us.length + ' relatorio(s) fora do periodo: ' + us.map(function (u) { return baseName(u.r) + ' (' + br(dataDe(u.r, op.campo)) + ')'; }).slice(0, 5).join(', ') });
    }
    return { itens: itens, log: log };
  }

  document.getElementById('sgpp_v').onclick = async function () {
    parar = false;
    var op = lerOpcoes(); if (!op.tags.length) { st('Lista vazia.'); return; }
    var m = await montar(op);
    var txt = m.itens.length + ' PDF(s) a baixar' + (op.semPeriodo ? '' : ' de ' + br(op.d1) + ' a ' + br(op.d2)) + ':\n';
    txt += m.itens.map(function (x) { return '- ' + x.r.name + ' | ' + br(x.data) + ' | ' + (x.r.statusName || x.r.status); }).join('\n');
    if (m.log.length) txt += '\n\nAtencao:\n' + m.log.map(function (l) { return '- ' + l.tag + ': ' + l.resultado + (l.obs ? ' (' + l.obs + ')' : ''); }).join('\n');
    st(txt);
  };

  document.getElementById('sgpp_b').onclick = async function () {
    parar = false;
    var op = lerOpcoes(); if (!op.tags.length) { st('Lista vazia.'); return; }
    var raiz = null;
    if (window.showDirectoryPicker) {
      try { raiz = await window.showDirectoryPicker({ id: 'sgp_pdf', mode: 'readwrite' }); }
      catch (e) { st('Nenhuma pasta escolhida.'); return; }
    } else if (!confirm('Este navegador nao deixa escolher a pasta. Os PDFs vao para Downloads. Continuar?')) return;

    var m = await montar(op), log = m.log.slice(), feitos = 0, ok = 0, pul = 0, err = 0;
    var fila = m.itens.slice(), total = fila.length;
    async function w() {
      while (fila.length && !parar) {
        var x = fila.shift(), r = x.r, nome = limpaNome(r.name) + '.pdf';
        var reg = { tag: x.tag, relatorio: baseName(r), revisao: revDe(r), revisoes: x.nRev, status_sgp: r.statusName || r.status, data: br(x.data), arquivo: nome };
        try {
          var dir = raiz;
          if (raiz && op.sub) dir = await raiz.getDirectoryHandle(limpaNome(x.tag), { create: true });
          if (dir && op.pular && await existe(dir, nome)) { reg.resultado = 'JA EXISTIA (pulado)'; pul++; }
          else {
            var p = await baixarPdf(r, op.anexos);
            await salvar(dir, nome, p.blob);
            reg.resultado = 'OK'; ok++;
            if (p.aviso) reg.obs = 'anexos nao incluidos: ' + p.aviso;
          }
        } catch (e) { reg.resultado = 'ERRO'; reg.obs = e.message; err++; }
        log.push(reg); feitos++;
        st('Baixando ' + feitos + '/' + total + '  (OK ' + ok + ', pulados ' + pul + ', erros ' + err + ')\n' + r.name);
      }
    }
    var ws = []; for (var i = 0; i < CFG.workers; i++) ws.push(w());
    await Promise.all(ws);
    var nomeLog = 'SGP_PDF_log_' + iso(new Date()) + '.csv';
    try { await salvar(raiz, nomeLog, new Blob([csv(log)], { type: 'text/csv;charset=utf-8' })); } catch (e) {}
    var probs = log.filter(function (l) { return l.resultado !== 'OK' && !/JA EXISTIA/.test(l.resultado); });
    st((parar ? 'PARADO. ' : 'Pronto. ') + ok + ' PDF(s) salvos, ' + pul + ' ja existiam, ' + err + ' erro(s).' +
      (raiz ? ' Pasta: ' + raiz.name : ' (Downloads)') + '\nLog: ' + nomeLog +
      (probs.length ? '\n\nConferir:\n' + probs.map(function (l) { return '- ' + (l.relatorio || l.tag) + ': ' + l.resultado + (l.obs ? ' (' + l.obs + ')' : ''); }).join('\n') : ''));
  };

  window.SGPP = { buscar: buscar, ultimas: ultimas, baixarPdf: baixarPdf, baseName: baseName };
})();
