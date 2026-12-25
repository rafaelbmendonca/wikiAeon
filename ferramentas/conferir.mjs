// Confere os dados da wiki: vírgula faltando, nome escrito diferente, imagem que não existe, link quebrado.
// Rodar no computador: node ferramentas/conferir.mjs
// No GitHub roda sozinho a cada envio (.github/workflows/conferir.yml).
import { readFileSync, readdirSync, existsSync, appendFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "..");
const achados = [], textos = {};
const texto = (arq) => (textos[arq] ??= readFileSync(join(RAIZ, arq), "utf8"));
const linhaDe = (arq, trecho) => { if (!trecho) return 1; const i = texto(arq).indexOf(trecho); return i < 0 ? 1 : texto(arq).slice(0, i).split("\n").length; };
const anotar = (nivel) => (arq, msg, trecho) => achados.push({ nivel, arq, msg, linha: typeof trecho === "number" ? trecho : linhaDe(arq, trecho) });
const erro = anotar("erro"), aviso = anotar("aviso");
const nomeJson = (n) => `"nome": ${JSON.stringify(n)}`;

// "Você quis dizer...?" para nomes parecidos.
const chave = (s) => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
function distancia(a, b) { let l = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, l[j] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = n; } return l[b.length]; }
function dica(nome, opcoes) { const a = chave(nome); const m = [...opcoes].map((o) => [distancia(a, chave(o)), o]).sort((x, y) => x[0] - y[0])[0]; return m && m[0] <= Math.max(2, a.length * 0.3) ? ` Você quis dizer "${m[1]}"?` : ""; }
function existe(arq, nome, opcoes, onde, trecho) { if (opcoes.has(nome)) return true; erro(arq, `${onde}: "${nome}" não existe.${dica(nome, opcoes)}`, trecho ?? JSON.stringify(nome)); return false; }

// ---------- 1. os arquivos abrem? ----------
function ler(arq) {
  if (!existsSync(join(RAIZ, arq))) { erro(arq, "O arquivo não foi encontrado."); return null; }
  try { return JSON.parse(texto(arq)); } catch (e) {
    // Troca o miolo dos textos por espaços, para uma vírgula dentro de aspas não confundir.
    const v = texto(arq).replace(/"(?:[^"\\\n]|\\.)*"/g, (s) => `"${" ".repeat(s.length - 2)}"`), extra = v.search(/,\s*[\]}]/), falta = v.search(/["}\]\dle]\s*\n\s*["{[]/);
    if (extra >= 0) { erro(arq, "Vírgula sobrando antes de fechar a lista ou o bloco.", v.slice(0, extra).split("\n").length); return null; }
    if (falta >= 0) { erro(arq, "Falta uma vírgula no fim desta linha.", v.slice(0, falta).split("\n").length); return null; }
    const t = texto(arq), pos = +(e.message.match(/position (\d+)/)?.[1] ?? t.length), linha = +(e.message.match(/line (\d+)/)?.[1] ?? t.slice(0, pos).split("\n").length);
    // A falha costuma ser percebida uma linha depois da vírgula que falta.
    const antes = t.slice(0, pos).trimEnd(), aqui = t.slice(pos).trimStart()[0];
    erro(arq, /["{[\d]/.test(aqui || "") && /["}\]\dle]$/.test(antes) ? "Falta uma vírgula no fim da linha anterior ou neste ponto." : "O JSON não abre. Confira vírgulas, aspas e chaves perto desta linha.", linha);
    return null;
  }
}
const D = Object.fromEntries(["config", "equipamentos", "conjuntos", "builds", "classes", "memorias", "racas", "stats", "armas", "regras", "inicio", "bonus", "funcoes"].map((n) => [n, ler(`data/${n}.json`)]));
const indice = ler("data/andares/indice.json") || [], andares = new Map(indice.map((i) => [i.numero, ler(`data/andares/andar-${i.numero}.json`)]));
readdirSync(join(RAIZ, "data/andares")).filter((f) => /^andar-\d+\.json$/.test(f) && !andares.has(+f.match(/\d+/)[0])).forEach((f) => aviso(`data/andares/${f}`, "Este andar não está no indice.json, então não aparece no site."));

if (!achados.some((a) => a.nivel === "erro")) conferir();
function conferir() {
  const nomes = (l, k = "nome") => new Set(l.map((x) => x[k]));
  const repetidos = (arq, l, k) => { const v = new Set(); l.forEach((x) => { if (v.has(x[k])) erro(arq, `"${x[k]}" aparece duas vezes.`, JSON.stringify(x[k])); v.add(x[k]); }); };
  const status = new Set(Object.keys(D.config.status)), arqs = nomes(D.config.arquetipos, "id"), bonus = new Set(Object.keys(D.bonus));
  const ESPACOS = new Set(["arma", "capacete", "peitoral", "perneira", "underarmor", "escudo", "capa", "acessorio"]), TIERS = new Set(["Z", "S", "A", "B", "C"]), TIPOS = nomes(D.armas.tipos);
  const cor = (arq, c, t) => { if (!/^#[0-9A-Fa-f]{6}$/.test(c || "")) erro(arq, `A cor "${c}" precisa ter o formato #A1B2C3.`, t); };

  // ---------- 2. andares ----------
  for (const i of indice) {
    const arq = `data/andares/andar-${i.numero}.json`, ind = "data/andares/indice.json", a = andares.get(i.numero), t = `"numero": ${i.numero}`;
    cor(ind, i.cor, t); if (!i.tema) aviso(ind, `Andar ${i.numero} está sem o campo "tema".`, t);
    if (a.numero !== i.numero) erro(arq, `O número dentro do arquivo é ${a.numero}, mas o índice diz ${i.numero}.`, '"numero"');
    for (const f of [a.mapa, `img/paisagens/andar-${i.numero}.webp`, `img/paisagens/andar-${i.numero}-alto.webp`]) if (!existsSync(join(RAIZ, f))) erro(ind, `Andar ${i.numero}: falta a imagem ${f}.`, t);
    for (const k of ["monstros", "chefes", "npcs"]) if (i[k] !== a[k].length) erro(ind, `Andar ${i.numero}: o índice diz ${i[k]} ${k}, mas o arquivo do andar tem ${a[k].length}.`, t);
    const zonas = nomes(a.zonas), mons = nomes(a.monstros), npcs = nomes(a.npcs), chefes = nomes(a.chefes), quem = new Set([...mons, ...chefes]);
    repetidos(arq, a.zonas, "nome"); repetidos(arq, a.npcs, "nome"); repetidos(arq, [...a.monstros, ...a.chefes], "nome");
    a.zonas.forEach((z) => {
      z.monstros.forEach((m) => existe(arq, m, mons, `Zona ${z.nome}, monstro`, nomeJson(z.nome))); z.npcs.forEach((n) => existe(arq, n, npcs, `Zona ${z.nome}, NPC`, nomeJson(z.nome)));
      if ((z.x === null) !== (z.y === null) || (z.x !== null && [z.x, z.y].some((v) => typeof v !== "number" || v < 0 || v > 100))) erro(arq, `Zona ${z.nome}: x e y precisam ser números de 0 a 100, ou null nos dois.`, nomeJson(z.nome));
    });
    a.chefes.forEach((c) => { existe(arq, c.zona, zonas, `Chefe ${c.nome}, zona`, nomeJson(c.nome)); if (!["andar", "medio", "campo"].includes(c.tipo)) erro(arq, `Chefe ${c.nome}: tipo "${c.tipo}" não existe. Use andar, medio ou campo.`, nomeJson(c.nome)); });
    [...a.chefes, ...a.monstros].forEach((c) => { if (!/^\d+(–\d+)?$/.test(String(c.nivel))) erro(arq, `${c.nome}: o nível "${c.nivel}" precisa ser 5 ou 5–8 (com o traço –).`, nomeJson(c.nome)); });
    a.memorias.forEach((m) => m.de.forEach((d) => existe(arq, d, quem, `Memória ${m.nome}, quem derruba`, nomeJson(m.nome))));
  }

  // ---------- 3. equipamentos ----------
  const E = "data/equipamentos.json", eq = new Map(D.equipamentos.map((i) => [i.nome, i]));
  repetidos(E, D.equipamentos, "nome");
  for (const i of D.equipamentos) {
    const t = nomeJson(i.nome);
    if (!ESPACOS.has(i.espaco)) erro(E, `${i.nome}: espaco "${i.espaco}" não existe.${dica(i.espaco, ESPACOS)}`, t);
    if (i.espaco === "arma") existe(E, i.tipo, TIPOS, `${i.nome}, tipo de arma`, t);
    if (i.tier && !TIERS.has(i.tier)) erro(E, `${i.nome}: tier "${i.tier}" não existe. Use Z, S, A, B ou C.`, t);
    if (typeof i.nivel !== "number") erro(E, `${i.nome}: nivel precisa ser um número, sem aspas.`, t);
    existe(E, i.status, status, `${i.nome}, status`, t);
    Object.entries(i.bonus || {}).forEach(([k, v]) => { existe(E, k, bonus, `${i.nome}, bônus`, t); if (typeof v !== "number") erro(E, `${i.nome}: o bônus ${k} precisa ser um número, sem aspas e sem %.`, t); });
    if (i.imagem && !existsSync(join(RAIZ, "img/itens", i.imagem))) erro(E, `${i.nome}: a imagem img/itens/${i.imagem} não existe.`, t);
    for (const o of i.origens || []) {
      if (o.tipo === "texto" || o.tipo === "missao") continue;
      const a = andares.get(o.andar); if (!a) { erro(E, `${i.nome}: o andar ${o.andar} não existe.`, t); continue; }
      if (o.tipo === "drop") {
        const l = [...a.chefes, ...a.monstros]; if (!existe(E, o.de, nomes(l), `${i.nome}, quem derruba no andar ${o.andar}`, t)) continue;
        const d = l.find((x) => x.nome === o.de).drops.find((x) => x.item === i.nome);
        if (!d) erro(E, `${i.nome}: o catálogo diz que cai de ${o.de}, mas a lista de drops dele no andar ${o.andar} não tem a peça.`, t);
        else if ((d.chance || "").toLowerCase() !== (o.chance || "").toLowerCase()) erro(E, `${i.nome}: a chance em ${o.de} é ${o.chance} aqui e ${d.chance} no arquivo do andar ${o.andar}.`, t);
      } else if (o.tipo === "loja") existe(E, o.npc, nomes(a.npcs), `${i.nome}, NPC da loja no andar ${o.andar}`, t);
      else if (o.tipo === "troca") existe(E, o.zona, nomes(a.zonas), `${i.nome}, zona da troca`, t);
      else erro(E, `${i.nome}: origem "${o.tipo}" não existe. Use drop, loja, troca, missao ou texto.`, t);
    }
  }
  for (const [n, a] of andares) [...a.chefes, ...a.monstros].forEach((c) => c.drops.forEach((d) => { const i = eq.get(d.item); if (i && !(i.origens || []).some((o) => o.tipo === "drop" && o.andar === n && o.de === c.nome)) erro(`data/andares/andar-${n}.json`, `${c.nome} derruba ${d.item}, mas o catálogo de equipamentos não diz isso.`, JSON.stringify(d.item)); }));

  // ---------- 4. classes, raças, memórias e builds ----------
  const svg = texto("img/simbolos.svg"), stats = new Map(D.stats.map((s) => [s.original, s])), racas = nomes(D.racas), mem = nomes(D.memorias.lista), classes = nomes(D.classes, "id"), ids = nomes(D.builds, "id");
  D.config.arquetipos.forEach((a) => { cor("data/config.json", a.cor, `"id": "${a.id}"`); if (!a.curto) erro("data/config.json", `A função ${a.id} está sem o nome "curto".`, `"id": "${a.id}"`); });
  D.classes.forEach((c) => { if (c.stat) existe("data/classes.json", c.stat, nomes(D.stats, "id"), `${c.cargo}, stat`); if (!svg.includes(`id="${c.id}"`)) erro("data/classes.json", `${c.cargo}: falta o símbolo "${c.id}" em img/simbolos.svg.`, `"id": "${c.id}"`); });
  D.racas.forEach((r) => r.tags.forEach((x) => existe("data/racas.json", x, arqs, `${r.nome}, função`)));
  D.memorias.lista.forEach((m) => { m.tags.forEach((x) => existe("data/memorias.json", x, arqs, `${m.nome}, função`)); if (!TIERS.has(m.tier)) erro("data/memorias.json", `${m.nome}: tier "${m.tier}" não existe.`, JSON.stringify(m.nome)); });
  const B = "data/builds.json"; repetidos(B, D.builds, "id");
  for (const b of D.builds) {
    const t = `"id": "${b.id}"`, c = D.classes.find((x) => x.id === b.classe);
    if (!/^[a-z0-9-]+$/.test(b.id)) erro(B, `O id "${b.id}" só pode ter letras minúsculas sem acento, números e hífen.`, t);
    existe(B, b.classe, classes, `${b.nome}, classe`, t); existe(B, b.status, status, `${b.nome}, status`, t); b.arquetipos.forEach((x) => existe(B, x, arqs, `${b.nome}, função`, t));
    if (!["foco", "alternativa"].includes(b.tipo)) erro(B, `${b.nome}: tipo "${b.tipo}" não existe. Use foco ou alternativa.`, t);
    b.raca.forEach((r) => existe(B, r.nome, racas, `${b.nome}, raça`, t)); b.relacionadas.forEach((r) => existe(B, r, ids, `${b.nome}, build relacionada`, t));
    b.memorias.forEach((m) => { if (!mem.has(m)) aviso(B, `${b.nome}: a memória "${m}" não está em memorias.json, então aparece sem efeito.${dica(m, mem)}`, t); });
    if (existe(B, b.capa, new Set(eq.keys()), `${b.nome}, peça da capa`, t) && !eq.get(b.capa).imagem) erro(B, `${b.nome}: a peça da capa (${b.capa}) não tem imagem.`, t);
    let soma = 0;
    Object.entries(b.pontos.distribuicao).forEach(([s, n]) => { if (existe(B, s, new Set(stats.keys()), `${b.nome}, stat`, t)) { soma += n; const teto = c && c.stat === stats.get(s).id ? D.config.capTraco : D.config.capPadrao; if (n > teto) erro(B, `${b.nome}: ${n} em ${s} passa do limite de ${teto}.`, t); } });
    const max = D.config.nivelMaximo * D.config.pontosPorNivel + (c && !c.stat ? Math.floor(D.config.nivelMaximo / D.config.jackBonus.aCadaNiveis) * D.config.jackBonus.pontos : 0);
    if (soma > max) erro(B, `${b.nome}: soma ${soma} pontos, mas o nível ${D.config.nivelMaximo} dá ${max}.`, t);
    if (!D.conjuntos.builds[b.id]) aviso(B, `${b.nome} ainda não tem equipamento em conjuntos.json.`, t);
  }

  // ---------- 5. conjuntos e página inicial ----------
  const C = "data/conjuntos.json", pecas = new Set(eq.keys());
  D.conjuntos.escudoCom.forEach((x) => existe(C, x, TIPOS, "escudoCom, tipo de arma"));
  for (const [id, c] of Object.entries(D.conjuntos.builds)) {
    const t = `"${id}"`; existe(C, id, ids, "Build do conjunto", t); existe(C, c.status, status, `${id}, status`, t);
    c.prioridade.forEach((x) => existe(C, x, bonus, `${id}, prioridade`, t)); c.tiposArma.forEach((x) => existe(C, x, TIPOS, `${id}, tipo de arma`, t));
    for (const [nv, n] of Object.entries(c.niveis)) {
      const vagas = [...n.arma.map((x) => ["arma", x]), ...["capacete", "peitoral", "perneira", "underarmor", "capa", "escudo"].filter((e) => n[e]).map((e) => [e, n[e]]), ...(n.acessorio || []).map((x) => ["acessorio", x]), ...Object.entries(n.reserva || {})];
      for (const [e, x] of vagas) { if (!existe(C, x, pecas, `${id}, nível ${nv}, ${e}`)) continue; const i = eq.get(x);
        if (i.espaco !== e) erro(C, `${id}, nível ${nv}: ${x} é ${i.espaco}, mas está em ${e}.`, JSON.stringify(x));
        if (i.nivel > +nv) erro(C, `${id}: ${x} pede nível ${i.nivel}, mas está no conjunto de nível ${nv}.`, t); }
      (n.evento || []).forEach((x) => existe(C, x, pecas, `${id}, nível ${nv}, evento`));
    }
  }
  const I = "data/inicio.json";
  if (existe(I, D.inicio.destaque, pecas, "Peça em destaque") && !eq.get(D.inicio.destaque).imagem) erro(I, `${D.inicio.destaque} não tem imagem e não pode ser o destaque.`);
  D.inicio.dropsRaros.forEach((x) => { if (existe(I, x, pecas, "Drop raro") && !(eq.get(x).origens || []).some((o) => o.tipo === "drop")) erro(I, `${x} não cai de ninguém, então não pode ficar nos drops raros.`, JSON.stringify(x)); });
  D.inicio.memorias.forEach((x) => existe(I, x, mem, "Memória da página inicial")); D.inicio.builds.forEach((x) => existe(I, x, ids, "Build da página inicial"));

  // ---------- 6. páginas ----------
  const html = readdirSync(RAIZ).filter((f) => f.endsWith(".html")), topo = (h) => h.match(/<header[\s\S]*?<\/header>/)?.[0].replace(/ aria-current="page"/g, "");
  const modelo = topo(texto("index.html"));
  for (const f of html) {
    const h = texto(f), m = topo(h); if (m && m !== modelo) erro(f, "O menu desta página está diferente do menu do index.html.", "<header");
    for (const [, l] of h.matchAll(/\s(?:href|src)="([^"#?:]+)(?:[?#][^"]*)?"/g)) if (!existsSync(join(RAIZ, l))) erro(f, `O endereço "${l}" não existe.`, l);
  }
}

// ---------- resultado ----------
const erros = achados.filter((a) => a.nivel === "erro"), avisos = achados.filter((a) => a.nivel === "aviso"), plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
for (const a of [...erros, ...avisos]) {
  if (process.env.GITHUB_ACTIONS) console.log(`::${a.nivel === "erro" ? "error" : "warning"} file=${a.arq},line=${a.linha}::${a.msg.replace(/%/g, "%25").replace(/\n/g, "%0A")}`);
  else console.log(`${a.nivel === "erro" ? "ERRO " : "Aviso"}  ${a.arq}, linha ${a.linha}\n       ${a.msg}`);
}
const fim = erros.length ? `${plural(erros.length, "erro", "erros")} para corrigir.` : "Tudo certo com os dados.", extra = avisos.length ? ` ${plural(avisos.length, "aviso", "avisos")}.` : "";
console.log(`\n${fim}${extra}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${fim}${extra}\n\n${[...erros, ...avisos].map((a) => `- **${a.nivel === "erro" ? "Erro" : "Aviso"}** em \`${a.arq}\`, linha ${a.linha}: ${a.msg}`).join("\n")}\n`);
process.exit(erros.length ? 1 : 0);
