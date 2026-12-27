(() => {
  const S = window.SITE || {};
  const html = document.documentElement;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = () => innerWidth <= 900;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const faixa = (p, de, ate) => suave(clamp((p - de) / (ate - de)));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ── Rolagem suave apenas em cliques de âncora ────────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (ev) => {
      const id = a.getAttribute("href");
      if (!id || id.length < 2) return;
      const alvo = document.querySelector(id);
      if (!alvo) return;
      ev.preventDefault();
      alvo.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
    });
  });

  /* ── Botões com preenchimento circular seguindo o cursor (data-ima) ───── */
  document.querySelectorAll(".botao").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty("--bx", `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      btn.style.setProperty("--by", `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
    });
  });

  /* ── Menu Mobile ──────────────────────────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const menu = document.getElementById("menu");
  const menuBtn = document.querySelector(".menu-botao");
  if (menuBtn && menu) {
    const fecharMenu = () => {
      menu.classList.remove("aberto");
      topo.classList.remove("menu-aberto");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.textContent = "Menu";
    };
    menuBtn.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      topo.classList.toggle("menu-aberto", abrir);
      menuBtn.setAttribute("aria-expanded", String(abrir));
      menuBtn.textContent = abrir ? "Fechar" : "Menu";
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fecharMenu));
  }

  /* ═══════════════════════════════════════════════════════════════════════
     1. ABERTURA COREOGRAFADA (#inicio.cine): troca de cena + cor + frames
     ═══════════════════════════════════════════════════════════════════════ */
  const cine = document.querySelector(".cine");
  const cinePalco = cine && cine.querySelector(".cine-palco");
  const canvas = cine && cine.querySelector(".cine-canvas");
  const cenas = cine ? [...cine.querySelectorAll(".cena")] : [];
  const guia = cine && cine.querySelector(".cine-guia i");

  let quadros = [];
  let totalFrames = 0;
  let desenhado = -1;
  let ctx = null;

  if (cine && canvas && S.frames && S.frames.total) {
    ctx = canvas.getContext("2d");
    totalFrames = S.frames.total;
    quadros = new Array(totalFrames);
    const padrao = celular() ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (desenhado === -1) desenharFrame(0, true); };
      return (quadros[i] = img);
    };

    carregar(0);
    if (!reduzir) {
      // Carrega 1 a cada 4 frames para textura atmosférica leve e rápida
      const fila = [];
      for (let i = 0; i < totalFrames; i += 3) fila.push(i);
      let k = 0;
      const lote = () => {
        for (let n = 0; n < 4 && k < fila.length; n++) carregar(fila[k++]);
        if (k < fila.length) setTimeout(lote, 55);
      };
      setTimeout(lote, 250);
    }
  }

  const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
  const maisProximo = (i) => {
    for (let d = 0; d < totalFrames; d++) {
      if (pronto(i - d)) return i - d;
      if (pronto(i + d)) return i + d;
    }
    return -1;
  };

  function ajustarCanvas() {
    if (!canvas) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    desenhado = -1;
  }

  function desenharFrame(i, forcar) {
    if (!ctx || !totalFrames) return;
    const j = maisProximo(i);
    if (j < 0 || (j === desenhado && !forcar)) return;
    const img = quadros[j];
    const cw = canvas.width, ch = canvas.height;
    const esc = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * esc, h = img.naturalHeight * esc;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    desenhado = j;
  }

  let heroCorAtual = "noturno";
  function atualizarCine() {
    if (!cine || !cinePalco) return;
    const r = cine.getBoundingClientRect();
    const curso = Math.max(1, cine.offsetHeight - innerHeight);
    const p = clamp(-r.top / curso);

    if (guia) guia.style.setProperty("--guia", Math.max(0.08, p).toFixed(3));
    if (totalFrames) desenharFrame(Math.round(p * (totalFrames - 1)));

    let indiceAtivo = 0;
    cenas.forEach((c, idx) => {
      const de = parseFloat(c.dataset.de || 0);
      const ate = parseFloat(c.dataset.ate || 1);
      const on = p >= de && (p < ate || (ate >= 1 && p >= 1));
      c.classList.toggle("ativo", on);
      if (on) indiceAtivo = idx;
    });

    cinePalco.dataset.cena = String(indiceAtivo);
    heroCorAtual = cenas[indiceAtivo]?.dataset.cor || "noturno";
  }

  /* ═══════════════════════════════════════════════════════════════════════
     2. FAIXAS CRUZADAS CINÉTICAS (.faixas)
     ═══════════════════════════════════════════════════════════════════════ */
  const faixas = [...document.querySelectorAll("[data-faixa]")];
  function atualizarFaixas() {
    for (const f of faixas) {
      const r = f.getBoundingClientRect();
      if (r.bottom < -120 || r.top > innerHeight + 120) continue;
      const dir = parseFloat(f.dataset.faixa || 1);
      const trilho = f.querySelector(".faixa-trilho");
      if (!trilho) continue;
      const prog = (innerHeight - r.top) / (innerHeight + r.height);
      const desloc = (prog - 0.5) * 220 * dir;
      trilho.style.transform = `translate3d(${desloc.toFixed(1)}px, 0, 0)`;
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     3. VITRINE STICKY COM TROCA DE CORES DE TELA CHEIA (#metodologia.casa)
     ═══════════════════════════════════════════════════════════════════════ */
  const casa = document.querySelector(".casa");
  const casaPalco = casa && casa.querySelector(".casa-palco");
  const portal = casa && casa.querySelector(".portal");
  const portalBarra = casa && casa.querySelector(".portal-barra");
  const paineis = casa ? [...casa.querySelectorAll(".painel-cor")] : [];
  const abasWrap = casa && casa.querySelector(".casa-abas");
  const abas = casa ? [...casa.querySelectorAll(".casa-abas button")] : [];

  // Pontos de início de cada um dos 4 painéis no progresso [0..1] da seção .casa
  const marcos = [0.14, 0.36, 0.58, 0.80];
  let casaCorAtual = "noturno";

  if (abas.length && casa) {
    abas.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        const curso = casa.offsetHeight - innerHeight;
        const alvoP = marcos[idx] + 0.11;
        window.scrollTo({ top: casa.offsetTop + curso * alvoP, behavior: "smooth" });
      });
    });
  }

  function atualizarCasa() {
    if (!casa || !casaPalco) return;
    const r = casa.getBoundingClientRect();
    const curso = Math.max(1, casa.offsetHeight - innerHeight);
    const p = clamp(-r.top / curso);

    // Animação do Portal inicial (0 -> 0.18)
    if (portal) {
      const pPortal = faixa(p, 0, 0.16);
      if (portalBarra) portalBarra.style.setProperty("--barra-s", lerp(0.14, 1, pPortal).toFixed(3));
      const saida = faixa(p, 0.12, 0.24);
      portal.style.opacity = (1 - saida).toFixed(3);
      portal.style.transform = `translate3d(0, ${(-saida * 60).toFixed(1)}px, 0) scale(${lerp(1, 0.94, saida).toFixed(3)})`;
    }

    let ativo = -1;
    paineis.forEach((painel, i) => {
      const inicio = marcos[i];
      const entrada = faixa(p, inicio, inicio + 0.10);

      if (entrada <= 0.001) {
        painel.style.visibility = "hidden";
        painel.style.clipPath = "inset(100% 0% 0% 0%)";
      } else {
        painel.style.visibility = "visible";
        const topoClip = (1 - entrada) * 100;
        const canto = Math.round((1 - entrada) * 44);
        painel.style.clipPath = entrada >= 0.998
          ? "none"
          : `inset(${topoClip.toFixed(2)}% 0% 0% 0% round ${canto}px ${canto}px 0 0)`;
        ativo = i;

        // Parallax interno suave do título e da imagem sem fundo
        const fim = i < marcos.length - 1 ? marcos[i + 1] + 0.10 : 1;
        const interno = clamp((p - inicio) / (fim - inicio));
        const arte = painel.querySelector(".painel-arte");
        const nome = painel.querySelector(".painel-nome");
        if (arte && !celular()) {
          const yArte = lerp(36, -18, interno);
          arte.style.transform = `translate3d(-50%, ${yArte.toFixed(1)}px, 0)`;
        } else if (arte) {
          arte.style.transform = "translate3d(-50%, 0, 0)";
        }
        if (nome) {
          const yNome = lerp(28, -12, interno);
          nome.style.transform = `translate3d(0, ${yNome.toFixed(1)}px, 0)`;
        }
      }
    });

    casaCorAtual = ativo >= 0 ? (paineis[ativo].dataset.cor || "noturno") : "noturno";
    casaPalco.dataset.cor = casaCorAtual;

    if (abasWrap) {
      abasWrap.classList.toggle("visivel", ativo >= 0 && p < 0.99);
      abas.forEach((b, i) => b.setAttribute("aria-current", String(i === ativo)));
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     4. MANIFESTO QUE ACENDE PALAVRA POR PALAVRA (.frase)
     ═══════════════════════════════════════════════════════════════════════ */
  const fraseEl = document.querySelector("[data-acender]");
  const fraseSec = fraseEl && fraseEl.closest(".frase");
  let palavrasFrase = [];
  if (fraseEl) {
    const especiais = /^(músculo\.|quatro|horário|repetição|perto\.)$/i;
    palavrasFrase = fraseEl.textContent.trim().split(/\s+/).map((w) => {
      const sp = document.createElement("span");
      sp.className = `pl${especiais.test(w) ? " destaque" : ""}`;
      sp.textContent = w;
      return sp;
    });
    fraseEl.textContent = "";
    palavrasFrase.forEach((sp, idx) => {
      if (idx > 0) fraseEl.append(" ");
      fraseEl.appendChild(sp);
    });
  }

  function atualizarFrase() {
    if (!fraseSec || !palavrasFrase.length) return;
    const r = fraseSec.getBoundingClientRect();
    const p = reduzir ? 1 : clamp((-r.top + innerHeight * 0.35) / (fraseSec.offsetHeight - innerHeight * 0.7));
    const acesas = Math.round(p * palavrasFrase.length);
    palavrasFrase.forEach((sp, i) => sp.classList.toggle("acesa", i < acesas));
  }

  /* ═══════════════════════════════════════════════════════════════════════
     5. BLOCO CLARO EXPANSIVO (.bloco-claro) & NÚMEROS DE MODALIDADES
     ═══════════════════════════════════════════════════════════════════════ */
  const blocoClaro = document.querySelector(".bloco-claro");
  const passosItens = [...document.querySelectorAll("[data-passo-item]")];

  function atualizarBlocoClaro() {
    if (blocoClaro && !reduzir && !celular()) {
      const r = blocoClaro.getBoundingClientRect();
      // Expande de card arredondado para largura 100% ao entrar na tela (estilo La Brasa)
      const entrada = faixa(innerHeight - r.top, 40, innerHeight * 0.72);
      const lateral = (1 - entrada) * 7.5;
      const raio = Math.round((1 - entrada) * 56);
      blocoClaro.style.clipPath = entrada >= 0.995
        ? "none"
        : `inset(0% ${lateral.toFixed(2)}% 0% ${lateral.toFixed(2)}% round ${raio}px ${raio}px 0 0)`;
    } else if (blocoClaro) {
      blocoClaro.style.clipPath = "none";
    }

    for (const li of passosItens) {
      const r = li.getBoundingClientRect();
      const centro = r.top + r.height * 0.5;
      const dist = Math.abs(centro - innerHeight * 0.52);
      const liga = clamp(1 - dist / (innerHeight * 0.42));
      li.style.setProperty("--liga", liga.toFixed(3));
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     6. COR ADAPTATIVA DO TOPO (html[data-topo]) & WHATSAPP
     ═══════════════════════════════════════════════════════════════════════ */
  const whats = document.querySelector(".whats");
  const secoesTopo = [
    { el: cine, cor: () => heroCorAtual },
    { el: document.getElementById("sobre"), cor: () => "noturno" },
    { el: casa, cor: () => casaCorAtual },
    { el: fraseSec, cor: () => "noturno" },
    { el: blocoClaro, cor: () => "gelo" },
    { el: document.getElementById("contato"), cor: () => "noturno" },
    { el: document.querySelector(".rodape"), cor: () => "eletrico" },
  ].filter((s) => s.el);

  let formVisivel = false;
  const formEl = document.querySelector(".form");
  if (formEl) {
    new IntersectionObserver(([e]) => { formVisivel = e.isIntersecting; }).observe(formEl);
  }

  function atualizarTopo() {
    if (scrollY < 32) html.setAttribute("data-livre", "");
    else html.removeAttribute("data-livre");

    const yRef = 52;
    let temaTopo = "noturno";
    for (const s of secoesTopo) {
      const r = s.el.getBoundingClientRect();
      if (r.top <= yRef && r.bottom > yRef) {
        temaTopo = s.cor();
        break;
      }
    }
    if (html.dataset.topo !== temaTopo) html.dataset.topo = temaTopo;

    if (whats) {
      whats.classList.toggle("visivel", scrollY > innerHeight * 0.45 && !formVisivel);
    }
  }

  /* ── Loop unificado vinculado ao scroll / resize ──────────────────────── */
  let agendado = false;
  function tick() {
    agendado = false;
    atualizarCine();
    atualizarFaixas();
    atualizarCasa();
    atualizarFrase();
    atualizarBlocoClaro();
    atualizarTopo();
  }
  function aoRolar() {
    if (!agendado) {
      agendado = true;
      requestAnimationFrame(tick);
    }
  }

  addEventListener("scroll", aoRolar, { passive: true });
  addEventListener("resize", () => { ajustarCanvas(); aoRolar(); });
  ajustarCanvas();
  tick();

  /* ── Revelação suave ao entrar na tela ────────────────────────────────── */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visto");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));

  document.querySelectorAll("[data-ano]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ── Links de WhatsApp ────────────────────────────────────────────────── */
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const whatsUrl = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    if (whats) whats.href = whatsUrl;
    document.querySelectorAll("[data-whats-link]").forEach((a) => {
      a.href = whatsUrl;
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ── Formulário de contato funcional ──────────────────────────────────── */
  if (formEl && S.contato) {
    const status = formEl.querySelector(".form-status");
    const botao = formEl.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => {
      status.textContent = txt;
      status.className = `form-status campo--inteiro ${tipo || ""}`;
    };

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (formEl.elements._honey && formEl.elements._honey.value) return;

      let valido = true;
      formEl.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email"
          ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value)
          : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Confira os campos destacados.", "falha");

      const dados = Object.fromEntries(new FormData(formEl));
      delete dados._honey;
      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      let url, corpo;
      if (S.contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        corpo = { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar("Enviando…");
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(corpo),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        formEl.reset();
        avisar("Recebemos seu contato! Em breve retornamos com os horários.", "ok");
      } catch (e) {
        console.warn("Falha no envio:", e);
        avisar("Não foi possível enviar agora. Chame direto no botão de WhatsApp.", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();
