# Exploração Técnica e Elicitação — Travessia de Conexões

> Documento de exploração (pré-especificação). Base: `docs/prd_final.md`.
> Data: 02/12/2026 · Status: **decisões principais tomadas — Onda 0 em andamento**

---

## 0. Decisões registradas (02/12/2026)

| # | Decisão | Origem |
|---|---|---|
| D1 | Entrega em ondas conforme Seção 5 | Cliente (Q1) |
| D2 | Stack da Seção 2 aprovada | Cliente |
| D3 | Projeto GCP em conta administrada pela **Natural Tecnologia** | Cliente (Q3) |
| D4 | **Sem domínio próprio** no MVP — URL padrão do Cloud Run (`*.run.app`); QR codes apontam para ela | Cliente (Q5) |
| D5 | Sem manual de marca/fontes oficiais; logo será enviado em PDF. Tipografia: **Fraunces** (títulos) + **Inter** (texto) | Cliente (Q11) |
| D6 | Mesmo evento: **e-mail prevalece**; WhatsApp do contato é atualizado | Cliente (Q12) |
| D7 | Região `southamerica-east1`; Cloud SQL zonal com backup diário + PITR (HA regional opcional via `SQL_HA=REGIONAL`) | Padrão técnico (Q4/Q6) |
| D8 | **Usuários criados pelo admin** com senha provisória (troca obrigatória no 1º acesso); sem e-mail de convite. Autenticação própria (scrypt + sessão em cookie) no lugar do Better Auth | Cliente (Q7) |
| D9 | Validação da roleta por **código digitado e por QR**. O QR do visitante abre `/operador?c=CÓDIGO&e=evento` (funciona com a câmera nativa) e também pode ser lido pelo botão "Ler QR" | Cliente (Q15) |
| D10 | Carga a partir de `Carga_Inicial_Game_HUB_Pontos_Diversos.xlsx` (v1, 01/12). **Tipos de parceria = necessidades do perfil P10**; soluções sem descrição → resultado mostra só o nome (Q10) | Planilha |
| D11 | Animações em CSS (sem biblioteca Motion) para reduzir o JavaScript da página do visitante | Técnico (RNF-01) |

**Pendentes:** PDF do logo, texto da política de dados (`politica_dados` está como [A SER FORNECIDO PELO HUB]), nome/local do evento de 10/12, Q2, Q9, Q13, Q14, Q16, Q17.

---

## 1. Leitura do PRD — o que realmente define a arquitetura

O produto tem **três superfícies** com perfis de carga e exigências muito diferentes:

```
┌───────────────────────────┐  ┌────────────────────────┐  ┌─────────────────────────────┐
│  VISITANTE (público)      │  │  OPERADOR (estande)    │  │  ADMIN (back-office)        │
│  celular 4G / tablet      │  │  celular, autenticado  │  │  desktop, autenticado       │
│  ≤3s por tela, WCAG AA    │  │  ≤2s validação         │  │  CMS + relatórios + export  │
│  conexão instável         │  │  concorrência (1 giro) │  │  LGPD, auditoria            │
│  design "sofisticado"     │  │  UI mínima, alto contr.│  │  produtividade > estética   │
└─────────────┬─────────────┘  └───────────┬────────────┘  └──────────────┬──────────────┘
              │                            │                              │
              └──────────────┬─────────────┴──────────────────────────────┘
                             ▼
                 API + Postgres (região São Paulo)
```

Pontos do PRD que **mais pesam** nas decisões técnicas:

| Requisito | Implicação técnica |
|---|---|
| RNF-01 ≤3s/tela em 4G | Bundle do visitante pequeno; conteúdo carregado **uma vez** no início; etapas seguintes sem rede |
| RNF-04 conexão instável | Estado da jornada no cliente (persistido), envio com retry idempotente |
| RF-13 "alterações valem para jornadas iniciadas após o salvamento" | **Snapshot versionado do conteúdo**: a jornada guarda `content_version_id` |
| RF-10/RF-11 giro único + validação simultânea | Restrição única no banco + `UPDATE ... WHERE spun_at IS NULL` atômico |
| RNF-08 dados em território nacional | Região **`southamerica-east1` (São Paulo)** para app, banco e backups |
| RNF-10 GCP obrigatório | Cloud Run + Cloud SQL (serviços gerenciados, sem servidor para administrar) |
| Relatórios/funil/comparações (RF-17) | Modelo **relacional** — SQL resolve funil, rankings e cruzamentos com facilidade |
| RNF-03 99,5% em evento | Sem cold start em horário de evento (`min-instances ≥ 1`), deploy fora do horário |

**Insight central:** o conteúdo inteiro do game é pequeno (10 perfis, 85 necessidades, ~60 soluções, 195 ligações ≈ 30–50 KB de JSON). Dá para entregar **tudo no primeiro carregamento** e fazer a jornada inteira (perfil → necessidades → resultado) **instantânea e sem rede**, chamando o servidor só em 3 momentos: iniciar, (pings de funil em segundo plano), e enviar o cadastro. Isso atende desempenho, conexão instável e a regra de versionamento de uma vez só.

---

## 2. Stack recomendada

### 2.1 Visão geral

| Camada | Escolha | Por quê |
|---|---|---|
| Framework web | **Next.js (App Router) + TypeScript** — um único app com 3 áreas (`/e/[slug]`, `/operador`, `/admin`) | Um deploy, um código, SSR rápido da tela de boas-vindas; ecossistema mais maduro para entregar em prazo curto |
| UI visitante | **Tailwind CSS** + tokens da paleta (RNF-07) + **Motion** (animações com `prefers-reduced-motion`) | Controle fino do visual "elegante"; CSS mínimo enviado |
| Componentes acessíveis | **Radix UI / shadcn/ui** (admin e operador) | Primitivas WAI-ARIA prontas → WCAG AA mais barato |
| Banco | **Cloud SQL for PostgreSQL** (São Paulo), backups diários automáticos + PITR | Relacional, transações, restrições únicas, relatórios em SQL; restauração ≪ 4h |
| ORM / migrações | **Drizzle ORM** | Leve, tipado, SQL explícito (bom para relatórios), cold start menor que Prisma |
| Autenticação (admin/operador) | **Better Auth** (e-mail+senha, convites, papéis) sobre o próprio Postgres | Atende convite, bloqueio 5 tentativas/15 min, desativação, sem dependência externa |
| Hospedagem | **Cloud Run** (`southamerica-east1`), container Next.js `standalone` | Serverless, escala 0→N, `min-instances=1` em dias de evento |
| CDN / assets | Cloud Run + **Cloud CDN via Load Balancer** (opcional) ou cache HTTP agressivo nos assets estáticos | 4G com latência baixa para assets imutáveis |
| Antirrobô (RNF-09) | **reCAPTCHA Enterprise (invisível, score)** + rate limit por IP | Sem atrito para o visitante; produto nativo GCP |
| E-mail (convites/reset) | SMTP transacional (ex.: SendGrid, Amazon SES, Resend) — **a definir** | GCP não tem e-mail transacional nativo |
| Agendamentos (LGPD) | **Cloud Scheduler → endpoint/Cloud Run Job** | Anonimização automática diária (US 6.2) |
| Segredos | **Secret Manager** | Credenciais do banco/SMTP/reCAPTCHA |
| CI/CD | **GitHub Actions → Artifact Registry → Cloud Run** (Workload Identity Federation, sem chave) | Deploy em minutos, rollback por revisão |
| Observabilidade | Cloud Logging + Cloud Monitoring + **uptime check** com alerta | Saber antes do cliente se caiu no evento |
| QR code | lib `qrcode` (SVG/PNG alta resolução) | Download para impressão (US 4.1) |
| Exportação | `exceljs` (.xlsx) | Planilha para o comercial (US 5.3) |
| Testes | Vitest (motor de recomendação), Playwright + **axe-core** (jornada + acessibilidade) | Cenário de referência do briefing vira teste automático |

### 2.2 Alternativas consideradas

| Alternativa | Veredito |
|---|---|
| **SvelteKit** | Bundle ainda menor e animações nativas excelentes. Perde para Next.js em ecossistema de admin/acessibilidade pronto e em velocidade de entrega no prazo. Boa opção se o prazo fosse maior. |
| **Firestore** no lugar de Postgres | Ótimo para escrita em tempo real, mas funil, rankings, comparação entre eventos e "um contato por unidade" ficam caros/complexos. Garantia de giro único exige transações — Postgres faz isso nativamente. ❌ |
| **Firebase App Hosting** | Simplifica deploy de Next.js com CDN, mas menos controle de região/`min-instances` e de rede para Cloud SQL. Cloud Run direto é mais previsível. |
| **App Engine** | Legado em relação ao Cloud Run; sem vantagem. ❌ |
| **Identity Platform (Firebase Auth)** | Funciona, mas a regra "5 tentativas → 15 min" e convites com papéis viram código customizado de qualquer forma. Better Auth mantém tudo no mesmo banco (e em território nacional). |
| **Backend separado (NestJS/Go)** | Mais uma peça para implantar e manter. Volume (50 simultâneos / 500 por dia) não justifica. ❌ |
| **Cloud SQL vs AlloyDB** | AlloyDB é superdimensionado para esse volume. Cloud SQL Enterprise, instância pequena. |

### 2.3 Estimativa de custo mensal (ordem de grandeza)

| Item | Faixa |
|---|---|
| Cloud SQL Postgres (instância pequena, sem HA) | US$ 10–30 |
| Cloud SQL com **HA regional** (recomendado em evento) | US$ 50–90 |
| Cloud Run (`min-instances=1` só em dias de evento) | US$ 0–25 |
| Load Balancer + CDN (opcional) | ~US$ 18 + tráfego |
| reCAPTCHA Enterprise | gratuito até 10 mil avaliações/mês |

---

## 3. Arquitetura proposta

```
Visitante (QR / tablet)                Operador / Admin
        │                                     │
        ▼                                     ▼
┌──────────────────────────────────────────────────────────┐
│  Cloud Run — Next.js (southamerica-east1)                │
│                                                          │
│  /e/[slug]            → boas-vindas (SSR) + snapshot JSON│
│  /e/[slug]/tablet     → mesmo, com modo quiosque         │
│  /api/journeys/*      → iniciar · etapa · cadastrar      │
│  /operador            → validar/registrar/desfazer giro  │
│  /admin/*             → CMS, eventos, relatórios, LGPD   │
│  /api/cron/retention  ← Cloud Scheduler (diário)         │
└───────────────┬──────────────────────────────────────────┘
                │ conector Cloud SQL (IAM)
                ▼
     Cloud SQL Postgres (São Paulo) ── backups diários + PITR
```

### 3.1 Fluxo do visitante (latência mínima)

```
GET /e/{slug}            → HTML SSR + snapshot de conteúdo publicado (cacheável por versão)
POST /api/journeys       → cria jornada "Iniciada" (guarda content_version_id)
   ... perfil / necessidades / voltar → 100% local, instantâneo
   ... pings de funil (sendBeacon, fire-and-forget, não bloqueiam a UI)
POST /api/journeys/{id}/register  (idempotency-key, retry)
   → upsert do contato no evento, calcula recomendação no servidor,
     registra unidades, gera/reutiliza código → devolve resultado + código
   ... resultado → roleta → "Concluí" (beacon)
```

O motor de recomendação é uma **função pura compartilhada** (mesmo código no cliente para a pré-visualização do admin e no servidor como fonte da verdade).

### 3.2 Modelo de dados (esboço)

```
content_version (id, published_at, published_by, snapshot jsonb)
profile, need, solution, business_unit, need_solution(type: principal|complementar),
solution_unit, partnership_type, ui_text            ← fonte editável (rascunho)

event (id, slug, name, location, starts_on, ends_on, status, is_test, idle_timeout_s)
contact (id, event_id, name, email, whatsapp, org, city, uf, marketing_opt_in,
         anonymized_at)            UNIQUE(event_id, email), UNIQUE(event_id, whatsapp)
journey (id, event_id, contact_id?, content_version_id, mode: qr|tablet,
         started_at, profile_at, needs_at, registered_at, result_at, completed_at,
         profile_id, need_ids[], partnership_type_ids[], result jsonb, unit_ids[])
spin_code (id, event_id, contact_id, code, spun_at, spun_by, undone_at…)
         UNIQUE(event_id, contact_id), UNIQUE(event_id, code)
spin_log, audit_log, export_log, user (role, failed_attempts, locked_until, active)
```

Giro concorrente (US 2.1 C4): `UPDATE spin_code SET spun_at=now(), spun_by=$op WHERE code=$c AND event_id=$e AND spun_at IS NULL RETURNING *` — zero linhas ⇒ mostra "Giro já realizado".

### 3.3 Design (RNF-07 + "sofisticado")

- **Tokens** da paleta como variáveis CSS; acentos claros (amarelo/verde/laranja) só como decoração/superfície, nunca texto sobre claro. Validar todos os pares com checagem de contraste automatizada.
- **Tipografia**: uma serifada de display contemporânea para títulos de conquista + uma sans humanista para leitura (ex.: *Fraunces* + *Inter*, ou fontes oficiais do HUB se houver). Self-hosted via `next/font` (sem requisição externa).
- **Linguagem visual "travessia"**: barra de progresso como um caminho que conecta pontos com as cores do logo; cartões de perfil com respiro generoso; microanimação de "conexão" no título conquistado; tela da roleta em fundo índigo `#281060` com código em tipografia grande e espaçada.
- **Modos**: alto contraste (toggle) e tamanho de texto (A/A+/A++) persistidos no dispositivo; tudo navegável por teclado; foco visível com cor da marca.
- **Entregável de design**: protótipo navegável das 6 telas para aprovação da Natureza França antes de codificar o visual final.

---

## 4. Riscos

| # | Risco | Severidade | Mitigação |
|---|---|---|---|
| R1 | **Prazo**: hoje é 02/12; homologação 08/12 (6 dias); evento 10/12 | 🔴 Crítico | Fatiar o MVP em ondas (Seção 5); conteúdo/design aprovados em paralelo |
| R2 | Planilha `Mapa_...xlsx` ainda não está no repositório | 🔴 Alto | Recebê-la hoje; script de carga + teste conferindo 10/6/85/195 |
| R3 | Internet do evento / Wi-Fi do tablet | 🟠 Médio | Jornada local-first; 4G de reserva no tablet; retry no cadastro |
| R4 | Cold start ou deploy em horário de evento | 🟠 Médio | `min-instances=1`, congelamento de deploy, uptime check |
| R5 | Ambiguidade na identificação do contato (e-mail de A + WhatsApp de B) | 🟡 Médio | Definir regra (pergunta Q12) |
| R6 | Auditoria de acessibilidade antes de 08/12 | 🟡 Médio | axe-core no CI + teste manual com leitor de tela (TalkBack/VoiceOver) |

---

## 5. Proposta de faseamento (para caber no prazo)

| Onda | Entrega | Data alvo |
|---|---|---|
| **0** | Infra GCP, CI/CD, banco, carga da planilha, tokens de design | 03/12 |
| **1 — P0 evento** | Jornada completa do visitante + modo tablet + motor de recomendação + código da roleta + tela do Operador + cadastro de eventos com QR + login | 06/12 |
| **2 — P0 gestão** | Exportação de contatos, funil básico, edição de textos, edição de perfis/necessidades/soluções/ligações com validações | 08/12 (homologação) |
| **3 — P1 pós-evento** | Distribuições e comparação entre eventos, pré-visualização no admin, LGPD (exclusão/anonimização automática), histórico completo, convite por e-mail | após 10/12 |

> Se o cliente exigir **todo** o PRD em 08/12, a recomendação é congelar escopo hoje e aceitar risco explícito.

---

## 6. Perguntas de elicitação (abertas)

### A. Prazo e escopo
- **Q1.** O faseamento da Seção 5 é aceitável? Quais itens são **inegociáveis** para 10/12 (ex.: relatórios podem vir depois, desde que os dados estejam sendo coletados)?
- **Q2.** Quantos dias tem o evento de 10/12 e qual o horário (para janela de congelamento de deploy e `min-instances`)?

### B. Infraestrutura GCP
- **Q3.** Já existe projeto GCP / conta de faturamento? É da Natural Tecnologia ou do HUB? Quem terá acesso de proprietário?
- **Q4.** Confirmar região **São Paulo (`southamerica-east1`)** para atender RNF-08.
- **Q5.** Qual domínio/subdomínio (ex.: `conexoes.hubpontosdiversos.com.br`)? Quem controla o DNS?
- **Q6.** Aceita o custo extra de Cloud SQL em **alta disponibilidade** (~US$ 50–90/mês) ou basta backup diário (restauração em < 1h, com indisponibilidade nesse período)?
- **Q7.** Qual provedor de e-mail para convites/redefinição de senha? Existe conta SMTP do HUB/Natural?

### C. Conteúdo
- **Q8.** Enviar a planilha `Mapa_Necessidades_x_Solucoes_HUB_Pontos_Diversos.xlsx`. Ela já contém: títulos e descrições de perfil? descrições curtas das soluções? ligação solução→unidade? os tipos de parceria?
- **Q9.** Textos do briefing (boas-vindas, tela da roleta, consentimento, política de dados) já estão aprovados? Quem é o controlador/encarregado (DPO) a citar na política?
- **Q10.** As soluções no resultado mostram só nome, ou nome + descrição + algum link/CTA?

### D. Design e marca
- **Q11.** Há manual de marca, logo em vetor (SVG/AI) e fontes oficiais? Se não, aprova a dupla tipográfica proposta?
- **Q11b.** Há ilustrações/ícones próprios ou podemos criar uma linguagem gráfica de "caminho/conexões" com a paleta?

### E. Regras de negócio ambíguas
- **Q12.** No mesmo evento, se o e-mail coincidir com o contato A e o WhatsApp com o contato B, qual prevalece? (Sugestão: e-mail prevalece; WhatsApp é atualizado.)
- **Q13.** O "Voltar" a partir do **Resultado** é permitido? (PRD diz "até o cadastro" — entendemos que após o cadastro não há volta.)
- **Q14.** Se a pessoa refaz a jornada com outro perfil no mesmo evento, a exportação mostra **uma linha por contato e evento** — com os dados da **última** jornada ou consolidados?
- **Q15.** O Operador vê o código digitado manualmente apenas, ou também quer **ler QR** exibido na tela da roleta (mais rápido na fila)?

### F. Operação no estande
- **Q16.** Modelo/sistema do tablet (iPad? Android?). Será usado em modo quiosque (Acesso Guiado / fixação de tela)?
- **Q17.** Haverá Wi-Fi dedicado ou apenas 4G? Quantos operadores validando em paralelo?

---

## 7. Próximos passos

1. Respostas da Seção 6 (prioridade: Q1, Q3, Q5, Q8, Q11).
2. Converter esta exploração em especificação de mudanças (proposta + design + tarefas) por onda.
3. Onda 0: provisionar GCP e repositório (scaffold Next.js, Drizzle, CI).
