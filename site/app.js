/* Interações globais: rolagem suave, imã nos botões, menu, WhatsApp e formulário */
(() => {
  const S = window.SITE || {};
  const root = document.documentElement;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasHover = matchMedia("(hover: hover)").matches;

  let cancelScroll = null;
  window.Rolar = (alvo) => new Promise((done) => {
    const dest = Math.min(
      typeof alvo === "number" ? alvo : alvo.getBoundingClientRect().top + scrollY,
      root.scrollHeight - innerHeight
    );
    const y0 = scrollY;
    const dist = Math.abs(dest - y0);
    if (cancelScroll) cancelScroll();
    if (reduzir || !window.gsap || dist < 4) { scrollTo(0, dest); return done(); }
    const obj = { y: y0 };
    let fim = false;
    const evs = ["wheel", "touchstart", "keydown"];
    const parar = () => {
      if (fim) return;
      fim = true; cancelScroll = null; tw.kill();
      evs.forEach((e) => removeEventListener(e, parar));
      done();
    };
    const tw = gsap.to(obj, {
      y: dest,
      duration: Math.max(0.65, Math.min(2.0, dist / 3400)),
      ease: "power3.inOut",
      onUpdate: () => scrollTo(0, obj.y),
      onComplete: parar,
    });
    evs.forEach((e) => addEventListener(e, parar, { passive: true }));
    cancelScroll = parar;
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const alvo = document.querySelector(a.getAttribute("href"));
    if (!alvo) return;
    e.preventDefault();
    history.replaceState(null, "", a.getAttribute("href"));
    window.Rolar(alvo.id === "inicio" ? 0 : alvo).then(() => {
      if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
      alvo.style.outline = "none";
      alvo.focus({ preventScroll: true });
    });
  });

  // Onda de preenchimento no botão a partir da posição do cursor
  document.addEventListener("pointerover", (e) => {
    const b = e.target.closest && e.target.closest(".botao");
    if (!b || b.contains(e.relatedTarget)) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--bx", e.clientX - r.left + "px");
    b.style.setProperty("--by", e.clientY - r.top + "px");
  });

  // Efeito magnético + faíscas no clique
  if (hasHover && !reduzir && window.gsap) {
    document.querySelectorAll("[data-ima]").forEach((el) => {
      const qx = gsap.quickTo(el, "x", { duration: 0.45, ease: "elastic.out(1, .5)" });
      const qy = gsap.quickTo(el, "y", { duration: 0.45, ease: "elastic.out(1, .5)" });
      el.addEventListener("pointermove", (ev) => {
        const r = el.getBoundingClientRect();
        const cx = gsap.getProperty(el, "x") || 0;
        const cy = gsap.getProperty(el, "y") || 0;
        qx((ev.clientX - (r.left - cx + r.width / 2)) * 0.24);
        qy((ev.clientY - (r.top - cy + r.height / 2)) * 0.32);
      });
      el.addEventListener("pointerleave", () => { qx(0); qy(0); });
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest(".botao:not(:disabled)") && window.Brasas) {
      window.Brasas.faiscas(e.clientX, e.clientY, 16, { forca: 0.48, abre: 6.28 });
    }
  });

  // Botão de som esportivo (Web Audio API, desligado por padrão)
  const btnSom = document.querySelector(".som");
  if (btnSom) {
    if (!(window.AudioContext || window.webkitAudioContext)) btnSom.hidden = true;
    btnSom.addEventListener("click", () => {
      if (window.Som) btnSom.setAttribute("aria-pressed", String(window.Som.alternar()));
    });
  }

  // Pausar movimento (acessibilidade)
  const btnPausar = document.querySelector("[data-pausar]");
  if (btnPausar) {
    btnPausar.addEventListener("click", () => {
      const p = root.classList.toggle("pausado");
      btnPausar.setAttribute("aria-pressed", String(p));
      btnPausar.textContent = p ? "Ligar movimento" : "Pausar movimento";
      window.Brasas && window.Brasas.pausar(p);
    });
  }

  // Botão flutuante de WhatsApp: some sobre abertura, montador, vitrine, formulário e rodapé
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  const ocultarEm = [formEl, document.querySelector("#monte"), document.querySelector(".cine"), document.querySelector(".casa"), document.querySelector(".rodape")].filter(Boolean);
  const visiveis = new Set();
  const syncWhats = () => whats && whats.classList.toggle("visivel", !visiveis.size);
  const ioW = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
    syncWhats();
  }, { rootMargin: "-20% 0px -10% 0px" });
  ocultarEm.forEach((el) => ioW.observe(el));

  // Menu mobile com cortina animada
  const topo = document.querySelector(".topo");
  const menu = document.querySelector(".menu");
  const menuBtn = document.querySelector(".menu-botao");
  if (menu && menuBtn) {
    const toggle = (abrir) => {
      menu.classList.toggle("aberto", abrir);
      topo.classList.toggle("menu-aberto", abrir);
      menuBtn.setAttribute("aria-expanded", String(abrir));
      menuBtn.textContent = abrir ? "Fechar" : "Menu";
    };
    menuBtn.addEventListener("click", () => toggle(!menu.classList.contains("aberto")));
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => toggle(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("aberto")) { toggle(false); menuBtn.focus(); } });
    document.addEventListener("click", (e) => { if (menu.classList.contains("aberto") && !topo.contains(e.target)) toggle(false); });
  }

  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // Links de WhatsApp
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const url = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = url; a.target = "_blank"; a.rel = "noopener"; });
  }

  // Formulário → FormSubmit / Web3Forms
  if (formEl && S.contato) {
    const status = formEl.querySelector(".form-status");
    const submit = formEl.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };
    const validarCampo = (c) => {
      const val = c.value.trim();
      if (c.tagName === "SELECT") return c.validity.valid;
      if (c.type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
      if (c.type === "tel") return val.replace(/\D/g, "").length >= 10;
      return val.length > 1;
    };
    const marcar = (c, ok) => {
      c.closest(".campo")?.classList.toggle("erro", !ok);
      c.setAttribute("aria-invalid", String(!ok));
      if (c.nextElementSibling?.matches(".seletor-cine")) c.nextElementSibling.setAttribute("aria-invalid", String(!ok));
    };

    formEl.addEventListener("input", (e) => {
      if (e.target.required && e.target.getAttribute("aria-invalid") === "true" && validarCampo(e.target)) marcar(e.target, true);
    });

    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled || formEl.elements._honey?.value) return;
      const erros = [];
      formEl.querySelectorAll("[required]").forEach((c) => {
        if (c.matches(":disabled")) return;
        const ok = validarCampo(c);
        marcar(c, ok);
        if (!ok) erros.push(c);
      });
      if (erros.length) {
        avisar("Confira os campos destacados", "falha");
        erros[0].focus();
        return;
      }
      const dados = Object.fromEntries(new FormData(formEl));
      delete dados._honey;
      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      const url = S.contato.web3formsChave
        ? "https://api.web3forms.com/submit"
        : `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
      const corpo = S.contato.web3formsChave
        ? { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados }
        : { _subject: assunto, _template: "table", _captcha: "false", ...dados };

      submit.disabled = true;
      avisar("Enviando");
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(corpo) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        formEl.reset();
        avisar(S.contato.sucesso || "Recebemos seu contato", "ok");
      } catch (err) {
        console.warn("Falha no envio:", err);
        avisar(S.contato.falha || "Não foi possível enviar agora", "falha");
      } finally {
        submit.disabled = false;
      }
    });
  }
})();
