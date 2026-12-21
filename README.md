# AEON Wiki

Wiki de builds do servidor 「イオン」 AEON para LinkStart. Site estático (HTML, CSS e JS puro), feito para GitHub Pages.

## Estrutura

```
index.html         Início: busca, atalhos e avisos do servidor
classes.html       Classes do servidor
builds.html        Builds com filtros (arquétipo, classe, tipo)
calculadora.html   Calculadora de pontos de stat
mecanicas.html     Stats, memórias, armas e raças (abas)
equipamentos.html  Equipamentos de destaque
regras.html        Regras, avisos e divergências
css/style.css      Visual (tema escuro roxo/branco)
js/app.js          Lógica de todas as páginas
data/             Todo o conteúdo editável
  config.json       Nome do servidor, link do Discord, nível máximo, arquétipos, selos, regras da calculadora
  classes.json      Os 9 cargos de classe e o traço (Trait) de cada um
  stats.json        Os 8 stats, bônus a cada 10 pontos, habilidades de 25/50/75/100 e memórias inatas
  builds.json       Builds exibidas nos cards
  memorias.json     Regras de capacidade, memórias de destaque e memory sets
  equipamentos.json Equipamentos agrupados por arquétipo
  racas.json        Raças e bônus
  armas.json        Tipos de arma, tiers, rolls e tier list
  regras.json       Regras do servidor e divergências com a wiki externa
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
  "equipamento": ["Hallowed Cuirass"],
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
- Nomes em `memorias` e `equipamento` que existirem em `memorias.json` ou `equipamentos.json` mostram o efeito automaticamente.

Dica: antes de salvar, cole o JSON em um validador (por exemplo, jsonlint.com) para evitar vírgulas faltando.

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
