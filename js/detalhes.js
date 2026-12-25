// O que cada janela de detalhes mostra. Cada tipo tem:
//   esq()   desenho enquanto carrega
//   ver(id) busca os dados e devolve { capa, titulo, html, acoes }
import { esc, slug, plural, num, faixa, ler, lerVarios, lerAndares, lerAndar, paisagem } from "./nucleo.js";
import { simbolo, ref, selo, PENDENTE, tier, linha, fixa, linhas, bloco, dl, TIPO_CHEFE, arquetipo, statRot, pintar, esqLinhas, esqTexto } from "./interface.js";
import { ESPACO, ROLLS, bonusTxt, nomeEspaco, figura, oQueFaz, barras, cartaoLugar, pecasFixas, linkBuild, drops } from "./pecas.js";

const nada = () => { throw Object.assign(new Error("não encontrado"), { sumiu: true }); };
const achar = (l, sl) => l.find((x) => slug(x.nome) === sl) || nada();
const semSufixo = (p) => p.replace(/ \([A-Z]\)$/, "");
async function doAndar(id) { const i = id.indexOf("-"); return [await lerAndar(id.slice(0, i)), id.slice(i + 1)]; }
const zonaLink = (a, nome) => `<a ${ref("zona", `${a.numero}-${slug(nome)}`)}>${esc(nome)}</a>`;
export const linkCalc = (classe, dist) => `calculadora.html?${new URLSearchParams({ classe, ...(dist ? { d: Object.entries(dist).map(([k, v]) => `${k}:${v}`).join(",") } : {}) })}`;

// ---------- capas (lado esquerdo da janela) ----------
const capaAndar = (a, tipo, sub) => ({ cls: "capa--andar", estilo: pintar(a.cor), tipo, sub, fundo: `<img class="capa__paisagem" src="${paisagem(a.numero, true)}" alt="">` });
const capaTier = (t, tipo, sub, fig = "") => ({ cls: `capa--tier capa--${(t || "sem").toLowerCase()}`, tipo, sub, fundo: t ? `<span class="capa__letra" aria-hidden="true">${esc(t)}</span>` : "", fig });
const capaSimbolo = (id, tipo, sub) => ({ cls: "capa--simbolo", tipo, sub, fundo: id ? simbolo(id, "capa__simbolo") : "" });

const oQueDerruba = async (l) => drops(l, new Map((await ler("equipamentos")).map((i) => [i.nome, i])));
async function memoriasDe(a, nome) {
  const m = a.memorias.filter((x) => x.de.includes(nome)); if (!m.length) return "";
  const { lista } = await ler("memorias");
  return linhas(m.map((x) => { const k = lista.find((y) => y.nome === x.nome); return linha("memoria", slug(x.nome), x.nome, k ? tier(k.tier) : "", k ? esc(k.efeito) : ""); }));
}
const maxTraco = (cfg) => Math.min(cfg.capTraco, cfg.nivelMaximo * cfg.pontosPorNivel);
const marcos = (cfg, s) => dl(s.marcos.map((m) => [`${m.pontos} pontos`,
  `<b>${esc(m.nome)}</b>${esc(m.efeito)}${m.status ? ` ${PENDENTE}` : ""}${m.pontos > maxTraco(cfg) ? ` <span class="k">Fora de alcance no nível ${cfg.nivelMaximo}.</span>` : ""}`]));

export const TIPOS = {
  chefe: { esq: () => esqLinhas(2, false) + esqLinhas(5) + esqLinhas(2), async ver(id) {
    const [a, s] = await doAndar(id), c = achar(a.chefes, s);
    return { capa: capaAndar(a, TIPO_CHEFE[c.tipo], `Nível ${esc(faixa(c.nivel))}, andar ${a.numero}`), titulo: c.nome,
      html: bloco("O que derruba", await oQueDerruba(c.drops) || '<p class="apoio">A fonte não lista peças para este chefe.</p>') + bloco("Memórias", await memoriasDe(a, c.nome)) + bloco("Onde fica", dl([["Zona", zonaLink(a, c.zona)], ["Andar", `<a href="andares.html?andar=${a.numero}">${a.numero}, ${esc(a.cidade)}</a>`]])) };
  } },

  monstro: { esq: () => esqLinhas(2) + esqLinhas(2), async ver(id) {
    const [a, s] = await doAndar(id), m = achar(a.monstros, s), z = a.zonas.filter((x) => x.monstros.includes(m.nome));
    return { capa: capaAndar(a, "Monstro", `Nível ${esc(faixa(m.nivel))}, andar ${a.numero}`), titulo: m.nome,
      html: bloco("Onde aparece", z.length ? linhas(z.map((x) => linha("zona", `${a.numero}-${slug(x.nome)}`, x.nome))) : `<p>A fonte não diz a zona. ${PENDENTE}</p>`)
        + bloco("O que derruba", await oQueDerruba(m.drops) || '<p class="apoio">Nenhum equipamento listado na fonte.</p>')
        + bloco("Memórias", await memoriasDe(a, m.nome) || '<p class="apoio">Só as que caem de qualquer monstro do andar.</p>') };
  } },

  zona: { esq: () => esqLinhas(4) + esqLinhas(2), async ver(id) {
    const [a, s] = await doAndar(id), z = achar(a.zonas, s), c = a.chefes.filter((x) => x.zona === z.nome), fun = await ler("funcoes");
    const html = bloco("Chefes", c.length ? linhas(c.map((x) => linha("chefe", `${a.numero}-${slug(x.nome)}`, x.nome, `Nv ${esc(x.nivel)}`, TIPO_CHEFE[x.tipo]))) : "")
      + bloco("Monstros", z.monstros.length ? linhas(z.monstros.map((n) => linha("monstro", `${a.numero}-${slug(n)}`, n, `Nv ${esc(faixa(a.monstros.find((m) => m.nome === n).nivel))}`))) : "")
      + bloco("NPCs", z.npcs.length ? linhas(z.npcs.map((n) => { const p = a.npcs.find((m) => m.nome === n); return linha("npc", `${a.numero}-${slug(n)}`, n, esc(fun[p.funcao] || p.funcao)); })) : "");
    return { capa: capaAndar(a, z.tipo === "cidade" ? "Cidade" : "Zona", `Andar ${a.numero}, ${esc(a.cidade)}`), titulo: z.nome,
      html: html || '<p class="apoio">A fonte marca este lugar no mapa, mas não lista monstros nem NPCs. Se você conhece, avise a staff no Discord.</p>' };
  } },

  npc: { esq: () => esqLinhas(3), async ver(id) {
    const [a, s] = await doAndar(id), n = achar(a.npcs, s), z = a.zonas.filter((x) => x.npcs.includes(n.nome)), [fun, eq] = await Promise.all([ler("funcoes"), ler("equipamentos")]);
    const vende = eq.filter((i) => (i.origens || []).some((o) => o.tipo === "loja" && o.npc === n.nome && o.andar === a.numero)).sort((x, y) => x.nivel - y.nivel);
    return { capa: capaAndar(a, "NPC", `${esc(n.funcao)}, andar ${a.numero}`), titulo: n.nome,
      html: bloco("Onde fica", z.length ? linhas(z.map((x) => linha("zona", `${a.numero}-${slug(x.nome)}`, x.nome))) : `<p>A fonte não diz o lugar. ${PENDENTE}</p>`)
        + (fun[n.funcao] ? bloco("Para que serve", `<p>${esc(fun[n.funcao].replace(/^./, (c) => c.toUpperCase()))}.</p>`) : "")
        + bloco("Equipamento que vende", vende.length ? linhas(vende.map((i) => linha("item", slug(i.nome), i.nome, `${num(i.origens.find((o) => o.npc === n.nome).preco)} Col`, `${esc(nomeEspaco(i))}, nv ${i.nivel}`))) : "") };
  } },

  item: { esq: () => '<span class="esq esq--lugar"></span>' + esqLinhas(5) + esqLinhas(2), ver: verItem },

  memoria: { esq: () => esqTexto(2) + esqLinhas(3), async ver(id) {
    const [{ memorias, builds }, ands] = await Promise.all([lerVarios("memorias", "builds"), lerAndares()]);
    const m = memorias.lista.find((x) => slug(x.nome) === id); let nome = m && m.nome; const lugares = [];
    for (const a of ands) {
      const e = a.memorias.find((x) => slug(x.nome) === id), q = a.memoriasQualquerMonstro.find((x) => slug(x) === id);
      if (e) { nome = nome || e.nome; e.de.forEach((n) => { const c = a.chefes.find((y) => y.nome === n); lugares.push(cartaoLugar(a, ref(c ? "chefe" : "monstro", `${a.numero}-${slug(n)}`), n, `${c ? TIPO_CHEFE[c.tipo] : "Monstro"}, andar ${a.numero}`)); }); }
      if (q) { nome = nome || q; lugares.push(cartaoLugar(a, `href="andares.html?andar=${a.numero}#monstros"`, "Qualquer monstro", `Andar ${a.numero}`)); }
    }
    const st = memorias.sets.find((s) => s.pecas.some((p) => slug(semSufixo(p)) === id));
    if (st && !nome) nome = semSufixo(st.pecas.find((p) => slug(semSufixo(p)) === id));
    if (!nome) nome = builds.flatMap((x) => x.memoriasComunidade).find((x) => slug(x) === id) || nada();
    const usam = builds.filter((b) => b.memorias.includes(nome) || b.memoriasComunidade.includes(nome));
    return { capa: capaTier(m?.tier, "Memória", m ? `${esc(m.categoria)}, tier ${esc(m.tier)}` : "Tier não informado"), titulo: nome,
      html: bloco("O que faz", `<p class="leitura">${m ? esc(m.efeito) : `Efeito ainda não confirmado. ${PENDENTE}`}</p>`)
        + bloco("Onde cai", lugares.length ? `<ul class="lugares">${lugares.join("")}</ul>` : '<p class="apoio">A fonte não diz quem derruba. Memórias inatas e de missões não caem de monstros.</p>')
        + bloco("Conjunto", st ? `<p>${esc(st.nome)}, do chefe ${esc(st.chefe.replace(/ \(.*/, ""))}.</p>` : "")
        + bloco("Builds que usam", usam.length ? pilulas(usam) : "") };
  } },

  raca: { esq: () => esqLinhas(3) + esqLinhas(2), async ver(id) {
    const { racas, builds, config } = await lerVarios("racas", "builds", "config"), r = achar(racas, id), b = builds.filter((x) => x.raca.some((y) => y.nome === r.nome));
    return { capa: capaSimbolo("emblema", "Raça", `Chance ${esc(r.chance)}`), titulo: r.nome,
      html: bloco("Bônus", `<p class="leitura">${esc(r.bonus)}</p>`) + bloco("Combina com", `<p>${r.tags.map((t) => esc(arquetipo(config, t).nome)).join(", ")}</p>`) + bloco("Builds que usam", b.length ? pilulas(b) : "")
        + '<p class="nota">"Combina com" é uma sugestão a partir do bônus. A raça é sorteada na criação e só muda com reroll.</p>' };
  } },

  stat: { esq: () => esqLinhas(1) + esqLinhas(4) + esqLinhas(6), async ver(id) {
    const { stats, config, classes } = await lerVarios("stats", "config", "classes"), s = stats.find((x) => x.id === id) || nada(), c = classes.find((x) => x.stat === id);
    return { capa: capaSimbolo(c?.id, "Stat", esc(s.original)), titulo: s.nome,
      html: bloco("A cada 10 pontos", `<p class="leitura">${esc(s.por10)}</p>`) + bloco("Habilidades", marcos(config, s)) + bloco("Memórias inatas", s.desbloqueios.length ? dl(s.desbloqueios.map(([p, t]) => [`${p} pontos`, esc(t)])) : `<p class="apoio">${esc(s.obs || "")}</p>`)
        + (c ? bloco("Classe deste stat", `<ul class="pilulas"><li><a class="pilula" ${ref("classe", c.id)} data-titulo="${esc(c.cargo)}">${simbolo(c.id)}${esc(c.cargo)}</a></li></ul>`) : "") };
  } },

  classe: { esq: () => esqTexto(3) + esqLinhas(2) + esqLinhas(4), async ver(id) {
    const { classes, stats, builds, config } = await lerVarios("classes", "stats", "builds", "config"), c = classes.find((x) => x.id === id) || nada(), s = stats.find((x) => x.id === c.stat), b = builds.filter((x) => x.classe === id);
    return { capa: capaSimbolo(c.id, "Classe", esc(c.traco)), titulo: c.cargo,
      html: `<p class="leitura">${esc(c.resumo)}</p>` + dl([["Stat", s ? `<a ${ref("stat", s.id)}>${statRot(s)}</a>, limite ${c.cap}` : `Nenhum, limite ${c.cap} em todos`], [esc(c.habilidade.nome), esc(c.habilidade.efeito)]])
        + bloco("Builds", b.length ? pilulas(b) : "") + (s ? bloco(`Habilidades de ${esc(s.nome)}`, marcos(config, s)) : ""),
      acoes: `<a class="btn btn--linha" href="${linkCalc(c.id)}">Abrir na calculadora</a>` };
  } }
};

const pilulas = (l) => `<ul class="pilulas">${l.map((b) => `<li><a class="pilula" href="${linkBuild(b.id, b.nv)}">${simbolo(b.classe)}${esc(b.nome)}</a></li>`).join("")}</ul>`;

async function verItem(id) {
  const [{ equipamentos, conjuntos, builds, config, armas, bonus }, ands] = await Promise.all([lerVarios("equipamentos", "conjuntos", "builds", "config", "armas", "bonus"), lerAndares()]);
  const andar = (n) => ands.find((x) => x.numero === n), i = equipamentos.find((x) => slug(x.nome) === id);
  const quemDerruba = ands.flatMap((a) => [["chefe", a.chefes], ["monstro", a.monstros]].flatMap(([t, l]) => l.flatMap((x) => x.drops.map((d) => ({ a, t, x, d, s: slug(d.item) })))));
  const cartaoDrop = (a, de, chance) => { const c = a.chefes.find((x) => x.nome === de); return cartaoLugar(a, ref(c ? "chefe" : "monstro", `${a.numero}-${slug(de)}`), de, `${c ? `${TIPO_CHEFE[c.tipo]}, ${esc(c.zona)}` : "Monstro"}, andar ${a.numero}`, chance ? esc(chance) : "Pendente"); };

  if (!i) { // materiais e consumíveis: só se sabe quem derruba
    const l = quemDerruba.filter((o) => o.s === id); if (!l.length) nada();
    return { capa: capaTier(null, "Item", "Material ou consumível"), titulo: l[0].d.item, html: bloco("Onde cai", `<ul class="lugares">${l.map((o) => cartaoDrop(o.a, o.x.nome, o.d.chance)).join("")}</ul>`) };
  }
  const doTipo = (t) => (i.origens || []).filter((o) => o.tipo === t), temFicha = new Set([...quemDerruba.map((o) => o.s), ...equipamentos.map((x) => slug(x.nome))]);
  const cai = doTipo("drop").map((o) => cartaoDrop(andar(o.andar), o.de, o.chance));
  const compra = [
    ...doTipo("loja").map((o) => { const a = andar(o.andar), z = a.zonas.find((x) => x.npcs.includes(o.npc)); return cartaoLugar(a, ref("npc", `${o.andar}-${slug(o.npc)}`), o.npc, `Loja${z ? ` em ${esc(z.nome)}` : ""}, andar ${o.andar}`, `${num(o.preco)} Col`); }),
    ...doTipo("troca").map((o) => cartaoLugar(andar(o.andar), ref("zona", `${o.andar}-${slug(o.zona)}`), `Loja de doces de ${o.zona}`, `Andar ${o.andar}, evento de Natal`, `${num(o.preco)} canes`))];
  const receitas = (i.receitas || []).map((r) => bloco(`Como fazer: ${esc(r.pericia)}${r.nivel ? ` nível ${r.nivel}` : ""}`, linhas(r.materiais.map(([m, q]) => (temFicha.has(slug(m)) ? linha("item", slug(m), m, `${q}×`) : fixa(m, `${q}×`)))))).join("");
  const usam = builds.map((b) => { const c = conjuntos.builds[b.id], nv = c ? Object.entries(c.niveis).filter(([, n]) => [...n.arma, n.escudo, ...pecasFixas(n).map((x) => x[1]), ...(n.evento || [])].includes(i.nome)).map(([k]) => k) : []; return nv.length && { ...b, nv: nv[nv.length - 1] }; }).filter(Boolean);
  const arma = i.espaco === "arma", dono = i.divergencia ? `<p class="aviso">${esc(i.divergencia)}</p>` : "";
  const extra = [i.estoqueZ && `Limitada a ${num(i.estoqueZ)} unidades`, i.evento && "Evento de Natal"].filter(Boolean).join(", ");
  return { capa: capaTier(i.tier, extra || (i.tier ? `Tier ${i.tier}` : ESPACO[i.espaco][0]), `${esc(nomeEspaco(i))}, ${i.nivel ? `a partir do nível ${i.nivel}` : "sem nível mínimo"}`, figura(i, i.nome).replace('loading="lazy"', "")), titulo: i.nome,
    html: bloco("Onde cai", cai.length ? `<ul class="lugares">${cai.join("")}</ul>` : "") + bloco("Onde comprar", compra.length ? `<ul class="lugares">${compra.join("")}</ul>` : "")
      + receitas + bloco("Missão que dá a peça", doTipo("missao").length ? linhas(doTipo("missao").map((o) => fixa(o.nome, `Andar ${o.andar}`))) : "") + bloco(cai.length || compra.length || receitas ? "" : "Onde conseguir", doTipo("texto").map((o) => `<p>${esc(o.texto)}</p>`).join(""))
      + (i.origens || i.receitas ? "" : bloco("Onde conseguir", `<p>A fonte não diz. ${PENDENTE}</p>`)) + dono
      + bloco("O que faz", `<p class="leitura">${esc(oQueFaz(i, bonus))}</p>${i.efeito ? `<p class="leitura">${esc(i.efeito)}</p>` : ""}${barras(i, equipamentos, armas.rolls, bonus)}`)
      + bloco("Bônus por versão", i.versoes ? dl(i.versoes.map((v) => [`Nível ${v.nivel}`, bonusTxt(v)])) : "")
      + bloco("Builds que usam", usam.length ? `${pilulas(usam)}<p class="nota">Sugestão calculada pelos bônus. ${PENDENTE}</p>` : "")
      + bloco("Pedida em missões", i.missoes ? linhas(i.missoes.map((m) => fixa(m))) : "")
      + bloco("Outros dados", dl([arma && !i.ataque && ["Ataque", PENDENTE], arma && !i.durabilidade && ["Durabilidade", PENDENTE], arma && !i.tier && ["Tier", i.receitas ? "Depende da forja" : PENDENTE],
        arma && ROLLS[i.tier] && ["Rolls", `${plural(ROLLS[i.tier], "stat extra", "stats extras")} pelo tier ${i.tier}`], ["Andar", i.andar ? `<a href="andares.html?andar=${i.andar}">${i.andar}, ${esc(andar(i.andar)?.cidade || "")}</a>` : PENDENTE], ["Vende por", i.venda ? `${num(i.venda)} Col` : "Não informado"], ["Origem do dado", selo(config, i.status)]])) };
}
