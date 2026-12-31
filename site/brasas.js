/* Partículas elétricas WebGL inspiradas em brasas.js — paleta azul elétrico e ciano Power Brain */
(() => {
  const noop = { faiscas() {}, sopro() {}, tema() {}, pausar() {}, calor: 1, ativo: false };
  const canvas = document.querySelector(".brasas");
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || mqReduzir.matches) {
    canvas && canvas.remove();
    window.Brasas = noop;
    return;
  }

  let claroInicial = false;
  let pausadoInicial = false;
  let iniciado = false;

  window.Brasas = {
    ...noop,
    tema(v) { claroInicial = v; },
    pausar(v) { pausadoInicial = v; },
    acender: init,
  };
  setTimeout(init, 4500);
  (window.Placa || Promise.resolve(false)).then(() => init());

  function init() {
    if (iniciado) return;
    iniciado = true;
    const calorInicial = window.Brasas.calor;
    if (window.Leve) {
      canvas.remove();
      window.Brasas = noop;
      return;
    }
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) {
      canvas.remove();
      window.Brasas = noop;
      return;
    }

    const mobile = matchMedia("(max-width: 760px)").matches;
    const maxPts = mobile ? 200 : 480;
    const baseCount = mobile ? 18 : 42;
    const stride = 7;
    const buf = new Float32Array(maxPts * stride);
    const pts = [];
    let W = 0, H = 0, dpr = 1;

    const vs = `attribute vec2 p; attribute vec4 a; attribute float c; uniform vec2 r; varying vec4 v; varying float q;
      void main(){ v = a; q = c; gl_Position = vec4(p.x / r.x * 2. - 1., 1. - p.y / r.y * 2., 0., 1.); gl_PointSize = a.x * a.z; }`;
    const fs = `precision mediump float; varying vec4 v; varying float q; uniform float claro;
      void main(){
        vec2 d = gl_PointCoord * 2. - 1.;
        float s = sin(v.y), k = cos(v.y);
        d = vec2(d.x * k + d.y * s, -d.x * s + d.y * k);
        d.y *= v.z;
        float l = length(d);
        float nucleo = smoothstep(.42, .0, l), halo = pow(max(0., 1. - l), 2.4);
        vec3 cor = mix(vec3(.0, .28, .92), vec3(.0, .78, 1.), smoothstep(0., .55, q));
        cor = mix(cor, vec3(.86, .96, 1.), smoothstep(.55, 1., q) * nucleo);
        float f = (nucleo + halo * .52) * v.w;
        vec3 escura = mix(vec3(.04, .12, .32), vec3(.0, .4, 1.), q);
        gl_FragColor = mix(vec4(cor * f, 0.), vec4(escura * nucleo * v.w * .75, nucleo * v.w * .75), claro);
      }`;

    const mk = (tp, src) => { const sh = gl.createShader(tp); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.remove();
      window.Brasas = noop;
      return;
    }

    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    [["p", 2, 0], ["a", 4, 2], ["c", 1, 6]].forEach(([nm, sz, off]) => {
      const loc = gl.getAttribLocation(prog, nm);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, stride * 4, off * 4);
    });
    const uRes = gl.getUniformLocation(prog, "r");
    const uClaro = gl.getUniformLocation(prog, "claro");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      dpr = mobile ? Math.min(devicePixelRatio || 1, 1.25) : 1;
      W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, W, H);
    };
    resize();
    addEventListener("resize", resize);

    const rnd = (a, b) => a + Math.random() * (b - a);
    let dormindo = false;
    const add = (p) => { if (pts.length < maxPts) { pts.push(p); if (dormindo) acordar(); } };
    const spawnBg = (randomY) => add({
      x: rnd(-20, W + 20), y: randomY ? rnd(0, H) : H + 12,
      vx: rnd(-8, 8), vy: rnd(-28, -76),
      t: 0, vida: rnd(4, 10),
      tam: Math.random() < 0.14 ? rnd(8, 15) : rnd(3, 7),
      prof: rnd(0.12, 0.78), fase: rnd(0, 6.3), giro: rnd(0.6, 1.8),
      fundo: true, g: 0, arrasto: 0.2,
    });

    let mult = 1, claroAtual = 0, claroAlvo = 0, dScroll = 0, lastScroll = scrollY;
    let paused = false, raf = 0, lastT = 0, distTrail = 0;
    const ptr = { x: -999, y: -999, vx: 0, vy: 0 };

    addEventListener("scroll", () => { dScroll += scrollY - lastScroll; lastScroll = scrollY; }, { passive: true });
    if (matchMedia("(hover: hover)").matches) {
      addEventListener("pointermove", (e) => {
        const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, dist = Math.hypot(dx, dy);
        if (ptr.x > -900 && dist < 300) {
          ptr.vx = dx; ptr.vy = dy;
          for (distTrail += dist; distTrail > 54;) {
            distTrail -= 54;
            add({
              x: e.clientX, y: e.clientY,
              vx: dx * 1.4 + rnd(-26, 26), vy: dy * 1.4 + rnd(-45, 10),
              t: 0, vida: rnd(0.32, 0.8), tam: rnd(2.8, 6.5),
              prof: 0, fase: rnd(0, 6), giro: 2, g: 140, arrasto: 2.2,
            });
          }
        }
        ptr.x = e.clientX; ptr.y = e.clientY;
      }, { passive: true });
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (lastT && now - lastT < 12.5) return;
      const dt = Math.min(0.04, (now - (lastT || now)) / 1000);
      lastT = now;
      if (!dt) return;
      if (!pts.length && claroAlvo) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        canvas.style.visibility = "hidden";
        dormindo = true;
        parar();
        return;
      }
      const sec = now / 1000;
      const sc = dScroll; dScroll = 0;
      claroAtual += (claroAlvo - claroAtual) * Math.min(1, dt * 5);
      ptr.vx *= 0.86; ptr.vy *= 0.86;

      const metaBg = claroAlvo ? 0 : Math.round(baseCount * mult);
      let bgCount = 0;
      for (const p of pts) if (p.fundo) bgCount++;
      if (bgCount < metaBg && Math.random() < dt * 12) spawnBg(false);

      let n = 0;
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        p.t += dt * (p.fundo && claroAlvo ? 5 : 1);
        if (p.t >= p.vida || p.y < -40 || p.y > H + 60) {
          pts[i] = pts[pts.length - 1]; pts.pop(); continue;
        }
        if (p.fundo) {
          p.vx += (Math.sin(sec * p.giro + p.fase + p.y * 0.011) * 40 - p.vx) * dt * 1.4;
          const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < 24000) {
            const k = (1 - d2 / 24000) * dt * 12;
            p.vx += ptr.vx * k * 2.2 + dx * k * 0.45;
            p.vy += ptr.vy * k * 2.2;
          }
          p.vy += (-56 * (0.4 + p.prof) - p.vy) * dt * 0.8;
          p.y -= sc * p.prof;
        } else {
          p.vy += p.g * dt;
          const damp = Math.exp(-p.arrasto * dt);
          p.vx *= damp; p.vy *= damp; p.y -= sc;
          if (p.chao != null) {
            p.chao -= sc;
            if (p.y > p.chao && p.vy > 0) { p.y = p.chao; p.vy *= -0.4; p.vx *= 0.7; }
          }
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }

      for (const p of pts) {
        if (n >= maxPts) break;
        const life = p.t / p.vida;
        const spd = Math.hypot(p.vx, p.vy);
        const stretch = p.fundo ? 1.15 : Math.min(6.5, 1 + spd / 95);
        const alpha = p.fundo
          ? Math.min(1, p.t * 2) * Math.min(1, (1 - life) * 3) * (0.55 + 0.45 * Math.sin(sec * 7 * p.giro + p.fase))
          : Math.pow(1 - life, 0.72);
        const o = n * stride;
        buf[o] = p.x; buf[o + 1] = p.y; buf[o + 2] = p.tam * dpr;
        buf[o + 3] = Math.atan2(-p.vx, p.vy); buf[o + 4] = stretch;
        buf[o + 5] = alpha; buf[o + 6] = p.fundo ? 0.35 + 0.5 * alpha : 1 - life;
        n++;
      }

      gl.uniform1f(uClaro, claroAtual);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (n) {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * stride));
        gl.drawArrays(gl.POINTS, 0, n);
      }
    }

    const rodar = () => { if (!raf && !paused && !dormindo && !document.hidden) { lastT = 0; raf = requestAnimationFrame(tick); } };
    const parar = () => { cancelAnimationFrame(raf); raf = 0; };
    const acordar = () => { if (dormindo) { dormindo = false; canvas.style.visibility = ""; rodar(); } };

    document.addEventListener("visibilitychange", () => (document.hidden ? parar() : rodar()));
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); parar(); canvas.remove(); });

    window.Brasas = {
      ativo: true,
      faiscas(x, y, qtd = 36, { forca = 1, chao, largura = 0, abre = Math.PI * 0.9 } = {}) {
        if (paused) return;
        const count = mobile ? Math.round(qtd * 0.5) : qtd;
        for (let i = 0; i < count; i++) {
          const ang = -Math.PI / 2 + rnd(-abre / 2, abre / 2);
          const v = rnd(120, 720) * forca;
          add({
            x: x + rnd(-largura, largura), y,
            vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
            t: 0, vida: rnd(0.35, 1.15), tam: rnd(2.6, 7.2),
            prof: 0, fase: rnd(0, 6), giro: 1, g: 1100, arrasto: 1.15, chao,
          });
        }
      },
      sopro(qtd = 28) {
        for (let i = 0; i < qtd; i++) {
          spawnBg(false);
          const p = pts[pts.length - 1];
          if (p) { p.vy *= 3.2; p.y -= rnd(0, 60); }
        }
      },
      tema(claro) { claroAlvo = claro ? 1 : 0; if (!claro) acordar(); },
      set calor(v) { mult = v; },
      get calor() { return mult; },
      pausar(v) { paused = v; if (v) { parar(); gl.clear(gl.COLOR_BUFFER_BIT); } else rodar(); },
    };

    mult = calorInicial;
    if (claroInicial) claroAtual = claroAlvo = 1;
    if (pausadoInicial) paused = true;
    for (let i = 0; i < baseCount; i++) spawnBg(true);
    rodar();
  }
})();
