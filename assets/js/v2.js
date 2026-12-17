/* Capitão Corretora · home V2: a lousa ao vivo, a folha de contato, a travessia, as cartas e a moeda. */
(function () {
  'use strict';
  var C = window.CapConta;
  if (!C) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topoH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 64; };
  var mbarH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mbar-h')) || 0; };
  var emite = function (nome, detail) { document.dispatchEvent(new CustomEvent('cs:' + nome, { detail: detail })); };
  var digitos = function (s) { return String(s || '').replace(/\D/g, ''); };
  var inteiro = function (v) { return Math.round(v).toLocaleString('pt-BR'); };
  var CAMBIO = { USD: { s: 'US$', v: 5.4 }, EUR: { s: '€', v: 5.9 }, GBP: { s: '£', v: 6.9 }, CAD: { s: 'C$', v: 3.9 } };
  function rolarPara(el) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - topoH() + 2;
    window.scrollTo({ top: Math.max(0, y), behavior: reduz.matches ? 'auto' : 'smooth' });
  }
  function curto(v) { return v >= 1e6 ? 'R$ ' + (Math.round(v / 1e5) / 10).toLocaleString('pt-BR') + ' mi' : 'R$ ' + inteiro(v / 1000) + ' mil'; }

  // ---------- 1 · a lousa ----------
  var lousa = $('[data-lousa]');
  if (!lousa) return;
  var hero = $('#simular');
  var ima = $('.ima', lousa);
  var disco = $('[data-ima]', lousa);
  var spin = $('.helm--ima .helm__spin', lousa);
  var contas = $('[data-contas]', lousa);
  var campo = $('[data-valor]', lousa);
  var regua = $('[data-regua]', lousa);
  var msg = $('[data-valor-msg]', lousa);
  var wa = lousa.getAttribute('data-wa');
  var formId = lousa.getAttribute('data-cs-form');
  var st = { obj: 'imovel', rot: 0, valores: {}, moeda: 'USD', iniciou: false, r: null };
  var plano = function () { return C.PLANO[st.obj]; };
  function inicio() { if (!st.iniciou) { st.iniciou = true; emite('form_start', { form_id: formId }); } }

  $$('.linha', contas).forEach(function (l, i) { l.style.setProperty('--i', i); });

  // o timão-ímã: as manetes apontam para a palavra escolhida (a do meio, à esquerda, é a que aponta)
  function anguloDe(label) {
    var d = disco.getBoundingClientRect();
    var p = $('span', label).getBoundingClientRect();
    return Math.atan2(p.top + p.height / 2 - (d.top + d.height / 2), p.left - (d.left + d.width / 2)) * 180 / Math.PI;
  }
  function girar(alvo) {
    while (alvo - st.rot > 180) alvo -= 360;
    while (alvo - st.rot < -180) alvo += 360;
    st.rot = alvo;
    spin.style.setProperty('--r', alvo.toFixed(1) + 'deg');
  }
  function apontar() {
    var m = $('input[name="objetivo"]:checked', lousa);
    if (m) girar(anguloDe(m.closest('.ima__op')) - 180);
  }

  // a conta escrita na lousa
  function escrever(anima) {
    var p = plano();
    var v = Number(digitos(campo.value));
    var problema = !v ? 'vazio' : v < p.min - 0.5 ? 'min' : v > p.max + 0.5 ? 'max' : null;
    msg.classList.toggle('is-erro', problema === 'vazio' || problema === 'min');
    msg.textContent = problema === 'vazio' ? 'Digite um valor ou use a régua.'
      : problema === 'min' ? 'A carta de ' + p.de + ' começa em ' + C.brl(p.min) + ' nesta simulação.'
        : problema === 'max' ? 'Acima de ' + C.brl(p.max) + ', a conta é feita com você. Siga para receber a simulação.' : '';
    st.problema = problema;
    if (problema === 'vazio') return;
    var carta = Math.max(v, p.min);
    st.valores[st.obj] = Math.round(carta);
    var r = C.conta(carta, p);
    st.r = r;
    var set = function (k, t) { $$('[data-v="' + k + '"]').forEach(function (el) { el.textContent = t; }); };
    set('lab', st.obj === 'veiculo' ? 'valor do veículo' : 'carta');
    set('fator', (1 + p.adm + 0.02).toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
    set('taxas', 'taxa de adm. ' + Math.round(p.adm * 100) + '% + fundo 2%');
    set('taxa', Math.round(p.adm * 100) + '%');
    set('prazo', String(p.prazo));
    set('parc', C.brl(r.parcela));
    var nb = function (x) { return x.replace(/ /g, '\u00a0'); };
    set('sobe', '↗ sobe 4,5% ao ano: ' + nb('≈ ' + C.brl(r.ultima)) + ' no último');
    set('total', '≈ ' + C.grande(r.total));
    set('cartafim', C.grande(r.cartaFim));
    set('min', curto(p.min));
    set('max', curto(p.max));
    $$('[data-v-fin]').forEach(function (el) { el.hidden = !!p.semFin; });
    if (r.fin) set('fin', nb('≈ ' + C.brl(r.fin.parcela)) + '/mês');
    $('[data-v-moeda]', lousa).hidden = !p.fora;
    $('[data-v-invest]', lousa).hidden = !p.investir;
    set('moeda', inteiro(r.parcela / CAMBIO[st.moeda].v));
    $('[data-v-sr]', lousa).textContent = p.nome + ': parcela inicial de exemplo de ' + C.brl(r.parcela) + ' por mês em ' + p.prazo + ' meses.';
    contas.classList.remove('antes');
    if (anima && !reduz.matches) {
      contas.classList.remove('is-escreve');
      void contas.offsetWidth;
      contas.classList.add('is-escreve');
    }
    moedaFora();
    mini();
  }
  function prepararValor() {
    var p = plano();
    regua.min = p.min; regua.max = p.max; regua.step = p.passo;
    var v = st.valores[st.obj] || p.ini;
    campo.value = inteiro(v);
    regua.value = v;
  }
  function escolher(obj, anima) {
    var input = $('input[name="objetivo"][value="' + obj + '"]', lousa);
    if (!input) return;
    input.checked = true;
    st.obj = obj;
    apontar();
    prepararValor();
    escrever(anima !== false);
  }
  $$('input[name="objetivo"]', lousa).forEach(function (i) {
    i.addEventListener('change', function () { inicio(); escolher(i.value); });
  });

  // girar o ímã com o dedo ou o mouse; ao soltar, encaixa na palavra mais próxima
  var arrasto = null;
  disco.addEventListener('pointerdown', function (e) {
    var d = disco.getBoundingClientRect();
    arrasto = { cx: d.left + d.width / 2, cy: d.top + d.height / 2, a0: Math.atan2(e.clientY - d.top - d.height / 2, e.clientX - d.left - d.width / 2) * 180 / Math.PI, r0: st.rot };
    ima.classList.add('is-arrastando');
    disco.setPointerCapture(e.pointerId);
  });
  disco.addEventListener('pointermove', function (e) {
    if (!arrasto) return;
    var a = Math.atan2(e.clientY - arrasto.cy, e.clientX - arrasto.cx) * 180 / Math.PI;
    st.rot = arrasto.r0 + (a - arrasto.a0);
    spin.style.setProperty('--r', st.rot.toFixed(1) + 'deg');
  });
  function solta() {
    if (!arrasto) return;
    arrasto = null;
    ima.classList.remove('is-arrastando');
    var aponta = ((st.rot + 180) % 360 + 540) % 360 - 180;
    var melhor = null, dist = 999;
    $$('.ima__op', lousa).forEach(function (l) {
      var dd = Math.abs(((anguloDe(l) - aponta) % 360 + 540) % 360 - 180);
      if (dd < dist) { dist = dd; melhor = l; }
    });
    var v = $('input', melhor).value;
    inicio();
    if (v === st.obj) apontar(); else escolher(v);
  }
  disco.addEventListener('pointerup', solta);
  disco.addEventListener('pointercancel', solta);

  // arrastar o valor reescreve os números (apagar rápido, sem a animação de escrita)
  var apagando = null;
  function apaga() {
    contas.classList.add('is-apaga');
    clearTimeout(apagando);
    apagando = setTimeout(function () { contas.classList.remove('is-apaga'); }, 140);
  }
  regua.addEventListener('input', function () { campo.value = inteiro(Number(regua.value)); inicio(); apaga(); escrever(false); });
  campo.addEventListener('input', function () {
    var v = Number(digitos(campo.value));
    campo.value = v ? inteiro(v) : '';
    if (v) regua.value = v;
    inicio();
    escrever(false);
  });
  $('[data-moeda]', lousa).addEventListener('change', function (e) { trocaMoeda(e.target.value); });

  // ver premissas
  var bp = $('[data-premissas]', lousa), pop = $('#premissas-lousa');
  bp.addEventListener('click', function () { pop.hidden = !pop.hidden; bp.setAttribute('aria-expanded', String(!pop.hidden)); });

  window.addEventListener('resize', apontar);
  // escreve a conta quando a fonte de marcador já chegou (sem troca de letra no meio da escrita)
  contas.classList.add('antes');
  var pronto = function () { escolher(st.obj, true); };
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load('700 1em Kalam'), new Promise(function (r) { setTimeout(r, 1200); })]).then(pronto);
  } else pronto();

  // ---------- folha de contato (passo 3) ----------
  var folha = $('[data-folha]');
  var ff = $('[data-folha-form]');
  var ddi = $('[data-ddi]', ff), ddiOutro = $('#f-ddi-outro', ff), fone = $('#f-fone', ff);
  var quemAbriu = null;
  function resumoTxt() {
    var p = plano(), r = st.r || C.conta(p.ini, p);
    return p.nome + ' · carta ' + C.brl(r.carta) + ' · ' + C.brl(r.parcela) + ' por mês no 1º ano · ' + p.prazo + ' meses';
  }
  function textoZap() {
    var p = plano(), r = st.r || C.conta(p.ini, p);
    var l = ['Olá, Capitão! Fiz uma simulação no site.', 'Para: ' + p.nome, 'Carta: ' + C.brl(r.carta), 'Parcela inicial de exemplo: ' + C.brl(r.parcela) + ' em ' + p.prazo + ' meses'];
    var cam = CAMBIO[st.moeda];
    if (p.fora) l.push('Ganho em ' + cam.s + '; aproximado: ' + cam.s + ' ' + inteiro(r.parcela / cam.v) + ' por mês');
    var nome = ff.elements.name.value.trim();
    if (nome) l.push('Meu nome: ' + nome);
    l.push('Quero entender se essa conta serve para mim.');
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(l.join('\n'));
  }
  function abreFolha(origem) {
    if (st.problema === 'vazio' || st.problema === 'min') { campo.focus(); return; }
    quemAbriu = origem;
    emite('form_step', { form_id: formId, step: 1, step_name: 'objetivo' });
    emite('form_step', { form_id: formId, step: 2, step_name: 'valor' });
    $('[data-resumo]', ff).textContent = resumoTxt();
    $('[data-cs-step="3"]', ff).hidden = false;
    $('[data-cs-step="done"]', ff).hidden = true;
    $('[data-cs-live]', ff).textContent = 'Passo 3 de 3';
    if (plano().fora) { ddi.value = { USD: '1', CAD: '1', GBP: '44' }[st.moeda] || ddi.value; ddiMudou(); }
    if (typeof folha.showModal === 'function') folha.showModal(); else folha.setAttribute('open', '');
    document.body.classList.add('menu-aberto');
  }
  function fechaFolha() {
    if (folha.open && typeof folha.close === 'function') folha.close(); else folha.removeAttribute('open');
  }
  folha.addEventListener('close', function () { document.body.classList.remove('menu-aberto'); if (quemAbriu) quemAbriu.focus(); });
  folha.addEventListener('click', function (e) { if (e.target === folha) fechaFolha(); });
  $$('[data-folha-fecha]', folha).forEach(function (b) { b.addEventListener('click', fechaFolha); });
  $$('[data-abre-folha]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); abreFolha(a); });
  });

  function ddiMudou() {
    ddiOutro.hidden = ddi.value !== 'outro';
    fone.placeholder = ddi.value === '55' ? '(11) 91234-5678' : 'Número com código de área';
  }
  ddi.addEventListener('change', ddiMudou);
  fone.addEventListener('input', function () {
    if (ddi.value !== '55') return;
    var d = digitos(fone.value).slice(0, 11);
    fone.value = d.length > 2 ? '(' + d.slice(0, 2) + ') ' + (d.length > 10 ? d.slice(2, 7) + '-' + d.slice(7) : d.length > 6 ? d.slice(2, 6) + '-' + d.slice(6) : d.slice(2)) : d;
  });
  function erro(nome, on, texto) {
    var el = $('[data-cs-error-for="' + nome + '"]', ff);
    var f = ff.elements[nome];
    el.hidden = !on;
    if (texto) { var t = $('[data-fone-erro]', el); if (t) t.textContent = texto; }
    if (f && f.setAttribute) f.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (on) emite('form_error', { form_id: formId, step: 3, field: nome, error: 'invalid' });
    return on;
  }
  ff.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = ff.elements.name.value.trim();
    var dg = digitos(fone.value);
    var br = ddi.value === '55';
    var foneRuim = br ? (dg.length < 10 || dg.length > 11) : (dg.length < 6 || dg.length > 14) || (ddi.value === 'outro' && !/^\d{1,4}$/.test(digitos(ddiOutro.value)));
    var email = ff.elements.email.value.trim();
    var ruins = [
      erro('name', nome.length < 2 || nome.length > 100),
      erro('phone', foneRuim, br ? 'Confira o número com DDD.' : 'Confira o número com o código de área.'),
      erro('email', !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)),
      erro('consent', !ff.elements.consent.checked)
    ];
    if (ruins.some(Boolean)) { ($('[aria-invalid="true"]', ff) || ff.elements.consent).focus(); return; }
    emite('form_step', { form_id: formId, step: 3, step_name: 'contato' });
    emite('form_submit', { form_id: formId });
    var bt = $('button[type="submit"]', ff), rot = bt.textContent;
    bt.textContent = bt.getAttribute('data-cs-loading-label');
    bt.disabled = true;
    // prévia: envio simulado (sem POST) até o form por esquema e o mapper do CRM
    setTimeout(function () {
      bt.textContent = rot;
      bt.disabled = false;
      $('[data-cs-step="3"]', ff).hidden = true;
      var fim = $('[data-cs-step="done"]', ff);
      fim.hidden = false;
      $('[data-cs-live]', ff).textContent = 'Pronto';
      var primeiro = nome.split(/\s+/)[0];
      $('[data-fim-tit]', ff).textContent = 'Simulação recebida, ' + primeiro + '.';
      $$('[data-zap-sim]', ff).forEach(function (a) { a.href = textoZap(); });
      fim.focus();
    }, 700);
  });

  // ---------- "Simular" de qualquer lugar: volta à lousa e gira o ímã ----------
  $$('[data-simular]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var obj = a.getAttribute('data-simular');
      var menu = $('[data-menu]');
      if (menu && !menu.hidden) { var f = $('[data-menu-fecha]', menu); if (f) f.click(); }
      rolarPara(hero);
      setTimeout(function () {
        if (obj && obj !== st.obj) escolher(obj); else if (obj) escrever(true);
        var alvo = $('input[name="objetivo"]:checked', lousa);
        if (alvo) alvo.focus({ preventScroll: true });
      }, reduz.matches ? 0 : 500);
    });
  });

  // ---------- barra fixa do celular: aparece quando a lousa sai da tela ----------
  var mbar = $('[data-mbar]'), cookies = $('[data-cookies]'), heroVisivel = true;
  function barra() {
    if (!mbar) return;
    var on = !heroVisivel && (!cookies || cookies.hidden);
    mbar.classList.toggle('is-on', on);
    mbar.setAttribute('aria-hidden', String(!on));
    $$('a', mbar).forEach(function (x) { x.tabIndex = on ? 0 : -1; });
  }
  new IntersectionObserver(function (en) { heroVisivel = en[0].isIntersecting; barra(); }, { threshold: 0.02 }).observe(lousa);
  document.addEventListener('cap:consent', function () { setTimeout(barra, 0); });

  // ---------- 2 · a travessia ----------
  var trav = $('[data-trav]');
  if (trav) {
    var trilha = $('[data-trav-trilha]', trav), palco = $('[data-trav-palco]', trav);
    var svg = $('[data-trav-svg]', trav), rota = $('[data-trav-rota]', trav), barco = $('[data-trav-barco]', trav);
    var leme = $('[data-trav-leme] .helm__spin', trav);
    var paradas = $$('[data-trav-paradas] li', trav);
    var boias = $$('[data-trav-boias] circle', trav);
    var pontos = [], preso = false, curso = 0, topoPalco = 0;
    var L = rota.getTotalLength();
    for (var k = 0; k <= 200; k++) {
      var pt = rota.getPointAtLength(L * k / 200), pt2 = rota.getPointAtLength(Math.min(L, L * k / 200 + 2)), pt0 = rota.getPointAtLength(Math.max(0, L * k / 200 - 2));
      pontos.push([pt.x, pt.y, Math.atan2(pt2.y - pt0.y, pt2.x - pt0.x) * 180 / Math.PI]);
    }
    var mesBoia = [];
    paradas.forEach(function (li) {
      if (li.hasAttribute('data-boia')) {
        var b = Number(li.getAttribute('data-boia'));
        var mes = Math.round(Number(li.getAttribute('data-em')) * 200);
        mesBoia[b] = Number(li.getAttribute('data-em'));
        boias[b].setAttribute('cx', pontos[mes][0].toFixed(1));
        boias[b].setAttribute('cy', pontos[mes][1].toFixed(1));
      }
    });
    var ultimo = -1;
    function pinta(p) {
      if (Math.abs(p - ultimo) < 0.0005) return;
      ultimo = p;
      var i = Math.round(p * 200), pt = pontos[i];
      barco.setAttribute('transform', 'translate(' + pt[0].toFixed(1) + ' ' + pt[1].toFixed(1) + ') rotate(' + pt[2].toFixed(1) + ')');
      rota.style.setProperty('--off', (1 - p).toFixed(4));
      leme.style.setProperty('--r', (p * 540).toFixed(1) + 'deg');
      var atual = 0;
      paradas.forEach(function (li, j) {
        var on = p >= Number(li.getAttribute('data-em')) - 0.001;
        li.classList.toggle('on', on);
        if (on) atual = j;
      });
      paradas.forEach(function (li, j) { li.classList.toggle('atual', j === atual); });
      boias.forEach(function (b, j) { b.classList.toggle('on', p >= mesBoia[j] - 0.001); });
    }
    function progresso() {
      if (!preso) return;
      var top = trilha.getBoundingClientRect().top - topoPalco;
      pinta(Math.min(1, Math.max(0, -top / curso)));
    }
    function medir() {
      trilha.style.height = '';
      palco.style.top = '';
      palco.style.height = '';
      preso = !reduz.matches;
      trav.classList.toggle('is-preso', preso);
      if (!preso) { pinta(1); return; }
      var livre = window.innerHeight - topoH() - mbarH();
      var sobra = Math.max(0, palco.scrollHeight - livre);
      topoPalco = topoH() - sobra;
      palco.style.top = topoPalco + 'px';
      palco.style.height = (livre + sobra) + 'px';
      curso = Math.round(window.innerHeight * 2.4);
      trilha.style.height = (livre + sobra + curso) + 'px';
      ultimo = -1;
      progresso();
    }
    var pedido = false;
    window.addEventListener('scroll', function () {
      if (!preso || pedido) return;
      pedido = true;
      requestAnimationFrame(function () { pedido = false; progresso(); });
    }, { passive: true });
    window.addEventListener('resize', medir);
    if (reduz.addEventListener) reduz.addEventListener('change', medir);
    medir();
  }

  // barras do total: entram uma vez
  var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } }); }, { threshold: 0.3 });
  $$('[data-barras]').forEach(function (b) { io.observe(b); });

  // ---------- 4 · as cartas que viram ----------
  $$('.cartaflip').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  });

  // ---------- 5 · a moeda reescreve a parcela ----------
  function trocaMoeda(m) {
    st.moeda = m;
    $('[data-moeda]', lousa).value = m;
    $$('[data-moeda-bt]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-moeda-bt') === m)); });
    if (st.r) $$('[data-v="moeda"]').forEach(function (el) { el.textContent = inteiro(st.r.parcela / CAMBIO[m].v); });
    moedaFora();
  }
  function moedaFora() {
    var r = st.r;
    if (!r) return;
    var cam = CAMBIO[st.moeda];
    var a = $('[data-fora-reais]'), b = $('[data-fora-moeda]');
    if (a) a.textContent = C.brl(r.parcela);
    if (b) b.textContent = cam.s + ' ' + inteiro(r.parcela / cam.v);
  }
  $$('[data-moeda-bt]').forEach(function (b) { b.addEventListener('click', function () { trocaMoeda(b.getAttribute('data-moeda-bt')); }); });

  // ---------- 7 · a conta continua aqui ----------
  function mini() {
    var r = st.r, p = plano();
    if (!r) return;
    var set = function (k, t) { var el = $('[data-mini="' + k + '"]'); if (el) el.textContent = t; };
    set('obj', p.nome);
    set('carta', inteiro(r.carta));
    set('prazo', p.prazo + ' meses');
    set('parc', C.brl(r.parcela));
  }
})();
