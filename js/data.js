/* ==========================================================================
   Catálogo de Cursos — EduFlow (Compartilhado entre Servidor e Navegador)
   Inclui os cursos em destaque do wireframe e opções adicionais por categoria.
   ========================================================================== */

(function (root) {
  "use strict";

  const courses = [
    {
      id: "design-de-interfaces",
      title: "Design de Interfaces",
      category: "Design",
      thumbVariant: "design",
      image: "assets/images/design-de-interfaces.jpg",
      imageAlt: "Ilustração de wireframes, componentes de interface e paleta de cores em roxo e azul",
      featured: true,
      price: 149.9,
      rating: "4,9 (1.280 avaliações)",
      instructor: "Prof.ª Clara Mendes",
      duration: "12 horas",
      level: "Intermediário",
      shortSummary: "Aprenda UI, UX, hierarquia visual e prototipação prática em projetos reais.",
      description:
        "Domine os fundamentos do design centrado no usuário, prototipação no Figma e boas práticas de usabilidade para criar interfaces claras, consistentes e acessíveis.",
      syllabus: [
        {
          title: "Módulo 1 — Fundamentos de UI e IHC",
          detail: "Hierarquia visual, contraste, tipografia e consistência entre telas."
        },
        {
          title: "Módulo 2 — Arquitetura da Informação",
          detail: "Organização de fluxos, redução da carga cognitiva e reconhecimento."
        },
        {
          title: "Módulo 3 — Prototipação e Componentes no Figma",
          detail: "Design systems, auto layout, estados interativos e fluxo navegável."
        },
        {
          title: "Módulo 4 — Acessibilidade e Testes de Usabilidade",
          detail: "Diretrizes WCAG 2.2, prevenção de erros e validação com usuários."
        }
      ]
    },
    {
      id: "python-do-zero",
      title: "Python do Zero",
      category: "Programação",
      thumbVariant: "programacao",
      image: "assets/images/python-do-zero.jpg",
      imageAlt: "Ilustração de editor de código, terminal e nós de automação em azul e índigo",
      featured: true,
      price: 189.9,
      rating: "4,8 (940 avaliações)",
      instructor: "Prof. Lucas Ferreira",
      duration: "18 horas",
      level: "Iniciante",
      shortSummary: "Lógica de programação, estruturas de dados e automação prática com Python.",
      description:
        "Construa uma base sólida em programação desde o primeiro comando até a criação de scripts úteis, manipulação de arquivos e consumo de APIs.",
      syllabus: [
        {
          title: "Módulo 1 — Primeiros Passos e Lógica",
          detail: "Variáveis, tipos de dados, condicionais e laços de repetição."
        },
        {
          title: "Módulo 2 — Funções e Estruturas",
          detail: "Listas, dicionários, tuplas, conjuntos e modularização de código."
        },
        {
          title: "Módulo 3 — Arquivos e Tratamento de Erros",
          detail: "Leitura de CSV/JSON, exceções e boas práticas de código limpo."
        },
        {
          title: "Módulo 4 — Projeto Prático",
          detail: "Desenvolvimento de uma aplicação de automação completa."
        }
      ]
    },
    {
      id: "marketing-digital",
      title: "Marketing Digital",
      category: "Negócios",
      thumbVariant: "negocios",
      image: "assets/images/marketing-digital.jpg",
      imageAlt: "Ilustração de painel de métricas, funil de conversão e megafone de campanhas digitais",
      featured: true,
      price: 129.9,
      rating: "4,8 (760 avaliações)",
      instructor: "Prof.ª Beatriz Almeida",
      duration: "10 horas",
      level: "Iniciante",
      shortSummary: "Estratégias de conteúdo, tráfego, funis de conversão e análise de métricas.",
      description:
        "Entenda como atrair, engajar e converter públicos no ambiente digital usando planejamento estratégico, campanhas segmentadas e leitura clara de indicadores.",
      syllabus: [
        {
          title: "Módulo 1 — Fundamentos e Posicionamento",
          detail: "Proposta de valor, jornada do cliente e definição de persona."
        },
        {
          title: "Módulo 2 — Conteúdo e SEO",
          detail: "Produção orientada à busca, autoridade orgânica e calendário editorial."
        },
        {
          title: "Módulo 3 — Tráfego Pago e Conversão",
          detail: "Estruturação de campanhas, landing pages claras e testes A/B."
        },
        {
          title: "Módulo 4 — Métricas e Otimização",
          detail: "CAC, LTV, taxa de conversão e tomada de decisão baseada em dados."
        }
      ]
    },
    {
      id: "javascript-moderno",
      title: "JavaScript Moderno na Prática",
      category: "Programação",
      thumbVariant: "programacao",
      image: "assets/images/javascript-moderno.jpg",
      imageAlt: "Ilustração de janela de navegador com componentes interativos e conexões de API",
      featured: false,
      price: 179.9,
      rating: "4,9 (830 avaliações)",
      instructor: "Prof. Rafael Costa",
      duration: "16 horas",
      level: "Intermediário",
      shortSummary: "DOM, eventos, fetch API, ES6+ e criação de interfaces web dinâmicas.",
      description:
        "Aprenda a desenvolver aplicações web interativas com JavaScript puro, aplicando organização modular, manipulação eficiente do DOM e validação de formulários.",
      syllabus: [
        {
          title: "Módulo 1 — Sintaxe Moderna (ES6+)",
          detail: "Arrow functions, destructuring, módulos e manipulação de arrays."
        },
        {
          title: "Módulo 2 — DOM e Acessibilidade Dinâmica",
          detail: "Eventos, gerenciamento de foco, atributos ARIA e feedback visual."
        },
        {
          title: "Módulo 3 — Assincronismo e APIs",
          detail: "Promises, async/await, Fetch API e tratamento de estados de erro."
        }
      ]
    },
    {
      id: "ux-writing-acessibilidade",
      title: "UX Writing e Acessibilidade",
      category: "Design",
      thumbVariant: "design",
      image: "assets/images/ux-writing-acessibilidade.jpg",
      imageAlt: "Ilustração de cartões de microtexto claro, controle de contraste e símbolo de acessibilidade",
      featured: false,
      price: 139.9,
      rating: "4,9 (510 avaliações)",
      instructor: "Prof.ª Mariana Souza",
      duration: "8 horas",
      level: "Todos os níveis",
      shortSummary: "Escreva microtextos claros, mensagens de erro úteis e fluxos inclusivos.",
      description:
        "Capacite-se para criar rótulos compreensíveis, instruções objetivas e experiências digitais inclusivas alinhadas às heurísticas de usabilidade e WCAG.",
      syllabus: [
        {
          title: "Módulo 1 — Clareza e Redução de Carga Cognitiva",
          detail: "Microcopy para botões, formulários e estados vazios."
        },
        {
          title: "Módulo 2 — Prevenção e Recuperação de Erros",
          detail: "Mensagens orientadas à ação e tom de voz consistente."
        },
        {
          title: "Módulo 3 — Escrita Inclusiva e Leitores de Tela",
          detail: "Textos alternativos, rótulos explícitos e semântica web."
        }
      ]
    },
    {
      id: "gestao-agil-produtos",
      title: "Gestão Ágil de Produtos",
      category: "Negócios",
      thumbVariant: "negocios",
      image: "assets/images/gestao-agil-produtos.jpg",
      imageAlt: "Ilustração de quadro Kanban com cartões organizados, cronograma de sprint e marcos de entrega",
      featured: false,
      price: 159.9,
      rating: "4,7 (620 avaliações)",
      instructor: "Prof. Eduardo Rocha",
      duration: "14 horas",
      level: "Intermediário",
      shortSummary: "Priorização de backlog, descoberta contínua e alinhamento entre times.",
      description:
        "Domine práticas de Product Discovery, Scrum e Kanban para conduzir produtos digitais focados em valor real para os usuários e sustentabilidade do negócio.",
      syllabus: [
        {
          title: "Módulo 1 — Descoberta de Produto",
          detail: "Mapeamento de oportunidades, entrevistas e definição de escopo."
        },
        {
          title: "Módulo 2 — Priorização e Roadmap",
          detail: "RICE, MoSCoW e comunicação clara com stakeholders."
        },
        {
          title: "Módulo 3 — Entrega Contínua e Métricas",
          detail: "Acompanhamento de resultados pós-lançamento e melhoria contínua."
        }
      ]
    }
  ];

  if (typeof module === "object" && module.exports) {
    module.exports = courses;
  } else {
    root.EDUFLOW_COURSES = courses;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
