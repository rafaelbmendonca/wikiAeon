# AEON Wiki

Wiki de builds do servidor 「イオン」 AEON para LinkStart. Site estático (HTML, CSS e JS puro), feito para GitHub Pages.

## Estrutura

```
index.html         Início: busca, andares, "O que faço no meu nível", drops, memórias e builds
andares.html       Um andar por vez: mapa, chefes, monstros, memórias, NPCs e missões principais
arsenal.html       Todas as peças, com filtros, e as tabelas de tipos de arma e rolls
memorias.html      O que cada memória faz e onde cai
builds.html        Lista de builds e as 9 classes
build.html         Uma build: pontos, equipamento por nível, memórias e raça
calculadora.html   Calculadora de pontos, stats e raças
regras.html        Regras da guilda, avisos e divergências
equipamentos.html, classes.html, mecanicas.html
                   Endereços antigos. Só levam para a página nova, por causa dos links do Discord
DESIGN.md          Cores, letras e regras visuais. Leia antes de mexer no CSS
css/tokens.css     Valores do design
css/style.css      Visual
js/app.js          Entrada: liga o menu, a busca e a janela, e carrega a página atual
js/paginas/        O código de cada página
js/detalhes.js     O que cada janela de detalhes mostra
js/janela.js       Abre, fecha e guarda o endereço da janela
js/busca.js        Busca em toda a wiki
js/nivel.js        "O que faço no meu nível"
js/pecas.js        Regras dos equipamentos
js/interface.js, js/cartoes.js, js/mapa.js, js/nucleo.js
                   Pedaços reaproveitados, mapa e leitura dos dados
ferramentas/conferir.mjs         Confere os dados
.github/workflows/conferir.yml   Roda a conferência no GitHub
fontes/            Fontes do site, com as licenças
img/paisagens/     Paisagem de cada andar (larga e -alto)
img/mapas/         Mapas dos andares
img/itens/         Imagens recortadas dos equipamentos
img/simbolos.svg   Emblema, símbolos das classes e dos espaços de equipamento
data/              Todo o conteúdo editável
  config.json       Link do Discord, nível máximo, funções e suas cores, selos, regras da calculadora
  inicio.json       O que aparece em destaque na página inicial
  classes.json      Os 9 cargos de classe e o traço (Trait) de cada um
  stats.json        Os 8 stats, bônus a cada 10 pontos, habilidades e memórias inatas
  builds.json       Builds
  memorias.json     Regras de capacidade, memórias e conjuntos
  equipamentos.json Todas as peças do jogo, uma por linha
  conjuntos.json    Peças sugeridas para cada build nos níveis 10, 20, 30 e 40
  bonus.json        Explicação curta de cada bônus, usada em "O que faz"
  funcoes.json      Tradução da função dos NPCs
  racas.json        Raças e bônus
  armas.json        Tipos de arma, tiers e rolls
  regras.json       Regras da guilda, avisos e divergências com a wiki externa
  andares/          Um arquivo por andar e o indice.json, com resumo, cor e tema de cada um
```

Para mudar conteúdo, edite só os arquivos de `data/`. O código não precisa ser alterado.

## Conferência automática

A cada envio, o GitHub confere os dados: vírgula faltando, nome escrito diferente, chance que não bate entre dois arquivos, imagem que não existe e link quebrado.

- Veja o resultado na aba **Actions** do repositório. O visto verde quer dizer tudo certo. No X vermelho, abra para ver o arquivo, a linha e o que corrigir.
- A conferência avisa, mas não impede a publicação. Se der erro, corrija e envie de novo.
- Para conferir antes de enviar, com o Node instalado: `node ferramentas/conferir.mjs`

## Selos de status

Use o campo `status` com um destes valores:

- `servidor`: confirmado no Discord do AEON
- `sugestao`: recomendado pelo servidor, mas não obrigatório
- `wiki`: vem da wiki de referência e ainda não foi validado pelo servidor
- `pendente`: informação ausente, duvidosa ou não confirmada

Quando uma build for validada pela staff, troque `"status": "wiki"` por `"status": "servidor"`.

## Adicionar uma build

Copie um objeto existente em `data/builds.json` e ajuste os campos:

```json
{
  "id": "id-unico-sem-espaco",
  "capa": "Hisui",
  "nome": "Nome da build",
  "classe": "guerreiro",
  "arquetipos": ["dps"],
  "status": "servidor",
  "tipo": "foco",
  "pontos": { "foco": "Prowess 80 (nível 40)", "distribuicao": { "Prowess": 80 } },
  "marcosChave": ["25 Battle Rhythm"],
  "raca": [{ "nome": "Elf", "motivo": "Crit Chance +8%", "status": "servidor" }],
  "arma": { "texto": "Katana", "status": "servidor" },
  "memorias": ["Final Stand"],
  "memoriasComunidade": [],
  "rolls": ["Damage"],
  "notas": ["Observação do servidor"],
  "comunidade": null,
  "relacionadas": []
}
```

- `tipo`: `foco` (todos os pontos no stat da profissão) ou `alternativa` (pontos divididos).
- `pontos.distribuicao`: usa os nomes em inglês dos stats (Prowess, Agility, Craftsmanship, Command, Survival, Intelligence, Brewing, Taming). O botão "Abrir na calculadora" usa esses valores.
- `capa`: peça que ilustra a build. Precisa ter imagem. Nos níveis em que ela ainda não dá para usar, o site mostra outra do mesmo tipo.
- `relacionadas`: lista de `id` de outras builds (ex.: a versão alternativa da mesma classe).

- `classe` deve ser um `id` de `classes.json`: guerreiro, ladrao, comandante, ferreiro, alquimista, domador, sobrevivente, estrategista ou mestre.
- `arquetipos` usa os `id` de `config.json`: dps, tank, critico, suporte ou utilidade.
- Nomes em `memorias` que existirem em `memorias.json` mostram o efeito automaticamente.
- O equipamento da build fica em `conjuntos.json`, com o mesmo `id`. Sem ele, a build aparece normalmente, só não tem conjunto.

Depois de salvar, olhe a aba Actions: se faltar uma vírgula ou um nome estiver diferente, a conferência diz onde.

## Equipamentos

Cada peça é uma linha de `data/equipamentos.json`. Campos que a fonte não informa ficam de fora, e a página mostra "Pendente de validação" ou "não informado".

- `espaco`: arma, capacete, peitoral, perneira, underarmor, capa, escudo ou acessorio. `tipo` só existe em armas.
- `tier`: Z, S, A, B ou C. 
- `bonus`: nome do bônus em inglês e o número, sem `%`. Ex.: `{ "Crit Chance": 3 }`. Bônus novo precisa entrar também em `bonus.json`.
- `imagem`: nome do arquivo em `img/itens/`, de preferência com fundo transparente. Sem esse campo, aparece o símbolo do espaço.
- `origens`: `drop` (`de`, `andar`, `chance`), `loja` (`npc`, `andar`, `preco`), `troca`, `missao` ou `texto`. Use o nome exato do monstro ou NPC que está no arquivo do andar. Um drop fica em dois lugares, aqui e no arquivo do andar, e a conferência avisa se eles não baterem.
- `status`: use `servidor` quando a staff confirmar. Se a wiki disser outra coisa, explique em `divergencia`.

## Conjuntos por build

`data/conjuntos.json` guarda só os nomes das peças. Bônus, origem e soma saem do catálogo. Para trocar uma peça, troque o nome dela.

- `prioridade`: os três bônus que a build procura, em ordem.
- `arma`: a melhor de cada tipo em `tiposArma`.
- `reserva`: peça de loja ou de forja para usar enquanto a principal não cai.
- `evento`: opções do evento de Natal, mostradas à parte.
- `escudoCom` (no topo): tipos de arma que aceitam escudo. Regra do servidor: Greatsword, Greathammer e Katana não aceitam.
- `status`: troque `pendente` por `servidor` quando a staff validar o conjunto.

Como a sugestão foi calculada: cada bônus foi dividido pelo valor médio daquele roll (`armas.json`) e multiplicado pelo peso da prioridade (1; 0,75; 0,5). Max HP e Resist contam um pouco em todas as builds. Nas armas, vale o ataque, somado aos stats extras do tier.

## Andares

Cada andar tem um arquivo `data/andares/andar-N.json`:

- `zonas`: `x` e `y` são a posição no mapa em porcentagem (0 a 100, a partir do canto de cima à esquerda). Com `null`, a zona só aparece na lista. `monstros` e `npcs` usam os nomes exatos das listas do mesmo arquivo.
- `chefes`: `tipo` é `andar`, `medio` (subchefe) ou `campo`. `zona` usa o nome exato da zona.
- `drops`: `chance` com `null` aparece como pendente de validação.

Para criar um andar novo: copie um arquivo, ponha o mapa em `img/mapas/floor-N.webp`, a paisagem em `img/paisagens/andar-N.webp` (larga) e `img/paisagens/andar-N-alto.webp` (em pé), e acrescente a linha dele em `data/andares/indice.json`, com `cor` e `tema`.

## Links diretos

Tudo que abre em janela tem link próprio, bom para colar no Discord. Use o botão "Copiar link". O formato é `pagina.html#tipo:id`, por exemplo `andares.html#chefe:1-illfang-the-kobold-lord`. Builds têm página própria: `build.html?id=ladrao-critico&nivel=20`. "O que faço no meu nível" também: `index.html?nivel=18`.

## Nível máximo

O nível máximo fica em `data/config.json` (`nivelMaximo`). Quando o jogo aumentar o limite, troque o número ali e atualize o texto de `nivelMaximoNota`. A calculadora e os avisos de "não alcançável" se ajustam sozinhos.

Divergências entre a wiki externa e o servidor ficam em `data/regras.json` (`divergencias`). Se a lista estiver vazia, a seção não aparece.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie todos os arquivos desta pasta (mantendo as subpastas).
2. No repositório, vá em Settings > Pages.
3. Em "Build and deployment", escolha "Deploy from a branch", branch `main` e pasta `/ (root)`. Salve.
4. Em alguns minutos o site fica disponível em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

Para editar depois: abra o arquivo em `data/` no GitHub, clique no lápis, edite e faça commit. O site atualiza sozinho.

## Testar localmente

Abrir o `index.html` direto pelo arquivo não funciona, porque o navegador bloqueia a leitura dos JSONs. Rode um servidor simples na pasta:

```
python -m http.server 8000
```

Depois acesse http://localhost:8000.

## Fontes

- Discord do servidor (prioridade)
- https://link-start.co/wiki (site feito por fãs, sem vínculo oficial com o jogo)
