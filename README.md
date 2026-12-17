# EduFlow — Plataforma de Cursos Online

Aplicação web responsiva e acessível desenvolvida com **HTML, CSS, JavaScript e Node.js**, aplicando conceitos de **Interação Humano-Computador (IHC)** e diretrizes **WCAG 2.2** em um fluxo completo de cinco telas.

## Fluxo das 5 telas

1. **Tela inicial (`#inicio`)**: Apresentação da marca EduFlow, proposta de valor e cursos em destaque.
2. **Listagem de cursos (`#cursos`)**: Catálogo com busca em tempo real, filtros por categoria (`Todos`, `Design`, `Programação`, `Negócios`) e tratamento de estado vazio.
3. **Detalhes do curso (`#detalhes/:id`)**: Prévia visual temática, descrição, professor, duração, nível, conteúdo programático em módulos e ação **Inscrever-se**.
4. **Processo de inscrição (`#inscricao/:id`)**: Formulário com campos obrigatórios (`*`), máscara de telefone, validação preventiva antes do envio e resumo lateral do curso selecionado.
5. **Confirmação (`#confirmacao`)**: Feedback visual da matrícula concluída com protocolo, acesso imediato ao curso e retorno ao início.

## Estrutura do projeto

```text
eduflow/
├── assets/images/      # Ilustrações temáticas de cada curso
├── css/styles.css      # Sistema de design (azul, roxo e branco) e responsividade
├── js/
│   ├── data.js         # Catálogo compartilhado (Node.js e navegador)
│   └── app.js          # Roteamento, busca, filtros, validação e integração com API
├── index.html          # Estrutura semântica das 5 telas
├── server.js           # Servidor HTTP Node.js (arquivos estáticos + API REST)
├── package.json        # Configuração Node.js e script start
└── railway.json        # Configuração de deploy e healthcheck no Railway
```

## Como executar localmente

Requer **Node.js 18+**:

```bash
npm start
```

Acesse `http://localhost:3000`.

### Endpoints disponíveis
- `GET /api/health` — Healthcheck do serviço (`200 OK`)
- `GET /api/courses` — Lista de cursos (aceita `?category=` e `?q=`)
- `GET /api/enrollments` — Lista de matrículas registradas na instância
- `POST /api/enrollments` — Validação e registro de matrícula

## Deploy no Railway

1. Suba este repositório para o GitHub.
2. No [Railway](https://railway.app/), crie um novo projeto a partir do repositório GitHub.
3. O Railway detectará automaticamente `package.json` e `railway.json`, executando `node server.js` com healthcheck em `/api/health`.
