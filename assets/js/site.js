/* Capitão Corretora · site.js (sem dependências) */
(function () {
  'use strict';

  // ---------- a conta (exemplo ilustrativo; troca pela tabela oficial da administradora) ----------
  var FUNDO = 0.02;
  var REAJUSTE = 0.045;           // reajuste anual de exemplo da parcela e da carta
  var JUROS_ANO = 0.115;          // financiamento comparado, tabela Price
  var PLANO = {
    imovel: { nome: 'Imóvel', de: 'imóvel', prazo: 200, adm: 0.21, min: 70000, max: 1500000, ini: 300000, passo: 10000 },
    investir: { nome: 'Investir', de: 'investimento', prazo: 200, adm: 0.21, min: 100000, max: 2000000, ini: 500000, passo: 10000, investir: true },
    morafora: { nome: 'Mora fora', de: 'quem mora fora', prazo: 200, adm: 0.21, min: 70000, max: 1500000, ini: 300000, passo: 10000, fora: true },
    veiculo: { nome: 'Veículo', de: 'veículo', prazo: 80, adm: 0.16, min: 20000, max: 500000, ini: 80000, passo: 5000, semFin: true }
  };
  var LEGENDA = {
    imovel: 'Plano de exemplo: 200 meses. A carta pode sair em qualquer assembleia.',
    investir: 'Plano de exemplo: 200 meses. Cada carta tem a sua conta.',
    morafora: 'Plano de exemplo: 200 meses. Conta em reais, parcela também na sua moeda.',
    veiculo: 'Plano de exemplo: 80 meses. A carta pode sair em qualquer assembleia.'
  };
  var CAMBIO = { USD: { s: 'US$', v: 5.4 }, EUR: { s: '€', v: 5.9 }, GBP: { s: '£', v: 6.9 }, CAD: { s: 'C$', v: 3.9 } };

  function parcelaInicial(carta, p) { return carta * (1 + p.adm + FUNDO) / p.prazo; }
  function cartaPorParcela(parcela, p) { return parcela * p.prazo / (1 + p.adm + FUNDO); }
  function fatorFim(prazo) { return Math.pow(1 + REAJUSTE, Math.floor((prazo - 1) / 12)); }
  function totalComReajuste(parcela, prazo) {
    var a = Math.floor(prazo / 12), m = prazo % 12, f = Math.pow(1 + REAJUSTE, a);
    return parcela * (12 * (f - 1) / REAJUSTE + m * f);
  }
  function price(carta, n) {
    var i = Math.pow(1 + JUROS_ANO, 1 / 12) - 1;
    var parc = carta * i / (1 - Math.pow(1 + i, -n));
    return { parcela: parc, total: parc * n };
  }
  function conta(carta, p) {
    var parc = parcelaInicial(carta, p);
    var r = { carta: carta, parcela: parc, prazo: p.prazo, ultima: parc * fatorFim(p.prazo), total: totalComReajuste(parc, p.prazo), cartaFim: carta * fatorFim(p.prazo) };
    if (!p.semFin) r.fin = price(carta, p.prazo);
    return r;
  }
  function inteiro(v) { return Math.round(v).toLocaleString('pt-BR'); }
  function brl(v) { return 'R$ ' + inteiro(v); }
  function grande(v) {
    if (v >= 999500) {
      var mi = Math.round(v / 1000) / 1000;
      return 'R$ ' + mi.toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + (mi >= 2 ? ' milhões' : ' milhão');
    }
    if (v >= 10000) return 'R$ ' + inteiro(v / 1000) + ' mil';
    return brl(v);
  }
  // parcela reduzida até a contemplação (plano especial): fração da parcela integral. Em campanha, mude aqui.
  var REDUCAO = 0.5;
  var CALC = { REDUCAO: REDUCAO, PLANO: PLANO, conta: conta, parcelaInicial: parcelaInicial, cartaPorParcela: cartaPorParcela, price: price, totalComReajuste: totalComReajuste, brl: brl, grande: grande };
  if (typeof module !== 'undefined' && module.exports) { module.exports = CALC; return; }
  window.CapConta = CALC;

  // ---------- utilidades ----------
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topoH = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-h')) || 64; };
  var emite = function (nome, detail) { document.dispatchEvent(new CustomEvent('cs:' + nome, { detail: detail })); };
  var digitos = function (s) { return String(s || '').replace(/\D/g, ''); };
  function rolarPara(el, extra) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - topoH() - (extra || 12);
    window.scrollTo({ top: Math.max(0, y), behavior: reduz.matches ? 'auto' : 'smooth' });
  }

  // ---------- cabeçalho e menu ----------
  var topo = $('[data-topo]');
  function topoSolido() { if (topo) topo.classList.toggle('is-solido', window.pageYOffset > 12); }
  topoSolido();
  var menu = $('[data-menu]');
  var abreMenu = $('[data-menu-abre]');
  function fechaMenu(volta) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    document.body.classList.remove('menu-aberto');
    $('main').inert = false;
    abreMenu.setAttribute('aria-expanded', 'false');
    if (volta !== false) abreMenu.focus();
  }
  if (menu && abreMenu) {
    abreMenu.addEventListener('click', function () {
      menu.hidden = false;
      document.body.classList.add('menu-aberto');
      $('main').inert = true;
      abreMenu.setAttribute('aria-expanded', 'true');
      var primeiro = $('.menu__lista a', menu);
      if (primeiro) primeiro.focus();
    });
    $('[data-menu-fecha]', menu).addEventListener('click', function () { fechaMenu(); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) fechaMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechaMenu(); });
  }

  // ---------- entradas (uma vez) ----------
  $$('[data-escada] .escada__barras i').forEach(function (b, i) { b.style.setProperty('--i', i); });
  var io = new IntersectionObserver(function (ents) {
    ents.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('on');
      io.unobserve(e.target);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal], [data-marca], [data-escada], [data-mapa]').forEach(function (el) { io.observe(el); });

  // ---------- simulador ----------
  var form = $('[data-sim]');
  var sim = null;
  if (form) sim = simulador(form);

  function simulador(form) {
    var passos = {
      1: $('[data-cs-step="1"]', form), 2: $('[data-cs-step="2"]', form), 3: $('[data-cs-step="3"]', form), done: $('[data-cs-step="done"]', form)
    };
    var live = $('[data-cs-live]', form);
    var barras = $$('[data-cs-stepper-item]', form);
    var leme = $('[data-leme]', form);
    var dial = $('[data-leme-dial]', form);
    var spin = $('.helm--palco .helm__spin', form);
    var mini = $('[data-rumo-helm] .helm__spin', form);
    var rota = $('[data-rota]', form);
    var go = $('.passo--1 [data-cs-next]', form);
    var campo = $('#sim-valor', form);
    var regua = $('[data-regua]', form);
    var msg = $('[data-valor-msg]', form);
    var wa = form.getAttribute('data-wa');
    var estado = { passo: 1, obj: null, modo: 'credito', rot: 0, valores: {}, iniciou: false, moeda: 'USD' };
    var formId = form.getAttribute('data-cs-form');

    function plano() { return PLANO[estado.obj || 'imovel']; }
    function inicio() { if (!estado.iniciou) { estado.iniciou = true; emite('form_start', { form_id: formId }); } }

    // o timão: só as manetes giram, até a opção escolhida (a manete do meio, à esquerda, é a que aponta)
    function apontar(label) {
      if (!dial || !spin || !label) return;
      var d = dial.getBoundingClientRect();
      var p = $('.leme__pill', label).getBoundingClientRect();
      var cx = d.left + d.width / 2, cy = d.top + d.height / 2;
      var alvo = Math.atan2(p.top + p.height / 2 - cy, p.left - cx) * 180 / Math.PI - 180;
      while (alvo - estado.rot > 180) alvo -= 360;
      while (alvo - estado.rot < -180) alvo += 360;
      estado.rot = alvo;
      leme.classList.remove('is-idle');
      leme.classList.add('tem-rumo');
      leme.style.setProperty('--rumo', (alvo + 180).toFixed(1) + 'deg');
      spin.style.setProperty('--r', alvo.toFixed(1) + 'deg');
      if (mini) mini.style.setProperty('--r', alvo.toFixed(1) + 'deg');
    }

    // a rota do plano na carta: um risco por assembleia; a contemplação é a zona da rota inteira
    function tracar(obj) {
      var p = PLANO[obj];
      var xe = 40 + p.prazo * 2.6, L = xe - 40;
      var a = 40 + L * 0.25, b = 40 + L * 0.5, c = 40 + L * 0.75, e = 40 + L * 0.96;
      var d1 = 'M40 63 C ' + a + ' 50, ' + b + ' 78, ' + c + ' 60 S ' + e + ' 56, ' + xe + ' 62';
      var d2 = 'M40 75 C ' + a + ' 62, ' + b + ' 92, ' + c + ' 74 S ' + e + ' 70, ' + xe + ' 76';
      $('[data-rota-1]', rota).setAttribute('d', d1);
      $('[data-rota-2]', rota).setAttribute('d', d2);
      $('[data-rota-zona]', rota).setAttribute('width', L);
      $$('[data-rota-regua]', rota).forEach(function (l) { l.setAttribute('x2', xe + 0.8); });
      $('[data-rota-fim]', rota).setAttribute('cx', xe);
      $('[data-rota-fim-t]', rota).style.setProperty('--x', (xe / 600 * 100).toFixed(2) + '%');
      $('[data-rota-leg]', rota).textContent = LEGENDA[obj];
      $('[data-rota-sr]', rota).textContent = 'Objetivo escolhido: ' + p.nome + '. Plano de exemplo de ' + p.prazo + ' meses.';
      rota.classList.remove('is-vazia', 'is-investir', 'is-morafora', 'is-desenha');
      if (p.investir) rota.classList.add('is-investir');
      if (p.fora) rota.classList.add('is-morafora');
      void rota.offsetWidth;
      if (!reduz.matches) rota.classList.add('is-desenha');
    }

    function escolher(obj, silencioso) {
      var input = $('input[name="objetivo"][value="' + obj + '"]', form);
      if (!input) return;
      input.checked = true;
      estado.obj = obj;
      apontar(input.closest('.leme__opt'));
      tracar(obj);
      go.setAttribute('aria-disabled', 'false');
      erro('objetivo', false);
      if (!silencioso) inicio();
      document.dispatchEvent(new CustomEvent('cap:sim', { detail: { obj: obj, valor: valorCarta() } }));
    }
    $$('input[name="objetivo"]', form).forEach(function (i) {
      i.addEventListener('change', function () { escolher(i.value); });
    });
    window.addEventListener('resize', function () {
      var marcado = $('input[name="objetivo"]:checked', form);
      if (marcado) apontar(marcado.closest('.leme__opt'));
    });

    function erro(nome, on, texto) {
      var el = $('[data-cs-error-for="' + nome + '"]', form);
      var f = form.elements[nome];
      if (el) el.hidden = !on;
      if (texto && el) { var t = $('[data-fone-erro]', el); if (t) t.textContent = texto; }
      if (f && f.setAttribute) { f.setAttribute('aria-invalid', on ? 'true' : 'false'); if (on && el && el.id) f.setAttribute('aria-describedby', el.id); }
      if (on) emite('form_error', { form_id: formId, step: estado.passo, field: nome, error: 'invalid' });
      return on;
    }

    // ---- passo 2: o valor e a conta ----
    function valorCarta() {
      var p = plano();
      if (estado.obj && estado.valores[estado.obj]) return estado.valores[estado.obj];
      return p.ini;
    }
    function ajustarRegua() {
      var p = plano();
      if (estado.modo === 'credito') {
        regua.min = p.min; regua.max = p.max; regua.step = p.passo;
      } else {
        regua.min = Math.ceil(parcelaInicial(p.min, p) / 50) * 50;
        regua.max = Math.floor(parcelaInicial(p.max, p) / 50) * 50;
        regua.step = 50;
      }
    }
    function lerCampo() { return Number(digitos(campo.value)); }
    function escreverCampo(v) { campo.value = v ? inteiro(v) : ''; }

    function prepararPasso2() {
      var p = plano();
      $('[data-q2]', form).textContent = estado.obj === 'veiculo' ? 'Quanto custa o veículo que você quer?' : 'Quanto você quer na carta?';
      $('[data-rumo-txt]', form).textContent = p.nome + ' · ' + p.prazo + ' meses';
      $('[data-moeda]', form).hidden = !p.fora;
      ajustarRegua();
      var c = valorCarta();
      if (estado.modo === 'credito') escreverCampo(c);
      else escreverCampo(Math.round(parcelaInicial(c, p)));
      regua.value = lerCampo();
      recalcular();
    }

    function recalcular() {
      var p = plano();
      var v = lerCampo();
      var carta = estado.modo === 'credito' ? v : cartaPorParcela(v, p);
      var problema = null;
      msg.classList.remove('is-erro');
      msg.textContent = '';
      if (!v) problema = 'vazio';
      else if (carta < p.min - 0.5) problema = 'min';
      else if (carta > p.max + 0.5) problema = 'max';
      if (problema === 'vazio') { msg.textContent = 'Digite um valor ou use a régua.'; msg.classList.add('is-erro'); }
      else if (problema === 'min') { msg.textContent = 'A carta de ' + p.de + ' começa em ' + brl(p.min) + ' nesta simulação.'; msg.classList.add('is-erro'); }
      else if (problema === 'max') msg.textContent = 'Acima de ' + brl(p.max) + ', a conta é feita com você. Siga para receber a simulação.';
      else if (estado.modo === 'parcela') msg.textContent = 'Com ' + brl(v) + ' por mês no 1º ano, a carta fica em torno de ' + grande(carta) + '.';
      estado.problema = problema;
      if (problema === 'vazio') return;
      var cc = Math.max(carta, p.min);
      if (estado.obj) estado.valores[estado.obj] = Math.round(cc);
      var r = conta(cc, p);
      if (estado.modo === 'parcela' && !problema) r.parcela = v;
      var set = function (k, t) { $$('[data-r="' + k + '"]', form).forEach(function (el) { el.textContent = t; }); };
      set('parc', brl(r.parcela));
      set('prazo', p.prazo + ' meses');
      set('ultima', '≈ ' + brl(r.ultima));
      set('total', '≈ ' + grande(r.total));
      set('taxa', Math.round(p.adm * 100) + '%');
      set('cartafim', grande(r.cartaFim));
      $$('[data-r-fin]', form).forEach(function (el) { el.hidden = !!p.semFin; });
      if (r.fin) { set('fin', '≈ ' + grande(r.fin.total)); set('finp', 'parcela fixa de ' + brl(r.fin.parcela)); }
      $('[data-r-muda]', form).hidden = !!p.semFin;
      $('[data-r-investir]', form).hidden = !p.investir;
      var m = $('[data-r="moeda"]', form);
      var cam = CAMBIO[estado.moeda];
      m.hidden = !(p.fora && cam);
      if (p.fora && cam) m.textContent = '≈ ' + cam.s + ' ' + inteiro(r.parcela / cam.v) + ' por mês · câmbio de exemplo: ' + cam.s + ' 1 = R$ ' + cam.v.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ', aproximado';
      estado.ultima = r;
      document.dispatchEvent(new CustomEvent('cap:sim', { detail: { obj: estado.obj, valor: Math.round(cc) } }));
    }

    campo.addEventListener('input', function () {
      var v = lerCampo();
      escreverCampo(v);
      if (v) regua.value = v;
      inicio();
      recalcular();
    });
    regua.addEventListener('input', function () { escreverCampo(Number(regua.value)); inicio(); recalcular(); });
    $$('.alterna button', form).forEach(function (b) {
      b.addEventListener('click', function () {
        if (estado.modo === b.getAttribute('data-modo')) return;
        estado.modo = b.getAttribute('data-modo');
        $$('.alterna button', form).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $('[data-valor-lab]', form).textContent = estado.modo === 'credito' ? 'Valor da carta de crédito' : 'Quanto cabe por mês no 1º ano?';
        prepararPasso2();
      });
    });
    $$('input[name="moeda"]', form).forEach(function (i) {
      i.addEventListener('change', function () { estado.moeda = i.value; recalcular(); ddiPelaMoeda(); });
    });

    // ---- passo 3: contato com DDI ----
    var ddi = $('[data-ddi]', form);
    var ddiOutro = $('#sim-ddi-outro', form);
    var fone = $('#sim-fone', form);
    function ddiPelaMoeda() {
      var mapa = { USD: '1', CAD: '1', GBP: '44' };
      if (mapa[estado.moeda]) ddi.value = mapa[estado.moeda];
      ddiMudou();
    }
    function ddiMudou() {
      ddiOutro.hidden = ddi.value !== 'outro';
      fone.placeholder = ddi.value === '55' ? '(11) 91234-5678' : 'Número com código de área';
    }
    ddi.addEventListener('change', ddiMudou);
    fone.addEventListener('input', function () {
      if (ddi.value !== '55') return;
      var d = digitos(fone.value).slice(0, 11);
      var f = d.length > 2 ? '(' + d.slice(0, 2) + ') ' + (d.length > 10 ? d.slice(2, 7) + '-' + d.slice(7) : d.length > 6 ? d.slice(2, 6) + '-' + d.slice(6) : d.slice(2)) : d;
      fone.value = f;
    });

    function validar3() {
      var nome = form.elements.name.value.trim();
      var dg = digitos(fone.value);
      var br = ddi.value === '55';
      var foneRuim = br ? (dg.length < 10 || dg.length > 11) : (dg.length < 6 || dg.length > 14) || (ddi.value === 'outro' && !/^\d{1,4}$/.test(digitos(ddiOutro.value)));
      var email = form.elements.email.value.trim();
      var ruins = [
        erro('name', nome.length < 2 || nome.length > 100),
        erro('phone', foneRuim, br ? 'Confira o número com DDD.' : 'Confira o número com o código de área.'),
        erro('email', !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)),
        erro('consent', !form.elements.consent.checked)
      ];
      if (ruins.some(Boolean)) {
        var primeiro = $('[aria-invalid="true"]', passos[3]) || form.elements.consent;
        primeiro.focus();
        return false;
      }
      return true;
    }

    function textoZap() {
      var p = plano();
      var r = estado.ultima || conta(valorCarta(), p);
      var linhas = ['Olá, Capitão! Fiz uma simulação no site.', 'Para: ' + p.nome, 'Carta: ' + brl(r.carta), 'Parcela inicial de exemplo: ' + brl(r.parcela) + ' em ' + p.prazo + ' meses'];
      var cam = CAMBIO[estado.moeda];
      if (p.fora && cam) linhas.push('Ganho em ' + cam.s + '; aproximado: ' + cam.s + ' ' + inteiro(r.parcela / cam.v) + ' por mês');
      var nome = form.elements.name.value.trim();
      if (nome) linhas.push('Meu nome: ' + nome);
      linhas.push('Quero entender se essa conta serve para mim.');
      return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(linhas.join('\n'));
    }

    function resumo() {
      var p = plano();
      var r = estado.ultima || conta(valorCarta(), p);
      var itens = [['Para', p.nome], ['Carta', grande(r.carta)], ['Parcela inicial de exemplo', brl(r.parcela)], ['Prazo', p.prazo + ' meses'], ['Total no exemplo, com reajuste', '≈ ' + grande(r.total)]];
      if (r.fin) itens.push(['Financiando o mesmo valor', '≈ ' + grande(r.fin.total)]);
      var dl = $('[data-resumo]', form);
      dl.innerHTML = '';
      itens.forEach(function (it) {
        var d = document.createElement('div');
        var dt = document.createElement('dt'); dt.textContent = it[0];
        var dd = document.createElement('dd'); dd.textContent = it[1];
        d.appendChild(dt); d.appendChild(dd); dl.appendChild(d);
      });
      $('[data-resumo-fixa]', form).textContent = 'taxa de administração ' + Math.round(p.adm * 100) + '% no plano · fundo de reserva 2% · seguro não incluso · reajuste de exemplo 4,5% ao ano · administradora: ' + form.getAttribute('data-adm') + '.';
      var nome = form.elements.name.value.trim().split(/\s+/)[0];
      $('[data-fim-tit]', form).textContent = nome ? 'Simulação recebida, ' + nome + '.' : 'Simulação recebida.';
      $$('[data-zap-sim]', form).forEach(function (a) { a.href = textoZap(); });
    }

    // ---- navegação ----
    function mostrar(n, foco) {
      var antes = estado.passo;
      estado.passo = n;
      Object.keys(passos).forEach(function (k) { passos[k].hidden = String(k) !== String(n); });
      form.classList.toggle('is-mesa', n !== 1);
      barras.forEach(function (b, i) { b.classList.toggle('on', n === 'done' || i < n); });
      live.textContent = n === 'done' ? 'Pronto' : 'Passo ' + n + ' de 3';
      if (n === 2) prepararPasso2();
      if (n === 'done') resumo();
      if (n === 1) { var m = $('input[name="objetivo"]:checked', form); if (m) requestAnimationFrame(function () { apontar(m.closest('.leme__opt')); }); }
      if (foco !== false && antes !== n) {
        var alvo = n === 'done' ? passos.done : $('.sim__q', passos[n]) || passos[n];
        if (alvo && !alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
        if (alvo) alvo.focus({ preventScroll: true });
        var topoCard = form.getBoundingClientRect().top;
        if (topoCard < topoH() || topoCard > window.innerHeight * 0.6) rolarPara(form);
      }
    }

    form.addEventListener('click', function (e) {
      var next = e.target.closest('[data-cs-next]');
      var back = e.target.closest('[data-cs-back]');
      if (next) {
        e.preventDefault();
        if (estado.passo === 1) {
          if (!estado.obj) { erro('objetivo', true); return; }
          emite('form_step', { form_id: formId, step: 1, step_name: 'objetivo' });
          mostrar(2);
        } else if (estado.passo === 2) {
          recalcular();
          if (estado.problema === 'vazio' || estado.problema === 'min') { campo.focus(); emite('form_error', { form_id: formId, step: 2, field: 'valor', error: estado.problema }); return; }
          emite('form_step', { form_id: formId, step: 2, step_name: 'valor' });
          mostrar(3);
          if (plano().fora) ddiPelaMoeda();
        }
      } else if (back) {
        e.preventDefault();
        mostrar(estado.passo === 3 ? 2 : 1);
      } else if (e.target.closest('[data-refazer]')) {
        mostrar(1);
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (estado.passo !== 3) return;
      if (!validar3()) return;
      emite('form_step', { form_id: formId, step: 3, step_name: 'contato' });
      emite('form_submit', { form_id: formId });
      var bt = $('button[type="submit"]', form);
      var rot = bt.textContent;
      bt.textContent = bt.getAttribute('data-cs-loading-label');
      bt.disabled = true;
      // prévia: envio simulado (sem POST) até o form por esquema e o mapper do CRM
      setTimeout(function () { bt.textContent = rot; bt.disabled = false; mostrar('done'); }, 700);
    });

    return {
      escolher: escolher,
      mostrar: mostrar,
      passo: function () { return estado.passo; },
      obj: function () { return estado.obj; },
      definirValor: function (obj, v) { if (v) estado.valores[obj] = v; }
    };
  }

  // ---------- "Simular" de qualquer seção: volta ao hero e gira o timão ----------
  $$('[data-simular]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!sim) return;
      e.preventDefault();
      fechaMenu(false);
      var obj = a.getAttribute('data-simular');
      var passo2 = a.getAttribute('data-simular-passo') === '2';
      if (passo2 && sim.obj()) obj = sim.obj();
      if (sim.passo() !== 1 && (obj || passo2)) sim.mostrar(1, false);
      rolarPara(form);
      if (obj) {
        setTimeout(function () {
          sim.escolher(obj);
          if (passo2) setTimeout(function () { sim.mostrar(2); }, reduz.matches ? 0 : 900);
        }, reduz.matches ? 0 : 450);
      }
      var alvo = obj ? $('input[name="objetivo"][value="' + obj + '"]', form) : $('input[name="objetivo"]', form);
      if (alvo) setTimeout(function () { alvo.focus({ preventScroll: true }); }, reduz.matches ? 0 : 500);
    });
  });

  // ---------- a frase do fim herda o hero ----------
  var frase = $('[data-frase]');
  if (frase && sim) {
    var fv = $('[data-frase-valor]', frase), fo = $('[data-frase-obj]', frase), tocou = false;
    // os campos da frase têm a largura do que está escrito neles (a frase continua uma frase)
    var regua2 = document.createElement('span');
    regua2.setAttribute('aria-hidden', 'true');
    regua2.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0';
    frase.appendChild(regua2);
    function ajustaFrase() {
      var cs = getComputedStyle(fo);
      regua2.style.font = cs.font;
      regua2.style.letterSpacing = cs.letterSpacing;
      regua2.textContent = fo.options[fo.selectedIndex].text;
      fo.style.width = Math.ceil(regua2.offsetWidth + parseFloat(cs.paddingRight) + 6) + 'px';
      fv.style.width = Math.max(4, fv.value.length + 0.4) + 'ch';
    }
    frase.addEventListener('input', function () { tocou = true; });
    fv.addEventListener('input', function () { var v = Number(digitos(fv.value)); fv.value = v ? inteiro(v) : ''; ajustaFrase(); });
    fo.addEventListener('change', ajustaFrase);
    window.addEventListener('resize', ajustaFrase);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustaFrase);
    ajustaFrase();
    document.addEventListener('cap:sim', function (e) {
      if (tocou || !e.detail.obj) return;
      fo.value = e.detail.obj;
      if (e.detail.valor) fv.value = inteiro(e.detail.valor);
      ajustaFrase();
    });
    frase.addEventListener('submit', function (e) {
      e.preventDefault();
      var obj = fo.value, v = Number(digitos(fv.value));
      sim.definirValor(obj, v);
      if (sim.passo() !== 1) sim.mostrar(1, false);
      rolarPara(form);
      setTimeout(function () { sim.escolher(obj); }, reduz.matches ? 0 : 450);
      var alvo = $('input[name="objetivo"][value="' + obj + '"]', form);
      setTimeout(function () { if (alvo) alvo.focus({ preventScroll: true }); }, reduz.matches ? 0 : 500);
    });
  }

  // ---------- trilhos presos (a rolagem vertical corre os cartões) ----------
  $$('[data-trilho]').forEach(function (sec) {
    var max = Number(sec.getAttribute('data-trilho-max')) || Infinity;
    var trilha = $('[data-trilho-trilha]', sec), pin = $('[data-trilho-pin]', sec);
    var vp = $('[data-trilho-vp]', sec), fila = $('[data-trilho-fila]', sec);
    var cards = Array.prototype.slice.call(fila.children);
    var cont = $('[data-trilho-cont]', sec), barra = $('[data-trilho-barra]', sec);
    var ant = $('[data-trilho-ant]', sec), prox = $('[data-trilho-prox]', sec);
    var n = cards.length, preso = false, shift = 0, idx = 0, topoPin = 0;
    var pad = function (i) { return (i < 9 ? '0' : '') + (i + 1); };

    function pinta(p) {
      idx = Math.min(n - 1, Math.max(0, Math.round(p * (n - 1))));
      if (cont) cont.textContent = pad(idx) + ' / ' + pad(n - 1);
      if (barra) barra.style.setProperty('--p', ((p * (n - 1) + 1) / n).toFixed(3));
      if (ant) ant.disabled = p <= 0.001;
      if (prox) prox.disabled = p >= 0.999;
    }
    function progresso() {
      if (preso) {
        var top = trilha.getBoundingClientRect().top - topoPin;
        var p = shift ? Math.min(1, Math.max(0, -top / shift)) : 0;
        fila.style.setProperty('--tx', (-p * shift).toFixed(1) + 'px');
        pinta(p);
      } else {
        var m = vp.scrollWidth - vp.clientWidth;
        pinta(m > 0 ? vp.scrollLeft / m : 0);
      }
    }
    // o quadro preso cabe na tela: se não couber, o título sobe para fora antes de prender (ficam os cartões)
    function medir() {
      var quer = !reduz.matches && window.innerWidth <= max;
      trilha.style.height = '';
      pin.style.top = '';
      pin.style.height = '';
      sec.classList.toggle('is-preso', quer);
      preso = false;
      if (quer) {
        shift = Math.max(0, fila.scrollWidth - document.documentElement.clientWidth);
        if (shift > 0) {
          preso = true;
          var mbarH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mbar-h')) || 0;
          var livre = window.innerHeight - topoH() - mbarH;
          var head = $('.trilho__head', pin);
          var sobra = Math.max(0, pin.scrollHeight - livre);
          var off = head ? Math.min(head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom) + 8, sobra) : 0;
          topoPin = topoH() - off;
          pin.style.top = topoPin + 'px';
          pin.style.height = (livre + off) + 'px';
          trilha.style.height = (livre + off + shift) + 'px';
        } else sec.classList.remove('is-preso');
      }
      if (!preso) fila.style.removeProperty('--tx');
      progresso();
    }
    function ir(i) {
      i = Math.min(n - 1, Math.max(0, i));
      if (preso) {
        var y = trilha.getBoundingClientRect().top + window.pageYOffset - topoPin + (i / (n - 1)) * shift;
        window.scrollTo({ top: Math.round(y) + 1, behavior: reduz.matches ? 'auto' : 'smooth' });
      } else {
        vp.scrollTo({ left: cards[i].offsetLeft - parseFloat(getComputedStyle(fila).paddingLeft), behavior: reduz.matches ? 'auto' : 'smooth' });
      }
    }
    if (ant) ant.addEventListener('click', function () { ir(idx - 1); });
    if (prox) prox.addEventListener('click', function () { ir(idx + 1); });
    fila.addEventListener('focusin', function (e) {
      var i = cards.indexOf(e.target.closest('li'));
      if (i >= 0 && i !== idx && preso) ir(i);
    });
    vp.addEventListener('scroll', function () { if (!preso) progresso(); }, { passive: true });
    window.addEventListener('scroll', function () { if (preso) requestAnimationFrame(progresso); }, { passive: true });
    window.addEventListener('resize', medir);
    if (reduz.addEventListener) reduz.addEventListener('change', medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    medir();
  });

  // ---------- barra fixa do celular: aparece quando o simulador sai da tela ----------
  var mbar = $('[data-mbar]');
  var cookies = $('[data-cookies]');
  var simVisivel = true;
  function barra() {
    if (!mbar) return;
    var on = !simVisivel && (!cookies || cookies.hidden);
    mbar.classList.toggle('is-on', on);
    mbar.setAttribute('aria-hidden', String(!on));
    $$('a', mbar).forEach(function (a) { a.tabIndex = on ? 0 : -1; });
  }
  if (mbar && form) {
    new IntersectionObserver(function (e) { simVisivel = e[0].isIntersecting; barra(); }, { threshold: 0 }).observe(form);
  }

  // ---------- status vivo do atendimento (horário de Brasília) ----------
  var st = $('[data-status]');
  if (st && window.Intl) {
    try {
      var horas = {};
      st.getAttribute('data-hours').split(';').forEach(function (parte) {
        var m = parte.trim().match(/^(\d)(?:-(\d))?\s+(\d\d):(\d\d)-(\d\d):(\d\d)$/);
        if (!m) return;
        for (var d = Number(m[1]); d <= Number(m[2] || m[1]); d++) horas[d] = [Number(m[3]) * 60 + Number(m[4]), Number(m[5]) * 60 + Number(m[6])];
      });
      var partes = new Intl.DateTimeFormat('en-US', { timeZone: st.getAttribute('data-tz'), weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var get = function (t) { return (partes.filter(function (p) { return p.type === t; })[0] || {}).value; };
      var dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
      var agora = Number(get('hour')) * 60 + Number(get('minute'));
      var hh = function (min) { var h = Math.floor(min / 60), m = min % 60; return h + 'h' + (m ? String(m).padStart(2, '0') : ''); };
      var nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
      var txt;
      if (horas[dia] && agora >= horas[dia][0] && agora < horas[dia][1]) {
        st.classList.add('is-aberto');
        txt = 'Aberto agora · atende até ' + hh(horas[dia][1]) + ' (horário de Brasília)';
      } else {
        for (var k = 0; k < 8; k++) {
          var dd = (dia + k) % 7;
          if (!horas[dd] || (k === 0 && agora >= horas[dd][0])) continue;
          txt = 'Fechado agora · abre ' + (k === 0 ? 'hoje' : k === 1 ? 'amanhã' : nomes[dd]) + ' às ' + hh(horas[dd][0]) + ' (horário de Brasília)';
          break;
        }
      }
      if (txt) $('[data-status-txt]', st).textContent = txt;
    } catch (err) { /* mantém o horário escrito no HTML */ }
  }

  // ---------- cookies (Consent Mode v2: negado até a escolha) ----------
  if (cookies) {
    var cfg = $('[data-cookies-cfg]', cookies);
    var btCfg = $('[data-cookies-config]', cookies);
    var salvo = null;
    try { salvo = JSON.parse(localStorage.getItem('cap_consent') || 'null'); } catch (err) { salvo = null; }
    var grava = function (an, ad) {
      var g = { analytics_storage: an ? 'granted' : 'denied', ad_storage: ad ? 'granted' : 'denied', ad_user_data: ad ? 'granted' : 'denied', ad_personalization: ad ? 'granted' : 'denied' };
      try { localStorage.setItem('cap_consent', JSON.stringify({ v: 1, g: g, t: Date.now() })); } catch (err) { /* sem storage: vale só nesta visita */ }
      if (typeof window.gtag === 'function') window.gtag('consent', 'update', g);
      document.dispatchEvent(new CustomEvent('cap:consent', { detail: g }));
      cookies.hidden = true;
      cfg.hidden = true;
      btCfg.textContent = 'Configurar';
      barra();
    };
    $('[data-cookies-aceita]', cookies).addEventListener('click', function () { grava(true, true); });
    $('[data-cookies-rejeita]', cookies).addEventListener('click', function () { grava(false, false); });
    btCfg.addEventListener('click', function () {
      if (cfg.hidden) {
        var g = (salvo && salvo.g) || {};
        cfg.elements.analytics.checked = g.analytics_storage === 'granted';
        cfg.elements.ads.checked = g.ad_storage === 'granted';
        cfg.hidden = false;
        btCfg.textContent = 'Salvar escolhas';
        cfg.elements.analytics.focus();
      } else grava(cfg.elements.analytics.checked, cfg.elements.ads.checked);
    });
    $$('[data-cookies-abre]').forEach(function (b) {
      b.addEventListener('click', function () {
        try { salvo = JSON.parse(localStorage.getItem('cap_consent') || 'null'); } catch (err) { salvo = null; }
        cookies.hidden = false;
        barra();
        btCfg.click();
      });
    });
    if (!salvo || salvo.v !== 1) { cookies.hidden = false; barra(); }
  }

  // ---------- rolagem ----------
  var pendente = false;
  window.addEventListener('scroll', function () {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; topoSolido(); });
  }, { passive: true });
})();
