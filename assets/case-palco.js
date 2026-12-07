/* Apresentação animada dos cases (GSAP).
   Cada .palco[data-palco] mostra as telas reais do projeto, recortadas em peças que entram uma a uma.
   As imagens e as medidas vêm de midia/anim/ (capturas dos protótipos dos clientes); nada é redesenhado.
   Sem GSAP ou com "reduzir movimento", fica a imagem de capa (.palco__poster). */
(function () {
  var palcos = document.querySelectorAll('.palco[data-palco]');
  if (!palcos.length || !window.gsap) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var EN = document.documentElement.classList.contains('en');
  function L(pt, en) { return EN ? en : pt; }
  function $(r, s) { return r.querySelector(s); }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function centro(r) { return [r[0] + r[2] / 2, r[1] + r[3] / 2]; }

  /* ---------- ajudantes de linha do tempo: um só jeito de entrar, calmo ---------- */
  function legenda(tl, cap, rot, txt, pos) {
    var r = $(cap, '.cap__rot'), t = $(cap, '.cap__txt');
    tl.to(cap, { autoAlpha: 0, y: -10, duration: 0.35, ease: 'power2.in' }, pos)
      .call(function () { r.textContent = rot; t.innerHTML = txt; })
      .fromTo(cap, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' });
  }
  function sobe(tl, els, pos, o) {
    o = o || {};
    tl.fromTo(els, { autoAlpha: 0, x: o.x || 0, y: o.y == null ? 18 : o.y },
      { autoAlpha: 1, x: 0, y: 0, duration: o.d || 0.7, stagger: o.s == null ? 0.07 : o.s, ease: 'power3.out' }, pos);
  }
  function troca(tl, entra, sai, pos) {
    tl.fromTo(entra, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.inOut' }, pos).set(sai, { autoAlpha: 0 });
  }
  /* abertura: cards reais soltos, que depois se recolhem para a tela entrar */
  function abre(tl, soltos, pos) {
    tl.fromTo(soltos, { autoAlpha: 0, y: 34, scale: 0.95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, stagger: 0.16, ease: 'power3.out' }, pos)
      .to(soltos, { y: function (i) { return i % 2 ? 9 : -9; }, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: 1 }, '>-0.4');
  }
  function recolhe(tl, soltos, pos) {
    tl.to(soltos, { autoAlpha: 0, y: -18, scale: 0.94, duration: 0.5, stagger: 0.06, ease: 'power2.in' }, pos);
  }
  var CAP = '<div class="cap"><span class="cap__rot"></span><p class="cap__txt"></p></div>';
  var SETA = '<svg class="cursor" viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.6L9 19z" fill="#fff" stroke="#0b0c10" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  /* ---------- telas reais recortadas em peças ---------- */
  function Tela(D, nome) {
    var t = D.telas[nome], url = 'midia/anim/' + t.img, el = document.createElement('div');
    el.className = 'tl';
    el.style.cssText = 'width:' + D.w + 'px;height:' + D.h + 'px;background:' + (t.fundo || 'transparent');
    function peca(r, pai, img) {
      var h = Math.min(r[3], D.h - r[1]), i = document.createElement('i');
      i.className = 'pc';
      i.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + h + 'px;background:url(' + (img ? 'midia/anim/' + img : url) + ') ' + (-r[0]) + 'px ' + (-r[1]) + 'px / ' + D.w + 'px ' + D.h + 'px no-repeat';
      (pai || el).appendChild(i);
      return i;
    }
    return { el: el, t: t, url: url, peca: peca };
  }
  function caixa(pai, r, css) {
    var d = document.createElement('div');
    d.className = 'pc';
    d.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px;' + (css || '');
    pai.appendChild(d);
    return d;
  }
  /* um card real fora da tela: o recorte exato do card, no tamanho pedido */
  function recorte(T, o, pai, classe) {
    var w = caixa(pai, [o.x, o.y, o.r[2] * o.s, o.r[3] * o.s], 'z-index:2'), e = T.peca(o.r, w);
    if (classe) w.className += ' ' + classe;
    e.style.left = e.style.top = '0';
    e.style.transform = 'scale(' + o.s + ')'; e.style.transformOrigin = '0 0';
    e.style.borderRadius = o.raio + 'px'; e.style.boxShadow = '0 22px 54px rgba(0,0,0,.45)';
    return w;
  }
  /* janela com "câmera": aproxima e afasta para mostrar cada parte da tela */
  function Janela(cv, D, cel) {
    var j = document.createElement('div'), cam = document.createElement('div');
    j.className = 'jan'; cam.className = 'jan__cam';
    j.appendChild(cam); cv.appendChild(j);
    var W = cel ? 840 : 1050, H = cel ? 760 : 656;
    function alvo(f) { var s = Math.min(W / f[2], H / f[3]); return { scale: s, x: (W - f[2] * s) / 2 - f[0] * s, y: (H - f[3] * s) / 2 - f[1] * s }; }
    return {
      el: j, cam: cam,
      poe: function (f) { gsap.set(cam, alvo(f)); },
      foco: function (tl, f, dur, pos) { var a = alvo(f); a.duration = dur; a.ease = 'power2.inOut'; tl.to(cam, a, pos); },
      entra: function (tl, pos) { tl.fromTo(j, { autoAlpha: 0, y: 36, scale: 0.975 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' }, pos); }
    };
  }

  var CENAS = {};

  /* ============================== NaUTI Gestão ============================== */
  CENAS.gestao = function (cv, tl) {
    var D = window.PALCO_DADOS, cel = cv.classList.contains('cv--m');
    cv.classList.add('cv--t');
    cv.innerHTML = CAP + '<div class="zona"></div>';
    var cap = $(cv, '.cap'), zona = $(cv, '.zona');
    var J = Janela(cv, D, cel), A = Tela(D, 'redes'), B = Tela(D, 'demandas'), C = Tela(D, 'financeiro'), T = { redes: A, demandas: B, financeiro: C };
    [A, B, C].forEach(function (t) { J.cam.appendChild(t.el); });
    J.cam.insertAdjacentHTML('beforeend', SETA);
    var cur = $(J.cam, '.cursor'), soltos = D.soltos.map(function (o) { return recorte(T[o.t], o, zona); });
    var TUDO = cel ? [256, 0, 1184, 900] : [0, 0, 1440, 900], PERTO = [272, 160, 1152, 720];

    /* tela 1: redes sociais */
    var a = A.t.pecas, aLado = A.peca(A.t.lado), aTopo = A.peca(a.topo), aFil = A.peca(a.filtros);
    var ks = [1, 2, 3, 4, 5, 6].map(function (i) { return A.peca(a['k' + i]); });
    var graf = A.peca(a.graf), aBaixo = [A.peca(a.b1), A.peca(a.b2)], pl = A.t.plot;
    // o gráfico real aparece da esquerda para a direita, por trás de uma tampa branca que encolhe
    var tampa = caixa(graf, [pl[0] - a.graf[0], pl[1] - a.graf[1], pl[2], pl[3]], 'background:#fff;transform-origin:100% 50%');

    /* tela 2: demandas */
    B.peca(B.t.lado); B.peca(B.t.pecas.topo); B.peca(B.t.pecas.filtros);
    var colunas = [], cartoes = [];
    B.t.cols.forEach(function (col) {
      var c = caixa(B.el, col.r, 'background:' + col.bg + ';border-radius:' + col.raio), cab = B.peca(col.cab, c);
      cab.style.left = (col.cab[0] - col.r[0]) + 'px'; cab.style.top = (col.cab[1] - col.r[1]) + 'px';
      colunas.push(c);
    });
    B.t.cols.forEach(function (col, ci) { col.cards.forEach(function (r, li) { var p = B.peca(r); p._ord = li * 10 + ci; p._r = r; p._col = ci; cartoes.push(p); }); });
    cartoes.sort(function (x, y) { return x._ord - y._ord; });
    var alvoCard = cartoes.filter(function (p) { return p._col === 1; })[0];

    /* tela 3: recebimentos */
    var f = C.t.pecas; C.peca(C.t.lado); C.peca(f.topo);
    var cs = [C.peca(f.c1), C.peca(f.c2), C.peca(f.c3)], busca = C.peca(f.busca), tab = C.peca(f.tab);
    var linhas = C.t.linhas.map(function (r) { return C.peca(r); });

    gsap.set([J.el, B.el, C.el, cur], { autoAlpha: 0 });
    J.poe(TUDO);

    // 1. o problema: cada informação num lugar (três cards reais, um de cada tela)
    legenda(tl, cap, L('A necessidade', 'The need'), L('Redes, turmas e pagamentos viviam <b>espalhados.</b>', 'Social, classes and payments lived <b>scattered.</b>'), 0);
    abre(tl, soltos, 0.4);

    // 2. a proposta: tudo no mesmo painel
    legenda(tl, cap, L('A proposta', 'The proposal'), L('Um painel só. Cada tela responde a <b>uma pergunta.</b>', 'One dashboard. Each screen answers <b>one question.</b>'), '>-0.2');
    recolhe(tl, soltos, '<');
    J.entra(tl, '>-0.25');
    sobe(tl, aLado, '<0.25', { x: -22, y: 0 });
    sobe(tl, [aTopo, aFil], '<0.12');

    // 3. redes sociais: os indicadores entram e o gráfico aparece
    J.foco(tl, cel ? [280, 225, 750, 330] : [280, 226, 770, 481], 1.2, '>-0.3');
    sobe(tl, ks, '<0.35');
    sobe(tl, graf, '>-0.5');
    sobe(tl, aBaixo, '<0.15');
    J.foco(tl, cel ? [280, 405, 1136, 390] : [272, 215, 1152, 720], 1.2, '>-0.4');
    tl.to(tampa, { scaleX: 0, duration: 1.8, ease: 'power2.inOut' }, '<0.35')
      .to({}, { duration: 0.6 });

    // 4. demandas: as colunas e os cartões entram no lugar
    legenda(tl, cap, L('Conteúdo', 'Content'), L('O que está em <b>produção</b> hoje?', 'What is in <b>production</b> today?'), '>');
    troca(tl, B.el, A.el, '<0.15');
    J.foco(tl, cel ? [280, 225, 680, 675] : PERTO, 0.9, '<');
    sobe(tl, colunas, '<0.1', { y: 26, s: 0.06 });
    sobe(tl, cartoes, '<0.25', { y: 14, s: 0.05, d: 0.6 });
    tl.set(alvoCard, { zIndex: 5 });
    J.foco(tl, cel ? [400, 225, 680, 675] : [400, 215, 800, 500], 1.1, '>-0.4');
    var cc = centro(alvoCard._r);
    tl.fromTo(cur, { autoAlpha: 0, x: cc[0] + 150, y: cc[1] + 190 }, { autoAlpha: 1, x: cc[0], y: cc[1] + 60, duration: 0.8, ease: 'power2.out' }, '>-0.6')
      .to(alvoCard, { y: -5, boxShadow: '0 18px 36px rgba(0,38,63,.22)', borderRadius: 16, duration: 0.4, ease: 'power2.out' })
      .to(alvoCard, { y: 0, boxShadow: '0 0 0 rgba(0,38,63,0)', duration: 0.5, ease: 'power2.inOut' }, '>0.5')
      .to(cur, { autoAlpha: 0, duration: 0.3 }, '<');

    // 5. recebimentos: os totais e os pagamentos
    legenda(tl, cap, L('Financeiro', 'Finance'), L('Quanto entrou <b>por turma?</b>', 'How much came in <b>per class?</b>'), '>');
    troca(tl, C.el, B.el, '<0.15');
    J.foco(tl, cel ? [280, 166, 760, 420] : [280, 160, 1136, 520], 0.9, '<');
    sobe(tl, cs, '<0.15', { s: 0.1 });
    sobe(tl, [busca, tab], '>-0.45');
    sobe(tl, linhas, '<0.2', { y: 12, s: 0.08, d: 0.6 });
    tl.to({}, { duration: 0.5 });
    legenda(tl, cap, 'NaUTI Gestão', L('A operação inteira em <b>um painel só.</b>', 'The whole operation in <b>one dashboard.</b>'), '>');
    J.foco(tl, TUDO, 1.3, '<');
    tl.to({}, { duration: 1 });
    return [A.url, B.url, C.url];
  };

  /* ============================== NaUTI Play ============================== */
  CENAS.play = function (cv, tl) {
    var D = window.PALCO_DADOS, cel = cv.classList.contains('cv--m');
    cv.classList.add('cv--t');
    cv.innerHTML = CAP + '<div class="zona"></div>';
    var cap = $(cv, '.cap'), zona = $(cv, '.zona');
    var J = Janela(cv, D, cel), A = Tela(D, 'aula'), C = Tela(D, 'cert'), T = { aula: A, cert: C };
    J.cam.appendChild(A.el); J.cam.appendChild(C.el);
    var soltos = D.soltos.map(function (o) { return recorte(T[o.t], o, zona); });
    var a = A.t, p = a.pecas, pasta = 'midia/anim/', imgs = [A.url, C.url, pasta + a.depois.img, pasta + C.t.vazio];
    var nav = A.peca(p.nav), player = A.peca(p.player), info = A.peca(p.info), desc = A.peca(p.desc), acoes = A.peca(p.acoes);
    var rail = caixa(A.el, a.rail.r, 'background:' + a.rail.bg + ';border-radius:' + a.rail.raio + ';border:' + a.rail.borda);
    var railTopo = A.peca(p.railTopo), linhas = a.linhas.map(function (r) { return A.peca(r); });
    var quadros = [];
    for (var q = 0; q < a.frames; q++) {
      var u = pasta + 'f' + (q < 10 ? '0' : '') + q + '.webp';
      imgs.push(u);
      quadros.push(caixa(A.el, p.player, 'background:url(' + u + ') 0 0 / 100% 100% no-repeat;visibility:hidden'));
    }
    var acoes2 = A.peca(a.depois.acoes, null, a.depois.img), rail2 = A.peca(a.depois.rail, null, a.depois.img);

    var c = C.t, k = c.pecas;
    C.peca(k.nav);
    var cTit = C.peca(k.titulo), cBarra = C.peca(k.barra);
    var papel = caixa(C.el, k.papel, 'background:url(' + pasta + c.vazio + ') 0 0 / 100% 100% no-repeat;box-shadow:0 18px 40px rgba(0,38,63,.12)');
    var cab = c.cabeca.map(function (r) { return C.peca(r); }), meio = c.meio.map(function (r) { return C.peca(r); }), pe = c.pe.map(function (r) { return C.peca(r); });
    var papelReal = C.peca([k.papel[0] - 14, k.papel[1] - 10, k.papel[2] + 28, k.papel[3] + 30]), nota = C.peca(k.nota);
    var lado = c.lado.map(function (r) { return C.peca(r); });

    J.cam.insertAdjacentHTML('beforeend', '<i class="toque"></i>' + SETA);
    var cur = $(J.cam, '.cursor'), toque = $(J.cam, '.toque'), ult = -1;
    var TUDO = cel ? [110, 70, 840, 760] : [0, 0, 1440, 900];
    function clique(r, pos) {
      var m = centro(r);
      tl.to(cur, { x: m[0], y: m[1], duration: 0.8, ease: 'power2.inOut' }, pos)
        .set(toque, { x: m[0], y: m[1] })
        .fromTo(toque, { autoAlpha: 0.9, scale: 0.4 }, { autoAlpha: 0, scale: 1.5, duration: 0.6, ease: 'power2.out' });
    }
    function quadro(n) {
      if (n === ult) return;
      if (ult >= 0) quadros[ult].style.visibility = 'hidden';
      if (n >= 0) quadros[n].style.visibility = 'visible';
      ult = n;
    }
    gsap.set([J.el, C.el, cur, toque, acoes2, rail2, papelReal], { autoAlpha: 0 });
    J.poe(TUDO);
    tl.call(function () { quadro(-1); }, null, 0);

    // 1. a necessidade: a aula, o ponto onde parou e o certificado (cards reais da plataforma)
    legenda(tl, cap, L('A necessidade', 'The need'), L('Rever a aula <b>antes do plantão,</b> em poucos minutos.', 'Review the lesson <b>before the shift,</b> in a few minutes.'), 0);
    abre(tl, soltos, 0.4);

    // 2. a proposta: a plataforma abre já na aula
    legenda(tl, cap, L('A proposta', 'The proposal'), L('A aula <b>continua de onde parou,</b> já na primeira tela.', 'The lesson <b>picks up where it stopped,</b> right on the first screen.'), '>-0.2');
    recolhe(tl, soltos, '<');
    J.entra(tl, '>-0.25');
    sobe(tl, nav, '<0.25', { y: -14 });
    sobe(tl, player, '<0.1', { y: 22, d: 0.8 });
    sobe(tl, [info, desc, acoes], '<0.2');
    sobe(tl, rail, '<', { x: 26, y: 0 });
    sobe(tl, [railTopo].concat(linhas), '<0.15', { x: 14, y: 0, s: 0.04, d: 0.5 });

    // 3. o clique no play: a aula toca (quadros reais do player)
    tl.fromTo(cur, { autoAlpha: 0, x: 760, y: 560 }, { autoAlpha: 1, duration: 0.3 }, '>-0.2');
    clique(a.play, '<');
    tl.addLabel('toca', '<');
    legenda(tl, cap, L('Na aula', 'In the lesson'), L('Vídeo, material e progresso <b>na mesma tela.</b>', 'Video, material and progress <b>on the same screen.</b>'), 'toca');
    J.foco(tl, cel ? [124, 80, 808, 600] : [104, 78, 848, 530], 1.2, 'toca');
    var fq = { i: 0 };
    tl.to(cur, { autoAlpha: 0, duration: 0.3 }, 'toca+=0.3')
      .fromTo(fq, { i: 0 }, { i: a.frames - 1, duration: 3.2, ease: 'none', onUpdate: function () { quadro(Math.round(fq.i)); } }, 'toca');

    // 4. marcar como concluída: a lista e o progresso mudam (estado real depois do clique)
    J.foco(tl, cel ? [540, 640, 800, 320] : [620, 300, 720, 650], 1.2, '>');
    tl.set(cur, { x: 760, y: 780 }, '<').to(cur, { autoAlpha: 1, duration: 0.3 }, '<0.5');
    clique(a.marcar, '<');
    tl.addLabel('feito', '<0.1');
    legenda(tl, cap, L('Progresso', 'Progress'), L('Cada aula concluída <b>conta para o certificado.</b>', 'Each finished lesson <b>counts toward the certificate.</b>'), 'feito');
    tl.to(acoes2, { autoAlpha: 1, duration: 0.4 }, 'feito')
      .to(cur, { autoAlpha: 0, duration: 0.3 }, 'feito+=0.4');
    if (cel) J.foco(tl, [950, 90, 372, 540], 1.0, 'feito+=0.4');
    tl.to(rail2, { autoAlpha: 1, duration: 0.6, ease: 'power1.inOut' }, cel ? 'feito+=1.1' : 'feito+=0.4')
      .to({}, { duration: 0.9 });

    // 5. o certificado real, que se preenche linha a linha
    legenda(tl, cap, L('No fim', 'At the end'), L('Certificado com <b>validação por código.</b>', 'Certificate with <b>code verification.</b>'), '>');
    troca(tl, C.el, A.el, '<0.15');
    J.foco(tl, cel ? [118, 226, 840, 602] : [104, 200, 868, 640], 0.9, '<');
    sobe(tl, [cTit, cBarra, papel], '<', { y: 14, s: 0.05 });
    tl.fromTo(cab, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, stagger: 0.1 }, '>-0.4')
      .fromTo(meio[0], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, '<0.15')
      .fromTo(meio[1], { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.0, ease: 'power2.inOut' }, '<0.1')
      .fromTo(meio[2], { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6 }, '>-0.5')
      .fromTo([pe[0], pe[1]], { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, stagger: 0.2, ease: 'power2.inOut' }, '<0.15')
      .fromTo(pe[2], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, '>-0.3')
      .to(papelReal, { autoAlpha: 1, duration: 0.3 })
      .fromTo(nota, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, '<');
    legenda(tl, cap, 'NaUTI Play', L('O curso presencial, <b>sempre à mão.</b>', 'The in-person course, <b>always at hand.</b>'), '>0.1');
    J.foco(tl, cel ? [600, 160, 730, 660] : [0, 60, 1440, 900], 1.3, '<');
    sobe(tl, lado, '<0.2', { x: 24, y: 0, s: 0.12 });
    tl.to({}, { duration: 1 });
    return imgs;
  };

  /* ============================== Espaço Dalila Leão ============================== */
  CENAS.dalila = function (cv, tl) {
    var D = window.PALCO_DADOS, T = D.telas, pasta = 'midia/anim/';
    cv.innerHTML = CAP + '<div class="zona zona--d"><div class="fone fone--r"><div class="f-vid"><div class="f-cam"></div></div></div></div>';
    var cap = $(cv, '.cap'), zona = $(cv, '.zona'), fone = $(cv, '.fone'), cam = $(cv, '.f-cam');
    var I = Tela(D, 'inicio'), V = Tela(D, 'video'), M = Tela(D, 'medalha'), MD = Tela(D, 'medalhas'), A = Tela(D, 'adm'), Ts = { inicio: I, medalhas: MD, adm: A };
    [I, V, M, MD, A].forEach(function (t) { cam.appendChild(t.el); });
    var TODA = [0, 0, D.w, D.h], imgs = [I.url, V.url, M.url, MD.url, A.url, pasta + T.inicio2.img];
    var soltos = D.soltos.map(function (o) { return recorte(Ts[o.t], o, zona); });
    var fim = D.fim.map(function (o) { return recorte(Ts[o.t], o, zona, 'x'); });

    // início (a tela real, peça por peça)
    var p = T.inicio.pecas, topo = I.peca(p.topo), hero = I.peca(p.hero), sec = I.peca(p.sec), at1 = I.peca(p.at1), at2 = I.peca(p.at2), semana = I.peca(p.semana), abas = I.peca(p.abas);
    var hero2 = I.peca(T.inicio2.pecas.hero, null, T.inicio2.img);

    // exercício: a folha do vídeo e a barra de controle (quadros reais)
    var v = T.video, dimV = caixa(V.el, TODA, 'background:rgba(214,217,222,.86)');
    var vFundo = V.peca(TODA), folha = V.peca(v.pecas.folha), quadros = [];
    folha.style.borderRadius = v.raio;
    for (var q = 0; q < v.frames; q++) {
      var u = pasta + 'b' + (q < 10 ? '0' : '') + q + '.webp';
      imgs.push(u);
      quadros.push(caixa(V.el, v.pecas.barra, 'background:url(' + u + ') 0 0 / 100% 100% no-repeat;visibility:hidden'));
    }

    // o aviso real da medalha
    var m = T.medalha, dimM = caixa(M.el, TODA, 'background:rgba(84,86,90,.8)');
    var mFundo = M.peca(TODA), cartao = M.peca(m.pecas.cartao);
    cartao.style.borderRadius = m.raio;

    // medalhas e o painel da Dra. Dalila
    var md = T.medalhas.pecas, mdLista = [md.topo, md.faixa, md.latao, md.cobre, md.bronze, md.prata, md.ouro].map(function (r) { return MD.peca(r); });
    MD.peca(md.abas);
    var a = T.adm.pecas, aTopo = A.peca(a.topo), k1 = A.peca(a.k1), k2 = A.peca(a.k2), k3 = A.peca(a.k3), pacs = A.peca(a.pacs);

    cam.insertAdjacentHTML('beforeend', '<i class="toque"></i>');
    var tq = $(cam, '.toque'), ult = -1;
    function toque(r, pos) {
      var c = centro(r);
      tl.set(tq, { x: c[0], y: c[1] }, pos).fromTo(tq, { autoAlpha: 0.9, scale: 0.4 }, { autoAlpha: 0, scale: 1.5, duration: 0.6, ease: 'power2.out' }, '<');
    }
    function quadro(n) {
      if (n === ult) return;
      if (ult >= 0) quadros[ult].style.visibility = 'hidden';
      if (n >= 0) quadros[n].style.visibility = 'visible';
      ult = n;
    }
    gsap.set([fone, V.el, M.el, MD.el, A.el, hero2, tq, vFundo, mFundo].concat(fim), { autoAlpha: 0 });
    tl.call(function () { quadro(-1); }, null, 0);

    // 1. a necessidade: o exercício do dia, o atendimento e a medalha (cards reais do app)
    legenda(tl, cap, L('A necessidade', 'The need'), L('O tratamento depende do exercício <b>feito em casa.</b>', 'Treatment depends on the exercise <b>done at home.</b>'), 0);
    abre(tl, soltos, 0.4);

    // 2. a proposta: o celular entra e a tela real do app se monta
    legenda(tl, cap, L('A proposta', 'The proposal'), L('Os vídeos do atendimento <b>no celular do paciente.</b>', 'The session videos <b>on the patient\'s phone.</b>'), '>-0.2');
    recolhe(tl, soltos, '<');
    tl.fromTo(fone, { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out' }, '>-0.25');
    sobe(tl, topo, '<0.35', { y: -10 });
    sobe(tl, hero, '<0.1', { y: 22, d: 0.8 });
    sobe(tl, [sec, at1, at2], '<0.25', { y: 22 });
    tl.fromTo([semana, abas], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, '<0.25')
      .to({}, { duration: 0.6 });

    // 3. um toque em "Começar exercício 1": o vídeo abre e "Concluí" só libera aos 70%
    toque(T.inicio.ir, '>');
    tl.set(V.el, { autoAlpha: 1 }, '<0.2')
      .fromTo(dimV, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, '<')
      .fromTo(folha, { y: 720 }, { y: 0, duration: 0.8, ease: 'power3.out' }, '<')
      .to(vFundo, { autoAlpha: 1, duration: 0.3 })
      .addLabel('video');
    legenda(tl, cap, L('No exercício', 'During the exercise'), L('"Concluí" só libera depois de <b>70% do vídeo.</b>', '"Done" only unlocks after <b>70% of the video.</b>'), 'video');
    var fq = { i: 0 };
    tl.fromTo(fq, { i: 0 }, { i: v.frames - 1, duration: 3, ease: 'none', onUpdate: function () { quadro(Math.round(fq.i)); } }, 'video+=0.1')
      .to({}, { duration: 0.5 });

    // 4. toque em "Concluí": o aviso real da primeira medalha
    toque(v.concluir, '>');
    tl.addLabel('medalha', '>-0.25');
    legenda(tl, cap, L('O motivo para voltar', 'The reason to come back'), L('Cada passo do tratamento vira <b>uma medalha.</b>', 'Each step of the treatment becomes <b>a medal.</b>'), 'medalha');
    tl.set(M.el, { autoAlpha: 1 }, 'medalha')
      .fromTo(dimM, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 'medalha')
      .fromTo(cartao, { autoAlpha: 0, y: 46, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out' }, 'medalha+=0.1')
      .to(mFundo, { autoAlpha: 1, duration: 0.3 })
      .to({}, { duration: 1.3 });

    // 5. "Continuar": o início já mostra o exercício feito; as medalhas ficam guardadas
    toque(m.continuar, '>');
    tl.set(hero2, { autoAlpha: 1 }, '<0.15')
      .to([M.el, V.el], { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, '<')
      .to({}, { duration: 0.9 });
    toque(md.aba, '>');
    tl.to(MD.el, { autoAlpha: 1, duration: 0.4, ease: 'power1.inOut' }, '<0.2');
    sobe(tl, mdLista, '<0.05', { y: 20, s: 0.07 });
    tl.to({}, { duration: 0.9 });

    // 6. o outro lado: o painel real da Dra. Dalila
    legenda(tl, cap, L('Do outro lado', 'On the other side'), L('A Dra. Dalila vê <b>quem está em dia.</b>', 'Dr. Dalila sees <b>who is on track.</b>'), '>');
    tl.to(A.el, { autoAlpha: 1, duration: 0.4, ease: 'power1.inOut' }, '<0.1');
    sobe(tl, [aTopo, k1, k2, k3, pacs], '<0.05', { y: 20, s: 0.08 });
    tl.addLabel('painel', '>-0.3');
    sobe(tl, fim, 'painel', { y: 20, s: 0.18, d: 0.9 });
    legenda(tl, cap, 'Espaço Dalila Leão', L('O tratamento <b>continua em casa.</b>', 'Treatment <b>continues at home.</b>'), '>0.2');
    tl.to(fim, { y: function (i) { return i % 2 ? 7 : -7; }, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: 1 }, '<');
    return imgs;
  };

  /* ============================== montagem ============================== */
  palcos.forEach(function (palco) {
    var cena = CENAS[palco.getAttribute('data-palco')];
    if (!cena) return;
    var cel = window.matchMedia('(max-width: 760px)').matches;
    var cv = document.createElement('div');
    cv.className = 'cv' + (cel ? ' cv--m' : '');
    cv.setAttribute('aria-hidden', 'true');
    palco.insertBefore(cv, palco.firstChild);
    palco.classList.add('palco--vivo');
    function cabe() { cv.style.transform = 'scale(' + palco.clientWidth / (cel ? 900 : 1600) + ')'; }
    cabe(); window.addEventListener('resize', cabe);

    var barra = palco.querySelector('.palco__prog span'), rever = palco.querySelector('.palco__rever');
    var tl = gsap.timeline({
      paused: true, defaults: { ease: 'power3.out' },
      onUpdate: function () { if (barra) barra.style.transform = 'scaleX(' + tl.progress() + ')'; },
      onStart: function () { palco.classList.remove('palco--fim'); },
      onComplete: function () { palco.classList.add('palco--fim'); }
    });
    var imgs = cena(cv, tl) || [], faltam = imgs.length, quer = false;
    tl.timeScale(Math.max(1, tl.duration() / 22));
    function toca() { if (quer && !faltam) tl.play(); }
    // carrega e decodifica as imagens antes de tocar (três por vez, com uma nova tentativa se falhar),
    // para nenhuma peça aparecer em branco
    var fila = imgs.slice();
    palco._imgs = [];
    function busca() {
      if (!fila.length) return;
      var u = fila.shift(), vez = 0;
      (function tenta() {
        var im = new Image(), foi = false;
        function pronto() { if (foi) return; foi = true; faltam--; toca(); busca(); }
        im.onerror = function () { if (vez++ < 1) setTimeout(tenta, 400); else pronto(); };
        im.onload = function () { if (im.decode) im.decode().then(pronto, pronto); else pronto(); };
        im.src = u;
        palco._imgs.push(im);
      })();
    }
    busca(); busca(); busca();
    if (rever) rever.addEventListener('click', function () { palco.classList.remove('palco--fim'); tl.restart(); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { quer = true; toca(); io.disconnect(); } }); }, { threshold: 0.35 });
      io.observe(palco);
    } else { quer = true; toca(); }
    palco._tl = tl;
  });
})();
