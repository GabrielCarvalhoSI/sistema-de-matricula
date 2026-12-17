# Sistema de Matrícula Acadêmica

Aplicação web full-stack desenvolvida para o gerenciamento acadêmico de cursos, matrizes curriculares, oferta de turmas e matrículas estudantis. O sistema implementa controle de acesso baseado em papéis (`SECRETARIA` e `ALUNO`), transações atômicas na efetivação de matrículas, validação de choque de horários e cálculo automático de integralização curricular com aproveitamento de horas excedentes.

---

## Sumário

1. [Arquitetura e Stack Tecnológica](#arquitetura-e-stack-tecnológica)
2. [Estrutura do Repositório](#estrutura-do-repositório)
3. [Modelagem de Dados](#modelagem-de-dados)
4. [Regras de Negócio](#regras-de-negócio)
5. [Segurança e Conformidade com a LGPD](#segurança-e-conformidade-com-a-lgpd)
6. [Referência da API REST](#referência-da-api-rest)
7. [Instalação e Execução Local](#instalação-e-execução-local)
8. [Credenciais de Teste (Seed)](#credenciais-de-teste-seed)
9. [Evoluções Futuras](#evoluções-futuras)

---

## Arquitetura e Stack Tecnológica

O projeto está estruturado como um **monorepo** desacoplado em duas aplicações que se comunicam via API RESTful sobre HTTP/JSON:

### Back-end (`/backend`)
* **Node.js & NestJS (TypeScript):** Arquitetura modular orientada a injeção de dependências, separando responsabilidades entre Controllers, Services, Guards e DTOs.
* **PostgreSQL (Neon):** Banco de dados relacional hospedado em nuvem com suporte a transações ACID.
* **Prisma ORM (v6):** Modelagem declarativa do esquema, controle de migrações (`prisma migrate`), tipagem estática das consultas e execução de transações atômicas (`$transaction`).
* **Autenticação & Validação:** `@nestjs/jwt`, `bcrypt` (hash de senhas) e `class-validator` / `class-transformer` (validação automática de payloads de entrada).

### Front-end (`/frontend`)
* **React (v19) & TypeScript:** Interface reativa componentizada com tipagem estrita.
* **Vite:** Ferramenta de build e servidor de desenvolvimento.
* **Tailwind CSS (v4):** Estilização utilitária responsiva.
* **React Router DOM (v7) & Axios:** Gerenciamento de rotas protegidas no cliente e interceptação automática de requisições HTTP para envio do token JWT.

---

## Estrutura do Repositório

```text
sistema-de-matricula/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Histórico de migrações SQL
│   │   ├── schema.prisma        # Definição de entidades, enums e relacionamentos
│   │   └── seed.ts              # Carga inicial de dados para testes
│   ├── src/
│   │   ├── aluno/               # Oferta de turmas, matrículas, cancelamento e progresso
│   │   ├── auth/                # Login, geração de JWT e Decorator @Roles
│   │   │   └── guards/          # jwt-auth.guard.ts e roles.guard.ts
│   │   ├── prisma/              # Serviço global de conexão com o banco de dados
│   │   ├── secretaria/          # Gestão de cursos, disciplinas, grades, professores, turmas e alunos
│   │   ├── app.module.ts        # Módulo raiz da aplicação
│   │   └── main.ts              # Inicialização, CORS e ValidationPipe global
│   ├── .env.example             # Modelo de variáveis de ambiente
│   ├── .oxlintrc.json           # Configuração do linter (oxlint)
│   ├── package.json
│   └── prisma.config.ts         # Configuração do Prisma CLI
├── frontend/
│   ├── src/
│   │   ├── components/          # ProtectedRoute (controle de acesso nas rotas)
│   │   ├── contexts/            # AuthContext (persistência de sessão e token)
│   │   ├── pages/               # LoginPage, SecretariaPage e AlunoPage
│   │   ├── services/            # Instância configurada do Axios com interceptor JWT
│   │   ├── types/               # Interfaces TypeScript de autenticação
│   │   └── App.tsx              # Configuração de roteamento
│   └── package.json
├── docs/
│   ├── der-conceitual.jpg       # Diagrama Entidade-Relacionamento (Modelo Conceitual)
│   └── Modelo_logico.jpg        # Modelo Entidade-Relacionamento (Modelo Lógico)
└── README.md
```

---

## Modelagem de Dados

Os diagramas que representam a estrutura conceitual e lógica do banco de dados estão disponíveis no diretório `docs/`:

* **Modelo Conceitual (DER):** [docs/der-conceitual.jpg](docs/der-conceitual.jpg)
* **Modelo Lógico (MER):** [docs/Modelo_logico.jpg](docs/Modelo_logico.jpg)

### Decisões de Arquitetura de Dados

1. **Separação entre Credenciais e Dados Acadêmicos (`Usuario` 1:1 `Aluno`):**
   A tabela `usuarios` centraliza autenticação (`username`, `password`, `role`), permitindo que perfis administrativos (`SECRETARIA`) existam sem vínculo com curso ou matrícula estudantil, enquanto perfis `ALUNO` possuem vínculo obrigatório 1:1 com a tabela `alunos`.
2. **Grade Curricular Parametrizada (`EstruturaCurricular`):**
   Em vez de fixar a natureza de uma disciplina na própria tabela `disciplinas`, o relacionamento N:N entre `Curso` e `Disciplina` é resolvido pela entidade associativa `estruturas_curriculares` com o atributo `tipo` (`OBRIGATORIA` ou `ELETIVA_PERFIL`). Dessa forma, uma mesma disciplina pode ser obrigatória em um curso e eletiva de perfil em outro.
3. **Classificação Dinâmica de Eletiva Livre:**
   Toda disciplina ofertada em uma turma que não conste na `EstruturaCurricular` do curso do aluno autenticado é classificada dinamicamente em tempo de execução como `ELETIVA_LIVRE`, eliminando redundância no banco de dados.
4. **Grades de Horário Padronizadas (`HorarioTurma`):**
   Os horários das turmas são modelados por meio de um tipo enumerado (`SEG_QUA_08_10`, `TER_QUI_14_16`, `SEX_08_12`, etc.), garantindo consistência na detecção de conflitos de horário.
5. **Histórico Acadêmico (`Historico`):**
   Registra o desempenho passado do estudante (`APROVADO` ou `REPROVADO`), servindo de base tanto para impedir a rematrícula em disciplinas já concluídas quanto para contabilizar a carga horária integralizada.

---

## Regras de Negócio

### Perfil Secretaria (`/secretaria`)
* **Cursos:** Cadastro e listagem de cursos com definição das cargas horárias mínimas exigidas para cada categoria (`chObrigatoriaMin`, `chPerfilMin` e `chLivreMin`), impedindo códigos duplicados.
* **Disciplinas e Estrutura Curricular:** Cadastro de disciplinas com carga horária positiva e vinculação à grade curricular de um curso específico (com restrição de unicidade composta `[cursoId, disciplinaId]`).
* **Professores e Turmas:** Cadastro de docentes (com unicidade de e-mail) e abertura de turmas vinculadas a uma disciplina, um professor, um horário e um limite total de vagas (`vagasTotais >= 1`).
* **Alunos:** Criação atômica (escrita aninhada) do registro acadêmico do aluno e de sua conta de acesso (`Usuario` com papel `ALUNO`), validando unicidade de `matricula` e `username`.

### Perfil Aluno (`/aluno`)
* **Consulta Paginada de Ofertas:** Listagem de turmas com suporte a paginação (`page`, `limit`), filtro textual insensível a maiúsculas/minúsculas (`search` por código ou nome da disciplina), cálculo em tempo real de vagas livres (`vagasTotais - matriculasAtivas`) e identificação da natureza da disciplina para o curso do estudante.
* **Efetivação Transacional de Matrícula:** Executada dentro de `prisma.$transaction` com o nível de isolamento padrão do PostgreSQL (`Read Committed`), agrupando atomicamente as verificações e a inserção sem bloqueio explícito (`FOR UPDATE`) nem isolamento `Serializable`. Antes de confirmar a matrícula, o sistema valida sequencialmente:
  1. Existência da turma e disponibilidade de vagas (`matriculasAtivas < vagasTotais`).
  2. Ausência de aprovação prévia na mesma disciplina na tabela `Historico`.
  3. Ausência de outra matrícula com status `ATIVA` na mesma disciplina.
  4. Ausência de choque de horário (`turma.horario`) com qualquer outra turma em que o aluno esteja ativamente matriculado.
* **Cancelamento de Matrícula:** Altera o status da matrícula de `ATIVA` para `CANCELADA` (preservando o registro para auditoria e liberando imediatamente a vaga na turma), verificando se a matrícula pertence ao próprio aluno autenticado.
* **Cálculo de Integralização e Transbordo de Horas:**
  * Soma as cargas horárias das disciplinas com status `APROVADO` no histórico (horas concluídas) e das matrículas com status `ATIVA` (horas em curso), agrupando-as em `OBRIGATORIA`, `ELETIVA_PERFIL` e `ELETIVA_LIVRE`.
  * **Regra de Transbordo:** Caso o estudante acumule horas aprovadas em `ELETIVA_PERFIL` acima do mínimo exigido pelo curso (`chPerfilMin`), o excedente é automaticamente transferido para abater a meta de `ELETIVA_LIVRE`. Os percentuais de conclusão são limitados a `100%` e as horas restantes a `0h`.

---

## Segurança e Conformidade com a LGPD

O sistema adota medidas técnicas alinhadas às boas práticas de segurança de aplicações web e aos princípios da Lei Geral de Proteção de Dados (Lei nº 13.709/2018):

* **Autenticação Stateless via JWT:** No login (`POST /auth/login`), o servidor emite um token assinado contendo `sub` (ID do usuário), `username`, `role` e `alunoId`, com expiração configurada.
* **Autorização em Camadas (RBAC):** Todas as rotas de negócio são protegidas pelo encadeamento de `JwtAuthGuard` (validação da assinatura e validade do token) e `RolesGuard` aliado ao decorator `@Roles(...)` (validação do perfil exigido pela rota).
* **Prevenção contra IDOR (Insecure Direct Object Reference):** Nas rotas do módulo `/aluno`, o identificador do estudante (`alunoId`) nunca é aceito via parâmetro de URL ou corpo da requisição; ele é extraído exclusivamente do payload autenticado do token JWT (`req.user.alunoId`).
* **Proteção de Credenciais (LGPD, Art. 46):** As senhas são submetidas à política de complexidade mínima (mínimo de 8 caracteres, contendo letra maiúscula, minúscula, número e caractere especial) e armazenadas exclusivamente como hash criptográfico gerado com `bcrypt` (10 rounds de salt).
* **Minimização e Não Exposição de Dados Sensíveis (LGPD, Art. 6º):** As consultas ao banco utilizam projeções explícitas (`select`) para garantir que o campo `password` nunca seja serializado nas respostas HTTP. O `ValidationPipe` global atua com `whitelist: true`, descartando propriedades não declaradas nos DTOs.

---

## Referência da API REST

### Autenticação
| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Público | Autentica usuário e retorna `access_token` e dados da sessão. |

### Secretaria (Requer Token JWT com papel `SECRETARIA`)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/secretaria/cursos` | Cadastra um novo curso e suas metas de carga horária. |
| `GET` | `/secretaria/cursos` | Lista todos os cursos cadastrados. |
| `POST` | `/secretaria/disciplinas` | Cadastra uma nova disciplina. |
| `GET` | `/secretaria/disciplinas` | Lista todas as disciplinas cadastradas. |
| `POST` | `/secretaria/estruturas` | Vincula uma disciplina a um curso como `OBRIGATORIA` ou `ELETIVA_PERFIL`. |
| `GET` | `/secretaria/cursos/:cursoId/estrutura` | Lista a grade curricular vinculada a um curso. |
| `POST` | `/secretaria/professores` | Cadastra um novo professor. |
| `GET` | `/secretaria/professores` | Lista todos os professores cadastrados. |
| `POST` | `/secretaria/turmas` | Cria uma nova turma com disciplina, professor, horário e vagas. |
| `GET` | `/secretaria/turmas` | Lista as turmas ofertadas com contagem de matrículas ativas. |
| `POST` | `/secretaria/alunos` | Cadastra um novo aluno e sua conta de acesso (`ALUNO`). |
| `GET` | `/secretaria/alunos` | Lista todos os alunos cadastrados e seus respectivos cursos. |

### Aluno (Requer Token JWT com papel `ALUNO`)
| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/aluno/turmas` | Lista turmas ofertadas com paginação (`page`, `limit`), busca (`search`) e natureza dinâmica. |
| `GET` | `/aluno/matriculas` | Lista todas as matrículas (`ATIVA` e `CANCELADA`) do aluno autenticado. |
| `POST` | `/aluno/matriculas` | Efetiva matrícula em uma turma mediante validação transacional. |
| `PATCH` | `/aluno/matriculas/:id/cancelar` | Cancela uma matrícula ativa pertencente ao aluno autenticado. |
| `GET` | `/aluno/progresso` | Retorna a integralização de carga horária por categoria e o transbordo de horas. |

---

## Instalação e Execução Local

### Pré-requisitos
* **Node.js** (versão 20 ou superior) e **npm**
* Instância acessível de **PostgreSQL** (local ou em nuvem, como Neon)

### 1. Clonar o repositório
```bash
git clone https://github.com/GabrielCarvalhoSI/sistema-de-matricula.git
cd sistema-de-matricula
```

### 2. Configurar e executar o Back-end
```bash
cd backend
npm install
```

Crie o arquivo `.env` na pasta `backend/` a partir do exemplo disponibilizado:
```bash
cp .env.example .env
```

Preencha as variáveis no arquivo `backend/.env`:
```env
DATABASE_URL="postgresql://usuario:senha@host:5432/nome_do_banco?sslmode=require"
DIRECT_URL="postgresql://usuario:senha@host:5432/nome_do_banco?sslmode=require"
JWT_SECRET="defina_uma_chave_secreta_forte"
PORT=3000
```

Execute as migrações do banco de dados, popule os dados iniciais e inicie a API:
```bash
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```
O back-end estará em execução em `http://localhost:3000`.

### 3. Configurar e executar o Front-end
Em um segundo terminal, a partir da raiz do projeto:
```bash
cd frontend
npm install
npm run dev
```
A interface web estará acessível em `http://localhost:5173`.

### 4. Verificação de Build de Produção (Opcional)
Para validar a compilação TypeScript e o empacotamento final de ambos os projetos:
```bash
# No diretório backend/
npm run build

# No diretório frontend/
npm run build
```

---

## Credenciais de Teste (Seed)

Após a execução do comando `npx prisma db seed`, os seguintes usuários estarão disponíveis para avaliação:

| Perfil | Usuário (`username`) | Senha | Escopo de Acesso |
| :--- | :--- | :--- | :--- |
| **Secretaria** | `secretaria` | `Admin@123` | Gestão de cursos, disciplinas, grades, professores, turmas e alunos. |
| **Aluno** | `mariana.cc` | `Senha@123` | Consulta de turmas, efetivação/cancelamento de matrículas e painel de progresso. |

---

## Evoluções Futuras

* **Lançamento de Notas e Frequência:** Criação de módulo específico para o perfil `PROFESSOR` registrar aprovações e reprovações diretamente na tabela `Historico`.
* **Fila de Espera e Processamento de Vagas:** Implementação de fila de prioridade para turmas lotadas e remanejamento automático em caso de cancelamento.
* **Suíte Automatizada de Testes:** Adição de testes unitários e de integração (E2E) com Jest e Supertest cobrindo os cenários de choque de horário, transação de vagas e transbordo de carga horária.
* **Containerização:** Configuração de `Dockerfile` e `docker-compose.yml` para orquestração padronizada de banco de dados, API e front-end em ambiente isolado.