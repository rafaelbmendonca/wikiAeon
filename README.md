# AEON Wiki

Wiki de builds do servidor 「イオン」 AEON para LinkStart. Site estático (HTML, CSS e JS puro), feito para GitHub Pages.

## Estrutura

```
index.html         Início: emblema, busca, mapa do andar 1, builds e avisos
andares.html       Andares 1, 2, 3 e 35: mapa, chefes, monstros, zonas, NPCs e missões principais
classes.html       Classes do servidor
builds.html        Builds com filtros (função, classe, tipo)
calculadora.html   Calculadora de pontos de stat
mecanicas.html     Stats, memórias, armas e raças (abas)
equipamentos.html  Catálogo com todas as peças e conjunto sugerido por build (abas)
regras.html        Regras da guilda, avisos e divergências
DESIGN.md          Cores, fontes e regras visuais. Leia antes de mexer no CSS
css/style.css      Visual
js/app.js          Lógica de todas as páginas (modal, skeleton, mapa, busca)
fontes/            Fontes do site, com as licenças
img/mapas/         Mapas dos andares (mini/ são as miniaturas)
img/itens/         Imagens dos equipamentos
img/simbolos.svg   Emblema, símbolos das classes e dos espaços de equipamento
data/              Todo o conteúdo editável
  config.json       Nome do servidor, link do Discord, nível máximo, funções, selos, regras da calculadora
  classes.json      Os 9 cargos de classe e o traço (Trait) de cada um
  stats.json        Os 8 stats, bônus a cada 10 pontos, habilidades e memórias inatas
  builds.json       Builds
  memorias.json     Regras de capacidade, memórias de destaque e memory sets
  equipamentos.json Todas as peças do jogo, uma por linha
  conjuntos.json    Peças sugeridas para cada build nos níveis 10, 20, 30 e 40
  racas.json        Raças e bônus
  armas.json        Tipos de arma, tiers e rolls
  regras.json       Regras da guilda, avisos e divergências com a wiki externa
  andares/          Um arquivo por andar e o indice.json, com o resumo de cada um
```

Para mudar conteúdo, edite só os arquivos de `data/`. O `js/app.js` não precisa ser alterado.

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
- `relacionadas`: lista de `id` de outras builds (ex.: a versão alternativa da mesma classe).

- `classe` deve ser um `id` de `classes.json`: guerreiro, ladrao, comandante, ferreiro, alquimista, domador, sobrevivente, estrategista ou mestre.
- `arquetipos` usa os `id` de `config.json`: dps, tank, critico, suporte ou utilidade.
- Nomes em `memorias` que existirem em `memorias.json` mostram o efeito automaticamente.
- O equipamento da build fica em `conjuntos.json`, com o mesmo `id`. Sem ele, a build aparece normalmente, só não tem conjunto.

Dica: antes de salvar, cole o JSON em um validador (por exemplo, jsonlint.com) para evitar vírgulas faltando.

## Equipamentos

Cada peça é uma linha de `data/equipamentos.json`. Campos que a fonte não informa ficam de fora, e a página mostra "Pendente de validação" ou "não informado".

- `espaco`: arma, capacete, peitoral, perneira, underarmor, capa, escudo ou acessorio. `tipo` só existe em armas.
- `tier`: Z, S, A, B ou C. A tier list da página de mecânicas sai daqui.
- `bonus`: nome do bônus em inglês e o número, sem `%`. Ex.: `{ "Crit Chance": 3 }`.
- `imagem`: nome do arquivo em `img/itens/`. Sem esse campo, aparece o símbolo do espaço.
- `origens`: `drop` (`de`, `andar`, `chance`), `loja` (`npc`, `andar`, `preco`), `troca`, `missao` ou `texto`. Use o nome exato do monstro ou NPC que está no arquivo do andar.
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

Para criar um andar novo: copie um arquivo, ponha o mapa em `img/mapas/floor-N.webp`, uma miniatura em `img/mapas/mini/floor-N.webp` e acrescente a linha dele em `data/andares/indice.json`.

## Links diretos

Tudo que abre em modal tem link próprio, bom para colar no Discord. Use o botão "Copiar link". O formato é `pagina.html#tipo:id`, por exemplo `andares.html#chefe:1-illfang-the-kobold-lord`.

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
