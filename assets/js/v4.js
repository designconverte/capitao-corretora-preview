/* Capitão Corretora · home: a captura em 3 passos no hero, a cena que troca com o destino, o simulador opcional,
   o modal "Como a parcela é calculada", o vídeo de quem conduz e a rota do "como funciona". */
(function () {
  'use strict';
  var C = window.CapConta;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topoH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 64; };
  var emite = function (nome, detail) { document.dispatchEvent(new CustomEvent('cs:' + nome, { detail: detail })); };
  var digitos = function (s) { return String(s || '').replace(/\D/g, ''); };
  var inteiro = function (v) { return Math.round(v).toLocaleString('pt-BR'); };
  function rolarPara(el, extra) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - topoH() - (extra || 16);
    window.scrollTo({ top: Math.max(0, y), behavior: reduz.matches ? 'auto' : 'smooth' });
  }
  var DEST = {
    casa: { nome: 'Casa própria', fala: 'a casa própria', plano: 'imovel', leg: 'Sair do aluguel, morar no que é seu', giro: 130 },
    obra: { nome: 'Construir ou reformar', fala: 'construir ou reformar', plano: 'imovel', leg: 'Do terreno à obra pronta', giro: 165 },
    investir: { nome: 'Investir em imóveis', fala: 'investir em imóveis', plano: 'investir', leg: 'Um imóvel, depois outro', giro: 200 },
    veiculo: { nome: 'Veículo', fala: 'um veículo', plano: 'veiculo', leg: 'Carro, moto, caminhão ou barco', giro: 235 }
  };
  var FAIXA_VALOR = {
    'Até R$ 200 mil': 150000, 'R$ 200 a 500 mil': 300000, 'R$ 500 mil a 1 milhão': 700000, 'Acima de R$ 1 milhão': 1200000,
    'Até R$ 80 mil': 60000, 'R$ 80 a 150 mil': 110000, 'R$ 150 a 300 mil': 220000, 'Acima de R$ 300 mil': 350000
  };
  function faixaDe(v, veic) {
    if (veic) return v <= 80000 ? 'Até R$ 80 mil' : v <= 150000 ? 'R$ 80 a 150 mil' : v <= 300000 ? 'R$ 150 a 300 mil' : 'Acima de R$ 300 mil';
    return v <= 200000 ? 'Até R$ 200 mil' : v <= 500000 ? 'R$ 200 a 500 mil' : v <= 1000000 ? 'R$ 500 mil a 1 milhão' : 'Acima de R$ 1 milhão';
  }
  var st = { dest: null, fora: false, faixa: null, passo: 1, iniciou: false, sim: { dest: 'casa', modo: 'credito', valores: {} } };

  // ---------- a cena do hero ----------
  var cena = $('[data-cena-box]');
  var leme = $('[data-cena-leme]');
  function mostraCena() {
    if (!cena) return;
    var alvo = st.fora ? 'exterior' : (st.dest || 'inicio');
    $$('.cena__camada', cena).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cena') === alvo); });
    var leg = $('[data-cena-leg]', cena);
    leg.textContent = st.fora ? 'Patrimônio no Brasil, de onde você mora' : st.dest ? DEST[st.dest].leg : 'Denis e Raquel, da Capitão';
    if (leme) leme.style.setProperty('--r', (st.dest ? DEST[st.dest].giro : 0) + (st.fora ? 35 : 0) + 'deg');
  }
  function carregaCena() {
    $$('[data-cena-box] [data-srcset], [data-cena-box] [data-src]').forEach(function (el) {
      if (el.hasAttribute('data-srcset')) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); }
      if (el.hasAttribute('data-src')) { el.setAttribute('src', el.getAttribute('data-src')); el.removeAttribute('data-src'); }
    });
  }
  window.addEventListener('load', function () {
    if (window.requestIdleCallback) window.requestIdleCallback(carregaCena, { timeout: 2500 }); else setTimeout(carregaCena, 1200);
  });

  // ---------- a captura em 3 passos ----------
  var hf = $('[data-hf]');
  var wa = hf ? hf.getAttribute('data-wa') : '';
  function erro(nome, on, texto) {
    var el = $('[data-erro="' + nome + '"]', hf);
    if (!el) return on;
    el.hidden = !on;
    if (texto) { var t = $('[data-fone-erro]', el); if (t) t.textContent = texto; }
    var campo = hf.elements[nome === 'fone' ? 'whatsapp' : nome];
    if (campo && campo.setAttribute) campo.setAttribute('aria-invalid', on ? 'true' : 'false');
    if (on) emite('form_error', { form_id: 'captura-v4', step: st.passo, field: nome, error: 'invalid' });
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
    $$('input[name="destino"]', hf).forEach(function (i) { i.checked = i.value === d; });
    erro('destino', false);
    mostraCena();
    if (!st.iniciou) { st.iniciou = true; emite('form_start', { form_id: 'captura-v4' }); }
    if (avanca) {
      emite('form_step', { form_id: 'captura-v4', step: 1, step_name: 'destino' });
      setTimeout(function () { passo(2); }, reduz.matches ? 0 : 280);
    }
  }
  function textoZap() {
    var nome = hf.elements.nome.value.trim();
    var l = ['Olá, Capitão! Quero ver opções de consórcio.', 'Destino: ' + (st.dest ? DEST[st.dest].nome : 'a definir')];
    if (st.faixa) l.push('Carta: ' + st.faixa);
    if (st.fora) l.push('Moro fora do Brasil.');
    if (nome) l.push('Meu nome: ' + nome);
    return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(l.join('\n'));
  }
  if (hf) {
    hf.noValidate = true;
    hf.classList.add('form-pronto');
    $$('input[name="destino"]', hf).forEach(function (i) {
      i.addEventListener('change', function () { escolhe(i.value, false); });
      i.addEventListener('click', function (e) { if (e.detail > 0) escolhe(i.value, true); });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); escolhe(i.value, true); } });
    });
    $('[data-fora]', hf).addEventListener('change', function (e) { st.fora = e.target.checked; mostraCena(); });
    $$('input[name="faixa"]', hf).forEach(function (i) {
      var vai = function () { st.faixa = i.value; erro('faixa', false); emite('form_step', { form_id: 'captura-v4', step: 2, step_name: 'faixa' }); setTimeout(function () { passo(3); }, reduz.matches ? 0 : 250); };
      i.addEventListener('change', function () { st.faixa = i.value; });
      i.addEventListener('click', function (e) { if (e.detail > 0) vai(); });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); vai(); } });
    });
    $$('[data-volta]', hf).forEach(function (b) { b.addEventListener('click', function () { passo(Math.max(1, st.passo - 1)); }); });
    var ddi = $('[data-ddi]', hf), ddiOutro = $('#hf-ddi-outro', hf), fone = $('#hf-fone', hf);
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
        erro('fone', foneRuim, br ? 'Confira o número com DDD.' : 'Confira o número com o código de área.'),
        erro('email', !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)),
        erro('consentimento', !hf.elements.consentimento.checked)
      ];
      if (ruins.some(Boolean)) { ($('[aria-invalid="true"]', hf) || hf.elements.consentimento).focus(); return; }
      emite('form_step', { form_id: 'captura-v4', step: 3, step_name: 'contato' });
      emite('form_submit', { form_id: 'captura-v4' });
      var bt = $('.hf__enviar', hf), html = bt.innerHTML;
      bt.textContent = bt.getAttribute('data-cs-loading-label');
      bt.disabled = true;
      // prévia: envio simulado (sem POST) até o form por esquema e o mapper do CRM
      setTimeout(function () {
        bt.innerHTML = html;
        bt.disabled = false;
        var primeiro = nome.split(/\s+/)[0];
        $('[data-fim-tit]', hf).textContent = 'Recebido, ' + primeiro + '.';
        var para = DEST[st.dest].fala + (st.fora ? ', morando fora' : '') + (st.faixa && st.faixa !== 'Ainda não sei' ? ', ' + st.faixa : '');
        $('[data-fim-txt]', hf).textContent = 'O Denis e a Raquel vão te chamar no WhatsApp com opções para ' + para + '.';
        $('[data-zap-fim]', hf).href = textoZap();
        passo('done');
      }, 700);
    });
    passo(1, false);
  }

  // ---------- "Quero este destino", "Escolher meu destino" e os "Simular" do topo ----------
  $$('[data-escolher]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hf) return;
      e.preventDefault();
      if (a.hasAttribute('data-fora')) { st.fora = true; $('[data-fora]', hf).checked = true; }
      if (st.passo === 'done') passo(1, false);
      escolhe(a.getAttribute('data-escolher'), false);
      passo(2, false);
      rolarPara(hf, 24);
      setTimeout(function () { var q = $('.hf__q', $('[data-cs-step="2"]', hf)); q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); }, reduz.matches ? 0 : 500);
    });
  });
  $$('[data-ao-topo], [data-simular]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!hf) return;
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
  function preparaSim() {
    var p = planoSim(), c = st.sim.valores[st.sim.dest] || p.ini;
    if (st.sim.modo === 'credito') { regua.min = p.min; regua.max = p.max; regua.step = p.passo; campo.value = inteiro(c); regua.value = c; }
    else {
      regua.min = Math.ceil(C.parcelaInicial(p.min, p) / 50) * 50; regua.max = Math.floor(C.parcelaInicial(p.max, p) / 50) * 50; regua.step = 50;
      var parc = Math.round(C.parcelaInicial(c, p)); campo.value = inteiro(parc); regua.value = parc;
    }
    $('[data-valor-lab]', sim).textContent = st.sim.modo === 'parcela' ? 'Quanto cabe por mês?' : st.sim.dest === 'veiculo' ? 'Quanto custa o veículo que você quer?' : 'Quanto você quer na carta?';
    $$('[data-sd]', sim).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sd') === st.sim.dest)); });
    calcula();
  }
  function calcula() {
    var p = planoSim(), v = Number(digitos(campo.value));
    var carta = st.sim.modo === 'credito' ? v : C.cartaPorParcela(v, p);
    var prob = !v ? 'vazio' : carta < p.min - 0.5 ? 'min' : carta > p.max + 0.5 ? 'max' : null;
    msg.classList.toggle('is-erro', prob === 'vazio' || prob === 'min');
    msg.textContent = prob === 'vazio' ? 'Digite um valor ou use a régua.'
      : prob === 'min' ? 'A carta de ' + p.de + ' começa em ' + C.brl(p.min) + ' nesta simulação.'
        : prob === 'max' ? 'Acima de ' + C.brl(p.max) + ', a conta é feita com você.' : '';
    if (prob === 'vazio') return;
    var c = Math.round(Math.max(carta, p.min));
    st.sim.valores[st.sim.dest] = c;
    var r = C.conta(c, p);
    if (st.sim.modo === 'parcela' && !prob) r.parcela = v;
    st.sim.r = r;
    var set = function (k, t) { $$('[data-r="' + k + '"]', sim).forEach(function (el) { el.textContent = t; }); };
    set('parc', C.brl(r.parcela)); set('carta', C.brl(r.carta)); set('prazo', p.prazo + ' meses'); set('taxa', Math.round(p.adm * 100) + '%');
    var pm = $('[data-r-msg]', sim);
    pm.hidden = st.sim.modo !== 'parcela';
    if (st.sim.modo === 'parcela') pm.textContent = 'Com ' + C.brl(r.parcela) + ' por mês, a carta fica em torno de ' + C.grande(r.carta) + '.';
    $('[data-r-investir]', sim).hidden = st.sim.dest !== 'investir';
  }
  if (sim && C) {
    $$('[data-sd]', sim).forEach(function (b) { b.addEventListener('click', function () { st.sim.dest = b.getAttribute('data-sd'); preparaSim(); }); });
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
    $$('[data-md4-fecha]', md).forEach(function (b) { b.addEventListener('click', function () { fechaModal(); }); });
  }
  $$('[data-abre-modal]').forEach(function (a) { a.addEventListener('click', function (e) { if (abreModal(a)) e.preventDefault(); }); });

  // ---------- o vídeo de quem conduz (mudo, em loop só na tela; pausa sempre à mão) ----------
  var vbox = $('[data-video]');
  if (vbox) {
    var v = $('[data-video-el]', vbox), bt = $('[data-video-bt]', vbox), rot = $('[data-video-rot]', vbox);
    var pausadoPeloUsuario = reduz.matches, naTela = false;
    var estado = function () {
      var tocar = naTela && !pausadoPeloUsuario;
      if (tocar && v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      if (!tocar && !v.paused) v.pause();
      bt.setAttribute('aria-pressed', String(pausadoPeloUsuario));
      rot.textContent = pausadoPeloUsuario ? 'Assistir ao vídeo' : 'Pausar o vídeo';
    };
    bt.addEventListener('click', function () { pausadoPeloUsuario = !pausadoPeloUsuario; estado(); });
    new IntersectionObserver(function (en) { naTela = en[0].isIntersecting; estado(); }, { threshold: 0.35 }).observe(vbox);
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

  // ---------- barra fixa do celular: some enquanto o formulário do hero está na tela ----------
  var mbar = $('[data-mbar]'), cookies = $('[data-cookies]'), formVisivel = true;
  function barra() {
    if (!mbar) return;
    var on = !formVisivel && (!cookies || cookies.hidden);
    mbar.classList.toggle('is-on', on);
    mbar.setAttribute('aria-hidden', String(!on));
    $$('a', mbar).forEach(function (x) { x.tabIndex = on ? 0 : -1; });
  }
  if (hf) new IntersectionObserver(function (en) { formVisivel = en[0].isIntersecting; barra(); }, { threshold: 0.05 }).observe(hf);
  document.addEventListener('cap:consent', function () { setTimeout(barra, 0); });
})();
