// Começar Digital: interações do site. Tudo funciona sem este arquivo; ele só acrescenta movimento e medição.
(function () {
  var doc = document.documentElement;
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calmo && 'IntersectionObserver' in window && !/[?&]estatico/.test(location.search)) doc.classList.add('anima');
  var anima = doc.classList.contains('anima');

  function evento(nome, dados) { try { if (window.gtag) window.gtag('event', nome, dados || {}); } catch (e) {} }

  // Hora de Brasília
  function agoraSP() {
    var p = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    return o;
  }
  function expedienteAberto() {
    var o = agoraSP();
    var h = parseInt(o.hour, 10);
    return !/sáb|sab|dom/.test((o.weekday || '').toLowerCase()) && h >= 9 && h < 18;
  }
  var relogios = document.querySelectorAll('[data-relogio]');
  var curtos = document.querySelectorAll('[data-relogio-curto]');
  function tic() {
    var o = agoraSP();
    relogios.forEach(function (el) { el.textContent = o.hour + ':' + o.minute + ':' + o.second; });
    curtos.forEach(function (el) { el.textContent = o.hour + ':' + o.minute; });
  }
  if (relogios.length || curtos.length) { tic(); setInterval(tic, 1000); }
  document.querySelectorAll('[data-expediente]').forEach(function (el) {
    el.textContent = expedienteAberto()
      ? 'Atendendo agora. Seg a sex, 9h às 18h.'
      : 'Fora do horário agora. Deixe a mensagem: respondemos a partir das 9h do próximo dia útil.';
  });

  // Topo + botão fixo de WhatsApp + trilha do método
  var topo = document.querySelector('.topo');
  var fixo = document.querySelector('[data-wa-fixo]');
  var trilha = document.querySelector('[data-trilha]');
  function rolar() {
    var y = window.scrollY;
    if (topo) topo.classList.toggle('rolou', y > 8);
    if (fixo) fixo.classList.toggle('visivel', y > 520);
    if (trilha && anima) {
      var r = trilha.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / (r.height + innerHeight * .3)));
      trilha.style.setProperty('--progresso', p.toFixed(3));
    }
  }
  rolar();
  window.addEventListener('scroll', rolar, { passive: true });

  // Medição: todo clique de WhatsApp vira evento no GA4, com a origem
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-wa]');
    if (a) evento('whatsapp_click', { origem: a.getAttribute('data-wa'), pagina: location.pathname });
  });

  /* ---------- Núcleo de partículas: abre à direita com os agentes em órbita e, ao rolar,
     anda pela página, muda de forma por seção e fica em segundo plano ---------- */
  var palco = document.querySelector('.nucleo-palco');
  var canvas = document.querySelector('[data-nucleo]');
  if (palco && canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var chips = Array.prototype.slice.call(palco.querySelectorAll('[data-chip]'));
    var log = Array.prototype.slice.call(document.querySelectorAll('[data-log]'));
    var celular = innerWidth < 760;
    var dpr = Math.min(window.devicePixelRatio || 1, celular ? 1.5 : 1.75);
    var N = celular ? 320 : 720;
    var ouro = Math.PI * (3 - Math.sqrt(5));
    var cols = celular ? 16 : 30, linhasG = Math.ceil(N / cols);
    var P = [];
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = ouro * i;
      var a = (i * ouro) % (Math.PI * 2), fr = Math.sqrt((i + .5) / N);
      P.push({
        sx: Math.cos(th) * rr, sy: y, sz: Math.sin(th) * rr,          // esfera
        fa: a, fr: fr,                                               // flor
        gc: i % cols, gr: Math.floor(i / cols),                      // grade
        ca: Math.random() * 6.283, cr: .25 + Math.random() * .75, cv: (Math.random() - .5) * 2, // constelação
        lj: (Math.random() - .5), li: i / (N - 1),                                    // linha
        j: Math.random() * 6.283, q: i % 9 === 0,
      });
    }

    // Formas: devolvem [x, y, profundidade 0..1] em unidades do raio
    var formas = {
      esfera: function (p, t) {
        var ry = t * .00018, rx = .35, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
        var x = p.sx * cy - p.sz * sy, z = p.sx * sy + p.sz * cy;
        var y2 = p.sy * cx - z * sx, z2 = p.sy * sx + z * cx;
        var o = 1 + Math.sin(t * .002 + p.j) * .03;
        return [x * o, y2 * o, (z2 + 1) / 2];
      },
      flor: function (p, t) {
        var a = p.fa + t * .00008;
        var r = (.42 + .58 * Math.abs(Math.cos(3 * a))) * (.8 + .2 * p.fr);
        return [Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, .5 + .5 * Math.sin(p.j + t * .001)];
      },
      grade: function (p, t) {
        var gx = (p.gc / (cols - 1)) * 2 - 1, gy = (p.gr / (linhasG - 1)) * 2 - 1;
        var onda = Math.sin(t * .0011 + p.gc * .45 + p.gr * .3);
        return [gx * 1.7, gy * .95 + onda * .03, .5 + onda * .5];
      },
      constelacao: function (p, t) {
        var a = p.ca + t * .00004 * p.cv;
        return [Math.cos(a) * p.cr * 1.5, Math.sin(a) * p.cr * .9, .3 + p.cr * .7];
      },
      linha: function (p, t) {
        var x = (p.li * 2 - 1) * 1.9;
        return [x, Math.sin(x * 2.2 + t * .0012) * .2 + p.lj * .09, .6 + p.lj];
      },
    };

    // Paradas da rolagem: forma, posição (fração da tela), tamanho (fração do menor lado), opacidade
    var lado = function (v) { return celular ? .5 : v; };
    var paradas = [
      { el: '.abertura', forma: 'esfera', vivo: palco },
      { el: '.perda', forma: 'flor', x: lado(.72), y: .52, r: .46, a: .42 },
      { el: '.equipe', forma: 'grade', x: .5, y: .5, r: .55, a: .34 },
      { el: '.servicos', forma: 'constelacao', x: lado(.24), y: .5, r: .48, a: .42 },
      { el: '.metodo', forma: 'linha', x: .5, y: celular ? .55 : .62, r: .5, a: .45 },
      { el: '.prova', forma: 'flor', x: lado(.8), y: .55, r: .38, a: .36 },
      { el: '.blog-home', forma: 'constelacao', x: lado(.2), y: .5, r: .44, a: .34 },
      { el: '.faq', forma: 'flor', x: lado(.8), y: .5, r: .42, a: .34 },
      { el: '.fecho', forma: 'esfera', vivo: document.querySelector('.fecho-holo'), escVivo: .3, a: .85 },
    ].map(function (s) { s.no = document.querySelector(s.el); return s; }).filter(function (s) { return s.no; });

    var W = 0, H = 0, M = 0, topos = [];
    function medir() {
      W = innerWidth; H = innerHeight; M = Math.min(W, H);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      topos = paradas.map(function (s) { return s.no.getBoundingClientRect().top + scrollY; });
    }
    function estado(s) {
      if (s.vivo) {
        var b = s.vivo.getBoundingClientRect();
        return { cx: b.left + b.width / 2, cy: b.top + b.height / 2, R: b.width * (s.escVivo || .26), a: s.a || 1, tam: 1, forma: s.forma };
      }
      return { cx: s.x * W, cy: s.y * H, R: s.r * M, a: s.a, tam: 2.3, forma: s.forma };
    }
    var suave = function (v) { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    var mix = function (a, b, t) { return a + (b - a) * t; };

    function posChip(k, t, b) {
      var a = k * (Math.PI * 2 / chips.length) - Math.PI / 2 + t * .00006;
      return { x: b.width / 2 + Math.cos(a) * b.width * .42, y: b.height / 2 + Math.sin(a) * b.height * .38, a: a };
    }

    var ativo = 0, pulsoT = 0, t0 = performance.now(), fundoAtual = false;
    function quadro(agora) {
      var t = agora - t0;
      // em que trecho da rolagem estamos
      var s = scrollY + H * .5, k = 0;
      while (k < topos.length - 1 && s >= topos[k + 1]) k++;
      var A = estado(paradas[k]), B = paradas[k + 1] ? estado(paradas[k + 1]) : A;
      var fim = paradas[k + 1] ? topos[k + 1] : Infinity;
      var u = paradas[k + 1] ? suave((s - (fim - H * .45)) / (H * .45)) : 0;
      var cx = mix(A.cx, B.cx, u), cy = mix(A.cy, B.cy, u), R = mix(A.R, B.R, u), al = mix(A.a, B.a, u), tam = mix(A.tam, B.tam, u);
      var heroi = k === 0 ? 1 - u : 0;

      var fundo = heroi < .5;
      if (fundo !== fundoAtual && !celular) { canvas.classList.toggle('nucleo-fundo', fundo); fundoAtual = fundo; }

      ctx.clearRect(0, 0, W, H);
      var fA = formas[A.forma], fB = formas[B.forma];
      for (var i = 0; i < N; i++) {
        var p = P[i], pa = fA(p, t), pb = u > 0 && B !== A ? fB(p, t) : pa;
        var x = mix(pa[0], pb[0], u), y = mix(pa[1], pb[1], u), prof = mix(pa[2], pb[2], u);
        var px = cx + x * R, py = cy + y * R;
        if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;
        var sz = (.6 + prof * 1.5) * tam;
        ctx.globalAlpha = (.18 + prof * .75) * al;
        ctx.fillStyle = p.q ? '#ffb27d' : (prof > .7 ? '#bdf7ff' : '#22e1ff');
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }

      // ligações com os agentes (só na abertura)
      var b = palco.getBoundingClientRect();
      for (var c = 0; c < chips.length; c++) {
        var q = posChip(c, t, b);
        chips[c].style.transform = 'translate3d(' + (q.x - b.width / 2).toFixed(1) + 'px,' + (q.y - b.height / 2).toFixed(1) + 'px,0)';
        if (heroi <= .02 || b.bottom < 0) continue;
        var forte = c === ativo, gx = b.left + q.x, gy = b.top + q.y;
        ctx.globalAlpha = heroi;
        var g = ctx.createLinearGradient(cx, cy, gx, gy);
        g.addColorStop(0, 'rgba(34,225,255,0)');
        g.addColorStop(1, forte ? 'rgba(143,241,255,.75)' : 'rgba(143,241,255,.16)');
        ctx.strokeStyle = g; ctx.lineWidth = forte ? 1.4 : .8;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(q.a) * R * .9, cy + Math.sin(q.a) * R * .9); ctx.lineTo(gx, gy); ctx.stroke();
        if (forte) {
          var f = Math.min(1, (t - pulsoT) / 900);
          ctx.fillStyle = '#eafcff'; ctx.beginPath();
          ctx.arc(cx + (gx - cx) * (.25 + f * .75), cy + (gy - cy) * (.25 + f * .75), 2.6, 0, 6.283); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (t - pulsoT > 2200) {
        chips[ativo].classList.remove('ativo');
        ativo = (ativo + 1 + Math.floor(Math.random() * 3)) % chips.length;
        chips[ativo].classList.add('ativo');
        pulsoT = t;
      }
    }

    // versão parada (movimento reduzido ou ?estatico): desenha uma vez dentro da abertura
    function quadroParado() {
      var b = palco.getBoundingClientRect();
      canvas.width = Math.round(b.width * dpr); canvas.height = Math.round(b.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var R0 = b.width * .26, t = 4000;
      ctx.clearRect(0, 0, b.width, b.height);
      for (var i = 0; i < N; i++) {
        var pp = formas.esfera(P[i], t), sz = .6 + pp[2] * 1.5;
        ctx.globalAlpha = .18 + pp[2] * .75;
        ctx.fillStyle = P[i].q ? '#ffb27d' : (pp[2] > .7 ? '#bdf7ff' : '#22e1ff');
        ctx.fillRect(b.width / 2 + pp[0] * R0 - sz / 2, b.height / 2 + pp[1] * R0 - sz / 2, sz, sz);
      }
      ctx.globalAlpha = .9;
      chips.forEach(function (ch, c) {
        var q = posChip(c, 0, b);
        ch.style.transform = 'translate3d(' + (q.x - b.width / 2).toFixed(1) + 'px,' + (q.y - b.height / 2).toFixed(1) + 'px,0)';
        ctx.strokeStyle = 'rgba(143,241,255,.18)'; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(b.width / 2 + Math.cos(q.a) * R0 * .9, b.height / 2 + Math.sin(q.a) * R0 * .9); ctx.lineTo(q.x, q.y); ctx.stroke();
      });
    }

    function preparar() {
      chips.forEach(function (c) { c.style.left = '50%'; c.style.top = '50%'; });
      if (!anima) { quadroParado(); window.addEventListener('resize', quadroParado); return; }
      canvas.classList.add('nucleo-fixo');
      document.body.insertBefore(canvas, document.body.firstChild);
      medir();
      var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(medir, 150); });
      // altura das seções muda quando as fontes e imagens chegam
      if (document.fonts) document.fonts.ready.then(medir);
      setTimeout(medir, 1500);
      chips[0].classList.add('ativo');
      (function laco(agora) {
        if (!document.hidden) quadro(agora);
        requestAnimationFrame(laco);
      })(performance.now());
      log.forEach(function (li, n) { setTimeout(function () { li.classList.add('lido'); }, 700 + n * 650); });
    }
    // começa depois do carregamento para não atrasar o primeiro desenho da página
    var iniciar = function () { setTimeout(function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1) })(preparar, { timeout: 2000 }); }, 400); };
    if (document.readyState === 'complete') iniciar();
    else window.addEventListener('load', iniciar);
  }

  /* ---------- Entradas ao rolar ---------- */
  if (anima) {
    var alvos = document.querySelectorAll('.perda-col, .agente, .servico, .metodo-trilha li, .preencher, .post-card, .faq-item, .contadores li');
    alvos = Array.prototype.filter.call(alvos, function (el) { return el.getBoundingClientRect().top > innerHeight * .92; });
    alvos.forEach(function (el) {
      el.setAttribute('data-revela', '');
      var irmaos = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', Math.min(irmaos, 6));
    });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    alvos.forEach(function (el) { io.observe(el); });
    setTimeout(function () { alvos.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('visto'); }); }, 2500);
  }

  /* ---------- Números contando ---------- */
  var contas = document.querySelectorAll('[data-conta]');
  if (contas.length && anima) {
    var io2 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, fim = parseInt(el.getAttribute('data-conta'), 10), t0 = performance.now();
        io2.unobserve(el);
        (function passo(t) {
          var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(fim * e);
          if (p < 1) requestAnimationFrame(passo);
        })(t0);
      });
    }, { threshold: 0.6 });
    contas.forEach(function (el) { el.textContent = '0'; io2.observe(el); });
  }

  /* ---------- Agentes: última atividade e pulso ---------- */
  var agentes = document.querySelectorAll('.agente');
  if (agentes.length) {
    var marca = function (el) {
      var o = agoraSP(), t = el.querySelector('[data-ultima]');
      if (t) t.textContent = o.hour + ':' + o.minute + ':' + o.second;
      el.classList.remove('pulso'); void el.offsetWidth; el.classList.add('pulso');
      setTimeout(function () { el.classList.remove('pulso'); }, 1200);
    };
    agentes.forEach(function (el, k) {
      var o = agoraSP(), t = el.querySelector('[data-ultima]');
      if (t) t.textContent = o.hour + ':' + String(Math.max(0, parseInt(o.minute, 10) - (k * 3 + 1) % 50)).padStart(2, '0');
    });
    if (anima) {
      var grade = document.querySelector('.agentes'), naTela = false;
      new IntersectionObserver(function (e) { naTela = e[0].isIntersecting; }, { threshold: .1 }).observe(grade);
      setInterval(function () { if (naTela && !document.hidden) marca(agentes[Math.floor(Math.random() * agentes.length)]); }, 2400);
    }
  }

  /* ---------- Índice do artigo ---------- */
  var links = document.querySelectorAll('.indice a');
  if (links.length && 'IntersectionObserver' in window) {
    var mapa = {};
    links.forEach(function (a) { mapa[a.getAttribute('href').slice(1)] = a; });
    var io3 = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) { links.forEach(function (a) { a.classList.remove('atual'); }); var a = mapa[en.target.id]; if (a) a.classList.add('atual'); }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(mapa).forEach(function (id) { var h = document.getElementById(id); if (h) io3.observe(h); });
  }

  /* ---------- Filtro de categorias do blog ---------- */
  var filtros = document.querySelector('[data-filtros]');
  if (filtros) {
    filtros.hidden = false;
    var cards = document.querySelectorAll('[data-lista] .post-card');
    filtros.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var cat = b.getAttribute('data-filtro');
      filtros.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cards.forEach(function (c) { c.hidden = !!cat && c.getAttribute('data-cat') !== cat; if (!c.hidden) c.classList.add('visto'); });
    });
  }

  /* ---------- Formulário de contato: monta a mensagem e abre o WhatsApp ---------- */
  var form = document.querySelector('[data-form-whats]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(form);
      var nome = (f.get('nome') || '').trim();
      var erro = form.querySelector('.form-erro');
      var campoNome = form.querySelector('#f-nome');
      if (!nome) { erro.hidden = false; campoNome.setAttribute('aria-invalid', 'true'); campoNome.focus(); return; }
      erro.hidden = true; campoNome.removeAttribute('aria-invalid');
      var partes = ['Olá! Sou ' + nome + (f.get('empresa') ? ', da ' + f.get('empresa').trim() : '') + '.'];
      if (f.get('segmento')) partes.push('A empresa vende: ' + f.get('segmento').trim() + '.');
      if (f.get('mensagem')) partes.push(f.get('mensagem').trim());
      partes.push('(Vim pela página de contato do site.)');
      evento('generate_lead', { origem: 'formulario-contato' });
      evento('whatsapp_click', { origem: 'formulario-contato', pagina: location.pathname });
      window.open('https://wa.me/5551991740512?text=' + encodeURIComponent(partes.join('\n')), '_blank', 'noopener');
    });
  }
})();
