# Design da AEON Wiki

Direção: **cada andar é um destino**. Papel claro, letra pesada, paisagens ilustradas e cor com função. O site parece um menu de jogo, não um painel.

Os valores ficam em `css/tokens.css`. No CSS use sempre a variável, nunca o valor solto.

## Cores

| Variável | Valor | Papel |
|---|---|---|
| `--papel` | #F5F1E8 | Fundo das páginas |
| `--papel-2` | #E9E3D5 | Fundo das peças, trilho das barras, item ligado do menu |
| `--branco` | #FFFFFF | Cartões, menu e campos |
| `--tinta` | #15171A | Texto, blocos escuros, botão neutro, tier S |
| `--tinta-2` | #4C4F53 | Texto de apoio |
| `--linha` / `--borda` | #CDC6B6 / #8F8877 | Divisórias / contorno de campos e botões |
| `--vermelho` | #C4180C | Ação principal, chefe no mapa, tier Z |

**Tiers:** Z vermelho, S tinta, A #E2A32A, B #A9BCE3, C #D3CBBA. A letra do tier sempre aparece, a cor nunca vai sozinha.

**Andares** (em `data/andares/indice.json`): 1 #3B7420, 2 #A94B14, 3 #1D6647, 35 #3B589F.

**Funções de build** (em `data/config.json`): dano #15171A, crítico #EDB42F, tanque #1D6647, suporte #3B589F, profissão #A94B14.

A cor do andar ou da função entra pela variável `--cor`, e o texto por cima usa `--sobre`. O site escolhe texto claro ou escuro sozinho.

## Letra

- **Schibsted Grotesk**: títulos (800 e 900), botões, números e interface. Títulos grandes usam espaço apertado entre letras.
- **Source Serif 4** (classe `.leitura`): o que se lê com calma, como efeitos e explicações. No mínimo 17 px.
- **Zen Kaku Gothic New 900**: só o nome 「イオン」. O arquivo tem apenas esses caracteres.

Texto corrido tem 17 px ou mais e nenhum texto fica abaixo de 14 px. Só a primeira letra dos títulos é maiúscula.

## Forma e espaço

- Cantos: paisagens e janelas 28 px, cartões e painéis 20 px, campos e placas 14 px, botões em pílula.
- Espaços em múltiplos de 4. Entre seções, de 64 a 96 px (`--secao`).
- Sombra só no que flutua (menu, busca, cartões de andar, janela) e nas peças recortadas.
- O título de seção tem uma linha que vai até o link da direita (`.cab`).

## Imagens

- **Paisagens** (`img/paisagens/`): ilustrações 3D feitas para esta wiki, uma por andar, em duas versões (larga e `-alto`). Não são cenas do jogo.
- **Peças** (`img/itens/`): imagem do jogo com o fundo recortado. Sem imagem, aparece o símbolo do espaço.
- **Mapas** (`img/mapas/`): mapas do jogo recoloridos com a paleta de cada andar.
- **Símbolos** (`img/simbolos.svg`): emblema, classes e espaços de equipamento.

## Peças da interface

- **Topo da página**: cada página tem o seu (paisagem, preto, amarelo, azul ou vermelho), para não ficarem iguais.
- **Botões**: vermelho para a ação principal da tela, tinta para ação neutra, contorno para as outras.
- **Pílulas** (`.chip`): filtros. A ligada fica em tinta.
- **Janela de detalhes**: à esquerda, quem ou o que é, com a cor do tier ou do andar. À direita, a resposta, sempre começando por "Onde cai" ou "O que faz".
- **Barras de atributo**: o texto embaixo diz o que significa a barra cheia.
- **Selos**: tracejado quer dizer pendente de validação.

## Acessibilidade

- Contraste mínimo de 4,5:1 nos textos.
- Alvos de toque com 44 px ou mais, fora links no meio do texto e pontos do mapa (32 px, que também estão na lista de zonas).
- Tudo funciona pelo teclado, com contorno visível. A tecla `/` abre a busca.
- Quem pede menos movimento no sistema não vê animações.

## Evitar

Degradê decorativo, vidro fosco, emoji como ícone, texto em caixa alta com letras espaçadas, etiqueta em cima de todo título, cartão com borda colorida de um lado só e texto de enfeite que não ajuda ninguém a jogar.
