/* Abertura WebGL + Atlas de Silhueta + Lente Anamórfica + Respiração Viva */
(async () => {
  const S = window.SITE || {};
  const F = S.frames;
  const root = document.documentElement;
  const cine = document.querySelector(".cine");
  const canvas = document.querySelector(".cine-canvas");
  const poster = document.querySelector(".cine-poster");
  const preloader = document.querySelector(".acender");
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const removerPreloader = () => preloader && preloader.remove();
  const iniciarResto = () => window.Resto && window.Resto();

  if (!cine || !canvas || !F) { removerPreloader(); iniciarResto(); return; }
  if (root.classList.toggle("estatico", mqReduzir.matches), mqReduzir.matches) {
    removerPreloader(); iniciarResto(); return;
  }
  mqReduzir.addEventListener && mqReduzir.addEventListener("change", () => location.reload());

  const fallbackSemGL = () => { root.classList.add("sem-gl"); removerPreloader(); iniciarResto(); };

  window.Placa = Promise.resolve(false).then(() => {
    try {
      const c = document.createElement("canvas");
      const g = c.getContext("webgl");
      if (!g) return true;
      const ext = g.getExtension("WEBGL_debug_renderer_info");
      const r = ext ? String(g.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
    } catch { return true; }
  }).then((leve) => {
    window.Leve = leve;
    root.classList.toggle("leve", leve);
    return leve;
  });

  let modo2D = await window.Placa;
  const gl = modo2D ? null : canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl && !modo2D) { modo2D = window.Leve = true; root.classList.add("leve"); }
  const ctx2d = modo2D ? canvas.getContext("2d", { alpha: false }) : null;
  if (!gl && !ctx2d) return fallbackSemGL();

  // ── Shaders WebGL: vídeo + silhueta 8x5 + texto atrás do atleta + flare anamórfico azul ──
  const vsSrc = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
  const fsSrc = `precision highp float;
    uniform sampler2D tA, tM, tT;
    uniform vec2 res, grid;
    uniform vec4 filme, letra;
    uniform float slot, t, expo, nitidez, flare, pulso;
    uniform vec3 cor1, cor2, fundo;
    uniform vec2 rev, desl;
    uniform vec4 fade;

    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
                 mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
    }
    float silhueta(vec2 uv, float q){
      if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
      vec2 c = clamp(uv, .004, .996);
      vec2 cell = vec2(mod(q, grid.x), floor(q / grid.x));
      return texture2D(tM, (cell + c) / grid).r;
    }
    void main(){
      vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
      vec2 uv = (px - filme.xy) / filme.zw;
      vec2 uc = clamp(uv, .001, .999);
      vec3 c = texture2D(tA, uc).rgb;

      if (nitidez > 0.) {
        vec2 d = vec2(1. / 1280., 1. / 720.);
        vec3 v = (texture2D(tA, uc + vec2(d.x, 0.)).rgb + texture2D(tA, uc - vec2(d.x, 0.)).rgb +
                  texture2D(tA, uc + vec2(0., d.y)).rgb + texture2D(tA, uc - vec2(0., d.y)).rgb) * .25;
        c = max(c + (c - v) * nitidez, 0.);
      }

      float m = smoothstep(.36, .72, silhueta(uv, slot));

      // Pulso vivo sutil de luz azul no BlazePod do chao durante a cena inicial
      if (pulso > .001) {
        vec2 pod = uv - vec2(.625, .815);
        float halo = exp(-dot(pod * vec2(5.5, 11.0), pod * vec2(5.5, 11.0)));
        c += vec3(.05, .48, 1.0) * halo * (.42 + .58 * sin(t * 2.8)) * pulso * .38;
      }

      c = mix(fundo, c, expo);

      float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      float edge = smoothstep(0., fade.x, uv.x) * smoothstep(0., fade.y, 1. - uv.x) *
                   smoothstep(0., fade.z, uv.y) * smoothstep(0., fade.w, 1. - uv.y);
      c = mix(fundo, c, max(edge, m * inside));
      float mm = m * inside;

      // Tipografia monumental atrás do atleta
      float vNorm = clamp((px.y - letra.y) / max(1., letra.w - letra.y), 0., 1.);
      vec2 t1 = (px - vec2(desl.x, 0.)) / res;
      vec2 t2 = (px - vec2(desl.y, 0.)) / res;
      float a1 = (t1.x > 0. && t1.x < 1. && t1.y > 0. && t1.y < 1.) ? texture2D(tT, t1).r : 0.;
      float a2 = (t2.x > 0. && t2.x < 1. && t2.y > 0. && t2.y < 1.) ? texture2D(tT, t2).g : 0.;
      float a = max(a1, a2);

      if (a > .003) {
        float r = a1 > a2 ? rev.x : rev.y;
        vec3 ct = a1 > a2 ? cor1 : cor2;
        float nb = noise(px / res.y * 10.) * .52 + noise(px / res.y * 28.) * .28 + (1. - vNorm) * .28;
        float lim = r * 1.34 - .1;
        float vis = smoothstep(lim, lim - .05, nb);
        float borda = exp(-abs(nb - lim + .02) * 20.) * step(.001, r) * step(r, .999);

        vec3 lt = ct * (.90 + .12 * vNorm);
        lt += vec3(.0, .55, 1.) * pow(vNorm, 4.) * .18;
        float som = silhueta(uv + vec2(-.012, .025), slot) * .55 + silhueta(uv + vec2(.0, .05), slot) * .30;
        lt *= 1. - som * .68 * inside;

        float aa = a * vis * (1. - mm);
        c = mix(c, lt, aa);
        c += vec3(.08, .68, 1.45) * borda * a * (1. - mm);
      }

      // Flare anamórfico azul cinematográfico sincronizado nos dois clarões de transição
      if (flare > .005) {
        vec2 sn = px / res;
        float faixa = exp(-abs(sn.y - .48) * 18.0) * smoothstep(.0, .5, 1. - abs(sn.x - .5));
        float nucleo = exp(-length((sn - vec2(.5, .48)) * vec2(1.4, 3.6)) * 3.8);
        c += (vec3(.04, .56, 1.0) * faixa * .62 + vec3(.75, .94, 1.0) * nucleo * .38) * flare;
      }

      gl_FragColor = vec4(c, 1.);
    }`;

  let prog = null;
  const U = {};
  const mkTex = () => {
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return tx;
  };
  const uploadTex = (tx, src, fmt = gl.RGBA) => {
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, src);
  };

  let texMask = null;
  if (gl) {
    const shs = [[gl.VERTEX_SHADER, vsSrc], [gl.FRAGMENT_SHADER, fsSrc]].map(([tp, s]) => {
      const sh = gl.createShader(tp); gl.shaderSource(sh, s); gl.compileShader(sh); return sh;
    });
    prog = gl.createProgram();
    shs.forEach((sh) => gl.attachShader(prog, sh));
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Abertura WebGL:", shs.map((sh) => gl.getShaderInfoLog(sh)).join("\n"));
      return fallbackSemGL();
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    ["tA", "tM", "tT", "res", "grid", "filme", "letra", "slot", "t", "expo", "nitidez", "flare", "pulso", "cor1", "cor2", "fundo", "rev", "desl", "fade"]
      .forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));
    gl.uniform1i(U.tA, 0);
    gl.uniform1i(U.tM, 1);
    gl.uniform1i(U.tT, 2);
    gl.uniform2f(U.grid, F.colunas || 8, F.linhas || 5);
    gl.uniform3f(U.fundo, 8 / 255, 10 / 255, 15 / 255);
    texMask = mkTex();
  }

  // ── Carregamento dos 40 quadros-chave ────────────────────────────────────
  const total = F.total || 160;
  const cols = F.colunas || 8;
  const rows = F.linhas || 5;
  const slotsCount = cols * rows;
  const slotToFrame = (s) => (s === slotsCount - 1 ? total - 1 : Math.min(total - 1, s * (F.passo || 4)));

  const mobile = matchMedia("(max-width: 760px)").matches;
  const tpl = mobile ? F.mobile : F.desktop;
  const frameUrl = (idx) => tpl.replace("{n}", String(idx + 1).padStart(4, "0"));

  const gpuFrames = new Map();
  let atlasBitmap = null;

  const loadSlot = async (slot) => {
    if (gpuFrames.has(slot)) return;
    const idx = slotToFrame(slot);
    try {
      const r = await fetch(frameUrl(idx), { priority: slot < 6 ? "high" : "low" });
      if (!r.ok) return;
      const bmp = await createImageBitmap(await r.blob());
      if (gl) {
        const tx = mkTex();
        uploadTex(tx, bmp, gl.RGBA);
        bmp.close();
        gpuFrames.set(slot, tx);
      } else {
        gpuFrames.set(slot, bmp);
      }
      dirty = true;
    } catch {}
  };

  const loadMask = async () => {
    if (!F.silhuetas) return;
    try {
      const r = await fetch(F.silhuetas, { priority: "high" });
      if (!r.ok) return;
      const bmp = await createImageBitmap(await r.blob());
      if (gl) {
        uploadTex(texMask, bmp, gl.LUMINANCE);
        bmp.close();
      } else {
        atlasBitmap = bmp;
      }
      dirty = true;
    } catch {}
  };

  const startPreload = () => {
    const order = [0, 1, 2, 3, 14, 38];
    const seen = new Set(order);
    for (const step of [4, 2, 1]) {
      for (let s = 0; s < slotsCount; s += step) {
        if (!seen.has(s)) { seen.add(s); order.push(s); }
      }
    }
    let k = 0;
    const pump = () => {
      for (let n = 0; n < 4 && k < order.length; n++) loadSlot(order[k++]);
      if (k < order.length) setTimeout(pump, 55);
    };
    pump();
  };

  const nearestSlot = (s) => {
    for (let d = 0; d < slotsCount; d++) {
      if (gpuFrames.has(s - d)) return s - d;
      if (gpuFrames.has(s + d)) return s + d;
    }
    return -1;
  };

  // ── Tipografia monumental em textura (Gasoek One) ────────────────────────
  const FONT = '"Gasoek One", "Arial Black", sans-serif';
  const cTxt = document.createElement("canvas");
  const gTxt = cTxt.getContext("2d");
  const cOff = document.createElement("canvas");
  const gOff = cOff.getContext("2d");
  const cMaskCell = document.createElement("canvas");
  const gMaskCell = cMaskCell.getContext("2d", { willReadFrequently: true });

  const C_GELO = [238 / 255, 242 / 255, 248 / 255];
  const C_CIANO = [0, 200 / 255, 1];
  const C_AZUL = [45 / 255, 132 / 255, 1];

  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const ramp = (v, a, b) => smooth((v - a) / (b - a));
  const bell = (v, c, w) => Math.exp(-Math.pow((v - c) / w, 2));

  let W = 0, H = 0, dpr = 1, isPortrait = false, cineTop = 0, cineRange = 1;
  let dirty = true;
  let textLayers = [];

  const measureFit = (txt, maxW, maxFs = 1e4) => {
    gTxt.font = `100px ${FONT}`;
    const m = gTxt.measureText(txt);
    const w0 = Math.max(1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    const fs = Math.min(maxFs, (100 * maxW) / w0);
    gTxt.font = `${fs}px ${FONT}`;
    const m2 = gTxt.measureText(txt);
    return {
      txt, fs,
      w: m2.actualBoundingBoxLeft + m2.actualBoundingBoxRight,
      esq: m2.actualBoundingBoxLeft,
      h: fs * 0.74,
    };
  };

  const makeLayer = (items, meta) => {
    const topo = Math.min(...items.map((it) => it.y - it.h));
    const base = Math.max(...items.map((it) => it.y));
    if (modo2D) return { itens: items, topo, base, ...meta };
    cTxt.width = Math.round(W * dpr);
    cTxt.height = Math.round(H * dpr);
    gTxt.fillStyle = "#000";
    gTxt.fillRect(0, 0, cTxt.width, cTxt.height);
    gTxt.setTransform(dpr, 0, 0, dpr, 0, 0);
    gTxt.globalCompositeOperation = "lighter";
    for (const it of items) {
      gTxt.font = `${it.fs}px ${FONT}`;
      gTxt.fillStyle = it.g ? "#0f0" : "#f00";
      gTxt.fillText(it.txt, it.x + it.esq, it.y);
    }
    gTxt.setTransform(1, 0, 0, 1, 0, 0);
    gTxt.globalCompositeOperation = "source-over";
    const tex = mkTex();
    uploadTex(tex, cTxt, gl.RGBA);
    return { tex, itens: items, topo, base, ...meta };
  };

  const buildTextLayers = () => {
    if (gl) textLayers.forEach((l) => l && l.tex && gl.deleteTexture(l.tex));
    const pad = Math.max(20, Math.min(64, W * 0.05));
    const areaW = Math.min(W - pad * 2, 1600);
    const leftX = (W - areaW) / 2;
    const headerH = W <= 760 ? 64 : 72;

    // 0: CORPO NO / LIMITE
    const maxFs0 = isPortrait ? H * 0.13 : H * 0.23;
    const l1 = measureFit("CORPO NO", isPortrait ? areaW : areaW * 0.96, maxFs0);
    const l2 = measureFit("LIMITE", isPortrait ? areaW * 0.88 : areaW * 0.72, maxFs0);
    const y0 = isPortrait ? headerH + l1.h + H * 0.05 : headerH + l1.h + H * 0.09;
    const gap0 = l1.h * 0.18;
    const layer0 = makeLayer(
      [
        { ...l1, x: isPortrait ? (W - l1.w) / 2 : leftX, y: y0 },
        { ...l2, x: isPortrait ? (W - l2.w) / 2 : leftX, y: y0 + l2.h + gap0, g: 1 },
      ],
      { de: -1, ent: 0, sai: [0.16, 0.22], c1: C_GELO, c2: C_AZUL, lados: false }
    );

    // 1: REAÇÃO (no mobile posicionada em zona mais limpa e legível; no desktop ampla atrás do atleta)
    const rWord = isPortrait
      ? measureFit("REAÇÃO", areaW * 0.92, H * 0.115)
      : measureFit("REAÇÃO", areaW * 0.96, H * 0.32);
    const y1 = isPortrait
      ? H * 0.62
      : H * 0.42 + rWord.h * 0.35;
    const layer1 = makeLayer(
      [{ ...rWord, x: (W - rWord.w) / 2, y: y1 }],
      { de: 0.30, ent: 0.36, sai: [0.51, 0.57], c1: C_CIANO, c2: C_CIANO, lados: false }
    );

    // 2: MENTE À / FRENTE
    const maxFs2 = isPortrait ? H * 0.13 : H * 0.23;
    const m1 = measureFit("MENTE À", isPortrait ? areaW : areaW * 0.66, maxFs2);
    const m2 = measureFit("FRENTE", isPortrait ? areaW * 0.92 : areaW * 0.62, maxFs2);
    const y2 = isPortrait ? headerH + m1.h + H * 0.06 : H * 0.38;
    const gap2 = m1.h * 0.18;
    const layer2 = makeLayer(
      [
        { ...m1, x: isPortrait ? (W - m1.w) / 2 : leftX, y: y2 },
        { ...m2, x: isPortrait ? (W - m2.w) / 2 : leftX, y: y2 + m2.h + gap2, g: 1 },
      ],
      { de: 0.71, ent: 0.78, sai: [2, 3], c1: C_GELO, c2: C_AZUL, lados: !isPortrait }
    );

    textLayers = [layer0, layer1, layer2];
    dirty = true;
  };

  // Micro-zoom cinematográfico contínuo + tracking horizontal no mobile
  const calcVideoRect = (p) => {
    const zoom = 1 + 0.032 * Math.sin(p * Math.PI * 1.5) * Math.sin(p * Math.PI * 1.5);
    const scale = Math.max(W / 1280, H / 720) * zoom;
    const vw = 1280 * scale;
    const vh = 720 * scale;
    const tEstadio = ramp(p, 0.60, 0.74);
    const focoX = isPortrait ? 0.50 + 0.23 * tEstadio : 0.50;
    return { x: (W - vw) * focoX, y: (H - vh) * 0.50, w: vw, h: vh };
  };

  const resize = () => {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    dpr = Math.min(devicePixelRatio || 1, modo2D ? 1.4 : mobile ? 2 : 1.5);
    const changed = cw !== W || Math.abs(ch - H) > 2;
    W = cw; H = ch; isPortrait = W / H < 0.9;
    cineTop = cine.getBoundingClientRect().top + scrollY;
    cineRange = Math.max(1, cine.offsetHeight - H);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl && gl.viewport(0, 0, canvas.width, canvas.height);
    if (changed || !textLayers.length) buildTextLayers();
    dirty = true;
  };

  const maskCache2d = new Map();
  const getMask2d = (slot) => {
    if (!atlasBitmap) return null;
    if (maskCache2d.has(slot)) return maskCache2d.get(slot);
    const cw = atlasBitmap.width / cols, ch = atlasBitmap.height / rows;
    cMaskCell.width = cw; cMaskCell.height = ch;
    gMaskCell.clearRect(0, 0, cw, ch);
    gMaskCell.drawImage(atlasBitmap, (slot % cols) * cw, Math.floor(slot / cols) * ch, cw, ch, 0, 0, cw, ch);
    const imgd = gMaskCell.getImageData(0, 0, cw, ch);
    const d = imgd.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i + 3] = Math.round(255 * smooth((d[i] / 255 - 0.36) / 0.36));
      d[i] = d[i + 1] = d[i + 2] = 0;
    }
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    c.getContext("2d").putImageData(imgd, 0, 0);
    if (maskCache2d.size > 20) maskCache2d.delete(maskCache2d.keys().next().value);
    maskCache2d.set(slot, c);
    return c;
  };

  const render2D = (rect, layer, slot, alphaTxt) => {
    const bw = canvas.width, bh = canvas.height;
    ctx2d.fillStyle = "#080A0F";
    ctx2d.fillRect(0, 0, bw, bh);
    ctx2d.imageSmoothingQuality = "high";
    ctx2d.drawImage(gpuFrames.get(slot), rect.x * dpr, rect.y * dpr, rect.w * dpr, rect.h * dpr);
    if (alphaTxt < 0.01) return;

    if (cOff.width !== bw || cOff.height !== bh) { cOff.width = bw; cOff.height = bh; }
    gOff.setTransform(1, 0, 0, 1, 0, 0);
    gOff.globalCompositeOperation = "source-over";
    gOff.clearRect(0, 0, bw, bh);

    for (const it of layer.itens) {
      const col = (it.g ? layer.c2 : layer.c1).map((v) => Math.round(v * 255));
      gOff.save();
      gOff.setTransform(dpr, 0, 0, dpr, 0, 0);
      gOff.font = `${it.fs}px ${FONT}`;
      gOff.fillStyle = `rgb(${col[0]} ${col[1]} ${col[2]})`;
      gOff.fillText(it.txt, it.x + it.esq, it.y);
      gOff.restore();
    }
    const m = getMask2d(slot);
    if (m) {
      gOff.globalCompositeOperation = "destination-out";
      gOff.drawImage(m, rect.x * dpr, rect.y * dpr, rect.w * dpr, rect.h * dpr);
    }
    ctx2d.globalAlpha = alphaTxt;
    ctx2d.drawImage(cOff, 0, 0);
    ctx2d.globalAlpha = 1;
  };

  const momentos = [...cine.querySelectorAll(".momento")].map((m) => ({
    m, de: +m.dataset.de, ate: +m.dataset.ate, itens: [...m.children], lastV: -1,
  }));
  const guia = cine.querySelector(".cine-guia i");

  let pSmooth = 0, introExpo = 0, introRev = 0, visivel = true, rafId = 0, lastTs = 0, lastGuia = -1;
  const tStart = performance.now();
  const targetP = () => Math.max(0, Math.min(1, (scrollY - cineTop) / cineRange));

  const syncMomentos = () => {
    for (const item of momentos) {
      const ent = item.de === 0 ? 1 : ramp(pSmooth, item.de, item.de + 0.035);
      const sai = item.ate === 1 ? 0 : ramp(pSmooth, item.ate - 0.035, item.ate);
      const vis = ent * (1 - sai);
      const key = ent * 2 + sai;
      if (key !== item.lastV) {
        item.lastV = key;
        item.m.classList.toggle("ativo", vis > 0.02);
        if (vis > 0.02) {
          item.itens.forEach((el, i) => {
            const f = smooth(ent * 1.5 - i * 0.22) * (1 - sai);
            el.style.opacity = f.toFixed(3);
            el.style.transform = `translate3d(0, ${((1 - ent) * 32 - sai * 24).toFixed(1)}px, 0)`;
          });
        }
      }
    }
    if (guia && Math.abs(lastGuia - pSmooth) > 0.0008) {
      lastGuia = pSmooth;
      guia.style.transform = `scaleY(${Math.max(0.08, pSmooth).toFixed(3)})`;
    }
  };

  const render = (now) => {
    const dt = Math.min(0.05, (now - (lastTs || now)) / 1000);
    lastTs = now;
    const sec = (now - tStart) / 1000;
    const tgt = targetP();
    pSmooth += (tgt - pSmooth) * (1 - Math.exp(-dt * 15));
    if (Math.abs(tgt - pSmooth) < 0.0004) pSmooth = tgt;

    // Micro-respiração viva antes do primeiro scroll (oscila suavemente entre quadros 0..2)
    const parado = !root.classList.contains("pausado") && !modo2D;
    const respiraBlend = parado ? 1 - ramp(pSmooth, 0, 0.05) : 0;
    const idleSlot = respiraBlend * (1.2 - 1.2 * Math.cos(sec * 0.85));
    const scrollSlot = pSmooth * (slotsCount - 1);
    const desiredSlot = Math.min(slotsCount - 1, Math.round(scrollSlot * (1 - respiraBlend) + idleSlot));
    const slot = nearestSlot(desiredSlot);
    if (slot < 0 || !textLayers.length) return;

    const rect = calcVideoRect(pSmooth);
    const layerIdx = pSmooth < 0.25 ? 0 : pSmooth < 0.62 ? 1 : 2;
    const layer = textLayers[layerIdx];
    let rev = layerIdx === 0 ? introRev : ramp(pSmooth, layer.de, layer.ent);
    rev *= 1 - ramp(pSmooth, layer.sai[0], layer.sai[1]);

    if (modo2D) {
      render2D(rect, layer, slot, rev);
      canvas.classList.add("pronto");
      syncMomentos();
      return;
    }

    const slide = layer.lados ? (1 - ramp(pSmooth, layer.de, layer.ent)) * W * 0.12 : 0;
    // Flare anamórfico azul nos 2 clarões (0.26 e 0.65)
    const flare = Math.min(1, bell(pSmooth, 0.26, 0.045) * 0.72 + bell(pSmooth, 0.655, 0.052) * 0.95);
    const pulso = 1 - ramp(pSmooth, 0.08, 0.20);

    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gpuFrames.get(slot));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texMask);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, layer.tex);

    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform4f(U.filme, rect.x * dpr, rect.y * dpr, rect.w * dpr, rect.h * dpr);
    gl.uniform1f(U.slot, slot);
    gl.uniform1f(U.t, sec % 600);
    gl.uniform1f(U.expo, introExpo);
    gl.uniform1f(U.nitidez, mobile ? 0 : 0.45);
    gl.uniform1f(U.flare, flare);
    gl.uniform1f(U.pulso, pulso);
    gl.uniform4f(U.letra, 0, layer.topo * dpr, 0, layer.base * dpr);
    gl.uniform2f(U.rev, rev, layerIdx === 0 ? Math.max(0, Math.min(1, introRev * 1.25 - 0.25)) * (1 - ramp(pSmooth, layer.sai[0] + 0.01, layer.sai[1])) : rev);
    gl.uniform2f(U.desl, -slide * dpr, slide * dpr);
    gl.uniform3fv(U.cor1, layer.c1);
    gl.uniform3fv(U.cor2, layer.c2);
    gl.uniform4f(U.fade, 0.015, 0.015, 0.01, 0.14);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add("pronto");
    syncMomentos();
  };

  const loop = (now) => {
    rafId = requestAnimationFrame(loop);
    if (!visivel) return;
    const animando = !modo2D && !root.classList.contains("pausado") && pSmooth < 0.22;
    if (dirty || animando || Math.abs(targetP() - pSmooth) > 0.0004 || introRev < 1) {
      dirty = false;
      render(now);
    }
  };

  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel && !rafId) { lastTs = 0; rafId = requestAnimationFrame(loop); }
    else if (!visivel) { cancelAnimationFrame(rafId); rafId = 0; }
  }).observe(cine);

  let resizeTimer = 0;
  addEventListener("resize", () => { cancelAnimationFrame(resizeTimer); resizeTimer = requestAnimationFrame(resize); });
  gl && canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(rafId); fallbackSemGL(); });

  const bar = preloader && preloader.querySelector("i");
  let progStep = 0;
  const track = (p) => Promise.resolve(p).then(() => {
    progStep++;
    if (bar) bar.style.transform = `scaleX(${(0.12 + (progStep / 3) * 0.88).toFixed(3)})`;
  });

  const pFont = Promise.race([document.fonts ? document.fonts.load(`100px ${FONT}`, "CORPO NO LIMITE") : 0, new Promise((r) => setTimeout(r, 2000))]);
  const pF0 = loadSlot(0);
  const pMask = loadMask();

  await Promise.all([track(pFont), track(pF0), track(pMask)]);
  window.Aberta = true;
  resize();
  startPreload();
  iniciarResto();

  const animateTo = (ms, fn) => new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      fn(k); dirty = true;
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });

  if (targetP() > 0.02 || modo2D) {
    pSmooth = targetP();
    introExpo = introRev = 1;
    dirty = true;
    rafId = rafId || requestAnimationFrame(loop);
    if (preloader) { preloader.classList.add("abrindo"); setTimeout(removerPreloader, 500); }
    window.Brasas && window.Brasas.acender && window.Brasas.acender();
    window.AberturaPronta = true;
    dispatchEvent(new Event("abertura:pronta"));
  } else {
    rafId = rafId || requestAnimationFrame(loop);
    if (preloader) { preloader.classList.add("abrindo"); setTimeout(removerPreloader, 1100); }
    animateTo(1100, (k) => (introExpo = smooth(k)));
    setTimeout(() => { window.Brasas && window.Brasas.acender && window.Brasas.acender(); window.Brasas && window.Brasas.sopro(mobile ? 12 : 32); }, 320);
    await new Promise((r) => setTimeout(r, 240));
    await animateTo(1100, (k) => (introRev = k));
    window.AberturaPronta = true;
    dispatchEvent(new Event("abertura:pronta"));
  }
})();
