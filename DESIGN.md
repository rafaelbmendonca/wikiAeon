# DESIGN.md · AEON Wiki

Direção: **Emblema da guilda**. Grafite e prata, como o ícone do servidor no Discord. O emblema é a peça principal; o resto é silencioso, feito de linhas e tabelas, para consulta rápida no meio do jogo. Só existe tema escuro.

Origem das escolhas: o ícone do servidor, os mapas do jogo e o público (jogadores consultando no celular ou numa segunda tela). Nenhum site foi usado como modelo.

## Cor

| Token | Valor | Papel |
|---|---|---|
| `--fundo` | `#23262b` | Fundo de todas as páginas |
| `--superficie` | `#2c3036` | Modal, campos e linha em foco |
| `--superficie-2` | `#383d45` | Hover e skeleton |
| `--linha` | `#4a5059` | Divisórias |
| `--linha-forte` | `#858e99` | Borda de campos e botões |
| `--texto` | `#e9ecef` | Texto principal, títulos e links |
| `--texto-2` | `#bcc3ca` | Texto de apoio |
| `--texto-3` | `#a0a8b1` | Rótulos e notas |
| `--prata` | `#e4e7ea` | Botão principal, item ativo |
| `--brasa` | `#f0876a` | **Só chefes** (losango no mapa, rótulo) e erros |

A brasa nunca é decoração. Se algo não é chefe nem erro, não usa brasa.

## Tipografia

- **Zen Antique** (400): nome da guilda, títulos de página e de modal. Nunca em texto corrido.
- **Zen Kaku Gothic New** (400 e 700): todo o resto.
- Escala: 14, 16, 18, 22, 28, 40, 64 px e o título da capa (até 120 px). Texto corrido em 16 px ou mais, no máximo 68 caracteres por linha.
- As fontes ficam em `fontes/`, com as licenças (SIL OFL).

## Espaço e forma

- Escala de 4: 4, 8, 12, 16, 24, 32, 48, 72, 96.
- Largura máxima do conteúdo: 1200 px.
- Cantos retos. Sem sombra e sem degradê.
- Conteúdo em listas e tabelas com linhas finas, não em cards.

## Componentes

- **Botão principal**: fundo prata, texto grafite. Um por área.
- **Botão secundário**: borda `--linha-forte`, fundo transparente.
- **Linha clicável**: a linha inteira abre o modal; hover em `--superficie`.
- **Ponto do mapa**: círculo = cidade, ponto pequeno = zona, losango brasa = zona com chefe.
- **Selo**: texto com forma, sem cor. Cheio = validada pelo servidor; contorno = sugestão; sublinhado = wiki; tracejado = pendente.
- **Modal**: painel lateral no desktop e folha de baixo no celular. Fecha com Esc, clique fora ou botão. Tem link próprio.
- **Skeleton**: repete o formato do conteúdo que vai entrar.
- Alvo de toque: 44 px (pontos do mapa: 32 px, com a lista de zonas como alternativa).
- Foco visível: contorno prata de 2 px, afastado 3 px.

## Imagens e movimento

- Mapas: arquivos originais em `img/mapas/`, exibidos em prata por filtro CSS.
- Símbolos das classes: `img/simbolos.svg`, os mesmos sinais usados nos cargos do Discord.
- Sem emoji, foto ou ilustração genérica.
- Movimento: a agulha do emblema se acomoda ao abrir a página inicial e o modal desliza. Mais nada. Tudo desliga com `prefers-reduced-motion`.
