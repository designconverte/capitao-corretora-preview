/* Capitão Corretora · home V3: o destino no hero, o simulador progressivo, a lousa sob pedido e a seção da conta. */
(function () {
  'use strict';
  var C = window.CapConta;
  if (!C) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topoH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 64; };
  var emite = function (nome, detail) { document.dispatchEvent(new CustomEvent('cs:' + nome, { detail: detail })); };
  var digitos = function (s) { return String(s || '').replace(/\D/g, ''); };
  var inteiro = function (v) { return Math.round(v).toLocaleString('pt-BR'); };
  var nb = function (x) { return String(x).replace(/ /g, '\u00a0'); };
  var CAMBIO = { USD: { s: 'US$', v: 5.4 }, EUR: { s: '€', v: 5.9 }, GBP: { s: '£', v: 6.9 }, CAD: { s: 'C$', v: 3.9 } };
  var DEST = {
    casa: { nome: 'Casa própria', plano: 'imovel', fala: 'a casa própria', leg: 'Sair do aluguel, trocar de casa, morar no que é seu.', ponto: [140, 300], desenho: 'uma casa' },
    obra: { nome: 'Construir ou reformar', plano: 'imovel', fala: 'construir ou reformar', leg: 'Do terreno à obra pronta, ou a reforma que a casa pede.', ponto: [330, 300], desenho: 'uma obra' },
    investir: { nome: 'Investir em imóveis', plano: 'investir', fala: 'investir em imóveis', leg: 'Um imóvel, depois outro: patrimônio com plano.', ponto: [500, 300], desenho: 'um prédio' },
    veiculo: { nome: 'Veículo', plano: 'veiculo', fala: 'um veículo', leg: 'Carro, moto, caminhão ou barco.', ponto: [680, 308], desenho: 'um carro' }
  };
  var st = { dest: 'casa', fora: false, moeda: 'USD', modo: 'credito', valores: {}, passo: 1, r: null, iniciou: false };
  var wa = ($('[data-sim3]') || document.body).getAttribute('data-wa') || '';
  function rolarPara(el, extra) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - topoH() - (extra || 12);
    window.scrollTo({ top: Math.max(0, y), behavior: reduz.matches ? 'auto' : 'smooth' });
  }
  function reinicia(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  var plano = function () { return C.PLANO[DEST[st.dest].plano]; };

  // ---------- 1 · o destino no horizonte ----------
  var horiz = $('[data-horiz]');
  var spin = $('.helm--h3 .helm__spin');
  var leme = $('[data-h-leme]');
  var rumo = $('[data-rumo]');
  var leg = $('[data-h-leg]');
  var rot = 0;
  function pontoNaTela(x, y) {
    var m = horiz.getScreenCTM(), p = horiz.createSVGPoint();
    p.x = x; p.y = y;
    return p.matrixTransform(m);
  }
  function apontar() {
    if (!horiz || !leme) return;
    var d = DEST[st.dest], alvo = pontoNaTela(d.ponto[0], d.ponto[1] - 60), b = leme.getBoundingClientRect();
    var ang = Math.atan2(alvo.y - (b.top + b.height / 2), alvo.x - (b.left + b.width / 2)) * 180 / Math.PI - 180;
    while (ang - rot > 180) ang -= 360;
    while (ang - rot < -180) ang += 360;
    rot = ang;
    spin.style.setProperty('--r', ang.toFixed(1) + 'deg');
  }
  function desenhar(anima) {
    if (!horiz) return;
    var d = DEST[st.dest], x = d.ponto[0], y = d.ponto[1];
    $$('.horiz__d', horiz).forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-d') === st.dest); g.classList.remove('tracar'); });
    rumo.setAttribute('d', 'M400 430 C ' + (400 + (x - 400) * 0.1) + ' 380, ' + (x + (400 - x) * 0.35) + ' ' + (y + 70) + ', ' + x + ' ' + (y + 4));
    $('[data-horiz-t]').textContent = 'Desenho em traço de marcador: ' + d.desenho + ' no horizonte.';
    leg.textContent = d.leg + (st.fora ? ' A conta vem em reais e também na sua moeda.' : '');
    horiz.classList.toggle('is-fora', st.fora);
    if (anima && !reduz.matches) {
      reinicia($('.horiz__d[data-d="' + st.dest + '"]', horiz), 'tracar');
      reinicia(rumo, 'tracar');
    }
    apontar();
    $$('[data-zap-hero]').forEach(function (a) {
      a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent('Olá, Capitão! Vim pelo site e quero conversar sobre um consórcio para ' + d.fala + '.');
    });
  }
  function escolheDestino(v, origem) {
    if (!DEST[v]) return;
    st.dest = v;
    $$('input[name="destino"], input[name="destino_sim"]').forEach(function (i) { i.checked = i.value === v; });
    desenhar(true);
    var sr = $('[data-h-sr]'); if (sr) sr.textContent = 'Destino escolhido: ' + DEST[v].nome + '.';
    $$('[data-destino-txt]').forEach(function (el) { el.textContent = DEST[v].nome; });
    if (origem !== 'carga') { if (!st.iniciou) { st.iniciou = true; emite('form_start', { form_id: 'simulador-v3' }); } }
    erro('destino_sim', false);
  }
  function ligaFora(on) {
    st.fora = !!on;
    $$('[data-fora-chave]').forEach(function (i) { i.checked = st.fora; });
    desenhar(false);
    if (st.fora && !reduz.matches) reinicia($('[data-rota-fora]'), 'tracar');
    var sr = $('[data-h-sr]'); if (sr) sr.textContent = 'Moro fora do Brasil: ' + (st.fora ? 'ligado.' : 'desligado.');
  }
  $$('input[name="destino"], input[name="destino_sim"]').forEach(function (i) { i.addEventListener('change', function () { escolheDestino(i.value); }); });
  $$('[data-fora-chave]').forEach(function (i) { i.addEventListener('change', function () { ligaFora(i.checked); }); });
  window.addEventListener('resize', apontar);
  if (horiz) {
    $$('input[name="destino_sim"]').forEach(function (i) { i.checked = false; });
    desenhar(false);
    if (!reduz.matches) setTimeout(function () { desenhar(true); }, 350);
  }

  // ---------- 2 · o simulador progressivo ----------
  var form = $('[data-sim3]');
  var campo = form && $('#s3-valor', form), regua = form && $('[data-regua]', form), msg = form && $('[data-valor-msg]', form);
  function erro(nome, on, texto) {
    if (!form) return false;
    var el = $('[data-cs-error-for="' + nome + '"]', form);
    var f = form.elements[nome];
    if (el) el.hidden = !on;
    if (texto && el) { var t = $('[data-fone-erro]', el); if (t) t.textContent = texto; }
    if (f && f.setAttribute) f.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (on) emite('form_error', { form_id: 'simulador-v3', step: st.passo, field: nome, error: 'invalid' });
    return on;
  }
  function preparaValor() {
    var p = plano();
    var c = st.valores[st.dest] || p.ini;
    if (st.modo === 'credito') {
      regua.min = p.min; regua.max = p.max; regua.step = p.passo;
      campo.value = inteiro(c); regua.value = c;
    } else {
      regua.min = Math.ceil(C.parcelaInicial(p.min, p) / 50) * 50; regua.max = Math.floor(C.parcelaInicial(p.max, p) / 50) * 50; regua.step = 50;
      var parc = Math.round(C.parcelaInicial(c, p));
      campo.value = inteiro(parc); regua.value = parc;
    }
    $('[data-valor-lab]', form).textContent = st.modo === 'parcela' ? 'Quanto cabe por mês?' : st.dest === 'veiculo' ? 'Quanto custa o veículo que você quer?' : 'Quanto você quer na carta?';
    $('[data-moeda3]', form).hidden = !st.fora;
    valida();
  }
  function valida() {
    var p = plano(), v = Number(digitos(campo.value));
    var carta = st.modo === 'credito' ? v : C.cartaPorParcela(v, p);
    var prob = !v ? 'vazio' : carta < p.min - 0.5 ? 'min' : carta > p.max + 0.5 ? 'max' : null;
    msg.classList.toggle('is-erro', prob === 'vazio' || prob === 'min');
    msg.textContent = prob === 'vazio' ? 'Digite um valor ou use a régua.'
      : prob === 'min' ? 'A carta de ' + p.de + ' começa em ' + C.brl(p.min) + ' nesta simulação.'
        : prob === 'max' ? 'Acima de ' + C.brl(p.max) + ', a conta é feita com você. Siga para receber a simulação.' : '';
    st.prob = prob;
    if (prob !== 'vazio') st.valores[st.dest] = Math.round(Math.max(carta, p.min));
    return prob;
  }
  function conta() {
    var p = plano(), carta = st.valores[st.dest] || p.ini;
    var r = C.conta(carta, p);
    if (st.modo === 'parcela' && !st.prob) r.parcela = Number(digitos(campo.value));
    return r;
  }
  // a conta escrita (compacta no resultado e completa na seção 7)
  function escreveLousa(alvo, r, p, dest) {
    var set = function (k, t) { $$('[data-k="' + k + '"]', alvo).forEach(function (el) { el.textContent = t; }); };
    var C0 = r.carta;
    set('carta', C.brl(C0));
    set('prazo', String(p.prazo));
    set('fundo', C.brl(C0 / p.prazo));
    set('adm', C.brl(C0 * p.adm / p.prazo));
    set('fr', C.brl(C0 * 0.02 / p.prazo));
    set('parc', C.brl(C.parcelaInicial(C0, p)));
    set('taxa', Math.round(p.adm * 100) + '%');
    set('ultima', C.brl(r.ultima));
    set('total', C.grande(r.total));
    set('cartafim', C.grande(r.cartaFim));
    set('l30', C.grande(C0 * 0.3));
    set('l20', C.grande(C0 * 0.2));
    set('sobra', C.grande(C0 * 0.8));
    if (r.fin) { set('finp', C.brl(r.fin.parcela)); set('fint', C.grande(r.fin.total)); set('dif', C.grande(r.fin.total - r.total)); }
    $$('[data-k-fin]', alvo).forEach(function (el) { el.hidden = !r.fin; });
    $$('[data-k-semfin]', alvo).forEach(function (el) { el.hidden = !!r.fin; });
    $$('[data-k-fgts]', alvo).forEach(function (el) { el.hidden = dest !== 'casa'; });
  }
  function resultado() {
    var p = plano(), r = conta();
    st.r = r;
    var set = function (k, t) { $$('[data-r="' + k + '"]', form).forEach(function (el) { el.textContent = t; }); };
    set('carta', C.brl(r.carta));
    set('parc', C.brl(r.parcela));
    set('prazo', p.prazo + ' meses');
    set('taxa', Math.round(p.adm * 100) + '%');
    var cam = CAMBIO[st.moeda], m = $('[data-r-moeda]', form);
    var mostrar = st.fora && cam && !st.moedaOff;
    m.hidden = !mostrar;
    if (mostrar) m.textContent = '≈ ' + cam.s + ' ' + inteiro(r.parcela / cam.v) + ' por mês · câmbio de exemplo, aproximado';
    var pm = $('[data-r-msg]', form);
    pm.hidden = st.modo !== 'parcela';
    if (st.modo === 'parcela') pm.textContent = 'Com ' + C.brl(r.parcela) + ' por mês, a carta fica em torno de ' + C.grande(r.carta) + '.';
    $('[data-r-investir]', form).hidden = st.dest !== 'investir';
    escreveLousa($('[data-compo]', form), r, p, st.dest);
    $$('[data-zap-sim]', form).forEach(function (a) { a.href = textoZap(); });
    moedaFora();
  }
  function textoZap() {
    var p = plano(), r = st.r || C.conta(p.ini, p);
    var l = ['Olá, Capitão! Fiz uma simulação no site.', 'Para: ' + DEST[st.dest].nome, 'Carta: ' + C.brl(r.carta), 'Parcela inicial de exemplo: ' + C.brl(r.parcela) + ' em ' + p.prazo + ' meses'];
    var cam = CAMBIO[st.moeda];
    if (st.fora && cam && !st.moedaOff) l.push('Ganho em ' + cam.s + '; aproximado: ' + cam.s + ' ' + inteiro(r.parcela / cam.v) + ' por mês');
    var nome = form.elements.name.value.trim();
    if (nome) l.push('Meu nome: ' + nome);
    l.push('Quero entender se essa conta serve para mim.');
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(l.join('\n'));
  }
  function mostra(n, foco) {
    st.passo = n;
    $$('[data-cs-step]', form).forEach(function (s) { s.hidden = s.getAttribute('data-cs-step') !== String(n); });
    $('[data-cs-live]', form).textContent = n === 'done' ? 'Pronto' : 'Passo ' + n + ' de 4';
    $$('.s3__passos li').forEach(function (li) {
      var i = Number(li.getAttribute('data-pi'));
      li.classList.toggle('on', n === 'done' || i <= n);
      li.classList.toggle('atual', i === n);
    });
    if (n === 2) preparaValor();
    if (n === 3) resultado();
    if (n === 'done') {
      var nome = form.elements.name.value.trim().split(/\s+/)[0];
      $('[data-fim-tit]', form).textContent = 'Recebido, ' + nome + '.';
      $$('[data-zap-sim]', form).forEach(function (a) { a.href = textoZap(); });
    }
    if (foco !== false) {
      var alvo = n === 'done' ? $('[data-cs-step="done"]', form) : $('.p3__q', $('[data-cs-step="' + n + '"]', form));
      if (alvo) { if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
      var t = form.getBoundingClientRect().top;
      if (t < topoH() || t > window.innerHeight * 0.55) rolarPara(form);
    }
  }
  if (form) {
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ir]');
      if (!b) { if (e.target.closest('[data-refazer]')) mostra(1); return; }
      var ir = Number(b.getAttribute('data-ir'));
      if (ir === 2 && st.passo === 1) {
        if (!$('input[name="destino_sim"]:checked', form)) { erro('destino_sim', true); return; }
        emite('form_step', { form_id: 'simulador-v3', step: 1, step_name: 'destino' });
      }
      if (ir === 3 && st.passo === 2) {
        var pr = valida();
        if (pr === 'vazio' || pr === 'min') { campo.focus(); return; }
        emite('form_step', { form_id: 'simulador-v3', step: 2, step_name: 'valor' });
      }
      if (ir === 4 && st.passo === 3) {
        emite('form_step', { form_id: 'simulador-v3', step: 3, step_name: 'resultado' });
        if (st.fora) { var ddi = $('[data-ddi]', form); var m = { USD: '1', CAD: '1', GBP: '44' }[st.moeda]; if (m) ddi.value = m; ddiMudou(); }
      }
      mostra(ir);
    });
    $$('.alterna button', form).forEach(function (b) {
      b.addEventListener('click', function () {
        st.modo = b.getAttribute('data-modo');
        $$('.alterna button', form).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        preparaValor();
      });
    });
    campo.addEventListener('input', function () { var v = Number(digitos(campo.value)); campo.value = v ? inteiro(v) : ''; if (v) regua.value = v; valida(); });
    regua.addEventListener('input', function () { campo.value = inteiro(Number(regua.value)); valida(); });
    $$('input[name="moeda"]', form).forEach(function (i) { i.addEventListener('change', function () { trocaMoeda(i.value === 'BRL' ? null : i.value); }); });
    $('[data-compo]', form).addEventListener('toggle', function (e) { if (e.target.open) emite('form_step', { form_id: 'simulador-v3', step: 3, step_name: 'composicao' }); });

    var ddi = $('[data-ddi]', form), ddiOutro = $('#s3-ddi-outro', form), fone = $('#s3-fone', form);
    var ddiMudou = function () { ddiOutro.hidden = ddi.value !== 'outro'; fone.placeholder = ddi.value === '55' ? '(11) 91234-5678' : 'Número com código de área'; };
    ddi.addEventListener('change', ddiMudou);
    fone.addEventListener('input', function () {
      if (ddi.value !== '55') return;
      var d = digitos(fone.value).slice(0, 11);
      fone.value = d.length > 2 ? '(' + d.slice(0, 2) + ') ' + (d.length > 10 ? d.slice(2, 7) + '-' + d.slice(7) : d.length > 6 ? d.slice(2, 6) + '-' + d.slice(6) : d.slice(2)) : d;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (st.passo !== 4) return;
      var nome = form.elements.name.value.trim(), dg = digitos(fone.value), br = ddi.value === '55';
      var foneRuim = br ? (dg.length < 10 || dg.length > 11) : (dg.length < 6 || dg.length > 14) || (ddi.value === 'outro' && !/^\d{1,4}$/.test(digitos(ddiOutro.value)));
      var email = form.elements.email.value.trim();
      var ruins = [
        erro('name', nome.length < 2 || nome.length > 100),
        erro('phone', foneRuim, br ? 'Confira o número com DDD.' : 'Confira o número com o código de área.'),
        erro('email', !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)),
        erro('consent', !form.elements.consent.checked)
      ];
      if (ruins.some(Boolean)) { ($('[aria-invalid="true"]', form) || form.elements.consent).focus(); return; }
      emite('form_step', { form_id: 'simulador-v3', step: 4, step_name: 'contato' });
      emite('form_submit', { form_id: 'simulador-v3' });
      var bt = $('button[type="submit"]', form), rotulo = bt.textContent;
      bt.textContent = bt.getAttribute('data-cs-loading-label');
      bt.disabled = true;
      // prévia: envio simulado (sem POST) até o form por esquema e o mapper do CRM
      setTimeout(function () { bt.textContent = rotulo; bt.disabled = false; mostra('done'); }, 700);
    });
  }

  if (form) mostra(1, false);

  // ---------- "Simular" de qualquer lugar ----------
  $$('[data-simular-v3], [data-simular]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!form) return;
      e.preventDefault();
      var menu = $('[data-menu]');
      if (menu && !menu.hidden) { var f = $('[data-menu-fecha]', menu); if (f) f.click(); }
      var dv = a.getAttribute('data-simular-v3');
      if (a.hasAttribute('data-fora')) ligaFora(true);
      if (a.hasAttribute('data-simular-v3')) {
        escolheDestino(dv || st.dest);
        st.iniciou = true;
        mostra(2, false);
      }
      rolarPara(form);
      setTimeout(function () { var q = $('.p3__q', $('[data-cs-step="' + st.passo + '"]', form)); if (q) { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); } }, reduz.matches ? 0 : 600);
    });
  });

  // ---------- 7 · a lousa do Capitão ----------
  var l7 = $('[data-lousa7]');
  function lousa7(dest) {
    var p = C.PLANO[DEST[dest].plano];
    var r = C.conta(p.ini, p);
    escreveLousa($('[data-lousa-alvo]', l7), r, p, dest);
    $$('[data-l7]', l7).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l7') === dest)); });
  }
  if (l7) {
    $$('[data-l7]', l7).forEach(function (b) { b.addEventListener('click', function () { lousa7(b.getAttribute('data-l7')); }); });
    lousa7('casa');
  }

  // ---------- 5 · como funciona: a rota acompanha a rolagem ----------
  var cf = $('[data-cf]');
  if (cf) {
    var linha = $('[data-cf-linha]', cf), paradas = $$('[data-cf-p]', cf), pend = false;
    var pinta = function () {
      pend = false;
      var r = cf.getBoundingClientRect(), vh = window.innerHeight;
      var p = reduz.matches ? 1 : Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (r.height * 0.75)));
      linha.style.setProperty('--off', (1 - p).toFixed(3));
      paradas.forEach(function (li) { li.classList.toggle('on', p >= Number(li.getAttribute('data-cf-p')) - 0.001); });
    };
    window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(pinta); } }, { passive: true });
    window.addEventListener('resize', pinta);
    pinta();
  }

  // ---------- 9 · as cartas que viram ----------
  $$('.cartaflip').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  });

  // ---------- 8 · a moeda reescreve a parcela ----------
  function trocaMoeda(m) {
    if (m) st.moeda = m;
    $$('[data-moeda-bt]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-moeda-bt') === st.moeda)); });
    if (form) {
      var radio = $('input[name="moeda"][value="' + (m || 'BRL') + '"]', form); if (radio) radio.checked = true;
      if (!m) st.moedaOff = true; else st.moedaOff = false;
      if (st.passo === 3) resultado();
    }
    moedaFora();
  }
  function moedaFora() {
    var r = st.r || C.conta(C.PLANO.imovel.ini, C.PLANO.imovel), cam = CAMBIO[st.moeda];
    var a = $('[data-fora-reais]'), b = $('[data-fora-moeda]');
    if (a) a.textContent = C.brl(r.parcela);
    if (b) b.textContent = cam.s + ' ' + inteiro(r.parcela / cam.v);
  }
  $$('[data-moeda-bt]').forEach(function (b) { b.addEventListener('click', function () { trocaMoeda(b.getAttribute('data-moeda-bt')); }); });

  // ---------- barra fixa: aparece quando o hero e o simulador saem da tela ----------
  var mbar = $('[data-mbar]'), cookies = $('[data-cookies]'), vis = { hero: true, sim: false };
  function barra() {
    if (!mbar) return;
    // no celular a barra (Simular · WhatsApp) já entra na 1ª dobra; some só enquanto o simulador está na tela
    var on = !vis.sim && (!cookies || cookies.hidden);
    mbar.classList.toggle('is-on', on);
    mbar.setAttribute('aria-hidden', String(!on));
    $$('a', mbar).forEach(function (x) { x.tabIndex = on ? 0 : -1; });
  }
  var heroEl = $('#destino');
  if (heroEl) new IntersectionObserver(function (en) { vis.hero = en[0].isIntersecting; barra(); }, { threshold: 0.05 }).observe(heroEl);
  if (form) new IntersectionObserver(function (en) { vis.sim = en[0].isIntersecting; barra(); }, { threshold: 0.1 }).observe(form);
  document.addEventListener('cap:consent', function () { setTimeout(barra, 0); });
})();
