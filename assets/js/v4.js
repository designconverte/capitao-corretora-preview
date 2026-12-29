/* Capitão Corretora · home: a captura em 3 passos no hero, a cena que troca com o destino, o simulador opcional,
   o modal "Como a parcela é calculada", o vídeo de quem conduz e a rota do "como funciona". */
(function () {
  'use strict';
  var C = window.CapConta;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fino = window.matchMedia('(hover: hover) and (pointer: fine)');
  var economia = !!(navigator.connection && navigator.connection.saveData);
  var podeVideo = function () { return !reduz.matches && !economia; };
  var temIO = typeof window.IntersectionObserver === 'function';
  // chama fn(true/false) quando el entra/sai da tela; sem IntersectionObserver, considera visível
  function naTela(el, fn, limiar) {
    if (!el) return;
    if (!temIO) { fn(true); return; }
    new IntersectionObserver(function (en) { fn(en[0].isIntersecting); }, { threshold: limiar || 0 }).observe(el);
  }
  function umaVez(el, fn, limiar) {
    if (!el) return;
    if (!temIO) { fn(); return; }
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: limiar || 0.25 });
    io.observe(el);
  }
  // vídeo sem fonte no HTML: 480p no celular, 720p no resto, WebM antes de MP4
  function poeFontes(v) {
    if (!v || v.getAttribute('data-vok')) return;
    var base = v.getAttribute('data-vsrc'), alt = Math.min(window.innerWidth, screen.width || 9999) <= 640 ? 480 : 720;
    [['webm', 'video/webm'], ['mp4', 'video/mp4']].forEach(function (f) {
      var so = document.createElement('source');
      so.src = base + '-' + alt + '.' + f[0];
      so.type = f[1];
      v.appendChild(so);
    });
    v.setAttribute('data-vok', '1');
    v.load();
  }
  function toca(v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
  var topoH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 64; };
  var emite = function (nome, detail) { document.dispatchEvent(new CustomEvent('cs:' + nome, { detail: detail })); };
  var digitos = function (s) { return String(s || '').replace(/\D/g, ''); };
  var inteiro = function (v) { return Math.round(v).toLocaleString('pt-BR'); };
  function rolarPara(el, extra) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - topoH() - (extra || 16);
    window.scrollTo({ top: Math.max(0, y), behavior: reduz.matches ? 'auto' : 'smooth' });
  }
  var DEST = {
    casa: { nome: 'Imóvel', fala: 'um imóvel', plano: 'imovel', leg: 'Sair do aluguel, morar no que é seu', giro: 130 },
    obra: { nome: 'Construir ou reformar', fala: 'construir ou reformar', plano: 'imovel', leg: 'Terreno, reforma, construção', giro: 165 },
    investir: { nome: 'Investir em imóveis', fala: 'investir em imóveis', plano: 'investir', leg: 'Um imóvel, depois outro', giro: 200 },
    veiculo: { nome: 'Veículo', fala: 'um veículo', plano: 'veiculo', leg: 'Carros, motos, caminhões e náuticos', giro: 235 },
    fora: { nome: 'Moro fora do Brasil', fala: 'o seu patrimônio no Brasil, morando fora', plano: 'imovel', leg: 'Patrimônio no Brasil, de onde você mora', giro: 235 }
  };
  var FAIXA_VALOR = {
    'Até R$ 200 mil': 150000, 'R$ 200 a 500 mil': 300000, 'R$ 500 mil a 1 milhão': 700000, 'Acima de R$ 1 milhão': 1200000,
    'Até R$ 80 mil': 60000, 'R$ 80 a 150 mil': 110000, 'R$ 150 a 300 mil': 220000, 'Acima de R$ 300 mil': 350000
  };
  function faixaDe(v, veic) {
    if (veic) return v <= 80000 ? 'Até R$ 80 mil' : v <= 150000 ? 'R$ 80 a 150 mil' : v <= 300000 ? 'R$ 150 a 300 mil' : 'Acima de R$ 300 mil';
    return v <= 200000 ? 'Até R$ 200 mil' : v <= 500000 ? 'R$ 200 a 500 mil' : v <= 1000000 ? 'R$ 500 mil a 1 milhão' : 'Acima de R$ 1 milhão';
  }
  var st = { dest: null, fora: false, faixa: null, passo: 1, iniciou: false, sim: { dest: 'casa', modo: 'credito', red: true, valores: {} } };

  // ---------- a cena do hero ----------
  var cena = $('[data-cena-box]');
  var leme = $('[data-cena-leme]');
  var cenaNaTela = true, cenaAtual = null, previaAtual = null, filmeLiberado = false;
  var LEG_FORA = 'Patrimônio no Brasil, de onde você mora', LEG_INICIO = 'Imóvel, obra, veículo e investimento';
  // antes da escolha: o filme (se existir) ou o passeio automático pelas cenas dos destinos
  var temFilme = !!(cena && $('[data-cena="inicio"]', cena));
  var seq = { lista: ['casa', 'obra', 'veiculo', 'investir'], i: 0, timer: 0, pausaUser: false, pausaHover: false };
  var ocioso = function () { return !st.dest && !st.fora; };
  var pausa = cena && $('[data-cena-pausa]', cena);
  // previa: o destino sob o mouse (só mostra; não escolhe)
  function mostraCena(previa) {
    if (!cena) return;
    if (previa === 'fora') previa = 'exterior';
    var alvo = previa || (st.fora ? 'exterior' : (st.dest || (temFilme ? 'inicio' : seq.lista[seq.i])));
    if (!$('[data-cena="' + alvo + '"]', cena)) { var primeira = $('.cena__camada', cena); alvo = cenaAtual || (primeira && primeira.getAttribute('data-cena')); }
    if (alvo !== seq.lista[0]) carregaCena();
    cenaAtual = alvo;
    previaAtual = previa || null;
    cena.classList.toggle('cena--seq', !previa && ocioso() && !temFilme);
    $$('.cena__camada', cena).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cena') === alvo); });
    var leg = $('[data-cena-leg]', cena);
    leg.textContent = alvo === 'exterior' ? LEG_FORA : DEST[alvo] ? DEST[alvo].leg : LEG_INICIO;
    var giro = alvo === 'exterior' ? (st.dest ? DEST[st.dest].giro : 0) + 35 : DEST[alvo] ? DEST[alvo].giro : 0;
    if (leme) leme.style.setProperty('--r', giro + 'deg');
    videosCena();
    neve.liga(alvo === 'exterior' && cenaNaTela);
    seqAgenda();
  }
  // o passeio: troca de cena a cada 4,5 s; para com a escolha, o mouse em cima, o botão, fora da tela ou com movimento reduzido
  function seqRoda() {
    return !temFilme && ocioso() && !previaAtual && !reduz.matches && !seq.pausaUser && !seq.pausaHover && cenaNaTela && !document.hidden;
  }
  function seqAgenda() {
    clearTimeout(seq.timer);
    if (pausa) pausa.hidden = !ocioso() || reduz.matches || (temFilme && !podeVideo());
    if (!seqRoda()) return;
    seq.timer = setTimeout(function avanca() {
      var prox = (seq.i + 1) % seq.lista.length, img = $('[data-cena="' + seq.lista[prox] + '"] img', cena);
      if (img && !img.naturalWidth) { carregaCena(); seq.timer = setTimeout(avanca, 800); return; }
      seq.i = prox;
      mostraCena();
    }, 4500);
  }
  // o vídeo da camada ativa toca (e entra por cima da foto quando começa); os outros param
  function videosCena() {
    $$('[data-video-cena]', cena).forEach(function (v) {
      var filme = v.hasAttribute('data-filme');
      // durante o passeio, as cenas não baixam vídeo; o filme só depois do load (o LCP é o texto/pôster)
      var pode = filme ? filmeLiberado && !seq.pausaUser : !(ocioso() && !previaAtual);
      var on = pode && v.parentNode.getAttribute('data-cena') === cenaAtual && cenaNaTela && podeVideo();
      if (on) {
        poeFontes(v);
        if (!v.getAttribute('data-ouve')) { v.setAttribute('data-ouve', '1'); v.addEventListener('playing', function () { v.classList.add('tocando'); }); }
        toca(v);
      } else if (!v.paused) v.pause();
    });
  }
  // neve caindo na janela de quem mora fora (canvas leve; para fora da tela e com movimento reduzido)
  var neve = (function () {
    var cv = cena && $('[data-neve]', cena), ctx = cv && cv.getContext && cv.getContext('2d'), flocos = [], ativo = false, raf = 0, w = 0, h = 0;
    // a neve cai só do lado de fora: a janela ocupa x 0–68% e y 0–45% da foto (4:5, recortada com object-fit: cover)
    var JANELA = { x: 0, y: 0, w: 0.68, h: 0.45 }, jn = { x: 0, y: 0, w: 0, h: 0 };
    function mede() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var esc = Math.max(w / 4, h / 5), dw = 4 * esc, dh = 5 * esc, ox = (w - dw) / 2, oy = (h - dh) / 2;
      jn = { x: Math.max(0, ox + JANELA.x * dw), y: Math.max(0, oy + JANELA.y * dh) };
      jn.w = Math.min(w, ox + (JANELA.x + JANELA.w) * dw) - jn.x;
      jn.h = Math.min(h, oy + (JANELA.y + JANELA.h) * dh) - jn.y;
      var n = jn.w > 0 && jn.h > 0 ? Math.min(90, Math.round(jn.w * jn.h / 2600)) : 0;
      flocos = [];
      for (var i = 0; i < n; i++) flocos.push({ x: jn.x + Math.random() * jn.w, y: jn.y + Math.random() * jn.h, r: 0.7 + Math.random() * 1.9, v: 0.3 + Math.random() * 0.8, f: Math.random() * 6.28 });
    }
    function quadro() {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(jn.x, jn.y, jn.w, jn.h);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath();
      for (var i = 0; i < flocos.length; i++) {
        var p = flocos[i];
        p.y += p.v; p.f += 0.012; p.x += Math.sin(p.f) * 0.35;
        if (p.y > jn.y + jn.h + 4) { p.y = jn.y - 4; p.x = jn.x + Math.random() * jn.w; }
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      }
      ctx.fill();
      ctx.restore();
      raf = ativo ? requestAnimationFrame(quadro) : 0;
    }
    return {
      liga: function (on) {
        if (!ctx) return;
        on = on && !reduz.matches && !document.hidden;
        if (on === ativo) return;
        ativo = on;
        if (on) { mede(); if (!raf) raf = requestAnimationFrame(quadro); }
        else { cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, w, h); }
      }
    };
  })();
  if (cena) {
    naTela(cena, function (v) { cenaNaTela = v; videosCena(); neve.liga(cenaAtual === 'exterior' && v); seqAgenda(); }, 0.1);
    document.addEventListener('visibilitychange', function () { neve.liga(cenaAtual === 'exterior' && cenaNaTela); seqAgenda(); });
    if (fino.matches) {
      cena.addEventListener('pointerenter', function () { seq.pausaHover = true; seqAgenda(); });
      cena.addEventListener('pointerleave', function () { seq.pausaHover = false; seqAgenda(); });
    }
    if (pausa) pausa.addEventListener('click', function () {
      seq.pausaUser = !seq.pausaUser;
      pausa.setAttribute('aria-pressed', String(seq.pausaUser));
      $('[data-cena-pausa-rot]', pausa).textContent = seq.pausaUser ? 'Retomar as cenas' : 'Pausar as cenas';
      videosCena();
      seqAgenda();
    });
  }
  var cenaCarregada = false;
  function carregaCena() {
    if (cenaCarregada) return;
    cenaCarregada = true;
    $$('[data-cena-box] [data-srcset], [data-cena-box] [data-src]').forEach(function (el) {
      if (el.hasAttribute('data-srcset')) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); }
      if (el.hasAttribute('data-src')) { el.setAttribute('src', el.getAttribute('data-src')); el.removeAttribute('data-src'); }
    });
  }
  window.addEventListener('load', function () {
    var depois = function () { carregaCena(); filmeLiberado = true; if (cena) { mostraCena(previaAtual); } };
    if (window.requestIdleCallback) window.requestIdleCallback(depois, { timeout: 2500 }); else setTimeout(depois, 1200);
  });

  // pôsteres dos vídeos abaixo da dobra: entram 800 px antes da seção (não disputam banda com o LCP)
  (function () {
    var vs = $$('video[data-poster]:not([data-video-fundo])');
    var poe = function (v) { if (v.getAttribute('data-poster')) { v.poster = v.getAttribute('data-poster'); v.removeAttribute('data-poster'); } };
    if (!temIO) { vs.forEach(poe); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { poe(e.target); io.unobserve(e.target); } }); }, { rootMargin: '800px 0px' });
    vs.forEach(function (v) { io.observe(v); });
  })();

  // ---------- a captura em 3 passos ----------
  var hf = $('[data-hf]');
  var foraIni = !!(hf && hf.getAttribute('data-fora-ini') === '1');
  var wa = hf ? hf.getAttribute('data-wa') : '';
  function erro(nome, on, texto) {
    var el = $('[data-erro="' + nome + '"]', hf);
    if (!el) return on;
    el.hidden = !on;
    if (texto) { var t = $('[data-fone-erro]', el); if (t) t.textContent = texto; }
    var campo = hf.elements[nome === 'fone' ? 'whatsapp' : nome];
    if (campo && campo.setAttribute) campo.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (on) emite('form_error', { form_id: 'captura', step: st.passo, field: nome, error: 'invalid' });
    return on;
  }
  function passo(n, foco) {
    st.passo = n;
    $$('[data-cs-step]', hf).forEach(function (p) {
      var on = p.getAttribute('data-cs-step') === String(n);
      p.classList.toggle('on', on);
      if (p.getAttribute('data-cs-step') === 'done') p.hidden = !on;
    });
    var num = n === 'done' ? 3 : n;
    $('[data-hf-n]', hf).textContent = n === 'done' ? 'Pronto' : n + ' de 3';
    hf.style.setProperty('--p', num);
    $('[data-cs-live]', hf).textContent = n === 'done' ? 'Pronto' : 'Passo ' + n + ' de 3';
    var feito = $('[data-hf-feito]', hf);
    if (feito) {
      feito.hidden = !(n === 2 && st.dest && hf.getAttribute('data-destino'));
      if (st.dest) $('[data-hf-dest-nome]', feito).textContent = DEST[st.dest].nome;
    }
    if (n === 2) {
      var veic = st.dest === 'veiculo';
      $$('[data-faixas]', hf).forEach(function (g) {
        var on = (g.getAttribute('data-faixas') === 'veiculo') === veic;
        g.hidden = !on;
        $$('input', g).forEach(function (i) { i.disabled = !on; if (!on) i.checked = false; });
      });
    }
    if (foco !== false) {
      var alvo = n === 'done' ? $('[data-cs-step="done"]', hf) : (n === 3 ? $('#hf-nome', hf) : $('.hf__q', $('[data-cs-step="' + n + '"]', hf)));
      if (alvo) { if (!alvo.matches('input') && !alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
      var r = hf.getBoundingClientRect();
      if (r.top < topoH() || r.top > window.innerHeight * 0.7) rolarPara(hf, 24);
    }
  }
  function escolhe(d, avanca) {
    if (!DEST[d]) return;
    st.dest = d;
    // quem mora fora é um destino (o 5º botão); nas páginas de quem mora fora ele já vem ligado
    st.fora = d === 'fora' || foraIni;
    var cxFora = hf && $('[data-fora]', hf);
    if (cxFora) cxFora.checked = st.fora;
    $$('input[name="destino"]', hf).forEach(function (i) { i.checked = i.value === d; });
    erro('destino', false);
    mostraCena();
    if (!st.iniciou) { st.iniciou = true; emite('form_start', { form_id: 'captura' }); }
    if (avanca) {
      emite('form_step', { form_id: 'captura', step: 1, step_name: 'destino' });
      setTimeout(function () { passo(2); }, reduz.matches ? 0 : 280);
    }
  }
  function textoZap() {
    var nome = hf.elements.nome.value.trim();
    var l = ['Olá, Capitão! Quero ver opções de consórcio.', 'Destino: ' + (st.dest ? DEST[st.dest].nome : 'a definir')];
    if (st.faixa) l.push('Carta: ' + st.faixa);
    if (st.fora && st.dest !== 'fora') l.push('Moro fora do Brasil.');
    if (nome) l.push('Meu nome: ' + nome);
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(l.join('\n'));
  }
  if (hf) {
    hf.noValidate = true;
    hf.classList.add('form-pronto');
    // toque/clique avança; setas do teclado só escolhem. No Safari (iPad/iPhone) o clique que o rótulo repassa
    // ao input chega com detail 0: por isso o toque é marcado no pointerdown do rótulo.
    var toque = 0, avancou = 0;
    var tocou = function () { return Date.now() - toque < 1200; };
    $$('.hd__op, .hfx__op', hf).forEach(function (l) { l.addEventListener('pointerdown', function () { toque = Date.now(); }); });
    $$('input[name="destino"]', hf).forEach(function (i) {
      i.addEventListener('click', function (e) { if ((e.detail > 0 || tocou()) && Date.now() - avancou > 600) { avancou = Date.now(); escolhe(i.value, true); } });
      i.addEventListener('change', function () { var vai = tocou() && Date.now() - avancou > 600; if (vai) avancou = Date.now(); escolhe(i.value, vai); });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); escolhe(i.value, true); } });
    });
    // no desktop, passar o mouse num destino já mostra a cena dele
    if (fino.matches) {
      $$('.hd__op', hf).forEach(function (l) {
        var d = $('input', l).value;
        l.addEventListener('pointerenter', function () { mostraCena(d); });
        l.addEventListener('pointerleave', function () { mostraCena(); });
      });
    }
    $$('input[name="faixa"]', hf).forEach(function (i) {
      var vai = function () { st.faixa = i.value; erro('faixa', false); emite('form_step', { form_id: 'captura', step: 2, step_name: 'faixa' }); setTimeout(function () { passo(3); }, reduz.matches ? 0 : 250); };
      i.addEventListener('change', function () { st.faixa = i.value; if (tocou() && Date.now() - avancou > 600) { avancou = Date.now(); vai(); } });
      i.addEventListener('click', function (e) { if ((e.detail > 0 || tocou()) && Date.now() - avancou > 600) { avancou = Date.now(); vai(); } });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); vai(); } });
    });
    $$('[data-volta], [data-trocar]', hf).forEach(function (b) { b.addEventListener('click', function () { passo(Math.max(1, st.passo - 1)); }); });
    var ddi = $('[data-ddi]', hf), ddiOutro = $('#hf-ddi-outro', hf), fone = $('#hf-fone', hf);
    if (hf.getAttribute('data-fora-ini') === '1') {
      var op = document.createElement('option');
      op.value = ''; op.textContent = 'Escolha o país';
      ddi.insertBefore(op, ddi.firstChild);
      ddi.value = '';
      fone.placeholder = 'Número com código de área';
    }
    ddi.addEventListener('change', function () { ddiOutro.hidden = ddi.value !== 'outro'; fone.placeholder = ddi.value === '55' ? '(11) 91234-5678' : 'Número com código de área'; });
    fone.addEventListener('input', function () {
      if (ddi.value !== '55') return;
      var d = digitos(fone.value).slice(0, 11);
      fone.value = d.length > 2 ? '(' + d.slice(0, 2) + ') ' + (d.length > 10 ? d.slice(2, 7) + '-' + d.slice(7) : d.length > 6 ? d.slice(2, 6) + '-' + d.slice(6) : d.slice(2)) : d;
    });
    hf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (st.passo === 1) { if (erro('destino', !st.dest)) return; passo(2); return; }
      if (st.passo === 2) { if (erro('faixa', !st.faixa)) return; passo(3); return; }
      if (st.passo !== 3) return;
      var nome = hf.elements.nome.value.trim(), dg = digitos(fone.value), br = ddi.value === '55';
      var foneRuim = br ? (dg.length < 10 || dg.length > 11) : (dg.length < 6 || dg.length > 14) || (ddi.value === 'outro' && !/^\d{1,4}$/.test(digitos(ddiOutro.value)));
      var email = hf.elements.email.value.trim();
      var ruins = [
        erro('nome', nome.length < 2 || nome.length > 100),
        erro('fone', foneRuim || ddi.value === '', ddi.value === '' ? 'Escolha o país do seu WhatsApp.' : br ? 'Confira o número com DDD.' : 'Confira o número com o código de área.'),
        erro('email', !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)),
        erro('consentimento', !hf.elements.consentimento.checked)
      ];
      if (ruins.some(Boolean)) { ($('[aria-invalid="true"]', hf) || hf.elements.consentimento).focus(); return; }
      emite('form_step', { form_id: 'captura', step: 3, step_name: 'contato' });
      emite('form_submit', { form_id: 'captura' });
      var bt = $('.hf__enviar', hf), html = bt.innerHTML;
      bt.textContent = bt.getAttribute('data-cs-loading-label');
      bt.disabled = true;
      // prévia: envio simulado (sem POST) até o form por esquema e o mapper do CRM
      setTimeout(function () {
        bt.innerHTML = html;
        bt.disabled = false;
        var primeiro = nome.split(/\s+/)[0];
        $('[data-fim-tit]', hf).textContent = 'Recebido, ' + primeiro + '.';
        var para = DEST[st.dest].fala + (st.fora && st.dest !== 'fora' ? ', morando fora' : '') + (st.faixa && st.faixa !== 'Ainda não sei' ? ', ' + st.faixa : '');
        $('[data-fim-txt]', hf).textContent = 'O Denis e a Raquel vão te chamar no WhatsApp com opções para ' + para + '.';
        $('[data-zap-fim]', hf).href = textoZap();
        passo('done');
      }, 700);
    });
    // nas internas a captura pode começar no passo 2, com o destino da página (e "moro fora") já marcados
    var iniDest = hf.getAttribute('data-destino');
    if (foraIni) { st.fora = true; $('[data-fora]', hf).checked = true; var opFora = $('[data-op-fora]', hf); if (opFora) opFora.hidden = true; }
    if (iniDest && DEST[iniDest]) { st.dest = iniDest; $$('input[name="destino"]', hf).forEach(function (i) { i.checked = i.value === iniDest; }); }
    passo(hf.getAttribute('data-inicio') === '2' && st.dest ? 2 : 1, false);
  }

  // ---------- "Quero este destino", "Escolher meu destino" e os "Simular" do topo ----------
  $$('[data-escolher]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hf) return;
      e.preventDefault();
      if (st.passo === 'done') passo(1, false);
      escolhe(a.hasAttribute('data-fora') && !foraIni ? 'fora' : a.getAttribute('data-escolher'), false);
      passo(2, false);
      rolarPara(hf, 24);
      setTimeout(function () { var q = $('.hf__q', $('[data-cs-step="2"]', hf)); q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); }, reduz.matches ? 0 : 500);
    });
  });
  var capOculta = hf && hf.closest('[data-captura-oculta]');
  if (capOculta) capOculta.hidden = true;
  $$('[data-ao-topo], [data-simular]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hf) return;
      var simAlvo = $('[data-sim4]');
      if (capOculta && capOculta.hidden && simAlvo) { e.preventDefault(); rolarPara(simAlvo, 24); return; }
      e.preventDefault();
      var menu = $('[data-menu]');
      if (menu && !menu.hidden) { var f = $('[data-menu-fecha]', menu); if (f) f.click(); }
      if (st.passo === 'done') passo(1, false);
      rolarPara(hf, 24);
      setTimeout(function () { var q = $('.hf__q', $('[data-cs-step="' + st.passo + '"]', hf)); if (q) { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); } }, reduz.matches ? 0 : 500);
    });
  });

  // ---------- simulador opcional ----------
  var sim = $('[data-sim4]');
  var campo = sim && $('#sm-valor', sim), regua = sim && $('[data-regua]', sim), msg = sim && $('[data-valor-msg]', sim);
  var planoSim = function () { return C.PLANO[DEST[st.sim.dest].plano]; };
  // parcela reduzida até a contemplação: a fração vem de C.REDUCAO (0,5 = metade); integral = 1
  var fatorSim = function () { return st.sim.red && C.REDUCAO ? C.REDUCAO : 1; };
  function preparaSim() {
    var p = planoSim(), c = st.sim.valores[st.sim.dest] || p.ini;
    if (st.sim.modo === 'credito') { regua.min = p.min; regua.max = p.max; regua.step = p.passo; campo.value = inteiro(c); regua.value = c; }
    else {
      var f = fatorSim();
      regua.min = Math.ceil(C.parcelaInicial(p.min, p) * f / 50) * 50; regua.max = Math.floor(C.parcelaInicial(p.max, p) * f / 50) * 50; regua.step = 50;
      var parc = f < 1 ? Math.floor(C.parcelaInicial(c, p) * f) : Math.round(C.parcelaInicial(c, p)); campo.value = inteiro(parc); regua.value = parc;
      // ida e volta sem deriva: enquanto a parcela mostrada não muda, a carta guardada vale
      st.sim.ida = { parc: parc, carta: c };
    }
    $('[data-valor-lab]', sim).textContent = st.sim.modo === 'parcela' ? 'Quanto cabe por mês?' : st.sim.dest === 'veiculo' ? 'Quanto custa o veículo que você quer?' : 'Quanto você quer na carta?';
    $$('[data-sd]', sim).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sd') === st.sim.dest)); });
    $$('[data-red]', sim).forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-red') === '1') === st.sim.red)); });
    calcula();
  }
  function calcula() {
    var p = planoSim(), v = Number(digitos(campo.value));
    var f = fatorSim();
    var carta = st.sim.modo === 'credito' ? v : (st.sim.ida && st.sim.ida.parc === v ? st.sim.ida.carta : C.cartaPorParcela(v / f, p));
    var prob = !v ? 'vazio' : carta < p.min - 0.5 ? 'min' : carta > p.max + 0.5 ? 'max' : null;
    msg.classList.toggle('is-erro', prob === 'vazio' || prob === 'min');
    msg.textContent = prob === 'vazio' ? 'Digite um valor ou use a régua.'
      : prob === 'min' ? 'A carta de ' + p.de + ' começa em ' + C.brl(p.min) + ' nesta simulação.'
        : prob === 'max' ? 'Acima de ' + C.brl(p.max) + ', a conta é feita com você.' : '';
    if (prob === 'vazio') return;
    var c = Math.round(Math.max(carta, p.min));
    st.sim.valores[st.sim.dest] = c;
    var r = C.conta(c, p);
    if (st.sim.modo === 'parcela' && !prob && !(st.sim.ida && st.sim.ida.parc === v)) r.parcela = v / f;
    st.sim.r = r;
    // a reduzida arredonda para baixo, como nas tabelas das administradoras (R$ 1.845 → R$ 922)
    var mostra = f < 1 ? Math.floor(r.parcela * f) : r.parcela;
    var set = function (k, t) { $$('[data-r="' + k + '"]', sim).forEach(function (el) { el.textContent = t; }); };
    set('parc', C.brl(mostra));
    var lab = $('[data-r-lab]', sim);
    if (lab) lab.textContent = f < 1 ? 'Parcela reduzida até a contemplação' : 'Parcela inicial';
    // a parcela cheia nunca some: depois da contemplação a diferença entra nas parcelas restantes (exemplo com o mês 30% do prazo)
    var rm = $('[data-r-red]', sim);
    if (rm) {
      rm.hidden = f >= 1;
      var mes = Math.round(p.prazo * 0.3), depois = r.parcela * (p.prazo - f * mes) / (p.prazo - mes);
      rm.textContent = 'Plano com ' + Math.round(f * 100) + '% da parcela até a contemplação. Depois dela, a diferença entra nas parcelas restantes: contemplado no mês ' + mes + ', por exemplo, a parcela passa a cerca de ' + C.brl(depois) + ' (sem o reajuste anual). Parcela integral: ' + C.brl(r.parcela) + '. Disponível conforme o plano da administradora.';
    } set('carta', C.brl(r.carta)); set('prazo', p.prazo + ' meses'); set('taxa', Math.round(p.adm * 100) + '%');
    var pm = $('[data-r-msg]', sim);
    pm.hidden = st.sim.modo !== 'parcela';
    if (st.sim.modo === 'parcela') pm.textContent = 'Com ' + C.brl(mostra) + ' por mês, a carta fica em torno de ' + C.grande(r.carta) + '.';
    $('[data-r-investir]', sim).hidden = st.sim.dest !== 'investir';
    var zap = $('[data-sim-zap]', sim);
    if (zap) {
      var linhas = ['Olá, Capitão! Fiz uma simulação no site.', 'Para: ' + DEST[st.sim.dest].nome, 'Carta: ' + C.brl(r.carta),
        (f < 1 ? 'Parcela reduzida de exemplo: ' + C.brl(mostra) + ' até a contemplação (integral ' + C.brl(r.parcela) + ')' : 'Parcela inicial de exemplo: ' + C.brl(r.parcela)) + ' em ' + p.prazo + ' meses', 'Quero entender se essa conta serve para mim.'];
      zap.href = 'https://wa.me/' + sim.getAttribute('data-wa') + '?text=' + encodeURIComponent(linhas.join('\n'));
    }
    // enviar para alguém: abre o WhatsApp sem destinatário, com a simulação e o link do site
    var comp = $('[data-sim-compartilhar]', sim);
    if (comp) {
      var t = ['Olha esta simulação de consórcio que fiz no site da Capitão Corretora:', DEST[st.sim.dest].nome + ', carta de ' + C.brl(r.carta) + ' em ' + p.prazo + ' meses.',
        (f < 1 ? 'Parcela de exemplo: ' + C.brl(mostra) + ' até a contemplação (integral ' + C.brl(r.parcela) + ').' : 'Parcela de exemplo: ' + C.brl(r.parcela) + '.'), 'É um exemplo ilustrativo. Simule também: ' + location.origin + location.pathname];
      comp.href = 'https://wa.me/?text=' + encodeURIComponent(t.join('\n'));
    }
  }
  if (sim && C) {
    var simDest = sim.getAttribute('data-sim-dest');
    if (simDest && DEST[simDest]) st.sim.dest = simDest;
    $$('[data-sd]', sim).forEach(function (b) { b.addEventListener('click', function () { st.sim.dest = b.getAttribute('data-sd'); preparaSim(); }); });
    $$('[data-red]', sim).forEach(function (b) { b.addEventListener('click', function () { st.sim.red = b.getAttribute('data-red') === '1'; preparaSim(); }); });
    $$('[data-modo]', sim).forEach(function (b) {
      b.addEventListener('click', function () {
        st.sim.modo = b.getAttribute('data-modo');
        $$('[data-modo]', sim).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        preparaSim();
      });
    });
    campo.addEventListener('input', function () { var v = Number(digitos(campo.value)); campo.value = v ? inteiro(v) : ''; if (v) regua.value = v; calcula(); });
    regua.addEventListener('input', function () { campo.value = inteiro(Number(regua.value)); calcula(); });
    preparaSim();
  }
  // "Enquanto isso, ver uma parcela de exemplo": o simulador abre no destino e no valor da faixa escolhida
  var irSim = $('[data-ir-simulador]');
  if (irSim && sim) irSim.addEventListener('click', function (e) {
    e.preventDefault();
    if (st.dest) st.sim.dest = st.dest;
    if (st.faixa && FAIXA_VALOR[st.faixa]) st.sim.valores[st.sim.dest] = FAIXA_VALOR[st.faixa];
    st.sim.modo = 'credito';
    $$('[data-modo]', sim).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-modo') === 'credito')); });
    preparaSim();
    rolarPara($('#simule'));
  });
  // "Quero opções reais para esse valor": volta à captura no passo 3, com destino e faixa preenchidos
  $$('[data-opcoes-reais]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hf) return;
      e.preventDefault();
      fechaModal(false);
      if (capOculta) capOculta.hidden = false;
      var d = st.sim.dest, v = st.sim.valores[d] || planoSim().ini;
      escolhe(d, false);
      st.faixa = faixaDe(v, d === 'veiculo');
      passo(2, false);
      $$('input[name="faixa"]', hf).forEach(function (i) { i.checked = !i.disabled && i.value === st.faixa; });
      passo(3, false);
      rolarPara(hf, 24);
      setTimeout(function () { $('#hf-nome', hf).focus({ preventScroll: true }); }, reduz.matches ? 0 : 600);
    });
  });

  // ---------- modal "Como a parcela é calculada" ----------
  var md = $('[data-md4]');
  var abriu = null;
  function preencheModal() {
    var p = planoSim(), c = st.sim.valores[st.sim.dest] || p.ini, r = C.conta(c, p);
    var set = function (k, t) { $$('[data-k="' + k + '"]', md).forEach(function (el) { el.textContent = t; }); };
    set('dest', DEST[st.sim.dest].nome); set('carta', C.brl(c)); set('prazo', String(p.prazo));
    set('fundo', C.brl(c / p.prazo)); set('adm', C.brl(c * p.adm / p.prazo)); set('fr', C.brl(c * 0.02 / p.prazo));
    set('parc', C.brl(C.parcelaInicial(c, p))); set('taxa', Math.round(p.adm * 100) + '%'); set('ultima', C.brl(r.ultima));
    set('total', C.grande(r.total)); set('cartafim', C.grande(r.cartaFim));
    set('l30', C.grande(c * 0.3)); set('l20', C.grande(c * 0.2)); set('sobra', C.grande(c * 0.8));
    if (r.fin) { set('finp', C.brl(r.fin.parcela)); set('fint', C.grande(r.fin.total)); }
    $$('[data-k-fin]', md).forEach(function (el) { el.hidden = !r.fin; });
    $$('[data-k-semfin]', md).forEach(function (el) { el.hidden = !!r.fin; });
    $$('[data-k-fgts]', md).forEach(function (el) { el.hidden = !(st.sim.dest === 'casa' || st.sim.dest === 'obra'); });
  }
  function abreModal(origem) {
    if (!md || typeof md.showModal !== 'function' || !C) return false;
    abriu = origem;
    preencheModal();
    md.showModal();
    document.body.classList.add('md4-aberto');
    emite('form_step', { form_id: 'simulador-v4', step: 2, step_name: 'detalhes' });
    return true;
  }
  function fechaModal(volta) {
    if (!md || !md.open) return;
    if (volta === false) abriu = null;
    md.close();
  }
  if (md) {
    md.addEventListener('close', function () { document.body.classList.remove('md4-aberto'); if (abriu) abriu.focus(); });
    md.addEventListener('click', function (e) { if (e.target === md) fechaModal(); });
    // o Tab gira dentro do modal (sem escapar para a barra do navegador)
    md.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])', md).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var prim = f[0], ult = f[f.length - 1];
      if (e.shiftKey && document.activeElement === prim) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); prim.focus(); }
    });
    $$('[data-md4-fecha]', md).forEach(function (b) { b.addEventListener('click', function () { fechaModal(); }); });
  }
  $$('[data-abre-modal]').forEach(function (a) { a.addEventListener('click', function (e) { if (abreModal(a)) e.preventDefault(); }); });

  // ---------- o vídeo de quem conduz (mudo, em loop só na tela; pausa sempre à mão) ----------
  var vbox = $('[data-video]');
  if (vbox) {
    var v = $('[data-video-el]', vbox), bt = $('[data-video-bt]', vbox), rot = $('[data-video-rot]', vbox);
    var pausadoPeloUsuario = reduz.matches, naTelaV = false, naTelaFn = naTela;
    var estado = function () {
      var tocar = naTelaV && !pausadoPeloUsuario;
      if (tocar && v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      if (!tocar && !v.paused) v.pause();
      bt.setAttribute('aria-pressed', String(pausadoPeloUsuario));
      rot.textContent = pausadoPeloUsuario ? 'Assistir ao vídeo' : 'Pausar o vídeo';
    };
    bt.addEventListener('click', function () { pausadoPeloUsuario = !pausadoPeloUsuario; estado(); });
    v.addEventListener('click', function () { pausadoPeloUsuario = !pausadoPeloUsuario; estado(); });
    naTelaFn(vbox, function (x) { naTelaV = x; estado(); }, 0.35);
    estado();
  }

  // ---------- como funciona: a rota acompanha a rolagem ----------
  var cf = $('[data-cf]');
  if (cf) {
    var linha = $('[data-cf-linha]', cf), paradas = $$('[data-cf-p]', cf), pend = false;
    var pinta = function () {
      pend = false;
      var r = cf.getBoundingClientRect(), vh = window.innerHeight;
      var p = reduz.matches ? 1 : Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (r.height * 0.7)));
      linha.style.setProperty('--off', (1 - p).toFixed(3));
      paradas.forEach(function (li) { li.classList.toggle('on', p >= Number(li.getAttribute('data-cf-p')) - 0.001); });
    };
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(pinta); } }, { passive: true });
    window.addEventListener('resize', pinta);
    pinta();
  }

  // ---------- cartas que viram ----------
  $$('.cartaflip').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  });

  // ---------- como funciona: o timão gira ao fundo só com a faixa na tela ----------
  $$('[data-video-sobre]').forEach(function (v) {
    v.addEventListener('playing', function () { v.classList.add('tocando'); });
    naTela(v.parentNode, function (on) {
      if (on && podeVideo()) { poeFontes(v); toca(v); } else if (!v.paused) v.pause();
    }, 0.3);
  });
  var rolou = false, aoRolar = [];
  var marcaRolou = function () {
    if (rolou) return;
    rolou = true;
    aoRolar.forEach(function (f) { f(); });
  };
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, marcaRolou, { passive: true, once: true }); });
  $$('[data-video-fundo]').forEach(function (v) {
    var visivel = false;
    var decide = function () {
      if (visivel && rolou && v.getAttribute('data-poster')) { v.poster = v.getAttribute('data-poster'); v.removeAttribute('data-poster'); }
      if (visivel && rolou && podeVideo()) { poeFontes(v); toca(v); } else if (!v.paused) v.pause();
    };
    aoRolar.push(decide);
    naTela(v.parentNode, function (on) { visivel = on; decide(); }, 0.15);
  });

  var mobMq = window.matchMedia('(max-width: 768px)');
  function carregaData(raiz) {
    $$('[data-srcset], [data-src]', raiz).forEach(function (el) {
      if (el.hasAttribute('data-srcset')) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); }
      if (el.hasAttribute('data-src')) { el.setAttribute('src', el.getAttribute('data-src')); el.removeAttribute('data-src'); }
    });
  }
  function palcoMovel(sec, box, itens, ativa, carrega) {
    var pend = false, atual = 0;
    var rola = function () {
      pend = false;
      if (!mobMq.matches) { sec.classList.remove('grudado'); return; }
      var r = box.getBoundingClientRect(), preso = r.top <= topoH() + 1;
      sec.classList.toggle('grudado', preso);
      // linha de leitura: logo abaixo da imagem presa (o item aceso é o primeiro inteiro à vista)
      var linha = Math.max(r.bottom, topoH()) + (window.innerHeight - Math.max(r.bottom, topoH())) * 0.18, idx = 0;
      itens.forEach(function (li, i) { if (li.getBoundingClientRect().top < linha) idx = i; });
      if (idx !== atual) { atual = idx; ativa(idx); }
    };
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(rola); } }, { passive: true });
    window.addEventListener('resize', rola);
    if (temIO) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting && mobMq.matches) { carrega(); io.disconnect(); } }, { rootMargin: '900px 0px' });
      io.observe(sec);
    } else if (mobMq.matches) carrega();
    rola();
  }
  // internas: o bloco de benefícios com uma imagem por item
  $$('[data-pm]').forEach(function (sec) {
    var box = $('[data-pm-box]', sec), qs = $$('[data-pm-q]', sec), itens = $$('[data-pm-i]', sec);
    if (!box || !qs.length) return;
    palcoMovel(sec, box, itens, function (i) {
      qs.forEach(function (q) { q.classList.toggle('on', Number(q.getAttribute('data-pm-q')) === i); });
      itens.forEach(function (li) { li.classList.toggle('ativo', Number(li.getAttribute('data-pm-i')) === i); });
    }, function () { carregaData($('.pm4__qs', sec)); });
  });

  var bn = $('[data-bn4]');
  if (bn) {
    var bnTrilha = $('[data-bn4-trilha]', bn), bnItens = $$('[data-bn4-i]', bn), bnQuadros = $$('[data-bn4-q]', bn);
    var bnN = $('[data-bn4-n]', bn), bnBarra = $('[data-bn4-barra]', bn), bnAtual = 0, bnPend = false;
    var bnMq = window.matchMedia('(min-width: 1024px) and (min-height: 680px)');
    var bnAtiva = function (i) {
      if (i === bnAtual) return;
      bnAtual = i;
      bnItens.forEach(function (li) { li.classList.toggle('ativo', Number(li.getAttribute('data-bn4-i')) === i); });
      bnQuadros.forEach(function (q) { q.classList.toggle('on', Number(q.getAttribute('data-bn4-q')) === i); });
      bnN.textContent = '0' + (i + 1);
    };
    var bnMede = function () {
      var r = bnTrilha.getBoundingClientRect(), pin = window.innerHeight - topoH();
      return { r: r, tot: Math.max(1, r.height - pin) };
    };
    var bnRola = function () {
      bnPend = false;
      if (!bnMq.matches) return;
      var m = bnMede(), p = Math.min(1, Math.max(0, (topoH() - m.r.top) / m.tot));
      bnBarra.style.setProperty('--bp', Math.max(1 / 6, p).toFixed(3));
      bnAtiva(Math.min(5, Math.floor(p * 6)));
    };
    window.addEventListener('scroll', function () { if (!bnPend) { bnPend = true; requestAnimationFrame(bnRola); } }, { passive: true });
    window.addEventListener('resize', bnRola);
    bnItens.forEach(function (li) {
      var i = Number(li.getAttribute('data-bn4-i'));
      li.addEventListener('pointerenter', function () { if (bnMq.matches && fino.matches) bnAtiva(i); });
      li.addEventListener('click', function () {
        if (!bnMq.matches) return;
        var m = bnMede(), y = m.r.top + window.pageYOffset - topoH() + (i + 0.5) / 6 * m.tot;
        window.scrollTo({ top: y, behavior: reduz.matches ? 'auto' : 'smooth' });
      });
    });
    // as imagens do palco só baixam no desktop, quando a seção chega perto
    var bnCarrega = function () {
      $$('.bn4__palco [data-srcset], .bn4__palco [data-src]', bn).forEach(function (el) {
        if (el.hasAttribute('data-srcset')) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); }
        if (el.hasAttribute('data-src')) { el.setAttribute('src', el.getAttribute('data-src')); el.removeAttribute('data-src'); }
      });
    };
    if (temIO) {
      var bnIo = new IntersectionObserver(function (en) { if (en[0].isIntersecting && bnMq.matches) { bnCarrega(); bnIo.disconnect(); } }, { rootMargin: '900px 0px' });
      bnIo.observe(bn);
    } else bnCarrega();
    bnRola();
    // no celular, a mesma troca de imagens, com a imagem presa no topo
    var bnPalco = $('.bn4__palco', bn);
    if (bnPalco) palcoMovel(bn, bnPalco, bnItens, function (i) {
      bnAtiva(i);
      bnBarra.style.setProperty('--bp', ((i + 1) / bnItens.length).toFixed(3));
    }, bnCarrega);
  }

  // ---------- imagens que entram por máscara e andam devagar com a rolagem ----------
  // observa o pai: o clip-path do próprio elemento esconde a interseção dele
  $$('[data-mascara]').forEach(function (el) { umaVez(el.parentNode, function () { el.classList.add('on'); }, 0.15); });
  var px = [], pxPend = false;
  function paralaxe() {
    pxPend = false;
    var vh = window.innerHeight;
    px.forEach(function (o) {
      if (!o.vis) return;
      var r = o.el.getBoundingClientRect();
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      o.el.style.setProperty('--py', (Math.max(-1, Math.min(1, p)) * -28).toFixed(1) + 'px');
    });
  }
  if (!reduz.matches) {
    $$('[data-paralaxe]').forEach(function (el) {
      var o = { el: el, vis: false };
      px.push(o);
      naTela(el, function (v) { o.vis = v; if (v) paralaxe(); });
    });
    if (px.length) window.addEventListener('scroll', function () { if (!pxPend) { pxPend = true; requestAnimationFrame(paralaxe); } }, { passive: true });
  }

  // ---------- títulos das seções entram palavra por palavra ----------
  if (!reduz.matches) {
    $$('main section:not(.h4) .h2').forEach(function (h) {
      var i = 0;
      Array.prototype.slice.call(h.childNodes).forEach(function (n) {
        if (n.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        n.textContent.split(/( +)/).forEach(function (pedaco) {
          if (!pedaco) return;
          if (/^ +$/.test(pedaco)) { frag.appendChild(document.createTextNode(' ')); return; }
          var o = document.createElement('span'), d = document.createElement('span');
          o.className = 'pal'; d.textContent = pedaco; d.style.setProperty('--i', Math.min(i++, 14));
          o.appendChild(d); frag.appendChild(o);
        });
        h.replaceChild(frag, n);
      });
      umaVez(h, function () { h.classList.add('kin-on'); }, 0.3);
    });
  }

  // ---------- cartões dos destinos inclinam com o mouse; CTAs principais "puxam" o cursor ----------
  if (fino.matches && !reduz.matches) {
    $$('[data-inclina]').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.classList.add('inclinando');
        c.style.transform = 'perspective(900px) rotateX(' + (-y * 6).toFixed(2) + 'deg) rotateY(' + (x * 7).toFixed(2) + 'deg) translateY(-4px)';
      });
      c.addEventListener('pointerleave', function () { c.classList.remove('inclinando'); c.style.transform = ''; });
    });
    $$('[data-ima]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        b.style.transform = 'translate(' + Math.max(-8, Math.min(8, x * 0.18)).toFixed(1) + 'px,' + Math.max(-6, Math.min(6, y * 0.3)).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  // ---------- prova: estrelas acendem e o número de avaliações conta perto do valor (nunca do zero) ----------
  $$('[data-estrelas]').forEach(function (el) { umaVez(el, function () { el.classList.add('on'); }, 0.5); });
  $$('[data-conta]').forEach(function (el) {
    var fim = parseInt(el.textContent, 10);
    if (!fim || reduz.matches) return;
    umaVez(el, function () {
      var ini = Math.round(fim * 0.85), t0 = performance.now(), dur = 1100;
      el.textContent = ini;
      (function passo(t) {
        var k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(ini + (fim - ini) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(passo);
      })(t0);
    }, 0.6);
  });

  // ---------- vídeo do YouTube só no clique (nada do YouTube carrega antes; domínio sem cookies) ----------
  $$('[data-yt]').forEach(function (box) {
    var bt = $('button', box);
    if (!bt) return;
    bt.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = box.getAttribute('data-yt-titulo') || 'Vídeo';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      box.innerHTML = '';
      box.appendChild(f);
      box.classList.add('on');
      emite('video_play', { video: box.getAttribute('data-yt') });
    });
  });

  // ---------- premiações: no desktop, palco fixo com a foto do prêmio que está no meio da tela;
  //            no celular, a foto de cada prêmio se revela ao entrar. Sem JS, a lista com fotos já funciona. ----------
  var prm = $('[data-premios]');
  if (prm && 'IntersectionObserver' in window) {
    var palco = $('[data-palco]', prm), pItens = $$('.premio5__item', prm), pAno = $('[data-palco-ano]', prm), pN = $('[data-palco-n]', prm);
    var pDesk = window.matchMedia('(min-width: 1024px)'), quadros = [], pAtivo = -1;
    var pAtiva = function (i) {
      if (i === pAtivo || !quadros.length) return;
      pAtivo = i;
      quadros.forEach(function (q, k) { q.classList.toggle('on', k === i); });
      pItens.forEach(function (li, k) { li.classList.toggle('on', k === i); });
      if (pAno) pAno.textContent = pItens[i].getAttribute('data-ano');
      if (pN) pN.textContent = (i < 9 ? '0' : '') + (i + 1);
    };
    var pMonta = function () {
      if (quadros.length || !pDesk.matches || !palco) return;
      pItens.forEach(function (li, k) {
        var f = $('.premio5__f', li);
        if (!f) return;
        var c = f.cloneNode(true);
        c.classList.add('premio5__quadro');
        $$('img', c).forEach(function (im) { im.alt = ''; if (k < 2) im.loading = 'eager'; });
        $$('a', c).forEach(function (a) { a.tabIndex = -1; });
        if (c.tagName === 'A') c.tabIndex = -1;
        palco.insertBefore(c, palco.lastElementChild);
        quadros[k] = c;
      });
      prm.classList.add('tem-palco');
      pAtiva(0);
    };
    var pIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) pAtiva(+e.target.getAttribute('data-i')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    pItens.forEach(function (li) { pIo.observe(li); });
    prm.classList.add('anima');
    var pVis = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); pVis.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    pItens.forEach(function (li) { pVis.observe(li); });
    pMonta();
    if (pDesk.addEventListener) pDesk.addEventListener('change', pMonta); else if (pDesk.addListener) pDesk.addListener(pMonta);
  }

  // ---------- vídeo próprio num <dialog>: o arquivo só baixa quando a pessoa pede ----------
  $$('[data-vid]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var d = document.getElementById(bt.getAttribute('data-vid'));
      if (!d || typeof d.showModal !== 'function') return;
      d.showModal();
      var v = $('video', d);
      if (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      emite('video_play', { video: bt.getAttribute('data-vid') });
    });
  });
  $$('dialog.vid4').forEach(function (d) {
    var v = $('video', d);
    d.addEventListener('close', function () { if (v) v.pause(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    var x = $('[data-vid-fecha]', d);
    if (x) x.addEventListener('click', function () { d.close(); });
  });

  // ---------- WhatsApp flutuante (desktop): aparece depois do hero, para não cobrir a cena ----------
  var flut = $('.zapflut');
  if (flut) {
    var mostraFlut = function () { flut.classList.toggle('on', window.pageYOffset > window.innerHeight * 0.6); };
    window.addEventListener('scroll', mostraFlut, { passive: true });
    mostraFlut();
  }

  // ---------- mora fora: o relógio de São Paulo e o da cidade de quem visita ----------
  var rel = $('[data-relogio]');
  if (rel && window.Intl && Intl.DateTimeFormat) {
    var BR = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Maceio|Araguaina|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Eirunepe|Noronha|Santarem)$/;
    var NOMES = { New_York: 'Nova York', Los_Angeles: 'Los Angeles', Chicago: 'Chicago', Denver: 'Denver', Phoenix: 'Phoenix', Toronto: 'Toronto', Vancouver: 'Vancouver', Montreal: 'Montreal', Lisbon: 'Lisboa', London: 'Londres', Dublin: 'Dublin', Madrid: 'Madri', Paris: 'Paris', Rome: 'Roma', Berlin: 'Berlim', Zurich: 'Zurique', Tokyo: 'Tóquio', Sydney: 'Sydney', Melbourne: 'Melbourne', Perth: 'Perth', Auckland: 'Auckland' };
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
    var exemplo = !tz || BR.test(tz) || tz.indexOf('/') < 0;
    var tzLa = exemplo ? 'America/New_York' : tz;
    var cidade = NOMES[tzLa.split('/').pop()] || tzLa.split('/').pop().replace(/_/g, ' ');
    $('[data-rel-la-rot]', rel).textContent = exemplo ? 'Em ' + cidade : 'Aí em ' + cidade;
    var hora = function (z) {
      try { return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: z }).format(new Date()); } catch (e) { return ''; }
    };
    var bate = function () {
      var sp = hora('America/Sao_Paulo'), la = hora(tzLa);
      if (!sp || !la) { rel.hidden = true; return; }
      [['[data-rel-sp]', sp], ['[data-rel-la]', la]].forEach(function (x) {
        var b = $(x[0], rel), p = x[1].split(':');
        b.innerHTML = '';
        b.appendChild(document.createTextNode(p[0]));
        var i = document.createElement('i'); i.textContent = ':'; b.appendChild(i);
        b.appendChild(document.createTextNode(p[1]));
      });
    };
    bate();
    if (hora('America/Sao_Paulo')) { rel.hidden = false; setInterval(bate, 15000); }
  }

  // ---------- menu "Destinos" do topo (abre no clique e no teclado; Esc fecha) ----------
  $$('[data-sub]').forEach(function (li) {
    var bt = $('[data-sub-bt]', li), lista = $('[data-sub-lista]', li);
    if (!bt || !lista) return;
    var abre = function (on) { bt.setAttribute('aria-expanded', String(on)); li.classList.toggle('aberto', on); };
    bt.addEventListener('click', function () { abre(bt.getAttribute('aria-expanded') !== 'true'); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape') { abre(false); bt.focus(); } });
    document.addEventListener('click', function (e) { if (!li.contains(e.target)) abre(false); });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) abre(false); });
  });

  // ---------- barra fixa do celular: some enquanto o formulário do hero está na tela ----------
  var mbar = $('[data-mbar]'), cookies = $('[data-cookies]'), formVisivel = !!hf;
  function barra() {
    if (!mbar) return;
    var on = !formVisivel && (!cookies || cookies.hidden);
    mbar.classList.toggle('is-on', on);
    mbar.setAttribute('aria-hidden', String(!on));
    $$('a', mbar).forEach(function (x) { x.tabIndex = on ? 0 : -1; });
  }
  if (hf) new IntersectionObserver(function (en) { formVisivel = en[0].isIntersecting; barra(); }, { threshold: 0.05 }).observe(hf);
  document.addEventListener('cap:consent', function () { setTimeout(barra, 0); });
  barra();
})();
