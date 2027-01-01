# Changelog

## 2027-01-01

- Intensificada a queima de fogos para sete segundos, com 32 lançamentos, explosões maiores, halos de luz e uma salva dourada no final; limite de partículas adaptado para celulares, dissipação suave e cache v3 para repetir a estreia.
- Substituído o alerta de Ano Novo por uma queima de fogos em canvas transparente, com foguetes, explosões coloridas, rastros luminosos e final dourado; a página continua interativa durante toda a animação. Nova chave de cache para repetir a estreia uma vez em cada navegador, inclusive para quem viu a primeira versão.

- Adicionados fogos de artifício e a mensagem "Feliz 2027!" no primeiro acesso de cada navegador em 2027, com fechamento automático, opção de dispensar, armazenamento local e respeito à preferência por movimento reduzido.
- Adicionado avatar de tigrinho para Vinícius, incluindo atualização dos cadastros locais anteriores e migração opcional para o Supabase, sem alterar partidas, rankings ou fotos novas personalizadas.

## 2026-12-01

- Unificados os quadros de confrontos no perfil e aplicada a cor vermelha ao destaque de derrotas, também no celular.
- Validação do PIN do arquivo do tribunal feita na interface, antes da consulta ao log.
- Adicionada ao perfil de cada jogador uma área de confrontos, com adversários contra quem mais venceu e mais perdeu; corrigida a contagem de derrotas nas parcerias.
- Criado arquivo do tribunal no STD com acesso por PIN e registro de novos cadastros de partidas e jogadores, incluindo sistema e navegador quando informados. Registros anteriores à ativação não são recuperados.
- Ranking de duplas alterado de número absoluto de vitórias para percentual de vitórias, com mínimo dinâmico de partidas baseado na média das quatro duplas mais ativas e desempate por quantidade de jogos. Não faz sentido uma dupla liderar com 200 vitórias e 400 derrotas: apesar do total de vitórias, teria um aproveitamento péssimo de 33,3%. Duplas com poucos jogos ficam provisórias, sem posição oficial; melhor dupla, lanterna e premiação de Natal seguem a mesma classificação.
- Removido um registro duplicado de David e Joice 4×3 Thaís e Vinícius, de 28/11/2026, mantendo uma única partida no histórico.
- Atualizada a classificação oficial para `máximo(10, teto(0,60 × R − 1,3 × √R))`, com coeficiente ajustável e margem crescente conforme a média dos quatro participantes mais ativos; cálculo do Score preservado e regimento atualizado.

## 2026-10-13

- Adicionada a imagem enviada aos assets públicos em `assets/cesar.jpg` e atualizada a foto do César no cadastro, com migração correspondente no Supabase.

## 2026-10-04

- Reforçada a hero natalina com medalhão, estrelas cintilantes, título maior e reflexo animado no Score. Estatísticas reunidas em painel verde-pinho com dupla campeã, números animados e adornos natalinos, respeitando movimento reduzido; removida a expressão “resenha”.
- Redesenhado o cordão de luzes natalinas com fio curvado, lâmpadas cartoon maiores, contornos, reflexos e brilho suave; mantida a piscada discreta e adaptação ao mobile.
- Corrigida a composição de Natal: removidos os recortes e máscaras do fundo retangular, substituídos por PNGs independentes com transparência real (árvore com presentes e pinheiros no rodapé), sem decoração fixa sobre os dados.
- Integrados os painéis ao fundo claro, reservando cores vivas aos selos, ícones e ações; mantidos os destaques da premiação e as luzes animadas.
- Reorganizada a edição de Natal como premiação da season: campeão pelo Score, dupla com mais vitórias, destaques, classificação e abertura da pré-season 2027, com empates preservados.
- Adicionada piscada suave às luzes natalinas, alinhadas ao fio e com animação desativada quando há preferência por movimento reduzido.
- Substituídos os pinheiros de ícone por cenário natalino ilustrado, composto em partes independentes no fundo do site: guirlanda no alto, árvore na lateral e presentes no rodapé. Campeão sem moldura de card e superfícies legíveis nos dados; arte e prompt salvos nos assets de Natal.
- Calendário natalino configurável: fechamento em 25/12 e pré-season até 01/01, sem mudar o histórico ou os rankings normais.
- Criada a página inicial de Natal na rota escondida `/#natal`, com os rankings e destaques existentes, cores natalinas vivas, neve opcional, música original e recordes interativos.
- Rota de Natal acessível também com maiúsculas (`/#Natal`).
- Reforçada a paleta de Natal com vermelho vivo, verde-pinho e amarelo-ouro, com texto mais escuro para preservar contraste.
- Estatísticas natalinas limitadas à temporada de 2026, em modo prévia até definir o encerramento; página inicial normal preservada.
- Guardado o estudo visual da intro natalina em `public/assets/natal/intro-estudo.png` para futuras iterações.
- Nomes dos jogadores em cada dupla do histórico exibidos em ordem alfabética, para vencedores e perdedores.
- Adicionados ícones monocromáticos e semitransparentes de troféu e rosto triste ao fundo dos painéis de vencedores e perdedores no registro de resultados.
- Removida a numeração decorativa 01 e 02 desses painéis.
- Criado este changelog e adicionada ao `AGENTS.md` a regra de registrar cada alteração do projeto.
