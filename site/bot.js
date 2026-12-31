/* Assistente personalizado Power Brain Performance integrado ao CRM */
(() => {
  const S = window.SITE || {};
  const CRM = S.crm || {};
  const API_BASE = (CRM.apiBase || "/api/crm").replace(/\/+$/, "");
  const WA_NUM = String((S.whatsapp && S.whatsapp.numero) || "5511983723590").replace(/\D/g, "");
  const LOGO_SRC = CRM.logo || "assets/logo-alpha.png";
  const BOT_NOME = CRM.nomeBot || "Power Brain";
  const BOT_SUB = CRM.subtitulo || "Assistente · Agenda em tempo real";
  const ATRASO_RESPOSTA_MS = 3000;

  const trigger = document.querySelector("[data-bot-trigger]");
  if (!trigger) return;

  // ── Utilitários de data/hora (fuso São Paulo) e telefone BR ───────────────
  const saudacao = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  const hojeIsoSP = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const m = {};
    parts.forEach((p) => { if (p.type !== "literal") m[p.type] = p.value; });
    return `${m.year}-${m.month}-${m.day}`;
  };

  const somarDiasIso = (iso, dias) => {
    const [y, mo, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, mo - 1, d + dias));
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  };

  const formatarDataBR = (iso) => {
    const [y, mo, d] = String(iso || "").split("-");
    return y && mo && d ? `${d}/${mo}/${y}` : iso;
  };

  const rotuloDataCurto = (iso, offset) => {
    const [, mo, d] = iso.split("-");
    if (offset === 0) return { topo: "Hoje", sub: `${d}/${mo}` };
    if (offset === 1) return { topo: "Amanhã", sub: `${d}/${mo}` };
    const [y] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, Number(mo) - 1, Number(d), 12));
    const sem = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" })
      .format(dt)
      .replace(".", "");
    return { topo: sem.charAt(0).toUpperCase() + sem.slice(1), sub: `${d}/${mo}` };
  };

  const mascaraTelefone = (raw) => {
    const d = String(raw || "").replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };

  const escapar = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const obterUtms = () => {
    const q = new URLSearchParams(location.search);
    return {
      utmSource: q.get("utm_source") || "site_power_brain_bot",
      utmMedium: q.get("utm_medium") || "",
      utmCampaign: q.get("utm_campaign") || "",
      utmContent: q.get("utm_content") || "",
      gclid: q.get("gclid") || "",
    };
  };

  const montarLinkWhatsFallback = (lead) => {
    const linhas = [
      `Olá! Sou ${lead.nome || "um visitante"} e falei com o assistente do site da Power Brain Performance.`,
      lead.servico ? `• Interesse: ${lead.servico}` : null,
      lead.data && lead.horario ? `• Pré-reserva: ${formatarDataBR(lead.data)} às ${lead.horario}` : null,
      lead.notas ? `• Observações: ${lead.notas}` : null,
    ].filter(Boolean);
    return `https://wa.me/${WA_NUM}?text=${encodeURIComponent(linhas.join("\n"))}`;
  };

  // ── Construção do DOM do widget ───────────────────────────────────────────
  const backdrop = document.createElement("div");
  backdrop.className = "pb-bot-backdrop";
  backdrop.hidden = true;

  const janela = document.createElement("section");
  janela.id = "pb-bot-janela";
  janela.className = "pb-bot";
  janela.setAttribute("role", "dialog");
  janela.setAttribute("aria-modal", "false");
  janela.setAttribute("aria-label", `Assistente ${BOT_NOME}`);
  janela.hidden = true;

  janela.innerHTML = `
    <header class="pb-bot-topo">
      <div class="pb-bot-ident">
        <div class="pb-bot-avatar">
          <img src="${escapar(LOGO_SRC)}" alt="Logo ${escapar(BOT_NOME)}" width="36" height="36">
          <span class="pb-bot-online" aria-hidden="true"></span>
        </div>
        <div>
          <h2 class="pb-bot-nome">${escapar(BOT_NOME)}</h2>
          <p class="pb-bot-sub">${escapar(BOT_SUB)}</p>
        </div>
      </div>
      <div class="pb-bot-acoes">
        <button type="button" class="pb-bot-ico" data-bot-reiniciar title="Reiniciar conversa" aria-label="Reiniciar conversa">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
        <button type="button" class="pb-bot-ico" data-bot-fechar title="Fechar assistente" aria-label="Fechar assistente">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </header>

    <div class="pb-bot-corpo" data-bot-corpo>
      <div class="pb-bot-msgs" data-bot-msgs aria-live="polite"></div>
      <div class="pb-bot-stage" data-bot-stage></div>
    </div>

    <form class="pb-bot-barra" data-bot-form hidden>
      <input type="text" class="pb-bot-input" data-bot-input autocomplete="off" placeholder="Digite sua resposta...">
      <button type="submit" class="pb-bot-enviar" data-bot-enviar aria-label="Enviar resposta">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9l20-7Z"/></svg>
      </button>
    </form>

    <footer class="pb-bot-rodape">
      <span>Power Brain Performance · Rua Itapura, 756 · Tatuapé</span>
    </footer>
  `;

  document.body.appendChild(backdrop);
  document.body.appendChild(janela);

  const elCorpo = janela.querySelector("[data-bot-corpo]");
  const elSub = janela.querySelector(".pb-bot-sub");
  const elMsgs = janela.querySelector("[data-bot-msgs]");
  const elStage = janela.querySelector("[data-bot-stage]");
  const elForm = janela.querySelector("[data-bot-form]");
  const elInput = janela.querySelector("[data-bot-input]");
  const elEnviar = janela.querySelector("[data-bot-enviar]");
  const btnFechar = janela.querySelector("[data-bot-fechar]");
  const btnReiniciar = janela.querySelector("[data-bot-reiniciar]");

  // ── Estado da conversa ────────────────────────────────────────────────────
  const st = {
    aberto: false,
    iniciado: false,
    passo: "idle",
    crmConfig: null,
    carregandoConfig: false,
    lead: {
      servico: "",
      nome: "",
      telefone: "",
      data: "",
      periodo: "Todos",
      horario: "",
      notas: "",
      protocoloMontador: "",
    },
    horarios: [],
    whatsappUrl: "",
    leadId: "",
    promessaCaptura: null,
    runId: 0,
  };

  const somClique = () => { try { window.Som && window.Som.clique(); } catch {} };

  const rolarFim = () => {
    requestAnimationFrame(() => {
      elCorpo.scrollTo({ top: elCorpo.scrollHeight, behavior: "smooth" });
    });
  };

  const addMsg = (de, texto) => {
    const item = document.createElement("div");
    item.className = `pb-msg pb-msg--${de}`;
    if (de === "bot") {
      item.innerHTML = `
        <span class="pb-msg-ico" aria-hidden="true"><img src="${escapar(LOGO_SRC)}" alt="" width="22" height="22"></span>
        <div class="pb-msg-bolha">${escapar(texto).replace(/\n/g, "<br>")}</div>
      `;
    } else {
      item.innerHTML = `<div class="pb-msg-bolha">${escapar(texto).replace(/\n/g, "<br>")}</div>`;
    }
    elMsgs.appendChild(item);
    rolarFim();
    return item;
  };

  const mostrarDigitando = (ativo) => {
    const atual = elMsgs.querySelector(".pb-digitando");
    if (elSub) {
      elSub.textContent = ativo ? "Digitando..." : BOT_SUB;
      elSub.classList.toggle("is-digitando", !!ativo);
    }
    if (!ativo) { if (atual) atual.remove(); return; }
    if (atual) return;
    const el = document.createElement("div");
    el.className = "pb-msg pb-msg--bot pb-digitando";
    el.innerHTML = `
      <span class="pb-msg-ico" aria-hidden="true"><img src="${escapar(LOGO_SRC)}" alt="" width="22" height="22"></span>
      <div class="pb-msg-bolha pb-dots" aria-label="Digitando"><i></i><i></i><i></i></div>
    `;
    elMsgs.appendChild(el);
    rolarFim();
  };

  const botFalar = async (texto, atraso = ATRASO_RESPOSTA_MS, runId = st.runId) => {
    mostrarDigitando(true);
    await new Promise((r) => setTimeout(r, atraso));
    if (runId !== st.runId) return;
    mostrarDigitando(false);
    addMsg("bot", texto);
  };

  const configurarBarra = (visivel, opts = {}) => {
    elForm.hidden = !visivel;
    if (!visivel) {
      elInput.value = "";
      return;
    }
    elInput.type = opts.type || "text";
    elInput.inputMode = opts.inputMode || "text";
    elInput.placeholder = opts.placeholder || "Digite sua resposta...";
    elInput.value = opts.valor || "";
    elInput.disabled = false;
    elEnviar.disabled = false;
    setTimeout(() => { if (st.aberto) elInput.focus({ preventScroll: true }); }, 60);
    rolarFim();
  };

  // ── Integração com APIs públicas do CRM ───────────────────────────────────
  const carregarConfigCRM = async () => {
    if (st.crmConfig || st.carregandoConfig) return st.crmConfig;
    st.carregandoConfig = true;
    try {
      const r = await fetch(API_BASE, { headers: { Accept: "application/json" } });
      if (r.ok) {
        const j = await r.json().catch(() => null);
        if (j && j.ok) st.crmConfig = j;
      }
    } catch {
      // Fallback silencioso para config local
    } finally {
      st.carregandoConfig = false;
    }
    return st.crmConfig;
  };

  const buscarHorariosCRM = async (dateIso, period) => {
    const qs = new URLSearchParams({ date: dateIso });
    if (period && period !== "Todos") qs.set("period", period);
    const r = await fetch(`${API_BASE}/availability?${qs.toString()}`, {
      headers: { Accept: "application/json" },
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || "Não foi possível consultar a agenda.");
    return j;
  };

  // ── Renderização das etapas interativas ───────────────────────────────────
  const renderEtapaServico = () => {
    st.passo = "servico";
    configurarBarra(false);

    const opcoes = Array.isArray(CRM.servicos) && CRM.servicos.length
      ? CRM.servicos
      : [
          { id: "Aula Experimental", label: "Aula Experimental", tag: "1ª visita" },
          { id: "Treino Integrado", label: "Treino Integrado", tag: "Completo" },
          { id: "Jovens Atletas", label: "Jovens Atletas", tag: "Base" },
          { id: "Recovery & Mobilidade", label: "Recovery & Mobilidade", tag: "Recovery" },
          { id: "TotalPass / Wellhub", label: "TotalPass / Wellhub", tag: "Convênio" },
        ];

    const temMontador = window.Montador && typeof window.Montador.preenchidos === "function" && window.Montador.preenchidos() > 0;
    let html = `<div class="pb-chips">`;
    if (temMontador) {
      html += `
        <button type="button" class="pb-chip pb-chip--destaque" data-escolha-montador>
          <span>Usar sessão que montei</span>
          <small>Protocolo pronto</small>
        </button>
      `;
    }
    html += opcoes.map((o) => `
      <button type="button" class="pb-chip" data-servico="${escapar(o.id)}">
        <span>${escapar(o.label)}</span>
        ${o.tag ? `<small>${escapar(o.tag)}</small>` : ""}
      </button>
    `).join("");
    html += `</div>`;
    elStage.innerHTML = html;

    elStage.querySelector("[data-escolha-montador]")?.addEventListener("click", () => {
      somClique();
      const resumo = window.Montador.resumo ? window.Montador.resumo() : "";
      st.lead.protocoloMontador = resumo.replace(/\n+/g, " | ");
      selecionarServico("Sessão Personalizada (Montador)");
    });

    elStage.querySelectorAll("[data-servico]").forEach((btn) => {
      btn.addEventListener("click", () => {
        somClique();
        selecionarServico(btn.dataset.servico);
      });
    });
    rolarFim();
  };

  const selecionarServico = async (servico) => {
    const rid = st.runId;
    st.lead.servico = servico;
    elStage.innerHTML = "";
    addMsg("user", servico);
    await botFalar("Excelente escolha! Para registrar seu atendimento, qual é o seu nome?", ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    st.passo = "nome";
    configurarBarra(true, { type: "text", placeholder: "Digite seu nome completo..." });
  };

  const avancarParaTelefone = async (nome) => {
    const rid = st.runId;
    st.lead.nome = nome;
    addMsg("user", nome);
    configurarBarra(false);
    const primeiroNome = nome.split(/\s+/)[0];
    await botFalar(`Prazer, ${primeiroNome}! Qual é o seu WhatsApp com DDD?`, ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    st.passo = "telefone";
    configurarBarra(true, { type: "tel", inputMode: "tel", placeholder: "(11) 99999-9999" });
  };

  const capturarLeadInicial = (rid) => {
    const utms = obterUtms();
    const payload = {
      name: st.lead.nome,
      phone: st.lead.telefone,
      serviceInterest: st.lead.servico || "Sessão Power Brain",
      notes: st.lead.protocoloMontador || "Lead capturado após informar WhatsApp no assistente",
      ...utms,
    };
    const p = fetch(`${API_BASE}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    })
      .then((r) => (r.ok ? r.json().catch(() => null) : null))
      .then((data) => {
        if (rid === st.runId && data && data.ok && data.leadId) {
          st.leadId = String(data.leadId);
          if (data.whatsappUrl && !st.whatsappUrl) st.whatsappUrl = data.whatsappUrl;
        }
      })
      .catch(() => {});
    st.promessaCaptura = p;
    return p;
  };

  const avancarAposTelefone = async (telefone) => {
    const rid = st.runId;
    st.lead.telefone = telefone;
    addMsg("user", telefone);
    configurarBarra(false);

    // Captura imediata no CRM assim que o visitante informa o telefone
    capturarLeadInicial(rid);

    const agendaAtiva = st.crmConfig ? st.crmConfig.agendaEnabled !== false : true;
    if (!agendaAtiva) {
      await pedirNotas(rid);
      return;
    }

    await botFalar("Quer já consultar os horários livres na nossa agenda (turmas de até 4 alunos)?", ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    st.passo = "agendar";
    elStage.innerHTML = `
      <div class="pb-chips">
        <button type="button" class="pb-chip pb-chip--destaque" data-agendar="sim">
          <span>Sim, ver horários livres</span>
          <small>Agenda online</small>
        </button>
        <button type="button" class="pb-chip" data-agendar="nao">
          <span>Prefiro combinar no WhatsApp</span>
          <small>Atendimento direto</small>
        </button>
      </div>
    `;
    elStage.querySelectorAll("[data-agendar]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        somClique();
        elStage.innerHTML = "";
        if (btn.dataset.agendar === "sim") {
          addMsg("user", "Sim, ver horários livres");
          await botFalar("Qual dia fica melhor para você?", ATRASO_RESPOSTA_MS, rid);
          if (rid !== st.runId) return;
          renderEtapaData();
        } else {
          addMsg("user", "Prefiro combinar no WhatsApp");
          st.lead.data = "";
          st.lead.horario = "";
          await pedirNotas(rid);
        }
      });
    });
    rolarFim();
  };

  const renderEtapaData = () => {
    st.passo = "data";
    configurarBarra(false);
    const hoje = hojeIsoSP();
    const dias = [0, 1, 2, 3, 4].map((off) => {
      const iso = somarDiasIso(hoje, off);
      return { iso, ...rotuloDataCurto(iso, off) };
    });

    elStage.innerHTML = `
      <div class="pb-datas">
        ${dias.map((d) => `
          <button type="button" class="pb-data-btn" data-dia="${d.iso}">
            <strong>${escapar(d.topo)}</strong>
            <span>${escapar(d.sub)}</span>
          </button>
        `).join("")}
      </div>
      <div class="pb-data-custom">
        <label for="pb-data-picker">Ou escolha outra data:</label>
        <div class="pb-data-linha">
          <input id="pb-data-picker" type="date" min="${hoje}" value="${somarDiasIso(hoje, 1)}">
          <button type="button" class="pb-mini-btn" data-usar-data>Ver horários</button>
        </div>
      </div>
    `;

    elStage.querySelectorAll("[data-dia]").forEach((btn) => {
      btn.addEventListener("click", () => {
        somClique();
        selecionarData(btn.dataset.dia);
      });
    });

    const picker = elStage.querySelector("#pb-data-picker");
    elStage.querySelector("[data-usar-data]")?.addEventListener("click", () => {
      if (!picker.value) return;
      somClique();
      selecionarData(picker.value);
    });
    rolarFim();
  };

  const selecionarData = async (dateIso) => {
    const rid = st.runId;
    st.lead.data = dateIso;
    st.lead.periodo = "Todos";
    st.lead.horario = "";
    elStage.innerHTML = "";
    addMsg("user", formatarDataBR(dateIso));
    await carregarERenderHorarios(dateIso, "Todos", rid);
  };

  const carregarERenderHorarios = async (dateIso, period, rid) => {
    st.passo = "horario";
    elStage.innerHTML = `<div class="pb-loading">Consultando agenda em tempo real...</div>`;
    rolarFim();

    try {
      const res = await buscarHorariosCRM(dateIso, period);
      if (rid !== st.runId) return;
      st.horarios = Array.isArray(res.availableSlots) ? res.availableSlots : [];
      renderStageHorarios(dateIso, period, st.horarios, res.periodFallback);
    } catch {
      if (rid !== st.runId) return;
      elStage.innerHTML = `
        <div class="pb-aviso">Não conseguimos consultar os horários agora. Você pode escolher outro dia ou combinar direto no WhatsApp.</div>
        <div class="pb-chips">
          <button type="button" class="pb-chip" data-trocar-dia>Escolher outro dia</button>
          <button type="button" class="pb-chip pb-chip--destaque" data-pular-agenda>Combinar no WhatsApp</button>
        </div>
      `;
      elStage.querySelector("[data-trocar-dia]")?.addEventListener("click", () => { somClique(); renderEtapaData(); });
      elStage.querySelector("[data-pular-agenda]")?.addEventListener("click", async () => {
        somClique();
        st.lead.data = "";
        st.lead.horario = "";
        elStage.innerHTML = "";
        await pedirNotas(rid);
      });
      rolarFim();
    }
  };

  const renderStageHorarios = (dateIso, period, slots, fallback) => {
    const periodos = ["Todos", "Manhã", "Tarde", "Noite"];
    let html = `
      <div class="pb-periodos" role="group" aria-label="Filtrar período">
        ${periodos.map((p) => `<button type="button" class="pb-per-btn${p === period ? " ativo" : ""}" data-periodo="${p}">${p}</button>`).join("")}
      </div>
    `;

    if (fallback && slots.length) {
      html += `<p class="pb-dica">Sem vagas nesse período — exibindo outros horários livres em ${formatarDataBR(dateIso)}:</p>`;
    }

    if (slots.length) {
      html += `
        <div class="pb-slots">
          ${slots.map((h) => `<button type="button" class="pb-slot" data-hora="${escapar(h)}">${escapar(h)}</button>`).join("")}
        </div>
      `;
    } else {
      html += `<div class="pb-aviso">Sem horários disponíveis para ${formatarDataBR(dateIso)}.</div>`;
    }

    html += `
      <div class="pb-rodape-acoes">
        <button type="button" class="pb-link-acao" data-trocar-dia>← Trocar dia</button>
        <button type="button" class="pb-link-acao" data-pular-agenda>Combinar no WhatsApp</button>
      </div>
    `;

    elStage.innerHTML = html;

    elStage.querySelectorAll("[data-periodo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const novoP = btn.dataset.periodo;
        if (novoP === st.lead.periodo) return;
        somClique();
        st.lead.periodo = novoP;
        carregarERenderHorarios(dateIso, novoP, st.runId);
      });
    });

    elStage.querySelectorAll("[data-hora]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        somClique();
        const rid = st.runId;
        st.lead.horario = btn.dataset.hora;
        elStage.innerHTML = "";
        addMsg("user", `${formatarDataBR(dateIso)} às ${st.lead.horario}`);
        await pedirNotas(rid);
      });
    });

    elStage.querySelector("[data-trocar-dia]")?.addEventListener("click", () => {
      somClique();
      renderEtapaData();
    });

    elStage.querySelector("[data-pular-agenda]")?.addEventListener("click", async () => {
      somClique();
      st.lead.data = "";
      st.lead.horario = "";
      elStage.innerHTML = "";
      addMsg("user", "Combinar horário no WhatsApp");
      await pedirNotas(st.runId);
    });

    rolarFim();
  };

  const pedirNotas = async (rid) => {
    await botFalar("Quer adicionar alguma observação? (ex: idade do atleta, objetivo ou convênio TotalPass/Wellhub)", ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    st.passo = "notas";
    elStage.innerHTML = `
      <div class="pb-chips">
        <button type="button" class="pb-chip pb-chip--destaque" data-finalizar-agora>
          <span>Sem observações · Finalizar</span>
          <small>Enviar agora</small>
        </button>
      </div>
    `;
    elStage.querySelector("[data-finalizar-agora]")?.addEventListener("click", () => {
      somClique();
      elStage.innerHTML = "";
      addMsg("user", "Sem observações");
      enviarParaCRM("");
    });
    configurarBarra(true, { type: "text", placeholder: "Opcional: escreva sua observação..." });
  };

  const enviarParaCRM = async (obsTexto) => {
    const rid = st.runId;
    const inicioEnvio = Date.now();
    const aguardarMinimo = async () => {
      const restante = ATRASO_RESPOSTA_MS - (Date.now() - inicioEnvio);
      if (restante > 0) await new Promise((r) => setTimeout(r, restante));
    };

    st.passo = "enviando";
    st.lead.notas = [st.lead.protocoloMontador, obsTexto].filter(Boolean).join(" | ");
    elStage.innerHTML = "";
    configurarBarra(false);
    mostrarDigitando(true);

    // Aguarda captura inicial (se ainda em voo) para atualizar o mesmo lead sem duplicar
    if (st.promessaCaptura) {
      await st.promessaCaptura;
      if (rid !== st.runId) return;
    }

    const utms = obterUtms();
    const payload = {
      leadId: st.leadId || undefined,
      name: st.lead.nome,
      phone: st.lead.telefone,
      serviceInterest: st.lead.servico || "Sessão Power Brain",
      scheduledDate: st.lead.data || undefined,
      scheduledTime: st.lead.horario || undefined,
      notes: st.lead.notas || undefined,
      ...utms,
    };

    try {
      const r = await fetch(`${API_BASE}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json().catch(() => ({}));
      await aguardarMinimo();
      if (rid !== st.runId) return;
      mostrarDigitando(false);

      if (r.status === 409 && Array.isArray(data.availableSlots)) {
        addMsg("bot", data.error || "Esse horário acabou de ser ocupado. Escolha outro horário abaixo:");
        st.lead.horario = "";
        st.horarios = data.availableSlots;
        renderStageHorarios(st.lead.data, st.lead.periodo, st.horarios, false);
        return;
      }

      if (!r.ok || !data.ok) {
        throw new Error(data.error || "Falha ao registrar");
      }

      st.whatsappUrl = data.whatsappUrl || montarLinkWhatsFallback(st.lead);
      finalizarSucesso(true);
    } catch {
      await aguardarMinimo();
      if (rid !== st.runId) return;
      mostrarDigitando(false);
      st.whatsappUrl = montarLinkWhatsFallback(st.lead);
      finalizarSucesso(false);
    }
  };

  const finalizarSucesso = (salvoNoCRM) => {
    st.passo = "concluido";
    const primeiroNome = (st.lead.nome || "").split(/\s+/)[0] || "atleta";
    const resumoLinha = st.lead.data && st.lead.horario
      ? `Pré-reserva registrada para ${formatarDataBR(st.lead.data)} às ${st.lead.horario}.`
      : "Seus dados foram registrados com a nossa equipe.";

    addMsg(
      "bot",
      salvoNoCRM
        ? `Tudo certo, ${primeiroNome}! ${resumoLinha} Clique abaixo para confirmar no nosso WhatsApp.`
        : `Recebemos suas escolhas, ${primeiroNome}! Clique abaixo para finalizar direto no WhatsApp da Power Brain.`
    );

    elStage.innerHTML = `
      <div class="pb-sucesso">
        <div class="pb-sucesso-topo">
          <span class="pb-sucesso-check" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
          </span>
          <div>
            <strong>${salvoNoCRM ? "Atendimento registrado" : "Pronto para enviar"}</strong>
            <span>${escapar(st.lead.servico)}</span>
          </div>
        </div>
        ${st.lead.data && st.lead.horario ? `<p class="pb-sucesso-data">Agenda: <strong>${formatarDataBR(st.lead.data)} às ${escapar(st.lead.horario)}</strong></p>` : ""}
        <a class="pb-wa-cta" href="${escapar(st.whatsappUrl)}" target="_blank" rel="noopener">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.7L3 29l6.9-2.1c1.9 1 4 1.6 6.1 1.6 7 0 12.7-5.6 12.7-12.6S23 3 16 3Zm0 23.1c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.2 1.3-4-.3-.4a10.4 10.4 0 0 1-1.6-5.6C5.5 9.8 10.2 5.2 16 5.2s10.5 4.6 10.5 10.4S21.8 26.1 16 26.1Zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.6-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.7 5 .8.4 1.4.6 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z"/></svg>
          <span>Continuar no WhatsApp</span>
        </a>
        <button type="button" class="pb-link-acao" data-nova-conversa>Fazer outro agendamento</button>
      </div>
    `;

    elStage.querySelector("[data-nova-conversa]")?.addEventListener("click", () => {
      somClique();
      iniciarConversa();
    });
    rolarFim();
  };

  // ── Fluxo inicial ─────────────────────────────────────────────────────────
  const iniciarConversa = async () => {
    st.runId += 1;
    const rid = st.runId;
    st.iniciado = true;
    st.passo = "carregando";
    st.lead = { servico: "", nome: "", telefone: "", data: "", periodo: "Todos", horario: "", notas: "", protocoloMontador: "" };
    st.horarios = [];
    st.whatsappUrl = "";
    st.leadId = "";
    st.promessaCaptura = null;
    elMsgs.innerHTML = "";
    elStage.innerHTML = "";
    configurarBarra(false);

    carregarConfigCRM();
    await botFalar(`${saudacao()}! Bem-vindo à Power Brain Performance.`, ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    await botFalar("Sou o assistente oficial da unidade Tatuapé. Como posso te ajudar hoje?", ATRASO_RESPOSTA_MS, rid);
    if (rid !== st.runId) return;
    renderEtapaServico();
  };

  // ── Eventos do formulário de texto/telefone ───────────────────────────────
  elInput.addEventListener("input", () => {
    if (st.passo === "telefone") {
      elInput.value = mascaraTelefone(elInput.value);
    }
  });

  elForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = elInput.value.trim();
    if (st.passo === "nome") {
      if (val.length < 2) {
        elInput.classList.add("erro");
        setTimeout(() => elInput.classList.remove("erro"), 400);
        return;
      }
      somClique();
      avancarParaTelefone(val);
    } else if (st.passo === "telefone") {
      const digitos = val.replace(/\D/g, "");
      if (digitos.length < 10) {
        elInput.classList.add("erro");
        setTimeout(() => elInput.classList.remove("erro"), 400);
        return;
      }
      somClique();
      avancarAposTelefone(mascaraTelefone(val));
    } else if (st.passo === "notas") {
      somClique();
      if (val) addMsg("user", val);
      else addMsg("user", "Sem observações");
      enviarParaCRM(val);
    }
  });

  // ── Abrir / Fechar janela ─────────────────────────────────────────────────
  const abrir = () => {
    if (st.aberto) return;
    st.aberto = true;
    somClique();
    janela.hidden = false;
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      janela.classList.add("aberto");
      backdrop.classList.add("aberto");
      trigger.classList.add("aberto");
      trigger.setAttribute("aria-expanded", "true");
    });
    if (!st.iniciado) iniciarConversa();
    else rolarFim();
  };

  const fechar = () => {
    if (!st.aberto) return;
    st.aberto = false;
    janela.classList.remove("aberto");
    backdrop.classList.remove("aberto");
    trigger.classList.remove("aberto");
    trigger.setAttribute("aria-expanded", "false");
    setTimeout(() => {
      if (!st.aberto) {
        janela.hidden = true;
        backdrop.hidden = true;
      }
    }, 240);
  };

  trigger.addEventListener("click", () => (st.aberto ? fechar() : abrir()));
  btnFechar.addEventListener("click", fechar);
  backdrop.addEventListener("click", fechar);
  btnReiniciar.addEventListener("click", () => { somClique(); iniciarConversa(); });

  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && st.aberto) {
      fechar();
      trigger.focus();
    }
  });

  // Ajuste de teclado mobile via visualViewport
  if (window.visualViewport) {
    const syncVV = () => {
      if (innerWidth > 600 || !st.aberto) {
        janela.style.removeProperty("--bot-vh");
        return;
      }
      janela.style.setProperty("--bot-vh", `${Math.round(window.visualViewport.height)}px`);
      rolarFim();
    };
    window.visualViewport.addEventListener("resize", syncVV);
  }

  window.PowerBot = { abrir, fechar, reiniciar: iniciarConversa };
})();
