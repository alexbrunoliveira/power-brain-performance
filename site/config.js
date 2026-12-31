window.SITE = {
  nome: "Power Brain Performance",
  endereco: "Rua Itapura, 756 · Tatuapé, São Paulo - SP",

  whatsapp: {
    numero: "5511983723590",
    mensagem: "Olá! Vi o site da Power Brain Performance e quero agendar uma aula experimental.",
  },

  crm: {
    apiBase: "/api/crm",
    clientId: "YqpFEar8lxwdaQTcJMFA",
    nomeBot: "Power Brain",
    subtitulo: "Assistente · Agenda em tempo real",
    logo: "assets/logo-alpha.png",
    servicos: [
      { id: "Aula Experimental", label: "Aula Experimental", tag: "1ª visita" },
      { id: "Treino Integrado (Físico + Cognitivo)", label: "Treino Integrado", tag: "Completo" },
      { id: "Jovens Atletas", label: "Jovens Atletas", tag: "Base & Reação" },
      { id: "Recovery & Mobilidade", label: "Recovery & Mobilidade", tag: "Recuperação" },
      { id: "TotalPass / Wellhub", label: "TotalPass / Wellhub", tag: "Convênio" },
    ],
  },

  contato: {
    email: "contato@powerbrainperformance.com.br",
    web3formsChave: "",
    assunto: "Novo contato pelo site Power Brain Performance",
    sucesso: "Recebemos seu contato. Respondemos pelo WhatsApp com os horários disponíveis.",
    falha: "Não foi possível enviar agora. Chame no WhatsApp para agendar.",
  },

  frames: {
    total: 160,
    passo: 4,
    colunas: 8,
    linhas: 5,
    desktop: "assets/frames/desktop/f_{n}.webp?v=3",
    mobile: "assets/frames/mobile/f_{n}.webp?v=3",
    silhuetas: "assets/frames/silhuetas.webp?v=3",
  },

  montador: {
    etapas: [
      {
        chave: "perfil",
        titulo: "Perfil",
        sub: "Quem vai treinar na sessão",
        tipo: "unica",
        opcoes: [
          { id: "jovem", nome: "Jovem Atleta", detalhe: "Base motora, agilidade e reação para esportes", tag: "Formação", cor: "#0066FF" },
          { id: "adulto", nome: "Praticante / Adulto", detalhe: "Força funcional, foco e condicionamento", tag: "Performance", cor: "#00C8FF" },
        ],
      },
      {
        chave: "pilar",
        titulo: "Pilar",
        sub: "Foco principal da sua hora",
        tipo: "unica",
        opcoes: [
          { id: "integrado", nome: "Sessão Integrada", detalhe: "Físico + cognitivo + recovery no mesmo treino", tag: "Completo", cor: "#0066FF" },
          { id: "fisico", nome: "Treinamento Físico", detalhe: "Força, potência, aceleração e estabilidade", tag: "Explosão", cor: "#2563EB" },
          { id: "cognitivo", nome: "Estímulo Cognitivo", detalhe: "Velocidade de reação, visão periférica e decisão", tag: "Mente", cor: "#00C8FF" },
          { id: "recovery", nome: "Recovery & Mobilidade", detalhe: "Recuperação muscular e soltura articular", tag: "Constância", cor: "#38BDF8" },
        ],
      },
      {
        chave: "estacoes",
        titulo: "Estações",
        sub: "Selecione as estações para montar na pista",
        tipo: "multipla",
        max: 4,
        opcoes: [
          { id: "luzes", nome: "Luzes BlazePod", detalhe: "Reação visual sob pressão na grama", tag: "Reflexo", cor: "#00C8FF" },
          { id: "painel", nome: "Painel Sensorial", detalhe: "Leitura rápida e atenção dividida", tag: "Visão", cor: "#0066FF" },
          { id: "trampolim", nome: "Mini Trampolim", detalhe: "Instabilidade motora com estímulo visual", tag: "Equilíbrio", cor: "#38BDF8" },
          { id: "esteira", nome: "Box & Esteira Curva", detalhe: "Pliometria e arranque explosivo", tag: "Potência", cor: "#2563EB" },
        ],
      },
      {
        chave: "acesso",
        titulo: "Acesso",
        sub: "Como prefere agendar sua vaga",
        tipo: "unica",
        opcoes: [
          { id: "experimental", nome: "Aula Experimental", detalhe: "Primeira sessão em turma de até 4 pessoas", tag: "1ª visita", cor: "#0066FF" },
          { id: "totalpass", nome: "TotalPass", detalhe: "Reserve o horário antes do check-in", tag: "Convênio", cor: "#00C8FF" },
          { id: "wellhub", nome: "Wellhub", detalhe: "Reserve o horário antes do check-in", tag: "Convênio", cor: "#38BDF8" },
          { id: "particular", nome: "Plano Direto", detalhe: "Horários fixos semanais na unidade", tag: "Recorrente", cor: "#2563EB" },
        ],
      },
    ],
  },

  presets: {
    base: { perfil: "jovem", pilar: "fisico", estacoes: ["luzes", "esteira"], acesso: "experimental" },
    futsal: { perfil: "jovem", pilar: "cognitivo", estacoes: ["luzes", "painel"], acesso: "experimental" },
    estacao: { perfil: "adulto", pilar: "integrado", estacoes: ["painel", "trampolim", "esteira"], acesso: "totalpass" },
    pro: { perfil: "adulto", pilar: "recovery", estacoes: ["trampolim", "esteira"], acesso: "wellhub" },
  },
};
