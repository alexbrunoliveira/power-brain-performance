/* Cenas GSAP + ScrollTrigger + SplitText · Power Brain Performance */
(() => {
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const estatico = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap;
  root.classList.toggle("estatico", estatico);
  const hasHover = matchMedia("(hover: hover)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // Ajusta textos [data-caber] à largura do contêiner (igual TecnoBurguer)
  function ajustarCaber(els, maxW, maxH) {
    if (!els.length || !maxW) return;
    els.forEach((el) => (el.style.fontSize = "100px"));
    let sizes = els.map((el) => (100 * maxW) / Math.max(1, el.getBoundingClientRect().width));
    const totalH = sizes.reduce((acc, s) => acc + s * 0.86, 0);
    if (totalH > maxH) sizes = sizes.map((s) => (s * maxH) / totalH);
    els.forEach((el, i) => (el.style.fontSize = sizes[i].toFixed(1) + "px"));
  }

  const casa = $(".casa");
  const palco = $(".casa-palco");
  const portal = $(".portal");
  const portalTitulo = $(".portal-titulo");

  function fitAll() {
    if (!palco) return;
    const h = palco.clientHeight || innerHeight;
    const mob = innerWidth <= 900 || innerWidth / innerHeight <= 1;
    if (portalTitulo) ajustarCaber($$("[data-caber]", portalTitulo), portalTitulo.clientWidth, h * (mob ? 0.42 : 0.46));
    $$(".painel-nome").forEach((el) => ajustarCaber($$("[data-caber]", el), el.clientWidth, h * (mob ? 0.18 : 0.28)));
  }

  fitAll();

  // Tipografia variável elástica no bloco visita
  function initElastico() {
    $$("[data-elastico]").forEach((el) => {
      const txt = el.textContent.trim();
      el.setAttribute("aria-label", txt);
      el.textContent = "";
      [...txt].forEach((ch) => {
        const sp = document.createElement("span");
        sp.className = "el";
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = ch === " " ? "\u00A0" : ch;
        el.append(sp);
      });
      const resizeTxt = () => {
        el.style.fontSize = "100px";
        const w = [...el.children].reduce((a, c) => a + c.getBoundingClientRect().width, 0);
        const contW = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2;
        if (w > 0 && contW > 0) el.style.fontSize = ((100 * contW) / w * 0.96).toFixed(1) + "px";
      };
      resizeTxt();
      document.fonts && document.fonts.ready.then(resizeTxt);
      addEventListener("resize", resizeTxt);
    });
  }
  initElastico();

  // Palavra gigante de fundo no montador (#monte)
  const monte = $("#monte");
  const palcoPalavra = $(".palco-palavra");
  const palcoWrap = $(".montador-palco");
  if (monte && palcoPalavra && palcoWrap) {
    let atualPalavra = "";
    const fitPalavra = () => {
      palcoPalavra.style.fontSize = "100px";
      const w = palcoPalavra.offsetWidth || 1;
      palcoPalavra.style.fontSize = Math.min(palcoWrap.clientHeight * (innerWidth <= 760 ? 0.44 : 0.56), (100 * palcoWrap.clientWidth * 0.92) / w).toFixed(1) + "px";
    };
    const setPalavra = (txt) => {
      if (txt === atualPalavra) return;
      const first = !atualPalavra;
      atualPalavra = txt;
      if (window.gsap && !estatico) {
        gsap.killTweensOf(palcoPalavra);
        const swap = () => {
          palcoPalavra.textContent = txt;
          fitPalavra();
          gsap.fromTo(palcoPalavra, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" });
        };
        first ? swap() : gsap.to(palcoPalavra, { opacity: 0, scale: 1.04, duration: 0.14, ease: "power2.in", onComplete: swap });
      } else {
        palcoPalavra.textContent = txt;
        fitPalavra();
      }
    };
    setPalavra("Perfil");
    document.fonts && document.fonts.ready.then(fitPalavra);
    new ResizeObserver(fitPalavra).observe(palcoWrap);
    monte.addEventListener("montador:etapa", (e) => setPalavra(e.detail.titulo));
  }

  if (estatico) return;

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(400, 33);

  const temaEls = $$("[data-tema]");
  let bounds = [], lastTemaKey = "";
  function medirTemas() {
    bounds = temaEls.map((el) => {
      const r = el.getBoundingClientRect();
      return { el, de: r.top + scrollY, ate: r.bottom + scrollY };
    });
    lastTemaKey = "";
    syncTemas();
  }
  function syncTemas() {
    if (!bounds.length) return;
    const y = scrollY;
    const achar = (off) => {
      let hit = null;
      for (const b of bounds) if (b.de - y <= off && b.ate - y > off) hit = b.el;
      return hit;
    };
    const topEl = achar(36) || temaEls[0];
    const midEl = achar(innerHeight * 0.6) || topEl;
    const tTopo = topEl.dataset.topo || topEl.dataset.tema;
    const tMid = midEl.dataset.topo || midEl.dataset.tema;
    const key = temaEls.indexOf(topEl) + tTopo + temaEls.indexOf(midEl) + tMid;
    if (key === lastTemaKey) return;
    lastTemaKey = key;
    if (root.dataset.topo !== tTopo) root.dataset.topo = tTopo;
    root.toggleAttribute("data-livre", topEl.matches(".cine, .casa, .frase"));
    window.Brasas && window.Brasas.tema(tMid === "gelo" || tMid === "ciano");
    if (window.Brasas) window.Brasas.calor = midEl.matches(".cine, .frase") ? 1.25 : 0.9;
  }

  // ── 1. Vitrine sticky full-bleed (.casa) com 4 painéis coloridos ─────────
  const paineis = $$(".painel").map((el, k) => ({
    el, k,
    arte: $(".painel-arte", el),
    nome: $(".painel-nome", el),
    ficha: $(".painel-ficha", el),
    cor: el.dataset.cor,
    caiu: false,
    e: { racha: 0, sq: 0, clip: 0, nomeX: 0, fichaA: 1, fichaY: 0 },
  }));

  if (casa && palco && paineis.length) {
    let pw = palco.clientWidth, ph = palco.clientHeight;
    const barra = $(".portal-barra");
    const cima = $(".portal-cima");
    const baixo = $(".portal-baixo");
    const pTexto = $(".portal-texto");
    const abasWrap = $(".casa-abas");
    const portalState = { racha: 0 };
    let portalBox = { x: 0, y: 0, w: 0, h: 0 };

    const medir = () => {
      fitAll();
      pw = palco.clientWidth; ph = palco.clientHeight;
      const pr = palco.getBoundingClientRect();
      const prev = barra.style.transform;
      barra.style.transform = "none";
      const br = barra.getBoundingClientRect();
      barra.style.transform = prev;
      portalBox = { x: br.left - pr.left, y: br.top - pr.top - (+gsap.getProperty(portalTitulo, "y") || 0), w: br.width, h: br.height };
    };

    const durEntrada = 0.28, durClip = 1.0, durHold = 1.0;
    const durTotal = durEntrada + paineis.length * (durClip + durHold);

    const abas = paineis.map((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", p.nome.getAttribute("aria-label") || `Painel ${idx + 1}`);
      btn.addEventListener("click", () => {
        const y = casa.offsetTop + (casa.offsetHeight - innerHeight) * ((durEntrada + idx * (durClip + durHold) + durClip + 0.45) / durTotal);
        window.Rolar ? window.Rolar(y) : scrollTo(0, y);
      });
      abasWrap.append(btn);
      return btn;
    });

    const aplicarClip = (p, box) => {
      const o = p.e.clip;
      const vis = o > 0.0005;
      p.el.style.visibility = vis ? "visible" : "hidden";
      if (!vis) return;
      if (o >= 0.9995) { p.el.style.clipPath = "none"; return; }
      if (!box) {
        const r = (56 * (1 - o * o)).toFixed(1);
        p.el.style.clipPath = `inset(${(ph * (1 - o)).toFixed(1)}px 0px 0px 0px round ${r}px ${r}px 0px 0px)`;
        return;
      }
      const n = Math.pow(o, 0.62);
      const t = box.y * (1 - o);
      const b = (ph - box.y - box.h) * (1 - o);
      const l = box.x * (1 - n);
      const ri = (pw - box.x - box.w) * (1 - n);
      const rd = (Math.min(60, box.h || 60) * (1 - o * o) + 14 * (1 - o)).toFixed(1);
      p.el.style.clipPath = `inset(${t.toFixed(1)}px ${ri.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${rd}px)`;
    };

    let ativo = -1, ultimoAtivo = -2, ptrX = 0, ptrY = 0;

    const animarArte = (p) => {
      if (!p.arte) return;
      const yOff = -ph * 0.09 * p.e.racha + ptrY * 6;
      const xOff = ptrX * 9;
      const scX = 1 + p.e.sq * 0.25;
      const scY = 1 - p.e.sq * 0.65;
      p.arte.style.transform = `translate3d(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px, 0) scale(${scX.toFixed(4)}, ${scY.toFixed(4)})`;
    };

    const atualizarCasa = () => {
      const e = portalState.racha;
      cima.style.transform = `translate3d(0, ${(-portalBox.y * e).toFixed(1)}px, 0)`;
      baixo.style.transform = pTexto.style.transform = `translate3d(0, ${((ph - portalBox.y - portalBox.h) * e).toFixed(1)}px, 0)`;
      portal.style.visibility = e >= 0.999 ? "hidden" : "";

      ativo = -1;
      paineis.forEach((p, idx) => {
        aplicarClip(p, idx === 0 ? portalBox : null);
        const coberto = paineis[idx + 1] && paineis[idx + 1].e.clip >= 0.9995;
        if (coberto) p.el.style.visibility = "hidden";
        if (p.e.clip < 0.02) p.caiu = false;
        else if (!p.caiu && p.e.clip > 0.8) {
          p.caiu = true;
          gsap.fromTo(p.e, { sq: 0.12 }, { sq: 0, duration: 0.95, ease: "elastic.out(1.1, .34)", onUpdate: () => animarArte(p) });
          const r = palco.getBoundingClientRect();
          window.Brasas && window.Brasas.faiscas(r.left + r.width * (p.el.classList.contains("painel--esquerda") ? 0.28 : 0.72), r.top + r.height * 0.74, 34, { forca: 0.75, largura: r.width * 0.14 });
          window.Som && window.Som.impacto(0.65);
        }
        if (!coberto && p.e.clip > 0.0005) {
          animarArte(p);
          p.nome.style.transform = `translate3d(${(p.e.nomeX || 0).toFixed(1)}px, ${(-ph * 0.09 * p.e.racha).toFixed(1)}px, 0)`;
          p.ficha.style.transform = `translate3d(0, ${(p.e.fichaY || 0).toFixed(1)}px, 0)`;
          p.ficha.style.opacity = (p.e.fichaA ?? 1).toFixed(3);
        }
        if (p.e.clip > (idx ? 1 - 40 / ph : 0.82)) ativo = idx;
      });

      const corAtual = ativo < 0 ? "carvao" : paineis[ativo].cor;
      if (casa.dataset.topo !== corAtual) {
        casa.dataset.topo = palco.dataset.cor = corAtual;
        syncTemas();
      }
      if (ativo !== ultimoAtivo) {
        ultimoAtivo = ativo;
        abas.forEach((b, i) => b.setAttribute("aria-current", String(i === ativo)));
        abasWrap.classList.toggle("visivel", ativo >= 0);
      }
    };

    medir();
    const tl = gsap.timeline({ paused: true, defaults: { ease: "none" }, onUpdate: atualizarCasa });
    tl.to({}, { duration: durTotal }, 0);
    paineis.forEach((p, idx) => {
      const start = durEntrada + idx * (durClip + durHold);
      const prev = idx ? paineis[idx - 1].e : portalState;
      const dir = p.el.classList.contains("painel--esquerda") ? 1 : -1;
      tl.fromTo(p.e, { clip: 0 }, { clip: 1, duration: durClip, ease: "power2.inOut" }, start)
        .to(prev, { racha: 1, duration: durClip, ease: "power2.inOut" }, start)
        .fromTo(p.e, { nomeX: () => dir * innerWidth * 0.32 }, { nomeX: 0, duration: 0.78, ease: "power3.out" }, start + 0.28)
        .fromTo(p.e, { fichaA: 0, fichaY: 42 }, { fichaA: 1, fichaY: 0, duration: 0.3, ease: "power2.out" }, start + 0.80);
      if (idx) tl.to(paineis[idx - 1].e, { fichaA: 0, duration: 0.16 }, start);
    });

    const stCasa = ScrollTrigger.create({
      trigger: casa, start: "top top", end: "bottom bottom", scrub: 0.26, animation: tl,
      onRefresh: () => { medir(); atualizarCasa(); },
    });
    atualizarCasa();

    gsap.timeline({ scrollTrigger: { trigger: casa, start: "top 88%", end: "top 6%", scrub: 0.25 } })
      .from(barra, { scaleX: 0.04, ease: "power2.inOut", duration: 1 }, 0)
      .from(portalTitulo, { y: () => innerHeight * 0.15, duration: 1, ease: "power1.out" }, 0);

    if (hasHover) {
      let tx = 0, ty = 0;
      palco.addEventListener("pointermove", (e) => {
        tx = (e.clientX / innerWidth) * 2 - 1;
        ty = (e.clientY / innerHeight) * 2 - 1;
      }, { passive: true });
      gsap.ticker.add(() => {
        if (!stCasa.isActive || ativo < 0) return;
        if (Math.abs(tx - ptrX) < 0.002 && Math.abs(ty - ptrY) < 0.002) return;
        ptrX += (tx - ptrX) * 0.09;
        ptrY += (ty - ptrY) * 0.09;
        animarArte(paineis[ativo]);
      });
    }
  }

  // ── 2. Troca dinâmica de tema do topo + partículas conforme a seção ──────
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: syncTemas, onRefresh: medirTemas });
  medirTemas();
  let roTimer = 0;
  new ResizeObserver(() => { clearTimeout(roTimer); roTimer = setTimeout(medirTemas, 120); }).observe(document.body);

  // ── 3. Faixas cinéticas cruzadas (velocidade ligada ao scroll) ───────────
  const faixas = $$("[data-faixa]").map((f) => {
    const trilho = $(".faixa-trilho", f);
    return { f, trilho, base: trilho.innerHTML, dir: +f.dataset.faixa || 1, x: 0, larg: 1 };
  });
  const rebuildFaixas = () => faixas.forEach((o) => {
    o.trilho.innerHTML = o.base;
    o.larg = o.trilho.scrollWidth || 1;
    o.trilho.innerHTML = o.base.repeat(Math.ceil((o.f.clientWidth * 2) / o.larg) + 1);
  });
  rebuildFaixas();
  let vel = 0, faixasVis = false, lastW = innerWidth;
  if ($(".faixas")) {
    ScrollTrigger.create({
      trigger: ".faixas", start: "top bottom+=80", end: "bottom top-=80",
      onToggle: (s) => (faixasVis = s.isActive),
      onUpdate: (s) => (vel = gsap.utils.clamp(-3000, 3000, s.getVelocity())),
    });
    gsap.ticker.add((_, dtMs) => {
      if (!faixasVis || root.classList.contains("pausado")) return;
      const dt = Math.min(0.05, dtMs / 1000);
      vel *= Math.pow(0.05, dt);
      for (const o of faixas) {
        o.x = (((o.x - o.dir * (54 + vel * 0.4) * dt) % o.larg) + o.larg) % o.larg;
        o.trilho.style.transform = `translate3d(${(-o.x).toFixed(1)}px, 0, 0)`;
      }
    });
  }

  // ── 4. SplitText: títulos quicando + manifesto que acende em azul ────────
  document.fonts.ready.then(() => {
    fitAll();
    rebuildFaixas();

    $$(".passos-lado h2, .perguntas-cabeca h2, .montador-cabeca h2").forEach((h2) => {
      const sp = SplitText.create(h2, { type: "words,chars", aria: "auto" });
      gsap.from(sp.chars, {
        yPercent: -140, rotation: () => gsap.utils.random(-24, 24), opacity: 0,
        duration: 0.8, ease: "bounce.out", stagger: { each: 0.02, from: "random" },
        scrollTrigger: { trigger: h2, start: "top 86%", once: true },
      });
    });

    const acender = $("[data-acender]");
    if (acender) {
      const sr = document.createElement("span");
      sr.className = "leitor";
      sr.textContent = acender.textContent;
      acender.after(sr);
      acender.setAttribute("aria-hidden", "true");
      const sp = SplitText.create(acender, { type: "words,chars", aria: "none" });
      const totalC = sp.chars.length;
      let lastIdx = -1;
      gsap.set(sp.chars, { color: "#1c2638" });
      const tlF = gsap.timeline({
        scrollTrigger: {
          trigger: ".frase", start: "top 35%", end: "bottom bottom", scrub: 0.22,
          onUpdate: (s) => {
            const idx = Math.floor(clamp(s.progress * 1.18) * (totalC - 1));
            if (idx > lastIdx && s.direction > 0 && s.isActive) {
              const r = sp.chars[idx].getBoundingClientRect();
              if (r.top < innerHeight && r.bottom > 0 && window.Brasas) {
                window.Brasas.faiscas(r.left + r.width / 2, r.top + r.height * 0.35, 6, { forca: 0.38 });
              }
            }
            lastIdx = idx;
          },
        },
      });
      sp.chars.forEach((ch, i) => {
        tlF.to(ch, { color: "#00C8FF", duration: 2.0, ease: "none" }, i)
           .to(ch, { color: "#EEF2F8", duration: 3.8, ease: "none" }, i + 2.4);
      });
      tlF.fromTo(".frase-apoio", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 5 }, Math.max(0, totalC - 6))
         .to({}, { duration: 4 });
    }
    ScrollTrigger.refresh();
  });

  // ── 5. Revelação em arco + Impressora de protocolo com carimbo ───────────
  [".passos-secao", ".visita", ".rodape"].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    gsap.fromTo(el,
      { clipPath: "inset(0% 24% 0% 24% round 64px 64px 0px 0px)" },
      { clipPath: "inset(0% 0% 0% 0% round 0px 0px 0px 0px)", ease: "power1.out",
        scrollTrigger: { trigger: el, start: "top bottom", end: sel === ".rodape" ? "bottom bottom" : "top 42%", scrub: true } }
    );
  });

  const passosLis = $$(".passos li");
  const prancheta = $(".prancheta");
  const checks = $$("[data-check]");
  const selo = $(".prancheta-selo");
  if (passosLis.length && prancheta && checks.length) {
    const tlP = gsap.timeline({ scrollTrigger: { trigger: ".passos-secao", start: "top 40%", end: "bottom bottom", scrub: 0.28 } });
    tlP.fromTo(prancheta, { y: 42, rotation: 3 }, { y: 0, rotation: 0, duration: 0.9, ease: "power2.out" }, 0);
    passosLis.forEach((li, i) => tlP.to(li, { "--liga": 1, duration: 0.35 }, 0.12 + i * 0.95));
    checks.forEach((item, i) => tlP.to(item, { "--ok": 1, duration: 0.32 }, 0.28 + i * 0.56));
    if (selo) {
      tlP.fromTo(selo, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.32, ease: "back.out(1.8)" }, 2.45)
         .call(() => {
           if (tlP.scrollTrigger && tlP.scrollTrigger.direction > 0) {
             const r = selo.getBoundingClientRect();
             gsap.fromTo(prancheta, { y: 6 }, { y: 0, duration: 0.5, ease: "elastic.out(1.2, .35)" });
             window.Brasas && window.Brasas.faiscas(r.left + r.width / 2, r.top + r.height / 2, 24, { forca: 0.5, abre: 6.28 });
             window.Som && window.Som.carimbo();
           }
         }, null, 2.72);
    }
    tlP.to({}, { duration: 0.4 });
  }

  // ── 6. Perguntas elásticas + Formulário entrando ─────────────────────────
  $$(".pergunta").forEach((det) => {
    const sum = $("summary", det);
    const resp = $(".resposta", det);
    if (!sum || !resp) return;
    sum.addEventListener("click", (ev) => {
      ev.preventDefault();
      const abrir = !det.open || det.dataset.fechando;
      delete det.dataset.fechando;
      const h0 = det.open ? resp.offsetHeight : 0;
      abrir ? (det.open = true) : (det.dataset.fechando = "1");
      gsap.killTweensOf(resp);
      gsap.fromTo(resp, { height: h0 }, {
        height: abrir ? resp.scrollHeight : 0,
        duration: abrir ? 0.46 : 0.28,
        ease: abrir ? "back.out(1.25)" : "power2.in",
        onComplete: () => {
          resp.style.height = "";
          if (!abrir) { det.open = false; delete det.dataset.fechando; }
          ScrollTrigger.refresh();
        },
      });
    });
  });

  if ($(".form")) {
    gsap.from(".form", { y: 90, rotation: 2, duration: 0.9, ease: "back.out(1.4)", scrollTrigger: { trigger: ".form", start: "top 92%", once: true } });
  }

  addEventListener("resize", () => {
    if (innerWidth !== lastW) { lastW = innerWidth; rebuildFaixas(); }
  });
})();
