/* Montador Interativo de Sessão · Power Brain Performance Lab */
(() => {
  const S = window.SITE || {};
  const cfg = S.montador;
  const raiz = document.querySelector("#monte");
  if (!raiz || !cfg) return;

  const etapas = cfg.etapas;
  const elEtapas = raiz.querySelector(".etapas");
  const elCorpo = raiz.querySelector(".etapa-corpo");
  const elPalco = raiz.querySelector(".montador-palco");
  const elTotal = raiz.querySelector("[data-total-sessao]");
  const elSortear = raiz.querySelector("[data-sortear]");
  const elLeitor = raiz.querySelector(".leitor");
  const hotspots = [...raiz.querySelectorAll("[data-hotspot]")];
  const camadas = [...raiz.querySelectorAll("[data-camada]")];
  const elMapa = raiz.querySelector("[data-tilt]");

  const hudResumo = raiz.querySelector("[data-hud-resumo]");
  const hudAcesso = raiz.querySelector("[data-hud-acesso]");
  const mForca = raiz.querySelector("[data-m-forca]");
  const mCog = raiz.querySelector("[data-m-cog]");
  const mRec = raiz.querySelector("[data-m-rec]");
  const bForca = raiz.querySelector("[data-bar-forca]");
  const bCog = raiz.querySelector("[data-bar-cog]");
  const bRec = raiz.querySelector("[data-bar-rec]");

  // Ícones minimalistas para cada opção do montador
  const ICONES = {
    jovem: '<path d="M13 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-4 7 3-1 3 2 3-1M10 17l2-5 3 2 1 5"/>',
    adulto: '<path d="M6 12h12M4 9v6M20 9v6M7 7v10M17 7v10"/>',
    integrado: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
    fisico: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    cognitivo: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
    recovery: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10Z"/>',
    luzes: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    painel: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    trampolim: '<ellipse cx="12" cy="11" rx="9" ry="4"/><path d="M5 13v5M19 13v5M12 15v4"/>',
    esteira: '<path d="M4 17h14l2-4-5-1-3-6H8"/><circle cx="6" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/>',
    experimental: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    totalpass: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 12h10"/>',
    wellhub: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    particular: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  };

  const estado = {
    passo: 0,
    escolhas: { perfil: null, pilar: null, estacoes: [], acesso: null },
  };

  const buscarOpcao = (chave, id) => {
    const et = etapas.find((e) => e.chave === chave);
    return et ? et.opcoes.find((o) => o.id === id) : null;
  };

  const textoResumo = () => {
    const p = buscarOpcao("perfil", estado.escolhas.perfil);
    const pi = buscarOpcao("pilar", estado.escolhas.pilar);
    const ac = buscarOpcao("acesso", estado.escolhas.acesso);
    const ests = estado.escolhas.estacoes.map((id) => buscarOpcao("estacoes", id)?.nome).filter(Boolean);
    return [
      "Olá! Montei minha sessão no site da Power Brain Performance:",
      p ? `• Perfil: ${p.nome}` : null,
      pi ? `• Pilar: ${pi.nome}` : null,
      ests.length ? `• Estações: ${ests.join(", ")}` : null,
      ac ? `• Acesso: ${ac.nome}` : null,
      "Quais horários têm vaga (turma até 4 pessoas)?",
    ].filter(Boolean).join("\n");
  };

  const linkWhats = () => {
    const num = String((S.whatsapp && S.whatsapp.numero) || "5511983723590").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(textoResumo())}`;
  };

  const contarPreenchidos = () => {
    let n = 0;
    if (estado.escolhas.perfil) n++;
    if (estado.escolhas.pilar) n++;
    if (estado.escolhas.estacoes.length) n++;
    if (estado.escolhas.acesso) n++;
    return n;
  };

  // Calcula distribuição visual da sessão entre os 3 pilares (Força / Cognição / Recovery)
  const calcularDistribuicao = () => {
    let f = 35, c = 35, r = 30;
    const { perfil, pilar, estacoes } = estado.escolhas;
    if (perfil === "jovem") { c += 12; f += 5; }
    if (perfil === "adulto") { f += 12; r += 8; }
    if (pilar === "fisico") { f += 38; c += 5; r += 5; }
    if (pilar === "cognitivo") { c += 42; f += 8; }
    if (pilar === "recovery") { r += 48; f -= 10; }
    if (pilar === "integrado") { f += 22; c += 22; r += 20; }
    if (estacoes.includes("luzes")) c += 16;
    if (estacoes.includes("painel")) c += 18;
    if (estacoes.includes("trampolim")) { c += 10; r += 12; }
    if (estacoes.includes("esteira")) f += 20;
    const clampP = (v) => Math.max(15, Math.min(98, Math.round(v)));
    return { forca: clampP(f), cog: clampP(c), rec: clampP(r) };
  };

  const dispararFaisca = (forca = 0.7) => {
    if (!window.Brasas || !elPalco) return;
    const r = elPalco.getBoundingClientRect();
    window.Brasas.faiscas(r.left + r.width * 0.5, r.top + r.height * 0.52, Math.round(18 + 38 * forca), {
      forca, largura: r.width * 0.22, chao: r.bottom - 20, abre: 2.4,
    });
  };

  const renderPalco = (animar = false) => {
    const p = buscarOpcao("perfil", estado.escolhas.perfil);
    const pi = buscarOpcao("pilar", estado.escolhas.pilar);
    const ac = buscarOpcao("acesso", estado.escolhas.acesso);
    const ests = estado.escolhas.estacoes.map((id) => buscarOpcao("estacoes", id)?.nome).filter(Boolean);

    hotspots.forEach((h) => {
      const ativo = estado.escolhas.estacoes.includes(h.dataset.hotspot);
      h.classList.toggle("ativo", ativo);
      h.setAttribute("aria-pressed", String(ativo));
    });
    camadas.forEach((img) => {
      const ativa = estado.escolhas.estacoes.includes(img.dataset.camada);
      img.classList.toggle("ativa", ativa);
    });

    if (elTotal) {
      elTotal.textContent = `${contarPreenchidos()}/4`;
      elTotal.classList.remove("mudou");
      void elTotal.offsetWidth;
      elTotal.classList.add("mudou");
    }

    // Atualiza HUD de telemetria + resumo em linha única
    const partes = [p?.nome, pi?.nome, ests.length ? ests.join(" + ") : null].filter(Boolean);
    if (hudResumo) hudResumo.textContent = partes.length ? partes.join(" · ") : "Escolha seu perfil para calibrar a sessão";
    if (hudAcesso) hudAcesso.textContent = ac ? ac.nome : "Até 4 vagas";

    const dist = calcularDistribuicao();
    if (mForca) mForca.textContent = `${dist.forca}%`;
    if (mCog) mCog.textContent = `${dist.cog}%`;
    if (mRec) mRec.textContent = `${dist.rec}%`;
    if (bForca) bForca.style.transform = `scaleX(${(dist.forca / 100).toFixed(3)})`;
    if (bCog) bCog.style.transform = `scaleX(${(dist.cog / 100).toFixed(3)})`;
    if (bRec) bRec.style.transform = `scaleX(${(dist.rec / 100).toFixed(3)})`;

    // Espelha o protocolo montado na prancheta tática abaixo
    const fichaSub = document.querySelector("[data-ficha-sub]");
    const fichaAcesso = document.querySelector("[data-ficha-acesso]");
    if (fichaSub) {
      const sub = [p?.nome, pi?.nome].filter(Boolean);
      fichaSub.textContent = sub.length ? sub.join(" · ") : "Sessão integrada · Tatuapé";
    }
    if (fichaAcesso) {
      fichaAcesso.textContent = ac ? `Acesso: ${ac.nome}` : "TotalPass · Wellhub · Direto";
    }

    if (animar && elMapa) {
      elMapa.classList.remove("pulso-scan");
      void elMapa.offsetWidth;
      elMapa.classList.add("pulso-scan");
    }
  };

  const renderEtapas = () => {
    elEtapas.innerHTML = "";
    const nomes = [...etapas.map((e) => e.titulo), "Resumo"];
    nomes.forEach((nome, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = nome;
      const feita = idx < etapas.length && (
        etapas[idx].tipo === "multipla" ? estado.escolhas[etapas[idx].chave].length > 0 : !!estado.escolhas[etapas[idx].chave]
      );
      if (feita) btn.classList.add("feita");
      if (idx === estado.passo) btn.setAttribute("aria-current", "step");
      btn.addEventListener("click", () => irPara(idx));
      li.append(btn);
      elEtapas.append(li);
    });
  };

  const renderCorpo = () => {
    raiz.dataset.passo = String(estado.passo);
    elCorpo.classList.remove("etapa-nova");
    void elCorpo.offsetWidth;
    elCorpo.classList.add("etapa-nova");

    const tituloPalavra = estado.passo < etapas.length ? etapas[estado.passo].titulo : "Pronto";
    raiz.dispatchEvent(new CustomEvent("montador:etapa", { detail: { titulo: tituloPalavra } }));

    if (estado.passo >= etapas.length) {
      const p = buscarOpcao("perfil", estado.escolhas.perfil);
      const pi = buscarOpcao("pilar", estado.escolhas.pilar);
      const ac = buscarOpcao("acesso", estado.escolhas.acesso);
      const ests = estado.escolhas.estacoes.map((id) => buscarOpcao("estacoes", id)?.nome).filter(Boolean);

      elCorpo.innerHTML = `
        <div class="etapa-titulo">
          <h3>Protocolo calibrado</h3>
          <p>Turma até 4 pessoas</p>
        </div>
        <ul class="resumo">
          <li><span>Perfil</span><span>${p ? p.nome : "A definir"}</span></li>
          <li><span>Pilar</span><span>${pi ? pi.nome : "Sessão Integrada"}</span></li>
          <li><span>Estações</span><span>${ests.length ? ests.join(", ") : "Avaliação na hora"}</span></li>
          <li><span>Acesso</span><span>${ac ? ac.nome : "Aula Experimental"}</span></li>
        </ul>
        <div class="etapa-nav">
          <button type="button" class="botao botao--secundario" data-voltar>Voltar</button>
          <a class="botao" target="_blank" rel="noopener" href="${linkWhats()}" data-ima>Agendar no WhatsApp</a>
        </div>
        <button type="button" class="link-botao" data-copiar-resumo>Copiar resumo do treino</button>
      `;
      elCorpo.querySelector("[data-voltar]").addEventListener("click", () => irPara(estado.passo - 1));
      const btnCop = elCorpo.querySelector("[data-copiar-resumo]");
      btnCop.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(textoResumo());
          btnCop.textContent = "Resumo copiado";
          setTimeout(() => (btnCop.textContent = "Copiar resumo do treino"), 2200);
        } catch {}
      });
      return;
    }

    const et = etapas[estado.passo];
    const htmlOps = et.opcoes.map((op, i) => {
      const ativo = et.tipo === "multipla"
        ? estado.escolhas[et.chave].includes(op.id)
        : estado.escolhas[et.chave] === op.id;
      const ico = ICONES[op.id] || ICONES.integrado;
      return `
        <button type="button" class="opcao" style="--i:${i}" data-op="${op.id}" aria-pressed="${ativo}">
          <span class="opcao-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</svg></span>
          <span class="opcao-marca" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 4 4L19 6"/></svg></span>
          <div class="opcao-linha">
            <span class="opcao-nome">${op.nome}</span>
            <span class="opcao-preco">${op.tag}</span>
          </div>
          <span class="opcao-detalhe">${op.detalhe}</span>
        </button>
      `;
    }).join("");

    elCorpo.innerHTML = `
      <div class="etapa-titulo">
        <h3>${et.titulo}</h3>
        <p>${et.sub}</p>
      </div>
      <div class="opcoes">${htmlOps}</div>
      <div class="etapa-nav">
        ${estado.passo > 0 ? '<button type="button" class="botao botao--secundario" data-voltar>Voltar</button>' : ""}
        <button type="button" class="botao" data-avancar>${estado.passo === etapas.length - 1 ? "Ver protocolo" : "Próximo passo"}</button>
      </div>
    `;

    elCorpo.querySelectorAll("[data-op]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.op;
        if (et.tipo === "multipla") {
          const arr = estado.escolhas[et.chave];
          const pos = arr.indexOf(id);
          if (pos >= 0) arr.splice(pos, 1);
          else if (arr.length < (et.max || 4)) arr.push(id);
        } else {
          estado.escolhas[et.chave] = id;
          // Ao escolher o Pilar pela primeira vez, já pousa na pista a estação característica dele
          if (et.chave === "pilar" && estado.escolhas.estacoes.length === 0) {
            const sugestao = { fisico: ["esteira"], cognitivo: ["luzes"], recovery: ["trampolim"], integrado: ["painel", "luzes"] };
            if (sugestao[id]) estado.escolhas.estacoes = [...sugestao[id]];
          }
        }
        renderEtapas();
        renderCorpo();
        renderPalco(true);
        dispararFaisca(0.6);
        window.Som && window.Som.bip(et.tipo === "multipla" ? 960 : 780, 0.085);
        if (elLeitor) elLeitor.textContent = `${et.titulo} atualizado`;
      });
    });

    const btnVoltar = elCorpo.querySelector("[data-voltar]");
    btnVoltar && btnVoltar.addEventListener("click", () => irPara(estado.passo - 1));
    elCorpo.querySelector("[data-avancar]").addEventListener("click", () => irPara(estado.passo + 1));
  };

  const irPara = (idx) => {
    estado.passo = Math.max(0, Math.min(etapas.length, idx));
    renderEtapas();
    renderCorpo();
  };

  const sortear = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    estado.escolhas.perfil = pick(etapas[0].opcoes).id;
    estado.escolhas.pilar = pick(etapas[1].opcoes).id;
    const shuf = [...etapas[2].opcoes].sort(() => Math.random() - 0.5);
    estado.escolhas.estacoes = shuf.slice(0, 2).map((o) => o.id);
    estado.escolhas.acesso = pick(etapas[3].opcoes).id;
    estado.passo = etapas.length;
    renderEtapas();
    renderCorpo();
    renderPalco(true);
    dispararFaisca(0.95);
    window.Som && window.Som.impacto(0.8);
  };

  elSortear && elSortear.addEventListener("click", sortear);

  // Cliques diretos nos pontos técnicos da estação
  hotspots.forEach((h) => {
    h.addEventListener("click", () => {
      const id = h.dataset.hotspot;
      const arr = estado.escolhas.estacoes;
      const pos = arr.indexOf(id);
      if (pos >= 0) arr.splice(pos, 1);
      else if (arr.length < 4) arr.push(id);
      estado.passo = 2;
      renderEtapas();
      renderCorpo();
      renderPalco(true);
      const r = h.getBoundingClientRect();
      window.Brasas && window.Brasas.faiscas(r.left + r.width / 2, r.top + r.height / 2, 24, { forca: 0.55, abre: 6.28 });
      window.Som && window.Som.bip(1040, 0.09);
    });
  });

  // Inclinação 3D sutil da estação seguindo o mouse
  if (elMapa && elPalco && matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elPalco.addEventListener("pointermove", (e) => {
      const r = elPalco.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      elMapa.style.setProperty("--ry", (nx * 9).toFixed(2) + "deg");
      elMapa.style.setProperty("--rx", (-ny * 7).toFixed(2) + "deg");
    }, { passive: true });
    elPalco.addEventListener("pointerleave", () => {
      elMapa.style.setProperty("--ry", "0deg");
      elMapa.style.setProperty("--rx", "0deg");
    });
  }

  // Botões "Montar esta sessão" vindos dos painéis coloridos (.casa)
  document.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-preset]");
    if (!btn) return;
    const pre = S.presets && S.presets[btn.dataset.preset];
    if (!pre) return;
    estado.escolhas = {
      perfil: pre.perfil,
      pilar: pre.pilar,
      estacoes: [...pre.estacoes],
      acesso: pre.acesso,
    };
    estado.passo = etapas.length;
    renderEtapas();
    renderCorpo();
    renderPalco(true);
    dispararFaisca(0.95);
    window.Som && window.Som.impacto(0.8);
    window.Rolar ? window.Rolar(raiz) : raiz.scrollIntoView({ behavior: "smooth" });
  });

  window.Montador = { sortear, irPara, estado, resumo: textoResumo, preenchidos: contarPreenchidos };
  renderEtapas();
  renderCorpo();
  renderPalco(false);
})();
