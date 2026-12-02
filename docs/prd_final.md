# Product Requirements Document (PRD) — Game HUB Pontos Diversos ("Travessia de Conexões")

## 1. Visão Geral e Problema

**Problema.** O HUB Pontos Diversos tem um portfólio amplo (6 unidades de negócio e dezenas de soluções) que atende públicos muito diferentes: do microempreendedor ao governo, de empresas compradoras a fundações. Em eventos, a equipe do estande não consegue qualificar cada visitante nem explicar todo o portfólio. O visitante não sabe "por onde entrar" no HUB, e após o evento o HUB não tem registro estruturado de quem passou, do que precisa e qual unidade deve fazer o contato.

**Objetivo do produto.** Uma experiência digital gamificada, de até 3 minutos, usada em eventos recorrentes, que:
1. identifica o perfil do visitante e o que ele busca;
2. recomenda as soluções do HUB mais aderentes e atribui um título ao perfil do visitante;
3. captura um contato qualificado, com consentimento, e o associa às unidades de negócio responsáveis;
4. libera um giro na Roleta de Surpresas física do estande, com controle de uso único;
5. oferece ao HUB uma área administrativa para editar os caminhos (perfis, necessidades, soluções, unidades e suas ligações) e relatórios de gestão por evento.

**Elementos de gamificação adotados (MVP).** Narrativa de "travessia/conexão" (alinhada à Metodologia Travessias do HUB); progresso visível por etapas; retorno visual imediato a cada escolha; identidade/título do perfil no resultado ("Você é um(a) Conector(a) de Impacto"); desbloqueio do resultado após o cadastro; recompensa tangível (roleta física).

**Restrições de negócio.**
* Primeiro uso em evento no dia **10/12/2026**. Versão de homologação disponível ao cliente em **08/12/2026**.
* Responsável do cliente por aprovação de textos/telas e testes: **Natureza França** — WhatsApp (71) 9211-8045.
* A roleta é física e independente do sistema; não há sorteio ou prêmio digital.

## 2. Personas

* **Visitante (jogador):** pessoa que passa pelo estande e pertence a um dos 9 perfis do briefing (empreendedor, empresa que quer qualificar equipes, empresa que quer investir em impacto, empresa compradora, instituto/fundação, governo, hub/incubadora, universidade, organizador de eventos) ou deseja ser parceiro. Tem pouco tempo, está em pé, usa o próprio celular (via QR code) ou o tablet do estande. Pode ter deficiência visual ou motora. Dor: não sabe o que o HUB oferece para ele. Objetivo: descobrir rapidamente "o que o HUB tem para mim" e ganhar o giro na roleta.
* **Visitante representante institucional (subtipo):** gestor público, executivo de ESG ou de compras. Não joga por diversão; espera linguagem séria e caminho curto. Objetivo: sair com indicação clara e um contato registrado.
* **Operador(a) de Estande:** membro da equipe do HUB no evento. Dor: validar a conclusão do game em segundos, sem filas, e evitar que a mesma pessoa gire a roleta duas vezes. Objetivo: confirmar o código do visitante e registrar o giro pelo celular.
* **Administrador(a) do HUB:** pessoa da equipe que mantém o conteúdo e acompanha os resultados. Dor: hoje depende de terceiros para qualquer ajuste e não tem dados dos eventos. Objetivo: editar caminhos, textos e eventos sem suporte técnico; consultar relatórios e exportar contatos para o comercial.
* **Gestão/Diretoria do HUB (consumidora de relatórios, via Administrador):** precisa de números consolidados por evento para decisões comerciais e para prestar contas a parceiros e patrocinadores.

## 3. Escopo do MVP

* **Dentro do Escopo:**
  * Jornada do visitante em 6 etapas: Boas-vindas → Perfil (1 de 10) → Necessidades (1 a 3) → Cadastro → Resultado personalizado → Tela da Roleta com código de validação.
  * Caminho específico "Quero ser parceiro(a)" com escolha do tipo de parceria.
  * Motor de recomendação configurável (ligação necessidade → solução principal/complementar → unidade).
  * Carga inicial do conteúdo a partir do mapa revisado `Mapa_Necessidades_x_Solucoes_HUB_Pontos_Diversos.xlsx` (10 perfis, 85 necessidades, 195 ligações), editável depois pelo Administrador.
  * Modo tablet do estande (reinício automático por inatividade).
  * Validação de giro da roleta pelo Operador de Estande (uso único por pessoa por evento).
  * Área administrativa: eventos, perfis, necessidades, soluções, unidades, ligações, títulos de perfil, textos das telas, usuários.
  * Relatórios: funil, distribuição de perfis/necessidades/soluções, contatos por unidade, giros, comparação entre eventos; exportação de contatos em planilha.
  * Consentimento e direitos do titular conforme a LGPD.
  * Acessibilidade: compatibilidade com leitor de tela, alto contraste, ajuste de tamanho de texto, navegação sem toque (teclado).
  * Identidade visual baseada exclusivamente na paleta do briefing (ver RNF-07).
* **Fora de Escopo:**
  * Roleta virtual, animação de sorteio ou controle de estoque de brindes.
  * Vídeos em Libras (segunda versão).
  * Envio automático do resultado por e-mail ou WhatsApp.
  * Integração com CRM ou outros sistemas do HUB (a entrega de contatos é por exportação).
  * Compartilhamento do resultado/título em redes sociais.
  * Pontuação acumulada, ranking, níveis ou desafios cronometrados.
  * Escolha de mais de um perfil; perguntas adicionais (porte, segmento etc.).
  * Coleta de raça, etnia, gênero ou outro dado pessoal sensível.
  * Visão restrita por unidade de negócio (cada unidade ver só seus contatos).
  * Versão permanente no site do HUB e múltiplos idiomas.
  * Funcionamento totalmente sem internet.

## 4. Histórias de Usuário e Critérios de Aceitação

### Épico 1: Jornada do Visitante

* **US 1.1:** Como Visitante, eu quero iniciar o game pelo meu celular ou pelo tablet do estande para descobrir minha conexão com o HUB.
  * **Critérios de Aceitação:**
    * *Cenário 1: Acesso por QR code em evento ativo*
      * **Dado** que existe um evento com status "Ativo" e seu QR code está exposto no estande
      * **Quando** o visitante lê o QR code
      * **Então** a tela de boas-vindas do evento é exibida em até 3 segundos em conexão móvel 4G, com o botão "Começar" e a indicação "leva cerca de 2 minutos"
    * *Cenário 2: Evento encerrado ou inexistente*
      * **Dado** que o link pertence a um evento com status "Encerrado" ou "Rascunho"
      * **Quando** o visitante o acessa
      * **Então** é exibida a mensagem "Esta experiência não está disponível no momento" com os canais oficiais do HUB, e nenhuma jornada é registrada
    * *Cenário 3: Início de jornada*
      * **Dado** que o visitante está na tela de boas-vindas de um evento ativo
      * **Quando** toca em "Começar"
      * **Então** uma jornada é registrada como "Iniciada" para o evento e a barra de progresso mostra "Etapa 1 de 5"

* **US 1.2:** Como Visitante, eu quero escolher o perfil que mais me representa para receber recomendações adequadas.
  * **Critérios de Aceitação:**
    * *Cenário 1: Exibição dos perfis*
      * **Dado** que o visitante iniciou a jornada
      * **Quando** a etapa de perfil é exibida
      * **Então** são mostrados todos os perfis com status "Ativo", na ordem definida pelo Administrador, cada um com nome e descrição curta
    * *Cenário 2: Seleção única*
      * **Dado** que o visitante tocou em um perfil
      * **Quando** toca em outro perfil
      * **Então** apenas o último fica selecionado, e o botão "Continuar" fica habilitado somente com um perfil selecionado

* **US 1.3:** Como Visitante, eu quero marcar até 3 coisas que busco para que o resultado reflita minhas prioridades.
  * **Critérios de Aceitação:**
    * *Cenário 1: Lista de necessidades do perfil*
      * **Dado** que o visitante escolheu um perfil
      * **Quando** a etapa de necessidades é exibida
      * **Então** são mostradas apenas as necessidades ativas daquele perfil, e a barra de progresso indica "Etapa 2 de 5"
    * *Cenário 2: Limite de seleção*
      * **Dado** que o visitante já marcou 3 necessidades
      * **Quando** tenta marcar uma quarta
      * **Então** a marcação não é aceita e é exibido o aviso "Escolha até 3 opções", lido também pelo leitor de tela
    * *Cenário 3: Seleção mínima*
      * **Dado** que nenhuma necessidade está marcada
      * **Quando** a tela é exibida
      * **Então** o botão "Continuar" fica desabilitado
    * *Cenário 4: Voltar sem perder escolhas*
      * **Dado** que o visitante está em qualquer etapa anterior ao cadastro concluído
      * **Quando** toca em "Voltar"
      * **Então** retorna à etapa anterior com as escolhas preservadas; se trocar o perfil, as necessidades marcadas são descartadas

* **US 1.4:** Como Visitante, eu quero me cadastrar de forma rápida e segura para desbloquear meu resultado.
  * **Critérios de Aceitação:**
    * *Cenário 1: Cadastro válido*
      * **Dado** que o visitante está na etapa de cadastro
      * **Quando** informa nome, e-mail, WhatsApp, organização, cidade e UF, marca o consentimento obrigatório e toca em "Ver meu resultado"
      * **Então** o cadastro é salvo associado à jornada e ao evento, e o resultado é exibido
    * *Cenário 2: Validação de campos*
      * **Dado** que o e-mail tem formato inválido, o WhatsApp não tem 10 ou 11 dígitos (com DDD) ou algum campo obrigatório está vazio
      * **Quando** o visitante tenta avançar
      * **Então** o envio é bloqueado e cada campo com erro mostra mensagem específica, anunciada ao leitor de tela
    * *Cenário 3: Sem consentimento*
      * **Dado** que o consentimento obrigatório não foi marcado
      * **Quando** o visitante tenta avançar
      * **Então** o botão permanece desabilitado e o link "Como usamos seus dados" está disponível
    * *Cenário 4: Comunicações opcionais*
      * **Dado** o campo opcional "Aceito receber novidades do HUB"
      * **Quando** o visitante não o marca
      * **Então** o cadastro é concluído normalmente e o contato é registrado como "não aceita comunicações"
    * *Cenário 5: Pessoa já cadastrada no mesmo evento*
      * **Dado** que já existe cadastro no evento com o mesmo e-mail ou o mesmo WhatsApp
      * **Quando** o visitante conclui um novo cadastro
      * **Então** os dados do contato são atualizados, a nova jornada é registrada, o resultado é exibido, e o direito ao giro segue a regra da US 1.6, Cenário 3
    * *Cenário 6: Falha de conexão no envio*
      * **Dado** que a conexão caiu no momento do envio
      * **Quando** o visitante toca em "Ver meu resultado"
      * **Então** é exibida a mensagem "Sem conexão. Tente novamente" com o botão "Tentar de novo", e as respostas e dados digitados não são perdidos

* **US 1.5:** Como Visitante, eu quero ver um resultado personalizado com meu título de perfil e as soluções recomendadas para saber como o HUB pode me ajudar.
  * **Critérios de Aceitação:**
    * *Cenário 1: Composição do resultado*
      * **Dado** que o visitante escolheu o perfil e N necessidades (1 ≤ N ≤ 3)
      * **Quando** o resultado é gerado
      * **Então** cada solução recebe pontuação = soma de 2 pontos por ligação "principal" e 1 ponto por ligação "complementar" com as necessidades escolhidas; a seção "Recomendado para você" lista até 5 soluções que tenham ao menos uma ligação principal, em ordem decrescente de pontuação; a seção "Você também pode se interessar por" lista até 3 das soluções restantes com pontuação maior que zero, também em ordem decrescente de pontuação; empates seguem a ordem de exibição definida pelo Administrador
    * *Cenário 2: Exemplo de referência (briefing)*
      * **Dado** o perfil "Empresa que deseja qualificar suas equipes" e a necessidade "Qualificar equipes para lidar com diversidade e inclusão", com o mapa de carga inicial
      * **Quando** o resultado é gerado
      * **Então** "Formação de equipes" e "Jornada de Diversidade e Inclusão" aparecem em "Recomendado para você", e "Formação de lideranças" e "Diagnóstico organizacional" aparecem em "Você também pode se interessar por"
    * *Cenário 3: Título do perfil*
      * **Dado** que o perfil escolhido possui título configurado
      * **Quando** o resultado é exibido
      * **Então** o título e sua descrição aparecem em destaque no topo, com microanimação de conquista que respeita a preferência do sistema por "reduzir movimento"
    * *Cenário 4: Unidades não visíveis*
      * **Dado** qualquer resultado
      * **Quando** é exibido ao visitante
      * **Então** nenhuma unidade de negócio é mostrada; as unidades das soluções recomendadas ficam registradas apenas para uso interno
    * *Cenário 5: Caminho "Quero ser parceiro(a)"*
      * **Dado** que o visitante escolheu o perfil "Quero ser parceiro(a)" e marcou 1 a 3 tipos de parceria
      * **Quando** o resultado é exibido
      * **Então** aparece o título "Parceiro(a) Estratégico(a)", a lista dos tipos escolhidos e a mensagem "Nossa equipe de parcerias entrará em contato", sem lista de soluções

* **US 1.6:** Como Visitante, eu quero receber um código para mostrar no estande e ganhar meu giro na Roleta de Surpresas.
  * **Critérios de Aceitação:**
    * *Cenário 1: Tela da roleta*
      * **Dado** que o visitante viu seu resultado
      * **Quando** toca em "Continuar"
      * **Então** é exibida a tela "SUA CONEXÃO COM O HUB MERECE UMA SURPRESA!" com o texto do briefing, um código de 6 caracteres sem caracteres ambíguos (sem 0/O, 1/I/L), o nome do visitante e o botão "CONCLUÍ MINHA EXPERIÊNCIA!"
    * *Cenário 2: Conclusão*
      * **Dado** que o visitante está na tela da roleta
      * **Quando** toca em "CONCLUÍ MINHA EXPERIÊNCIA!"
      * **Então** a jornada é marcada como "Concluída" e o código continua visível até o visitante sair da tela (ou até o reinício do modo tablet)
    * *Cenário 3: Direito único ao giro por evento*
      * **Dado** que o contato (mesmo e-mail ou WhatsApp) já possui um código no evento
      * **Quando** conclui outra jornada no mesmo evento
      * **Então** é exibido o mesmo código; se o giro já foi validado, a tela informa "Você já girou a roleta neste evento. Obrigado!"
    * *Cenário 4: Novo evento*
      * **Dado** que o contato participou de um evento anterior
      * **Quando** conclui a jornada em outro evento ativo
      * **Então** recebe um novo código válido apenas para o novo evento

* **US 1.7:** Como Operador de Estande, eu quero que o tablet do estande volte sozinho à tela inicial para que o próximo visitante não veja dados de outra pessoa.
  * **Critérios de Aceitação:**
    * *Cenário 1: Inatividade*
      * **Dado** que o game foi aberto pelo link do modo tablet do evento
      * **Quando** passam 90 segundos sem interação (valor configurável pelo Administrador entre 30 e 300 segundos)
      * **Então** é exibido o aviso "Ainda está aí?" por 10 segundos e, sem resposta, o game volta à tela de boas-vindas, descartando dados não enviados
    * *Cenário 2: Após a conclusão*
      * **Dado** que o visitante tocou em "CONCLUÍ MINHA EXPERIÊNCIA!" no modo tablet
      * **Quando** passam 20 segundos
      * **Então** o game volta à tela de boas-vindas
    * *Cenário 3: Celular do visitante*
      * **Dado** que o game foi aberto pelo QR code no celular do visitante
      * **Quando** há inatividade
      * **Então** não há reinício automático; a jornada permanece onde parou enquanto a página estiver aberta

### Épico 2: Validação da Roleta

* **US 2.1:** Como Operador de Estande, eu quero validar o código do visitante pelo celular para liberar o giro uma única vez.
  * **Critérios de Aceitação:**
    * *Cenário 1: Código válido*
      * **Dado** que o Operador está autenticado e selecionou o evento ativo
      * **Quando** digita um código existente, do mesmo evento e ainda não utilizado
      * **Então** são exibidos nome e perfil do visitante e o botão "Registrar giro"; ao tocar, o giro é registrado com data, hora e operador, e a tela mostra "Giro liberado" em destaque verde
    * *Cenário 2: Código já utilizado*
      * **Dado** um código cujo giro já foi registrado
      * **Quando** o Operador o consulta
      * **Então** é exibido "Giro já realizado em [data/hora] por [operador]" em destaque vermelho, sem opção de novo registro
    * *Cenário 3: Código inválido ou de outro evento*
      * **Dado** um código inexistente ou de outro evento
      * **Quando** o Operador o consulta
      * **Então** é exibido "Código não encontrado neste evento" e nada é registrado
    * *Cenário 4: Validação simultânea*
      * **Dado** que dois Operadores tentam registrar o giro do mesmo código ao mesmo tempo
      * **Quando** ambos tocam em "Registrar giro"
      * **Então** apenas um registro é aceito e o outro Operador vê a mensagem do Cenário 2
    * *Cenário 5: Desfazer registro por engano*
      * **Dado** que um giro foi registrado há menos de 5 minutos
      * **Quando** o mesmo Operador toca em "Desfazer"
      * **Então** o registro é cancelado, o código volta a ficar disponível e o cancelamento fica no histórico

### Épico 3: Gestão de Conteúdo e Caminhos

* **US 3.1:** Como Administrador, eu quero cadastrar e editar perfis, necessidades, soluções e unidades para manter o game alinhado ao portfólio do HUB sem depender de suporte técnico.
  * **Critérios de Aceitação:**
    * *Cenário 1: Edição de item*
      * **Dado** que o Administrador está na lista de perfis, necessidades, soluções ou unidades
      * **Quando** cria ou edita um item (nome, descrição curta, ordem de exibição, status Ativo/Inativo; para perfis, também título e descrição do título)
      * **Então** a alteração é salva e passa a valer para jornadas iniciadas após o salvamento; jornadas em andamento não são afetadas
    * *Cenário 2: Item com histórico*
      * **Dado** um item já usado em alguma jornada
      * **Quando** o Administrador tenta excluí-lo
      * **Então** a exclusão é bloqueada e o sistema oferece "Inativar", preservando os relatórios históricos
    * *Cenário 3: Soluções compartilhadas*
      * **Dado** uma solução ligada a necessidades de vários perfis
      * **Quando** o Administrador altera seu nome
      * **Então** a alteração vale para todos os perfis em que aparece

* **US 3.2:** Como Administrador, eu quero definir quais soluções aparecem para cada necessidade, como principal ou complementar, para controlar o resultado do game.
  * **Critérios de Aceitação:**
    * *Cenário 1: Edição de ligações*
      * **Dado** que o Administrador abriu uma necessidade
      * **Quando** adiciona, remove ou altera o tipo (principal/complementar) de uma solução ligada
      * **Então** a ligação é salva e a pré-visualização mostra o resultado que um visitante teria ao escolher apenas essa necessidade
    * *Cenário 2: Regra de consistência*
      * **Dado** uma necessidade ativa
      * **Quando** o Administrador tenta salvá-la sem nenhuma solução principal ativa
      * **Então** o salvamento é bloqueado com a mensagem "Toda necessidade ativa precisa de ao menos uma solução principal"
    * *Cenário 3: Perfil sem necessidades*
      * **Dado** um perfil ativo sem necessidades ativas
      * **Quando** o Administrador tenta ativá-lo ou inativar sua última necessidade
      * **Então** a ação é bloqueada com mensagem explicativa
    * *Cenário 4: Solução sem unidade*
      * **Dado** uma solução
      * **Quando** é salva sem ao menos uma unidade de negócio
      * **Então** o salvamento é bloqueado

* **US 3.3:** Como Administrador, eu quero que o game já comece com o mapa de necessidades e soluções revisado para estar pronto no evento de 10/12.
  * **Critérios de Aceitação:**
    * *Cenário 1: Carga inicial*
      * **Dado** a planilha `Mapa_Necessidades_x_Solucoes_HUB_Pontos_Diversos.xlsx`
      * **Quando** o sistema é disponibilizado para homologação
      * **Então** os 10 perfis, 6 unidades, 85 necessidades e 195 ligações estão cadastrados, ativos e conferem com a planilha
    * *Cenário 2: Ajustes posteriores*
      * **Dado** que o HUB deseja corrigir o mapa
      * **Quando** o Administrador edita pela área administrativa
      * **Então** não é necessária nova carga de planilha

* **US 3.4:** Como Administrador, eu quero editar os textos das telas do game para ajustar a comunicação sem suporte técnico.
  * **Critérios de Aceitação:**
    * *Cenário 1: Textos editáveis*
      * **Dado** a lista de textos (boas-vindas, instruções de cada etapa, termo de consentimento, política de uso de dados, mensagem da roleta, mensagens de evento indisponível e de parceiro)
      * **Quando** o Administrador altera e salva um texto
      * **Então** o novo texto aparece para jornadas iniciadas após o salvamento
    * *Cenário 2: Limite de tamanho*
      * **Dado** um texto com limite definido (ex.: título de perfil até 40 caracteres, descrição curta até 140)
      * **Quando** o limite é excedido
      * **Então** o salvamento é bloqueado e o contador de caracteres indica o excesso

### Épico 4: Gestão de Eventos

* **US 4.1:** Como Administrador, eu quero cadastrar eventos para separar os dados e gerar o QR code de cada um.
  * **Critérios de Aceitação:**
    * *Cenário 1: Criação*
      * **Dado** que o Administrador informa nome, local, data de início e data de fim
      * **Quando** salva o evento
      * **Então** o evento é criado com status "Rascunho" e são gerados o link e o QR code do visitante e o link do modo tablet, com QR code disponível para download em alta resolução
    * *Cenário 2: Ativação*
      * **Dado** um evento em "Rascunho"
      * **Quando** o Administrador o muda para "Ativo"
      * **Então** os links passam a aceitar jornadas; mais de um evento pode estar ativo ao mesmo tempo
    * *Cenário 3: Encerramento*
      * **Dado** um evento ativo
      * **Quando** o Administrador o encerra
      * **Então** novas jornadas são recusadas (US 1.1, Cenário 2), os dados permanecem nos relatórios e o evento pode ser reaberto pelo Administrador
    * *Cenário 4: Evento de teste*
      * **Dado** um evento marcado como "Teste"
      * **Quando** os relatórios são consultados
      * **Então** seus dados ficam fora dos totais, salvo se o filtro "incluir testes" for marcado

### Épico 5: Relatórios de Gestão

* **US 5.1:** Como Administrador, eu quero ver o funil da jornada por evento para entender onde os visitantes desistem.
  * **Critérios de Aceitação:**
    * *Cenário 1: Funil*
      * **Dado** um evento ou período selecionado
      * **Quando** o Administrador abre o relatório de funil
      * **Então** são exibidos a quantidade e o percentual sobre "Iniciadas" de: Iniciadas, Perfil escolhido, Necessidades escolhidas, Cadastro concluído, Resultado visto, Concluídas e Giros validados, além do tempo médio entre "Iniciada" e "Cadastro concluído"
    * *Cenário 2: Sem dados*
      * **Dado** um filtro sem jornadas
      * **Quando** o relatório é aberto
      * **Então** é exibida a mensagem "Nenhuma interação no período selecionado"

* **US 5.2:** Como Administrador, eu quero ver quais perfis, necessidades, soluções e unidades mais aparecem para orientar o comercial.
  * **Critérios de Aceitação:**
    * *Cenário 1: Distribuições*
      * **Dado** um evento ou período selecionado
      * **Quando** o Administrador abre o relatório de distribuição
      * **Então** são exibidos rankings de perfis escolhidos, necessidades escolhidas, soluções recomendadas como principais e contatos por unidade de negócio, sendo que um contato conta para cada unidade das suas soluções principais (uma vez por unidade)
    * *Cenário 2: Comparação entre eventos*
      * **Dado** que o Administrador seleciona dois ou mais eventos
      * **Quando** abre a comparação
      * **Então** os indicadores do funil e os totais por perfil são exibidos lado a lado

* **US 5.3:** Como Administrador, eu quero exportar a lista de contatos para que a equipe comercial faça o acompanhamento.
  * **Critérios de Aceitação:**
    * *Cenário 1: Exportação*
      * **Dado** filtros de evento, período, perfil e unidade de negócio
      * **Quando** o Administrador toca em "Exportar"
      * **Então** é gerada uma planilha com uma linha por contato e evento contendo: dados do cadastro, aceite de comunicações, evento, data/hora, perfil, necessidades escolhidas, soluções principais, unidades envolvidas, tipo de parceria (quando houver) e situação do giro
    * *Cenário 2: Rastreabilidade*
      * **Dado** qualquer exportação
      * **Quando** é concluída
      * **Então** ficam registrados usuário, data/hora e filtros usados
    * *Cenário 3: Consulta na tela*
      * **Dado** a lista de contatos
      * **Quando** o Administrador busca por nome, e-mail, WhatsApp ou organização
      * **Então** os contatos correspondentes são exibidos com o histórico de jornadas

### Épico 6: Acesso e Proteção de Dados

* **US 6.1:** Como Administrador, eu quero gerenciar os usuários da área administrativa para controlar quem acessa os dados.
  * **Critérios de Aceitação:**
    * *Cenário 1: Papéis*
      * **Dado** que o Administrador cria um usuário com nome, e-mail e papel ("Administrador" ou "Operador de Estande")
      * **Quando** o usuário define sua senha pelo convite recebido
      * **Então** o Operador acessa apenas a validação de giros dos eventos ativos, e o Administrador acessa todas as funções
    * *Cenário 2: Bloqueio por tentativas*
      * **Dado** um usuário que errou a senha 5 vezes seguidas
      * **Quando** tenta novamente
      * **Então** o acesso fica bloqueado por 15 minutos e pode ser liberado antes por redefinição de senha
    * *Cenário 3: Desativação*
      * **Dado** um usuário desativado
      * **Quando** tenta acessar
      * **Então** o acesso é negado e suas ações anteriores permanecem no histórico

* **US 6.2:** Como Administrador, eu quero atender pedidos de titulares de dados para cumprir a LGPD.
  * **Critérios de Aceitação:**
    * *Cenário 1: Exclusão a pedido*
      * **Dado** um contato que solicitou a exclusão dos seus dados
      * **Quando** o Administrador executa "Excluir dados pessoais"
      * **Então** nome, e-mail, WhatsApp, organização e cidade são removidos de forma irreversível, as jornadas permanecem apenas como dados anônimos nos relatórios, e a ação fica registrada
    * *Cenário 2: Retenção*
      * **Dado** o prazo de retenção configurado (padrão 24 meses após o último evento do contato)
      * **Quando** o prazo é atingido
      * **Então** os dados pessoais do contato são anonimizados automaticamente

## 5. Requisitos Funcionais

* **RF-01 Eventos:** o sistema mantém eventos com status Rascunho, Ativo, Encerrado e indicação de "Teste"; toda jornada, cadastro e giro pertence a exatamente um evento (US 4.1).
* **RF-02 Acesso do visitante:** cada evento tem dois links (visitante e modo tablet) com QR codes; somente eventos ativos aceitam jornadas (US 1.1, US 1.7).
* **RF-03 Jornada:** etapas fixas Boas-vindas → Perfil → Necessidades → Cadastro → Resultado → Roleta, com barra de progresso e opção "Voltar" até o cadastro (US 1.1–1.6).
* **RF-04 Perfil:** seleção única entre perfis ativos (US 1.2).
* **RF-05 Necessidades:** seleção de 1 a 3 necessidades ativas do perfil escolhido; para o perfil parceiro, 1 a 3 tipos de parceria (US 1.3, US 1.5).
* **RF-06 Cadastro:** campos obrigatórios nome, e-mail, WhatsApp, organização, cidade e UF; consentimento obrigatório; aceite de comunicações opcional; identificação do contato no evento por e-mail ou WhatsApp (US 1.4).
* **RF-07 Recomendação:** pontuação 2 (principal) / 1 (complementar) somada entre as necessidades escolhidas; até 5 soluções "Recomendado para você" (com ao menos uma ligação principal) e até 3 "Você também pode se interessar por"; desempate pela ordem definida pelo Administrador (US 1.5).
* **RF-08 Título do perfil:** cada perfil possui título e descrição exibidos no resultado (US 1.5, US 3.1).
* **RF-09 Unidades indicadas:** as unidades do Hub ligadas às soluções recomendadas são exibidas ao visitante no resultado, abaixo de "Recomendado para você", e registradas por jornada (US 1.5, US 5.2).
* **RF-10 Código da roleta:** código de 6 caracteres sem caracteres ambíguos, único por contato e evento; um giro por contato por evento (US 1.6, US 2.1).
* **RF-11 Validação de giro:** consulta e registro de giro pelo Operador, com proteção contra registro duplicado simultâneo e opção "Desfazer" em até 5 minutos (US 2.1).
* **RF-12 Modo tablet:** reinício por inatividade (padrão 90 s, configurável entre 30 e 300 s) e reinício 20 s após a conclusão (US 1.7).
* **RF-13 Conteúdo editável:** cadastro de perfis, necessidades, soluções, unidades, ligações e textos, com status Ativo/Inativo, ordem de exibição e limites de tamanho; alterações valem para jornadas iniciadas após o salvamento (US 3.1, US 3.2, US 3.4).
* **RF-14 Regras de consistência:** necessidade ativa exige ao menos uma solução principal ativa; perfil ativo exige ao menos uma necessidade ativa; solução exige ao menos uma unidade; itens com histórico só podem ser inativados (US 3.1, US 3.2).
* **RF-15 Pré-visualização:** o Administrador vê o resultado simulado de uma necessidade antes de publicar (US 3.2).
* **RF-16 Carga inicial:** o conteúdo da planilha revisada é carregado antes da homologação (US 3.3).
* **RF-17 Relatórios:** funil, distribuições, contatos por unidade, giros e comparação entre eventos, com filtros de evento, período e inclusão de testes (US 5.1, US 5.2, US 4.1).
* **RF-18 Contatos e exportação:** busca de contatos e exportação em planilha, com registro de quem exportou (US 5.3).
* **RF-19 Usuários:** papéis Administrador e Operador de Estande, convite por e-mail, bloqueio após 5 tentativas por 15 minutos, desativação (US 6.1).
* **RF-20 Direitos do titular:** exclusão de dados pessoais a pedido e anonimização automática após o prazo de retenção (US 6.2).
* **RF-21 Histórico de alterações:** registro de quem alterou conteúdo, eventos, usuários, giros e exportações, com data/hora (US 2.1, US 3.1, US 5.3, US 6.1).

## 6. Requisitos Não Funcionais

* **RNF-01 Desempenho:** cada tela da jornada carrega em até 3 segundos em conexão móvel 4G; a validação de código responde em até 2 segundos.
* **RNF-02 Capacidade:** suportar ao menos 50 jornadas simultâneas e 500 jornadas por dia por evento (10× a estimativa de 50 visitantes/dia), com vários eventos ativos ao mesmo tempo.
* **RNF-03 Disponibilidade:** 99,5% durante o horário dos eventos ativos; publicação de novas versões apenas fora do horário de evento ativo.
* **RNF-04 Tolerância a conexão instável:** perdas breves de conexão não apagam as escolhas e os dados digitados pelo visitante (US 1.4, Cenário 6).
* **RNF-05 Usabilidade e duração:** jornada completa em até 3 minutos para 80% dos visitantes no teste de homologação; layout pensado primeiro para celular e adaptado a tablet; áreas de toque de no mínimo 44×44 pontos; linguagem simples e sem jargão.
* **RNF-06 Acessibilidade:** conformidade com WCAG 2.1 nível AA nas telas do visitante e do Operador: compatibilidade com leitores de tela, navegação completa por teclado, alternância de alto contraste, ajuste de tamanho de texto até 200% sem perda de conteúdo, respeito à preferência de "reduzir movimento" e textos alternativos em imagens.
* **RNF-07 Identidade visual:** usar exclusivamente a paleta do briefing. Roxo principal `#602898`, índigo escuro `#281060`, lilás de apoio `#B4A7D6`, cinza de fundo `#EAEAEA` e acentos do logo: azul `#0890D0`, laranja `#F08000`, vermelho-laranja `#F04810`, magenta `#E01050`, amarelo `#F8C010`, verde `#60A828`. Os valores foram extraídos do PDF e serão confirmados na homologação de 08/12. Os acentos claros (amarelo, verde, laranja) não podem ser usados como cor de texto sobre fundo claro; todo par texto/fundo deve atingir o contraste exigido pelo RNF-06. Estética elegante e sofisticada: tipografia limpa, espaços generosos, animações sutis.
* **RNF-08 Privacidade (LGPD):** consentimento livre e destacado com finalidade explícita; termo e política editáveis; coleta mínima, sem dados sensíveis; dados pessoais visíveis apenas para Administradores; dados armazenados em território nacional; retenção conforme US 6.2.
* **RNF-09 Segurança:** área administrativa e validação de giros acessíveis somente com autenticação; senhas com no mínimo 8 caracteres; proteção do cadastro público contra envios automatizados em massa sem prejudicar o visitante; toda comunicação criptografada; histórico de alterações conforme RF-21.
* **RNF-10 Hospedagem:** a solução é hospedada na nuvem Google Cloud, por exigência contratual da Natural Tecnologia, com cópia de segurança diária dos dados e restauração possível em até 4 horas.
* **RNF-11 Compatibilidade:** versões atuais e as duas anteriores dos principais navegadores de celular (Android e iOS) e de computador; o visitante não precisa instalar aplicativo.
* **RNF-12 Prazo:** versão completa do MVP em homologação até 08/12/2026 e em operação no evento de 10/12/2026.

## 7. Métricas de Sucesso

* **Taxa de conclusão:** ≥ 60% das jornadas iniciadas chegam a "Cadastro concluído" no evento de 10/12 (medido pelo funil, US 5.1).
* **Tempo de jornada:** tempo médio entre "Iniciada" e "Cadastro concluído" ≤ 3 minutos.
* **Contatos qualificados:** ≥ 40 contatos por dia de evento, todos com perfil, necessidades e unidades associadas.
* **Controle da roleta:** zero giros duplicados registrados; ≥ 80% das jornadas concluídas com giro validado.
* **Estabilidade:** nenhuma interrupção do serviço durante o horário do evento de 10/12.
* **Autonomia do HUB:** até 30 dias após o primeiro evento, o HUB realiza ao menos um ajuste no mapa ou nos textos e uma exportação de contatos sem acionar a Natural Tecnologia.
* **Acessibilidade:** auditoria antes de 08/12 sem pendências de nível A ou AA nas telas do visitante.
