/* AEON Wiki. Toda a interface sai dos arquivos em /data.
   Para mudar conteúdo, edite os JSONs; este arquivo não precisa mudar.
   Endereço de um modal: qualquer-pagina.html#tipo:id (ex.: #chefe:1-illfang-the-kobold-lord). */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "");
  const slug = (v) => norm(v).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  // ---------- dados: cada arquivo é buscado uma vez, só quando alguém precisa ----------
  const cache = new Map();
  function ler(nome) {
    if (!cache.has(nome)) {
      cache.set(nome, fetch(`data/${nome}.json`).then((r) => {
        if (!r.ok) throw new Error(`data/${nome}.json respondeu ${r.status}`);
        return r.json();
      }).catch((e) => { cache.delete(nome); throw e; }));
    }
    return cache.get(nome);
  }
  const lerVarios = async (...nomes) => Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await ler(n)])));
  const lerAndares = async () => Promise.all((await ler("andares/indice")).map((a) => ler(`andares/andar-${a.numero}`)));

  // ---------- pedaços de interface ----------
  const simbolo = (id) => `<svg class="sim" aria-hidden="true"><use href="img/simbolos.svg#${esc(id)}"/></svg>`;
  const ref = (tipo, id) => `href="#${tipo}:${esc(id)}" data-modal aria-haspopup="dialog"`;
  const selo = (cfg, s) => (cfg.status[s] ? `<span class="selo selo--${esc(s)}" title="${esc(cfg.status[s].descricao)}">${esc(cfg.status[s].rotulo)}</span>` : "");
  const PENDENTE = `<span class="selo selo--pendente">Pendente de validação</span>`;
  const linha = (tipo, id, nome, dir = "", sub = "") =>
    `<li><a class="li" ${ref(tipo, id)}><b>${esc(nome)}</b><span class="d">${dir}</span>${sub ? `<span class="s">${sub}</span>` : ""}</a></li>`;
  const linhas = (itens) => `<ul class="linhas">${itens.join("")}</ul>`;
  const bloco = (titulo, html) => (html ? `<section><h3>${titulo}</h3>${html}</section>` : "");
  const dl = (pares) => `<dl class="dl">${pares.filter((p) => p && p[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  const TIPO_CHEFE = { andar: "Chefe do andar", medio: "Subchefe", campo: "Chefe de campo" };
  const arqNome = (cfg, id) => (cfg.arquetipos.find((a) => a.id === id) || { nome: id }).nome;
  const statRot = (s) => (s ? `${esc(s.nome)} (${esc(s.original)})` : "Nenhum");
  const maxTraco = (cfg) => Math.min(cfg.capTraco, cfg.nivelMaximo * cfg.pontosPorNivel);
  const marcos = (cfg, s) => dl(s.marcos.map((m) => [`${m.pontos} pontos`,
    `<b>${esc(m.nome)}</b>${esc(m.efeito)}${m.status ? ` ${PENDENTE}` : ""}${m.pontos > maxTraco(cfg) ? ` <span class="fora">Fora de alcance no nível ${cfg.nivelMaximo}.</span>` : ""}`]));

  // ---------- equipamentos ----------
  const ESPACO = { arma: ["Arma", "Armas"], capacete: ["Capacete", "Capacetes"], peitoral: ["Peitoral", "Peitorais"], perneira: ["Perneira", "Perneiras"], underarmor: ["Underarmor", "Underarmors"], capa: ["Capa", "Capas"], escudo: ["Escudo", "Escudos"], acessorio: ["Acessório", "Acessórios"] };
  const TIPOS_ARMA = ["One-Handed Sword", "Dagger", "Rapier", "Spear", "Katana", "Greatsword", "Greathammer"];
  const TIERS = ["Z", "S", "A", "B", "C"], ROLLS = { B: 1, A: 2, S: 3, Z: 4 };
  const SEM_PORCENTO = new Set(["Max HP", "SP Max", "Parry", "Speed"]);
  const num = (n) => Number(n).toLocaleString("pt-BR");
  const valor = (k, v) => `${v < 0 ? "−" : "+"}${num(Math.abs(v))}${SEM_PORCENTO.has(k) ? "" : "%"}`;
  const nomeEspaco = (i) => i.tipo || ESPACO[i.espaco][0];
  // Bônus em uma linha; os que a build procura vêm antes e em negrito.
  function bonusTxt(i, max = 99, pri = []) {
    const b = Object.entries(i.bonus || {}).sort(([x], [y]) => (pri.includes(x) ? pri.indexOf(x) : 9) - (pri.includes(y) ? pri.indexOf(y) : 9));
    return b.slice(0, max).map(([k, v]) => (pri.includes(k) ? `<strong>${valor(k, v)} ${esc(k)}</strong>` : `${valor(k, v)} ${esc(k)}`)).join(", ") + (b.length > max ? ` e mais ${b.length - max}` : "");
  }
  const placa = (i, cls = "") => `<span class="placa placa--${i.espaco} ${i.imagem ? "" : "placa--sem"} ${i.evento ? "placa--evento" : ""} ${cls}">${i.imagem ? `<img src="img/itens/${esc(i.imagem)}" alt="" loading="lazy" decoding="async" data-esp="${i.espaco}">` : simbolo(`esp-${i.espaco}`)}${i.tier ? `<span class="tier"><span class="sr">Tier </span>${esc(i.tier)}</span>` : ""}</span>`;
  // Imagem que não carregar vira o símbolo do espaço.
  document.addEventListener("error", (e) => { const m = e.target; if (m.dataset?.esp) { m.parentNode.classList.add("placa--sem"); m.outerHTML = simbolo(`esp-${m.dataset.esp}`); } }, true);
  const numerosArma = (i) => `Ataque ${i.ataque ?? "não informado"}${i.durabilidade ? `, durab. ${num(i.durabilidade)}` : ""}`;
  function ondeCurto(i) {
    const o = i.origens || [], d = o.filter((x) => x.tipo === "drop"), l = o.filter((x) => x.tipo === "loja"), t = o.find((x) => x.tipo === "troca"), m = o.find((x) => x.tipo === "missao");
    return [d.length && `Cai de ${esc(d[0].de)}, andar ${d[0].andar} (${esc(d[0].chance.toLowerCase())})${d.length > 1 ? ` e mais ${d.length - 1}` : ""}`,
      l.length && `Loja, ${num(l[0].preco)} Col`, t && `${num(t.preco)} candy canes em Myujen`, m && `Missão ${esc(m.nome)}`,
      ...(i.receitas || []).map((r) => `${esc(r.pericia)}${r.nivel ? ` ${r.nivel}` : ""}`)].filter(Boolean).join(" ou ") || "Origem não informada";
  }
  const aceitaEscudo = (cj, tipos) => tipos.filter((t) => cj.escudoCom.includes(t));
  const pecasFixas = (n) => [["capacete", n.capacete], ["peitoral", n.peitoral], ["perneira", n.perneira], ["underarmor", n.underarmor], ["capa", n.capa], ...(n.acessorio || []).map((x) => ["acessorio", x])].filter((x) => x[1]);
  const linkConjunto = (id, nv) => `equipamentos.html?${new URLSearchParams({ aba: "builds", build: id, ...(nv ? { nivel: nv } : {}) })}`;
  function textoConjunto(b, cj, nv) {
    const c = cj.builds[b.id], n = c && c.niveis[nv]; if (!n) return "";
    return [`Armas: ${n.arma.join(", ")}`, ...pecasFixas(n).filter(([e]) => e !== "acessorio").map(([e, x]) => `${ESPACO[e][0]}: ${x}`),
      n.escudo && `Escudo: ${n.escudo}${aceitaEscudo(cj, c.tiposArma).length < c.tiposArma.length ? ` (só com ${cj.escudoCom.join(", ")})` : ""}`, n.acessorio && `Acessórios: ${n.acessorio.join(" e ")}`].filter(Boolean).join("\n");
  }

  // Abas com setas do teclado. ver(id, clicou) mostra o painel.
  function iniciarAbas(aoTrocar = () => {}) {
    const tabs = $$("#abas [role=tab]");
    const ver = (id, clicou) => {
      const t = $(`#t-${id}`) ? id : tabs[0].id.slice(2);
      tabs.forEach((b) => { const on = b.id === `t-${t}`; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; $(`#${b.getAttribute("aria-controls")}`).hidden = !on; });
      aoTrocar(t, clicou);
    };
    tabs.forEach((b, i) => { b.addEventListener("click", () => ver(b.id.slice(2), true)); b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; ver(n.id.slice(2), true); n.focus(); } }); });
    return ver;
  }

  function esqLinhas(n, titulo = true) {
    const w = [58, 44, 66, 50, 38, 62, 47];
    return `<div>${titulo ? '<span class="esq esq--h"></span>' : ""}${Array.from({ length: n }, (_, i) => `<div class="esq-l"><span class="esq" style="width:${w[i % 7]}%"></span><span class="esq"></span></div>`).join("")}</div>`;
  }
  const esqTexto = (n) => `<div>${Array.from({ length: n }, (_, i) => `<span class="esq" style="width:${i === n - 1 ? 60 : 100}%;margin-bottom:12px"></span>`).join("")}</div>`;

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    const d = $("#modal"); (d.open ? d : document.body).append(t); // dentro do modal para ficar por cima dele
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); toast("Copiado"); }
    catch {
      const ta = document.createElement("textarea"); ta.value = texto; ($("#modal").open ? $("#modal") : document.body).append(ta); ta.select();
      toast(document.execCommand("copy") ? "Copiado" : "Não deu para copiar"); ta.remove();
    }
  }
  const falha = (msg = "Não deu para carregar estes dados.") =>
    `<div><p>${esc(msg)} Confira a conexão e tente de novo.</p><button class="btn bl" type="button" data-tentar>Tentar de novo</button></div>`;

  // ---------- conteúdo dos modais ----------
  const tabelaDrops = (drops) => (drops.length ? linhas(drops.map((d) => linha("item", slug(d.item), d.item, d.chance ? esc(d.chance) : PENDENTE))) : "");
  const memoriasDe = (a, nome) => {
    const m = a.memorias.filter((x) => x.de.includes(nome));
    return m.length ? linhas(m.map((x) => linha("memoria", slug(x.nome), x.nome))) : "";
  };
  async function doAndar(id) {
    const i = id.indexOf("-");
    return [await ler(`andares/andar-${id.slice(0, i)}`), id.slice(i + 1)];
  }
  const nada = () => { throw Object.assign(new Error("não encontrado"), { sumiu: true }); };
  const achar = (lista, sl) => lista.find((x) => slug(x.nome) === sl) || nada();
  const zonaLink = (a, nome) => `<a ${ref("zona", `${a.numero}-${slug(nome)}`)}>${esc(nome)}</a>`;

  function textoBuild(b, classes, cfg, cj) {
    const c = classes.find((x) => x.id === b.classe);
    return [`**${b.nome}** (${c.cargo} / ${c.traco})`, `Pontos: ${b.pontos.foco}`, `Marcos: ${b.marcosChave.join(" · ")}`,
      b.raca.length && `Raça: ${b.raca.map((r) => `${r.nome} (${r.motivo})`).join(" ou ")}`,
      b.memorias.length && `Memórias: ${b.memorias.join(", ")}`,
      cj.builds[b.id] && `Equipamento no nível ${cfg.nivelMaximo} (sugestão pelos bônus)\n${textoConjunto(b, cj, cfg.nivelMaximo)}`,
      b.rolls.length && `Rolls: ${b.rolls.join(", ")}`,
      `Status: ${cfg.status[b.status].rotulo}`, new URL(`builds.html#build:${b.id}`, location.href).href].filter(Boolean).join("\n");
  }
  const linkCalc = (classe, dist) => `calculadora.html?${new URLSearchParams({ classe, ...(dist ? { d: Object.entries(dist).map(([k, v]) => `${k}:${v}`).join(",") } : {}) })}`;

  const TIPOS = {
    chefe: { esq: () => esqLinhas(1, false) + esqLinhas(7) + esqLinhas(3), async ver(id) {
      const [a, s] = await doAndar(id); const c = achar(a.chefes, s);
      return { tipo: `<span class="chefe">${TIPO_CHEFE[c.tipo]}</span>, andar ${a.numero}`, titulo: c.nome,
        html: dl([["Nível", esc(c.nivel)], ["Onde fica", zonaLink(a, c.zona)]]) + bloco("O que derruba", tabelaDrops(c.drops)) + bloco("Memórias", memoriasDe(a, c.nome)) };
    } },
    monstro: { esq: () => esqLinhas(2, false) + esqLinhas(2), async ver(id) {
      const [a, s] = await doAndar(id); const m = achar(a.monstros, s);
      const z = a.zonas.filter((x) => x.monstros.includes(m.nome));
      return { tipo: `Monstro, andar ${a.numero}`, titulo: m.nome,
        html: dl([["Nível", esc(m.nivel)], ["Onde aparece", z.length ? z.map((x) => zonaLink(a, x.nome)).join(", ") : `A fonte não diz a zona. ${PENDENTE}`]])
          + bloco("Equipamento que derruba", tabelaDrops(m.drops) || `<p class="apoio">Nenhum equipamento listado na fonte.</p>`)
          + bloco("Memórias", memoriasDe(a, m.nome) || `<p class="apoio">Só as que caem de qualquer monstro do andar.</p>`) };
    } },
    zona: { esq: () => esqLinhas(4) + esqLinhas(2), async ver(id) {
      const [a, s] = await doAndar(id); const z = achar(a.zonas, s);
      const c = a.chefes.filter((x) => x.zona === z.nome);
      const html = bloco("Chefes", c.length ? linhas(c.map((x) => linha("chefe", `${a.numero}-${slug(x.nome)}`, x.nome, `Nv ${esc(x.nivel)}`, TIPO_CHEFE[x.tipo]))) : "")
        + bloco("Monstros", z.monstros.length ? linhas(z.monstros.map((n) => linha("monstro", `${a.numero}-${slug(n)}`, n, `Nv ${esc(a.monstros.find((m) => m.nome === n).nivel)}`))) : "")
        + bloco("NPCs", z.npcs.length ? linhas(z.npcs.map((n) => linha("npc", `${a.numero}-${slug(n)}`, n, esc(a.npcs.find((m) => m.nome === n).funcao)))) : "");
      return { tipo: `${z.tipo === "cidade" ? "Cidade" : "Zona"}, andar ${a.numero}`, titulo: z.nome,
        html: html || `<p class="apoio">A fonte marca este lugar no mapa, mas não lista monstros nem NPCs. Se você conhece, avise a staff no Discord.</p>` };
    } },
    npc: { esq: () => esqLinhas(2, false), async ver(id) {
      const [a, s] = await doAndar(id); const n = achar(a.npcs, s); const z = a.zonas.filter((x) => x.npcs.includes(n.nome));
      return { tipo: `NPC, andar ${a.numero}`, titulo: n.nome,
        html: dl([["Função", esc(n.funcao)], ["Onde fica", z.length ? z.map((x) => zonaLink(a, x.nome)).join(", ") : `A fonte não diz o lugar. ${PENDENTE}`]]) };
    } },
    item: { esq: () => '<span class="esq placa placa--g"></span>' + esqLinhas(5, false) + esqLinhas(3), async ver(id) {
      const [{ equipamentos, conjuntos, builds, config }, ands] = await Promise.all([lerVarios("equipamentos", "conjuntos", "builds", "config"), lerAndares()]);
      const drops = ands.flatMap((a) => [["chefe", a.chefes], ["monstro", a.monstros]].flatMap(([t, l]) => l.flatMap((x) => x.drops.map((d) => ({ a, t, x, d, s: slug(d.item) })))));
      const quem = (o) => linha(o.t, `${o.a.numero}-${slug(o.x.nome)}`, o.x.nome, o.d.chance ? esc(o.d.chance) : PENDENTE, `Andar ${o.a.numero}`);
      const i = equipamentos.find((x) => slug(x.nome) === id);
      if (!i) { // materiais e consumíveis: só se sabe quem derruba
        const l = drops.filter((o) => o.s === id); if (!l.length) nada();
        return { tipo: "Item", titulo: l[0].d.item, html: bloco("Onde cai", linhas(l.map(quem))) };
      }
      const fixo = (b, d = "", sub = "") => `<li><div class="li"><b>${b}</b><span class="d">${d}</span>${sub ? `<span class="s">${sub}</span>` : ""}</div></li>`;
      const temModal = new Set([...drops.map((o) => o.s), ...equipamentos.map((x) => slug(x.nome))]);
      const doTipo = (t) => (i.origens || []).filter((o) => o.tipo === t);
      const lojas = [...doTipo("loja").map((o) => { const a = ands.find((x) => x.numero === o.andar), z = a.zonas.find((x) => x.npcs.includes(o.npc)); return linha("npc", `${o.andar}-${slug(o.npc)}`, o.npc, `${num(o.preco)} Col`, `${z ? `${esc(z.nome)}, andar` : "Andar"} ${o.andar}`); }),
        ...doTipo("troca").map((o) => linha("zona", `${o.andar}-${slug(o.zona)}`, `Loja de doces de ${o.zona}`, `${num(o.preco)} candy canes`, `Andar ${o.andar}, evento de Natal`))];
      const cai = doTipo("drop").map((o) => { const a = ands.find((x) => x.numero === o.andar), ch = a.chefes.some((c) => c.nome === o.de); return linha(ch ? "chefe" : "monstro", `${o.andar}-${slug(o.de)}`, o.de, esc(o.chance), `${ch ? '<span class="chefe">Chefe</span>, andar' : "Andar"} ${o.andar}`); });
      const outros = [...doTipo("missao").map((o) => fixo(esc(o.nome), "Missão", `Andar ${o.andar}`))];
      const textos = doTipo("texto").map((o) => `<p class="apoio">${esc(o.texto)}</p>`).join("");
      const receitas = (i.receitas || []).map((r) => bloco(`${esc(r.pericia)}${r.nivel ? `, nível ${r.nivel}` : ""}`, linhas(r.materiais.map(([m, q]) => (temModal.has(slug(m)) ? linha("item", slug(m), m, `${q}×`) : fixo(esc(m), `${q}×`)))))).join("");
      const usam = builds.map((b) => { const c = conjuntos.builds[b.id]; const nv = c ? Object.entries(c.niveis).filter(([, n]) => [...n.arma, n.escudo, ...pecasFixas(n).map((x) => x[1]), ...(n.evento || [])].includes(i.nome)).map(([k]) => k) : [];
        return nv.length ? `<li><a class="li" href="${linkConjunto(b.id, nv[nv.length - 1])}"><b>${esc(b.nome)}</b><span class="d">Nível ${nv.join(", ")}</span></a></li>` : ""; }).filter(Boolean);
      const tier = i.tier ? `<b>${esc(i.tier)}</b>${[ROLLS[i.tier] && plural(ROLLS[i.tier], "stat extra", "stats extras"), i.estoqueZ && `limitada a ${num(i.estoqueZ)} unidades`].filter(Boolean).join(", ")}` : i.receitas ? "Depende da forja" : PENDENTE;
      const arma = i.espaco === "arma";
      return { tipo: `${esc(nomeEspaco(i))}${i.evento ? ", evento de Natal" : ""}`, titulo: i.nome,
        html: placa({ ...i, tier: null }, "placa--g") + (i.divergencia ? `<p class="aviso">${esc(i.divergencia)}</p>` : "")
          + dl([arma && ["Ataque", i.ataque ? `<b class="gr">${num(i.ataque)}</b>` : PENDENTE], arma && ["Durabilidade", i.durabilidade ? num(i.durabilidade) : PENDENTE], arma && ["Tier", tier], ["Nível", `${i.nivel || "Sem nível mínimo"}`], ["Andar", i.andar ? `<a href="andares.html?andar=${i.andar}">Andar ${i.andar}</a>` : PENDENTE], ["Vende por", i.venda ? `${num(i.venda)} Col` : "Não informado"], ["Origem do dado", selo(config, i.status)]])
          + bloco("Bônus", i.bonus ? dl(Object.entries(i.bonus).map(([k, v]) => [esc(k), `<b>${valor(k, v)}</b>`])) : arma ? `<p class="apoio">Sem bônus fixo.${ROLLS[i.tier] ? ` O tier ${esc(i.tier)} rola ${plural(ROLLS[i.tier], "stat extra", "stats extras")}.` : ""}</p>` : `<p class="apoio">A fonte não lista bônus para esta peça.</p>`)
          + bloco("Efeito", i.efeito ? `<p>${esc(i.efeito)}</p>` : "")
          + bloco("Bônus por versão", i.versoes ? dl(i.versoes.map((v) => [`Nível ${v.nivel}`, bonusTxt(v)])) : "")
          + bloco("Quem derruba", cai.length ? linhas(cai) : "") + bloco("Onde comprar", lojas.length ? linhas(lojas) : "") + receitas + bloco("Missão que dá a peça", outros.length ? linhas(outros) : "") + textos
          + (i.origens || i.receitas ? "" : bloco("Onde conseguir", `<p>A fonte não diz. ${PENDENTE}</p>`))
          + bloco("Pedida em missões", i.missoes ? linhas(i.missoes.map((m) => fixo(esc(m)))) : "")
          + bloco("Builds que usam", usam.length ? linhas(usam) + `<p class="nota bl">Sugestão calculada pelos bônus. ${PENDENTE}</p>` : "") };
    } },
    memoria: { esq: () => esqTexto(3) + esqLinhas(3), async ver(id) {
      const [{ memorias }, ands] = await Promise.all([lerVarios("memorias"), lerAndares()]);
      const m = memorias.lista.find((x) => slug(x.nome) === id); let nome = m && m.nome; const onde = [];
      for (const a of ands) {
        const e = a.memorias.find((x) => slug(x.nome) === id);
        if (e) { nome = nome || e.nome; e.de.forEach((n) => { const ch = a.chefes.some((c) => c.nome === n); onde.push(linha(ch ? "chefe" : "monstro", `${a.numero}-${slug(n)}`, n, `Andar ${a.numero}`)); }); }
        const q = a.memoriasQualquerMonstro.find((x) => slug(x) === id);
        if (q) { nome = nome || q; onde.push(`<li><a class="li" href="andares.html?andar=${a.numero}"><b>Qualquer monstro</b><span class="d">Andar ${a.numero}</span></a></li>`); }
      }
      const st = memorias.sets.find((s) => s.pecas.some((p) => slug(p.replace(/ \([A-Z]\)$/, "")) === id));
      if (st && !nome) nome = st.pecas.find((p) => slug(p.replace(/ \([A-Z]\)$/, "")) === id).replace(/ \([A-Z]\)$/, "");
      if (!nome) {
        const b = (await ler("builds")).flatMap((x) => x.memoriasComunidade).find((x) => slug(x) === id);
        nome = b || nada();
      }
      return { tipo: "Memória", titulo: nome,
        html: `<p>${m ? esc(m.efeito) : `Efeito ainda não confirmado. ${PENDENTE}`}</p>`
          + (m || st ? dl([m && ["Tier", esc(m.tier)], m && ["Categoria", esc(m.categoria)], st && ["Conjunto", esc(st.nome)]]) : "")
          + bloco("Onde conseguir", onde.length ? linhas(onde) : `<p class="apoio">A fonte não diz quem derruba. Memórias inatas e de missões não caem de monstros.</p>`) };
    } },
    raca: { esq: () => esqLinhas(3, false) + esqLinhas(2), async ver(id) {
      const { racas, builds, config, classes } = await lerVarios("racas", "builds", "config", "classes"); const r = achar(racas, id);
      const b = builds.filter((x) => x.raca.some((y) => y.nome === r.nome));
      return { tipo: "Raça", titulo: r.nome,
        html: dl([["Bônus", esc(r.bonus)], ["Chance", esc(r.chance)], ["Combina com", r.tags.map((t) => esc(arqNome(config, t))).join(", ")]])
          + bloco("Builds que usam", b.length ? linhas(b.map((x) => linha("build", x.id, x.nome, esc(classes.find((c) => c.id === x.classe).cargo)))) : "")
          + `<p class="nota">"Combina com" é uma sugestão a partir do bônus. A raça é sorteada na criação e só muda com reroll.</p>` };
    } },
    stat: { esq: () => esqLinhas(1, false) + esqLinhas(4) + esqLinhas(6), async ver(id) {
      const { stats, config, classes } = await lerVarios("stats", "config", "classes"); const s = stats.find((x) => x.id === id) || nada();
      const c = classes.find((x) => x.stat === id);
      return { tipo: `Stat (${esc(s.original)})`, titulo: s.nome,
        html: dl([["A cada 10", esc(s.por10)], c && ["Profissão", `<a ${ref("classe", c.id)}>${esc(c.cargo)}</a>`]]) + bloco("Habilidades", marcos(config, s))
          + bloco("Memórias inatas", s.desbloqueios.length ? dl(s.desbloqueios.map(([p, t]) => [`${p} pontos`, esc(t)])) : `<p class="apoio">${esc(s.obs || "")}</p>`) };
    } },
    classe: { esq: () => esqTexto(3) + esqLinhas(3, false) + esqLinhas(4), async ver(id) {
      const { classes, stats, builds, config } = await lerVarios("classes", "stats", "builds", "config"); const c = classes.find((x) => x.id === id) || nada();
      const s = stats.find((x) => x.id === c.stat); const b = builds.filter((x) => x.classe === id);
      return { tipo: `Classe (${esc(c.traco)})`, titulo: c.cargo,
        html: `<p>${esc(c.resumo)}</p>` + dl([["Stat", s ? `<a ${ref("stat", s.id)}>${statRot(s)}</a>, limite ${c.cap}` : `Nenhum, limite ${c.cap} em todos`], [esc(c.habilidade.nome), esc(c.habilidade.efeito)]])
          + (s ? bloco(`Habilidades de ${esc(s.nome)}`, marcos(config, s)) : "")
          + bloco("Builds", b.length ? linhas(b.map((x) => linha("build", x.id, x.nome, x.tipo === "alternativa" ? "Pontos divididos" : "Foco"))) : ""),
        pe: `<a class="btn btn--1" href="${linkCalc(c.id)}">Abrir na calculadora</a>` };
    } },
    build: { esq: () => esqTexto(2) + esqLinhas(3) + esqLinhas(4) + esqLinhas(3), async ver(id) {
      const { builds, classes, config, memorias, equipamentos, conjuntos } = await lerVarios("builds", "classes", "config", "memorias", "equipamentos", "conjuntos");
      const b = builds.find((x) => x.id === id) || nada(); const c = classes.find((x) => x.id === b.classe); const alt = b.tipo === "alternativa";
      const mem = b.memorias.map((n) => { const m = memorias.lista.find((x) => x.nome === n);
        return m && m.categoria === "Skill" ? `<li><div class="li"><b>${esc(n)}</b><span class="d">${esc(m.tier)}</span><span class="s">${esc(m.efeito)}</span></div></li>` : linha("memoria", slug(n), n, m ? esc(m.tier) : "", m ? esc(m.efeito) : ""); });
      const cj = conjuntos.builds[b.id], nv = cj && cj.niveis[config.nivelMaximo], peca = (n) => equipamentos.find((x) => x.nome === n);
      const eq = nv ? [...(cj.tiposArma.length <= 2 ? nv.arma.map((n) => ["arma", n]) : []), ...pecasFixas(nv), ...(nv.escudo ? [["escudo", nv.escudo]] : [])].map(([e, n]) => linha("item", slug(n), n, e === "arma" ? esc(peca(n).tipo) : ESPACO[e][0], bonusTxt(peca(n), 4, cj.prioridade) || numerosArma(peca(n)))) : [];
      const rel = b.relacionadas.map((r) => builds.find((x) => x.id === r)).filter(Boolean);
      return { tipo: `${alt ? "Build com pontos divididos" : "Build com foco na profissão"}`, titulo: b.nome,
        html: dl([["Classe", `<a ${ref("classe", c.id)}>${esc(c.cargo)}</a>`], ["Pontos", `${esc(b.pontos.foco)} ${alt ? "" : selo(config, "sugestao")}`], ["Função", b.arquetipos.map((a) => esc(arqNome(config, a))).join(", ")], ["Origem", selo(config, b.status)]])
          + bloco("Marcos", `<ul class="linhas">${b.marcosChave.map((m) => `<li><div class="li">${esc(m)}</div></li>`).join("")}</ul>`)
          + bloco("Raça", b.raca.length ? linhas(b.raca.map((r) => linha("raca", slug(r.nome), r.nome, r.status === "pendente" ? PENDENTE : "", esc([r.motivo, r.obs].filter(Boolean).join(". "))))) : "")
          + bloco("Memórias", mem.length ? linhas(mem) : "")
          + bloco("Memórias vistas na comunidade", b.memoriasComunidade.length ? linhas(b.memoriasComunidade.map((n) => linha("memoria", slug(n), n))) : "")
          + bloco(`Equipamento no nível ${config.nivelMaximo}`, eq.length ? `${linhas(eq)}<p class="nota bl">Escolhido pelos bônus. ${PENDENTE}</p><a class="btn bl" href="${linkConjunto(b.id)}">Ver armas e outros níveis</a>` : "")
          + bloco("Arma", `<p>${esc(b.arma.texto)} ${b.arma.status === "pendente" && !/pendente/i.test(b.arma.texto) ? PENDENTE : ""}</p>${b.rolls.length ? `<p class="apoio">Rolls: ${b.rolls.map(esc).join(", ")}.</p>` : ""}`)
          + bloco("Observações", b.notas.length ? b.notas.map((n) => `<p class="apoio">${esc(n)}</p>`).join("") : "")
          + bloco(alt ? "Versão com foco total" : "Versão com pontos divididos", rel.length ? linhas(rel.map((r) => linha("build", r.id, r.nome))) : "")
          + (b.comunidade ? `<p class="nota">Baseada em "${esc(b.comunidade.titulo)}". ${esc(b.comunidade.resumo)}</p>` : ""),
        pe: `<button class="btn btn--1" type="button" data-copiar="build">Copiar build</button><a class="btn" href="${linkCalc(b.classe, b.pontos.distribuicao)}">Abrir na calculadora</a>`,
        copiar: textoBuild(b, classes, config, conjuntos) };
    } }
  };

  // ---------- modal ----------
  const M = { vistos: new Set(), pilha: [], atual: null, copia: "" };
  const lerHash = () => {
    let h = decodeURIComponent(location.hash.slice(1));
    h = h.replace(/^(build|classe)-(?!.*:)/, "$1:"); // links antigos, já colados no Discord
    const i = h.indexOf(":"); const tipo = h.slice(0, i);
    return i > 0 && TIPOS[tipo] ? [tipo, h.slice(i + 1), h] : null;
  };

  async function mostrar(tipo, id, chave, titulo) {
    const d = $("#modal"), corpo = $("#modal-corpo"), pe = $("#modal-pe"), t = $("#modal-titulo"), k = $("#modal-tipo");
    M.atual = chave; M.copia = "";
    const primeira = !M.vistos.has(chave);
    const pedido = TIPOS[tipo].ver(id); pedido.catch(() => {});
    if (primeira) {
      k.innerHTML = '<span class="esq" style="width:9em;margin-top:.3em"></span>';
      t.innerHTML = titulo ? esc(titulo) : '<span class="esq esq--t"></span>';
      corpo.innerHTML = TIPOS[tipo].esq(); corpo.setAttribute("aria-busy", "true"); pe.innerHTML = "";
      $("#aviso-leitor").textContent = "Carregando detalhes";
    }
    if (!d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; }
    corpo.scrollTop = 0; t.focus();
    try {
      // Na primeira vez o skeleton fica pelo menos 0,3 s, para não piscar.
      const [r] = await Promise.all([pedido, primeira ? espera(300) : 0]);
      if (M.atual !== chave) return;
      M.vistos.add(chave); M.copia = r.copiar || "";
      k.innerHTML = r.tipo; t.textContent = r.titulo; corpo.innerHTML = r.html;
      pe.innerHTML = `${M.pilha.length ? '<button class="btn" type="button" data-voltar>Voltar</button>' : ""}${r.pe || ""}<button class="btn" type="button" data-copiar="link">Copiar link</button>`;
      $("#aviso-leitor").textContent = "Detalhes carregados";
    } catch (e) {
      if (M.atual !== chave) return;
      k.textContent = ""; t.textContent = e.sumiu ? "Não encontrado" : "Falha ao carregar";
      corpo.innerHTML = e.sumiu ? `<p>Este link aponta para algo que não existe mais na wiki.</p>` : falha();
      const b = $("[data-tentar]", corpo); if (b) b.addEventListener("click", () => mostrar(tipo, id, chave, titulo));
      $("#aviso-leitor").textContent = t.textContent;
    } finally { if (M.atual === chave) corpo.removeAttribute("aria-busy"); }
  }

  function rota(titulo) {
    const h = lerHash(), d = $("#modal");
    if (h) mostrar(h[0], h[1], h[2], titulo);
    else if (d.open) { M.atual = null; d.close(); }
  }
  function abrir(hash, titulo) {
    const d = $("#modal");
    if (d.open) { M.pilha.push(location.hash); history.replaceState(history.state, "", hash); }
    else { M.pilha = []; history.pushState({ modal: true }, "", hash); }
    rota(titulo);
  }
  function fechar() {
    M.pilha = [];
    if (history.state && history.state.modal) history.back();
    else { history.replaceState(null, "", location.pathname + location.search); rota(); }
  }

  function iniciarModal() {
    const d = $("#modal");
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-modal]");
      if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); abrir(a.getAttribute("href"), a.dataset.titulo || ($("b", a) || a).textContent.trim()); return; }
      const c = e.target.closest("[data-copiar]");
      if (c) { copiar(c.dataset.copiar === "link" ? location.href : M.copia); return; }
      if (e.target.closest("[data-voltar]")) { history.replaceState(history.state, "", M.pilha.pop()); rota(); }
    });
    $("#modal-fechar").addEventListener("click", fechar);
    d.addEventListener("cancel", (e) => { e.preventDefault(); fechar(); });
    d.addEventListener("click", (e) => { if (e.target === d) fechar(); });
    d.addEventListener("close", () => { document.documentElement.style.overflow = ""; document.body.append($("#toast")); });
  }

  // ---------- mapa ----------
  function desenharMapa(el, a) {
    const chefes = new Set(a.chefes.map((c) => c.zona));
    const pts = a.zonas.filter((z) => z.x !== null).map((z) => {
      const cl = [z.tipo === "cidade" && "pt--cidade", chefes.has(z.nome) && "pt--chefe", z.x > 82 && "pt--d", z.x < 18 && "pt--e"].filter(Boolean).join(" ");
      return `<li><a class="pt ${cl}" style="left:${z.x}%;top:${z.y}%" ${ref("zona", `${a.numero}-${slug(z.nome)}`)} data-titulo="${esc(z.nome)}" aria-label="${esc(z.nome)}${chefes.has(z.nome) ? ", tem chefe" : ""}"><i></i><span aria-hidden="true">${esc(z.nome)}</span></a></li>`;
    }).join("");
    el.innerHTML = `<div class="mapa__janela" tabindex="-1"><div class="mapa__plano"><img src="${esc(a.mapa)}" alt="Mapa do andar ${a.numero} visto de cima"><ul>${pts}</ul></div></div>
      <div class="mapa__zoom"><button class="btn" type="button" data-z="-1" aria-label="Afastar o mapa" disabled>−</button><button class="btn" type="button" data-z="1" aria-label="Aproximar o mapa">+</button></div>
      <ul class="chaves nota" aria-hidden="true"><li><span class="pt pt--cidade"><i></i></span>Cidade</li><li><span class="pt"><i></i></span>Zona</li><li><span class="pt pt--chefe"><i></i></span>Zona com chefe</li></ul>`;
    const jan = $(".mapa__janela", el), plano = $(".mapa__plano", el), img = $("img", el); let z = 1, base = 0;
    const medir = () => { // o mapa inteiro cabe na janela no zoom 1
      const maxH = Math.min(innerHeight * 0.78, 760); base = Math.min(el.clientWidth, maxH * (img.naturalWidth / img.naturalHeight || 1)); plano.style.width = `${base * z}px`;
    };
    const falhou = () => { plano.innerHTML = `<p class="mapa__falta">O mapa deste andar não carregou. As listas de zonas continuam funcionando.</p>`; $(".mapa__zoom", el).remove(); };
    img.addEventListener("load", medir); img.addEventListener("error", falhou);
    if (img.complete && img.naturalWidth) medir();
    new ResizeObserver(() => img.isConnected && medir()).observe(el);
    $$("[data-z]", el).forEach((b) => b.addEventListener("click", () => {
      const cx = (jan.scrollLeft + jan.clientWidth / 2) / jan.scrollWidth, cy = (jan.scrollTop + jan.clientHeight / 2) / jan.scrollHeight;
      z = Math.max(1, Math.min(3, z + 0.5 * b.dataset.z)); medir(); el.classList.toggle("perto", z > 1.4);
      jan.scrollLeft = cx * jan.scrollWidth - jan.clientWidth / 2; jan.scrollTop = cy * jan.scrollHeight - jan.clientHeight / 2;
      $("[data-z='-1']", el).disabled = z === 1; $("[data-z='1']", el).disabled = z === 3;
    }));
  }

  // ---------- páginas ----------
  async function avisos(el) {
    const { regras, config } = await lerVarios("regras", "config");
    el.innerHTML = regras.regras.map((r) => `<div id="regra-${esc(r.id)}"><div><h3>${esc(r.titulo)}</h3>${selo(config, r.status)}</div><p class="apoio">${esc(r.texto)}</p></div>`).join("");
    return regras;
  }

  async function busca() {
    const inp = $("#busca"), res = $("#busca-res"); let idx = null;
    const montar = async () => {
      const [{ builds, classes, stats, memorias, equipamentos, racas }, ands] = await Promise.all([lerVarios("builds", "classes", "stats", "memorias", "equipamentos", "racas"), lerAndares()]);
      const m = new Map();
      const add = (tipo, id, nome, rot, extra = "") => { const k = `${tipo}:${id}`; if (!m.has(k)) m.set(k, { tipo, id, nome, rot, n: norm(nome), x: norm(`${nome} ${extra}`) }); };
      for (const a of ands) {
        a.chefes.forEach((c) => add("chefe", `${a.numero}-${slug(c.nome)}`, c.nome, `Chefe, andar ${a.numero}`));
        a.monstros.forEach((c) => add("monstro", `${a.numero}-${slug(c.nome)}`, c.nome, `Monstro, andar ${a.numero}`));
        a.zonas.forEach((c) => add("zona", `${a.numero}-${slug(c.nome)}`, c.nome, `Zona, andar ${a.numero}`));
        a.npcs.forEach((c) => add("npc", `${a.numero}-${slug(c.nome)}`, c.nome, `NPC, andar ${a.numero}`, c.funcao));
      }
      builds.forEach((b) => add("build", b.id, b.nome, "Build", [b.classe, ...b.memorias, ...b.raca.map((r) => r.nome)].join(" ")));
      classes.forEach((c) => add("classe", c.id, c.cargo, "Classe", `${c.traco} ${c.habilidade.nome}`));
      stats.forEach((s) => add("stat", s.id, `${s.nome} (${s.original})`, "Stat", s.marcos.map((x) => x.nome).join(" ")));
      equipamentos.forEach((i) => add("item", slug(i.nome), i.nome, `${nomeEspaco(i)}, Nv ${i.nivel}`, `${ESPACO[i.espaco][0]} ${Object.keys(i.bonus || {}).join(" ")}`));
      ands.forEach((a) => [...a.chefes, ...a.monstros].forEach((c) => c.drops.forEach((d) => add("item", slug(d.item), d.item, "Item"))));
      memorias.lista.filter((x) => x.categoria !== "Skill").forEach((x) => add("memoria", slug(x.nome), x.nome, "Memória", x.efeito));
      ands.forEach((a) => [...a.memorias.map((x) => x.nome), ...a.memoriasQualquerMonstro].forEach((n) => add("memoria", slug(n), n, "Memória")));
      racas.forEach((r) => add("raca", slug(r.nome), r.nome, "Raça", r.bonus));
      return [...m.values()];
    };
    const buscar = async () => {
      const q = norm(inp.value).trim(); if (!q) { res.hidden = true; return; }
      res.hidden = false;
      if (!idx) { res.innerHTML = `<div style="padding:0 12px">${esqLinhas(4, false)}</div>`; try { idx = await montar(); } catch { res.innerHTML = `<div style="padding:12px">${falha("A busca não carregou.")}</div>`; $("[data-tentar]", res).onclick = buscar; return; } if (norm(inp.value).trim() !== q) return; }
      const t = q.split(/\s+/); const nota = (i) => (i.n === q ? 0 : i.n.startsWith(q) ? 1 : t.every((w) => i.n.includes(w)) ? 2 : 3);
      const r = idx.filter((i) => t.every((w) => i.x.includes(w))).sort((a, b) => nota(a) - nota(b)).slice(0, 10);
      res.innerHTML = r.length ? linhas(r.map((i) => linha(i.tipo, i.id, i.nome, esc(i.rot)))) : `<p>Nada encontrado para "${esc(inp.value)}". Tente o nome em inglês, como aparece no jogo.</p>`;
    };
    inp.addEventListener("input", buscar); inp.addEventListener("focus", () => inp.value && buscar());
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") $("a", res)?.click(); if (e.key === "Escape") res.hidden = true; if (e.key === "ArrowDown") { e.preventDefault(); $("a", res)?.focus(); } });
    res.addEventListener("keydown", (e) => {
      const l = $$("a", res), i = l.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); l[Math.min(i + 1, l.length - 1)].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); (i ? l[i - 1] : inp).focus(); }
      if (e.key === "Escape") { res.hidden = true; inp.focus(); }
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".busca, dialog")) res.hidden = true; });
  }

  const PAGINA = {
    async inicio() {
      busca();
      $("#mapa").innerHTML = '<span class="esq esq--mapa"></span>'; $("#lista-andares").innerHTML = esqLinhas(4, false); $("#builds-arq").innerHTML = esqLinhas(3) + esqLinhas(3) + esqLinhas(3);
      const [ind, a1, { config, builds, classes }] = await Promise.all([ler("andares/indice"), ler("andares/andar-1"), lerVarios("config", "builds", "classes")]);
      desenharMapa($("#mapa"), a1);
      $("#lista-andares").innerHTML = ind.map((a) => `<li><a class="li li--andar" href="andares.html?andar=${a.numero}"><img class="disco" src="img/mapas/mini/floor-${a.numero}.webp" alt="" loading="lazy" width="60" height="60"><span><span class="t">Andar ${a.numero}${a.especial ? ", especial" : ""}</span><br>${esc(a.cidade)}<br><span class="apoio">${esc(a.chefe)}, Nv ${a.chefeNivel}</span></span></a></li>`).join("");
      $("#builds-arq").innerHTML = config.arquetipos.map((q) => `<div><h3>${esc(q.nome)}</h3><p class="apoio" style="margin-bottom:12px">${esc(q.descricao)}</p>${linhas(builds.filter((b) => b.arquetipos[0] === q.id).map((b) => linha("build", b.id, b.nome, b.tipo === "alternativa" ? "Pontos divididos" : "")))}</div>`).join("");
      await avisos($("#avisos"));
    },

    async andares() {
      const ind = await ler("andares/indice"); let mostrado = null;
      const ir = async () => {
        const n = +new URLSearchParams(location.search).get("andar") || +(lerHash()?.[1].match(/^\d+(?=-)/)?.[0] || 1);
        const i = ind.find((x) => x.numero === n) || ind[0]; if (mostrado === i.numero) return; mostrado = i.numero;
        $("#seletor").innerHTML = ind.map((x) => `<a href="?andar=${x.numero}" ${x === i ? "aria-current=page" : ""} aria-label="Andar ${x.numero}">${x.numero}</a>`).join("");
        $("#andar-titulo").textContent = `Andar ${i.numero}: ${i.cidade}`; document.title = `Andar ${i.numero} · AEON Wiki`;
        $("#andar-resumo").textContent = `Monstros do nível ${i.nivelMonstros}. ${plural(i.chefes, "chefe", "chefes")}, ${plural(i.monstros, "monstro", "monstros")} e ${plural(i.npcs, "NPC", "NPCs")}.${i.especial ? " Andar especial, com tema de Natal." : ""}`;
        const el = $("#andar-corpo");
        el.innerHTML = `<div class="andar"><span class="esq esq--mapa"></span><div>${esqLinhas(3)}<div class="grupo">${esqLinhas(8)}</div></div></div>`;
        let a; try { a = await ler(`andares/andar-${i.numero}`); } catch { el.innerHTML = falha(); mostrado = null; $("[data-tentar]", el).onclick = ir; return; }
        if (mostrado !== i.numero) return;
        const zonasDe = (m) => a.zonas.filter((z) => z.monstros.includes(m)).map((z) => esc(z.nome)).join(", ") || "Não informado";
        const semLugar = a.npcs.filter((p) => !a.zonas.some((z) => z.npcs.includes(p.nome)));
        const npcs = (l) => linhas(l.map((p) => linha("npc", `${a.numero}-${slug(p.nome)}`, p.nome, esc(p.funcao))));
        el.innerHTML = `<div class="andar"><div class="mapa"></div><div>
            <h2>Chefes</h2><div class="bl" style="margin-top:12px">${linhas(a.chefes.map((c) => linha("chefe", `${a.numero}-${slug(c.nome)}`, c.nome, `Nv ${esc(c.nivel)}`, `<span class="chefe">${TIPO_CHEFE[c.tipo]}</span>, ${esc(c.zona)}`)))}</div>
            <div class="grupo"><h2>Monstros</h2><table class="clic"><thead><tr><th scope="col">Nome</th><th scope="col">Nível</th><th scope="col">Onde</th></tr></thead><tbody>${a.monstros.map((m) => `<tr><th scope="row"><a ${ref("monstro", `${a.numero}-${slug(m.nome)}`)}>${esc(m.nome)}</a></th><td class="n">${esc(m.nivel)}</td><td class="apoio">${zonasDe(m.nome)}</td></tr>`).join("")}</tbody></table></div>
          </div></div>
          <div class="grupo"><h2>Zonas</h2><ul class="linhas cols-l">${a.zonas.map((z) => linha("zona", `${a.numero}-${slug(z.nome)}`, z.nome, [a.chefes.some((c) => c.zona === z.nome) && `<span class="chefe">${plural(a.chefes.filter((c) => c.zona === z.nome).length, "chefe", "chefes")}</span>`, z.monstros.length && plural(z.monstros.length, "monstro", "monstros"), z.npcs.length && plural(z.npcs.length, "NPC", "NPCs")].filter(Boolean).join(", "))).join("")}</ul></div>
          <div class="grupo"><h2>NPCs</h2><div class="npcs">${a.zonas.filter((z) => z.npcs.length).map((z) => `<div><h3>${esc(z.nome)}</h3>${npcs(z.npcs.map((n) => a.npcs.find((p) => p.nome === n)))}</div>`).join("")}${semLugar.length ? `<div><h3>Lugar não informado</h3>${npcs(semLugar)}</div>` : ""}</div></div>
          <div class="grupo"><h2>Missões principais</h2><ol class="linhas cols-l">${a.missoesPrincipais.map((q) => `<li><div class="li"><b>${esc(q.nome)}</b><span class="d">Nv ${q.nivel}</span></div></li>`).join("")}</ol><p class="nota bl">O andar tem ${plural(a.missoesTotal, "missão", "missões")} no total. <a href="${esc(a.fonte)}" target="_blank" rel="noopener">Ver todas no link-start.co</a></p></div>
          <div class="grupo"><h2>Memórias de qualquer monstro</h2><ul class="linhas cols-l">${a.memoriasQualquerMonstro.map((n) => linha("memoria", slug(n), n)).join("")}</ul></div>`;
        desenharMapa($(".mapa", el), a);
      };
      $("#seletor").addEventListener("click", (e) => { const l = e.target.closest("a"); if (!l || e.ctrlKey || e.metaKey) return; e.preventDefault(); history.pushState(null, "", l.getAttribute("href")); ir(); $("#seletor [aria-current]").focus(); });
      addEventListener("popstate", ir);
      await ir();
    },

    async classes() {
      const { classes, stats } = await lerVarios("classes", "stats");
      $("#lista").innerHTML = classes.map((c) => { const s = stats.find((x) => x.id === c.stat);
        return `<li><a class="li li--ic" ${ref("classe", c.id)} data-titulo="${esc(c.cargo)}" style="padding-block:16px">${simbolo(c.id)}<h2>${esc(c.cargo)}</h2><span class="d">${s ? statRot(s) : "Todos até 75"}</span><span class="s">${esc(c.resumo)}</span></a></li>`; }).join("");
    },

    async builds() {
      const { builds, classes, config } = await lerVarios("builds", "classes", "config"); const p = new URLSearchParams(location.search);
      const f = { arquetipo: $("#f-arquetipo"), classe: $("#f-classe"), tipo: $("#f-tipo") };
      f.arquetipo.insertAdjacentHTML("beforeend", config.arquetipos.map((a) => `<option value="${a.id}">${esc(a.nome)}</option>`).join(""));
      f.classe.insertAdjacentHTML("beforeend", classes.map((c) => `<option value="${c.id}">${esc(c.cargo)}</option>`).join(""));
      Object.entries(f).forEach(([k, e]) => { e.value = p.get(k) || ""; if (e.selectedIndex < 0) e.value = ""; e.addEventListener("change", () => ver(true)); });
      const ver = (url) => {
        const v = Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e.value]));
        const l = builds.filter((b) => (!v.arquetipo || b.arquetipos.includes(v.arquetipo)) && (!v.classe || b.classe === v.classe) && (!v.tipo || b.tipo === v.tipo));
        $("#tabela tbody").innerHTML = l.map((b) => `<tr><th scope="row"><a ${ref("build", b.id)}>${esc(b.nome)}</a></th><td class="larga">${esc(classes.find((c) => c.id === b.classe).cargo)}</td><td>${Object.entries(b.pontos.distribuicao).map(([s, n]) => `<span class="n">${esc(s)} ${n}</span>`).join(", ")}</td><td class="larga apoio">${b.arquetipos.map((a) => esc(arqNome(config, a))).join(", ")}</td></tr>`).join("");
        $("#tabela").hidden = !l.length; $("#vazio").hidden = !!l.length; $("#conta").textContent = plural(l.length, "build", "builds");
        if (url) { const q = new URLSearchParams(Object.entries(v).filter(([, x]) => x)); history.replaceState(null, "", location.pathname + (q.size ? `?${q}` : "")); }
      };
      $("#limpar").addEventListener("click", () => { Object.values(f).forEach((e) => (e.value = "")); ver(true); f.arquetipo.focus(); });
      $("#legenda").innerHTML = "Selos usados nos detalhes: " + Object.keys(config.status).map((s) => selo(config, s)).join("");
      ver();
    },

    async calculadora() {
      const { classes, stats, config } = await lerVarios("classes", "stats", "config"); const p = new URLSearchParams(location.search);
      const cl = $("#c-classe"), nv = $("#c-nivel"), pts = Object.fromEntries(stats.map((s) => [s.id, 0])); let nivel = config.nivelMaximo;
      cl.innerHTML = classes.map((c) => `<option value="${c.id}">${esc(c.cargo)}</option>`).join(""); nv.max = nivel; nv.value = nivel;
      if (classes.some((c) => c.id === p.get("classe"))) cl.value = p.get("classe");
      const classe = () => classes.find((c) => c.id === cl.value);
      const total = () => nivel * config.pontosPorNivel + (classe().stat ? 0 : Math.floor(nivel / config.jackBonus.aCadaNiveis) * config.jackBonus.pontos);
      const cap = (id) => (classe().stat === id ? config.capTraco : config.capPadrao);
      const soma = () => Object.values(pts).reduce((a, b) => a + b, 0);
      $("#c-stats").innerHTML = stats.map((s) => `<div class="st" data-s="${s.id}"><label for="r-${s.id}"><b>${esc(s.nome)}</b> <small></small></label><output for="r-${s.id}">0</output>
        <div class="st__c"><button class="btn" type="button" data-d="-5" aria-label="Tirar 5 de ${esc(s.nome)}">−</button><input type="range" id="r-${s.id}" min="0" value="0"><button class="btn" type="button" data-d="5" aria-label="Pôr 5 em ${esc(s.nome)}">+</button></div></div>`).join("");
      const ver = () => { // atualiza no lugar, para não interromper quem está arrastando
        const t = total(), u = soma();
        $("#c-total").innerHTML = [["Livres", t - u], ["Usados", u], ["Total", t]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
        stats.forEach((s) => { const e = $(`[data-s="${s.id}"]`), r = $("input", e), v = pts[s.id], tr = classe().stat === s.id; r.max = cap(s.id); r.value = v; $("output", e).textContent = v;
          $("small", e).textContent = `${s.original}, até ${cap(s.id)}${tr ? ", stat da profissão" : ""}`; e.classList.toggle("st--t", tr); $("[data-d='-5']", e).disabled = v === 0; $("[data-d='5']", e).disabled = v >= cap(s.id) || t - u <= 0; });
        const h = stats.flatMap((s) => s.marcos.filter((m) => m.pontos <= pts[s.id]).map((m) => [`${esc(s.original)} ${m.pontos}`, `<b>${esc(m.nome)}</b>${esc(m.efeito)}`]));
        const inatas = stats.reduce((a, s) => a + s.desbloqueios.filter(([x]) => x <= pts[s.id]).length, 0);
        $("#c-hab").innerHTML = (h.length ? dl(h) : `<p class="apoio">Chegue a 25 pontos em um stat para liberar a primeira habilidade.</p>`) + (inatas ? `<p class="nota bl">Também libera ${plural(inatas, "memória inata", "memórias inatas")}, que ocupam capacidade.</p>` : "");
      };
      const por = (id, v) => { const livre = total() - soma() + pts[id]; pts[id] = Math.max(0, Math.min(v || 0, cap(id), livre)); };
      const ajustar = () => { stats.forEach((s) => (pts[s.id] = Math.min(pts[s.id], cap(s.id)))); let ex = soma() - total(); for (const s of [...stats].reverse()) { if (ex <= 0) break; const x = Math.min(pts[s.id], ex); pts[s.id] -= x; ex -= x; } };
      const zerar = () => stats.forEach((s) => (pts[s.id] = 0));
      const foco = () => { const s = classe().stat; if (!s) { toast("Mestre dos truques não tem stat de profissão"); return; } zerar(); por(s, config.capTraco); ver(); };
      $("#c-stats").addEventListener("input", (e) => { const id = e.target.closest(".st").dataset.s; por(id, +e.target.value); ver(); });
      $("#c-stats").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (!b) return; const id = b.closest(".st").dataset.s; por(id, pts[id] + +b.dataset.d); ver(); });
      const ordenar = () => [...stats].sort((x, y) => (y.id === classe().stat) - (x.id === classe().stat)).forEach((s) => $("#c-stats").append($(`[data-s="${s.id}"]`)));
      cl.addEventListener("change", () => { ajustar(); ordenar(); ver(); });
      nv.addEventListener("input", () => { nivel = Math.max(1, Math.min(config.nivelMaximo, parseInt(nv.value, 10) || 1)); ajustar(); ver(); });
      nv.addEventListener("blur", () => (nv.value = nivel));
      $("#c-foco").addEventListener("click", foco); $("#c-zerar").addEventListener("click", () => { zerar(); ver(); });
      $("#c-copiar").addEventListener("click", () => { const c = classe(), d = stats.filter((s) => pts[s.id]).map((s) => `${s.original} ${pts[s.id]}`), h = stats.flatMap((s) => s.marcos.filter((m) => m.pontos <= pts[s.id]).map((m) => m.nome));
        const q = Object.fromEntries(stats.filter((s) => pts[s.id]).map((s) => [s.original, pts[s.id]]));
        copiar([`**${c.cargo} (${c.traco}), nível ${nivel}**`, `Stats: ${d.join(" / ") || "nenhum ponto"} (${soma()} de ${total()})`, h.length && `Habilidades: ${h.join(", ")}`, new URL(linkCalc(c.id, q), location.href).href].filter(Boolean).join("\n")); });
      ordenar();
      if (p.get("d")) p.get("d").split(",").forEach((x) => { const [k, v] = x.split(":"); const s = stats.find((y) => y.original === k); if (s) por(s.id, parseInt(v, 10)); });
      else if (p.get("classe") && classe().stat) por(classe().stat, config.capTraco);
      ver();
    },

    async mecanicas() {
      const { stats, memorias: m, armas: a, racas, config, equipamentos } = await lerVarios("stats", "memorias", "armas", "racas", "config", "equipamentos");
      $("#p-stats").innerHTML = `<ul class="linhas">${stats.map((s) => linha("stat", s.id, s.nome, esc(s.original), `A cada 10 pontos: ${esc(s.por10)}`)).join("")}</ul><p class="nota bl">${esc(config.nivelMaximoNota)}</p>`;
      $("#p-memorias").innerHTML = `<h2>Como funciona</h2><ul class="linhas bl">${m.regras.map((r) => `<li><p class="apoio" style="padding:12px 0">${esc(r)}</p></li>`).join("")}</ul>
        <div class="grupo"><h2>Memórias de destaque</h2>${linhas(m.lista.map((x) => (x.categoria === "Skill" ? `<li><div class="li"><b>${esc(x.nome)}</b><span class="d">Tier ${esc(x.tier)}</span><span class="s">${esc(x.efeito)}</span></div></li>` : linha("memoria", slug(x.nome), x.nome, `Tier ${esc(x.tier)}`, esc(x.efeito)))))}</div>
        <div class="grupo"><h2>Conjuntos</h2>${dl(m.sets.map((s) => [esc(s.nome), `<b>${esc(s.chefe)}</b>${s.pecas.length ? s.pecas.map((x) => `<a ${ref("memoria", slug(x.replace(/ \([A-Z]\)$/, "")))}>${esc(x)}</a>`).join(", ") : "Peças não listadas na fonte."}`]))}<p class="nota bl">${PENDENTE} ${esc(m.obsSets.replace(/ ?Pendente de validação\.?/i, ""))}</p></div>`;
      $("#p-armas").innerHTML = `<h2>Tipos de arma</h2><div class="rolar" tabindex="0" role="region" aria-label="Tabela de tipos de arma"><table><thead><tr>${["Tipo", "Golpes", "Dano por golpe", "Golpe final", "Sequência", "Alcance", "Tempo (s)", "Movimento"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${a.tipos.map((t) => `<tr><th scope="row" class="n">${esc(t.nome)}</th>${[t.hits, t.porHit, t.finisher, t.total, t.alcance, t.swing].map((n) => `<td class="n">${String(n).replace(".", ",")}</td>`).join("")}<td class="n">${esc(t.mov.replace("finisher", "golpe final"))}</td></tr>`).join("")}</tbody></table></div><p class="nota bl">${esc(a.obsTipos)}</p>
        <div class="grupo"><h2>Tiers e rolls</h2><p class="apoio">${esc(a.tiers)}</p><table class="bl"><thead><tr><th scope="col">Roll</th><th scope="col">Faixa</th><th scope="col">Função sugerida</th></tr></thead><tbody>${a.rolls.map((r) => `<tr><th scope="row">${esc(r.nome)}</th><td class="n">${esc(r.faixa)}</td><td class="apoio">${r.tags.map((t) => esc(arqNome(config, t))).join(", ")}</td></tr>`).join("")}</tbody></table><p class="nota bl">${PENDENTE} ${esc(a.obsRolls.replace(/ ?Pendente de validação\.?/i, ""))}</p></div>
        <div class="grupo"><h2>Tier list de armas</h2>${["Z", "S", "A", "B"].map((t) => `<h3 class="bl">Tier ${t}</h3><ul class="linhas cols-l">${equipamentos.filter((i) => i.tier === t).sort((x, y) => x.nome.localeCompare(y.nome)).map((i) => linha("item", slug(i.nome), i.nome, esc(i.tipo))).join("")}</ul>`).join("")}<p class="nota bl">${esc(a.obsTierList)}</p></div>`;
      $("#p-racas").innerHTML = linhas(racas.map((r) => linha("raca", slug(r.nome), r.nome, esc(r.chance), esc(r.bonus))));
      const ver = iniciarAbas((t, clicou) => clicou && history.replaceState(null, "", `#${t}`));
      ver({ memoria: "memorias", raca: "racas", stat: "stats", item: "armas" }[lerHash()?.[0]] || location.hash.slice(1));
    },

    async equipamentos() {
      const p = new URLSearchParams(location.search), POR_VEZ = 48;
      $("#grade").innerHTML = Array.from({ length: 12 }, () => `<li><span class="esq placa"></span><span class="esq" style="width:70%;margin-top:10px"></span><span class="esq" style="width:45%;margin-top:8px"></span></li>`).join("");
      $("#conjunto").innerHTML = `<div class="conj"><div>${esqLinhas(8)}</div><div>${esqLinhas(4)}</div></div>`;
      const { equipamentos, conjuntos, builds, classes, config } = await lerVarios("equipamentos", "conjuntos", "builds", "classes", "config");
      const por = new Map(equipamentos.map((i) => [i.nome, i]));
      const url = (o) => { const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v)); history.replaceState(history.state, "", location.pathname + (q.size ? `?${q}` : "") + location.hash); };

      // Catálogo
      const f = { q: $("#f-q"), tipo: $("#f-tipo"), tier: $("#f-tier"), andar: $("#f-andar"), ordem: $("#f-ordem") }; let mostrando = POR_VEZ;
      const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
      f.tipo.insertAdjacentHTML("beforeend", `<optgroup label="Armas">${opt("arma", "Todas as armas")}${TIPOS_ARMA.map((t) => opt(t, t)).join("")}</optgroup><optgroup label="Armadura e acessórios">${Object.entries(ESPACO).filter(([k]) => k !== "arma").map(([k, v]) => opt(k, v[1])).join("")}</optgroup>`);
      f.andar.insertAdjacentHTML("beforeend", [...new Set(equipamentos.map((i) => i.andar).filter(Boolean))].sort((a, b) => a - b).map((a) => opt(a, `Andar ${a}${a === 35 ? " (Natal)" : ""}`)).join(""));
      const texto = new Map(equipamentos.map((i) => [i, norm([i.nome, i.tipo, ESPACO[i.espaco][0], ...Object.keys(i.bonus || {}), ...(i.origens || []).map((o) => o.de || o.npc || o.nome), ...(i.receitas || []).flatMap((r) => [r.pericia, ...r.materiais.map((m) => m[0])])].join(" "))]));
      const rank = (i) => (i.tier ? TIERS.indexOf(i.tier) : 9);
      const nome = (a, b) => a.nome.localeCompare(b.nome);
      const ORDEM = { "": (a, b) => rank(a) - rank(b) || b.nivel - a.nivel || nome(a, b), nivel: (a, b) => a.nivel - b.nivel || nome(a, b), "nivel-desc": (a, b) => b.nivel - a.nivel || rank(a) - rank(b) || nome(a, b), ataque: (a, b) => (b.ataque || 0) - (a.ataque || 0) || nome(a, b), nome };
      const cartao = (i) => `<li><a class="peca" ${ref("item", slug(i.nome))}>${placa(i)}<b>${esc(i.nome)}</b><span class="k">${esc(nomeEspaco(i))}, Nv ${i.nivel}${i.andar ? `, andar ${i.andar}` : ""}</span><span class="v">${i.espaco === "arma" ? numerosArma(i) : bonusTxt(i, 3) || "Sem bônus"}</span></a></li>`;
      const ver = (mudou) => {
        const v = Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e.value.trim()])), t = norm(v.q).split(/\s+/).filter(Boolean);
        if (mudou) { mostrando = POR_VEZ; url(v); }
        const l = equipamentos.filter((i) => (!v.tipo || i.espaco === v.tipo || i.tipo === v.tipo) && (!v.tier || (v.tier === "sem" ? !i.tier : i.tier === v.tier)) && (!v.andar || i.andar === +v.andar) && t.every((w) => texto.get(i).includes(w))).sort(ORDEM[v.ordem] || ORDEM[""]);
        $("#grade").innerHTML = l.slice(0, mostrando).map(cartao).join("");
        $("#conta").textContent = l.length > mostrando ? `${l.length} peças, mostrando ${mostrando}` : plural(l.length, "peça", "peças");
        $("#vazio").hidden = !!l.length; $("#mais").hidden = l.length <= mostrando;
      };
      Object.entries(f).forEach(([k, e]) => { e.value = p.get(k) || ""; if (e.selectedIndex < 0) e.value = ""; e.addEventListener(k === "q" ? "input" : "change", () => ver(true)); });
      $("#limpar").addEventListener("click", () => { Object.values(f).forEach((e) => (e.value = "")); ver(true); f.q.focus(); });
      $("#mais").addEventListener("click", () => { const n = mostrando; mostrando += POR_VEZ; ver(); $$("#grade a")[n]?.focus({ preventScroll: true }); });

      // Por build
      const sb = $("#c-build"), sn = $("#c-nivel-abas"), NIVEIS = ["10", "20", "30", "40"]; let nivel = NIVEIS.includes(p.get("nivel")) ? p.get("nivel") : "40";
      sb.innerHTML = classes.map((c) => `<optgroup label="${esc(c.cargo)}">${builds.filter((b) => b.classe === c.id && conjuntos.builds[b.id]).map((b) => opt(b.id, b.nome)).join("")}</optgroup>`).join("");
      if (conjuntos.builds[p.get("build")]) sb.value = p.get("build");
      sn.innerHTML = NIVEIS.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("");
      const linhaPeca = (i, rot, pri, motivo = "", reserva = null, obs = "") => `<li><a class="li li--peca" ${ref("item", slug(i.nome))} data-titulo="${esc(i.nome)}">${placa(i)}<span><span class="k">${esc(rot)}, Nv ${i.nivel}</span><b>${esc(i.nome)}</b><span class="v">${i.espaco === "arma" ? `${numerosArma(i)}${i.bonus ? `. ${bonusTxt(i, 99, pri)}` : ""}` : bonusTxt(i, 99, pri)}</span>${motivo ? `<span class="v">${motivo}</span>` : ""}<span class="k">${ondeCurto(i)}</span></span></a>${obs ? `<p class="k sob">${obs}</p>` : ""}${reserva ? `<p class="k sob">Enquanto não cai: <a ${ref("item", slug(reserva.nome))}>${esc(reserva.nome)}</a>, ${bonusTxt(reserva, 3, pri)}</p>` : ""}</li>`;
      const verConj = (mudou) => {
        const b = builds.find((x) => x.id === sb.value), c = conjuntos.builds[b.id], n = c.niveis[nivel], pri = c.prioridade;
        $$("button", sn).forEach((x) => x.setAttribute("aria-pressed", x.dataset.n === nivel));
        if (mudou) url({ aba: "builds", build: b.id, nivel });
        // Por que esta arma: maior ataque do tipo ou troca de ataque por stats extras.
        const porqueArma = (i) => { const m = equipamentos.filter((x) => x.tipo === i.tipo && x.nivel <= +nivel && !x.evento && x.ataque).sort((x, y) => y.ataque - x.ataque)[0];
          return i.ataque >= m.ataque ? "Maior ataque do tipo neste nível." : `Tem ${m.ataque - i.ataque} de ataque a menos que ${esc(m.nome)}, mas compensa com ${ROLLS[i.tier] ? `${plural(ROLLS[i.tier], "stat extra", "stats extras")} do tier ${i.tier}` : "os bônus"}.`; };
        const semTipo = c.tiposArma.filter((t) => !n.arma.some((x) => por.get(x).tipo === t));
        const motivo = (i) => (Object.keys(i.bonus || {}).some((k) => pri.includes(k)) ? "" : "Sem um bônus forte da build neste espaço, vale a peça mais resistente.");
        const comEscudo = aceitaEscudo(conjuntos, c.tiposArma);
        const soma = {}; pecasFixas(n).forEach(([, x]) => Object.entries(por.get(x).bonus || {}).forEach(([k, v]) => (soma[k] = (soma[k] || 0) + v)));
        const totais = Object.entries(soma).sort(([x], [y]) => (pri.includes(x) ? pri.indexOf(x) : 9) - (pri.includes(y) ? pri.indexOf(y) : 9));
        const arma = `<h2>${n.arma.length > 1 ? "Melhor arma de cada tipo" : "Arma"}</h2>${c.obsArma ? `<p class="apoio">${esc(c.obsArma)}</p>` : c.tiposArma.length === TIPOS_ARMA.length ? `<p class="apoio">O tipo ideal ainda não foi validado. Escolha o que você prefere jogar.</p>` : ""}<div class="bl">${linhas(n.arma.map((x) => linhaPeca(por.get(x), por.get(x).tipo, pri, porqueArma(por.get(x)))))}</div>${semTipo.length ? `<p class="nota bl">Ainda não existe ${semTipo.join(" nem ")} até o nível ${nivel}.</p>` : ""}`;
        const armadura = `<h2>Armadura e acessórios</h2><div class="bl">${linhas([...pecasFixas(n), ...(n.escudo ? [["escudo", n.escudo]] : [])].map(([e, x]) => linhaPeca(por.get(x), ESPACO[e][0], pri, motivo(por.get(x)), n.reserva && n.reserva[e] ? por.get(n.reserva[e]) : null, e === "escudo" && comEscudo.length < c.tiposArma.length ? `Só com ${conjuntos.escudoCom.slice(0, -1).join(", ")} ou ${conjuntos.escudoCom.slice(-1)}.` : "")))}</div>`;
        $("#conjunto").innerHTML = `<div class="conj"><div>${c.tiposArma.length <= 2 ? `${arma}<div class="grupo">${armadura}</div>` : `${armadura}<div class="grupo">${arma}</div>`}</div>
          <aside><h2>${esc(b.nome)}</h2><p class="bl">${selo(config, c.status)}</p><p class="apoio" style="margin-top:12px">${esc(conjuntos.criterio)}</p>
            <h3 class="bl">Prioridade da build</h3><ol class="ordem">${pri.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
            <h3 class="bl">Soma dos bônus</h3><p class="nota">Sem contar arma e escudo.</p><div style="margin-top:8px">${dl(totais.map(([k, v]) => [esc(k), pri.includes(k) ? `<strong>${valor(k, +v.toFixed(2))}</strong>` : valor(k, +v.toFixed(2))]))}</div>
            <div class="calc__bt bl"><button class="btn btn--1" type="button" id="c-copiar-conj">Copiar conjunto</button><a class="btn" ${ref("build", b.id)} data-titulo="${esc(b.nome)}">Ver a build</a></div>
          </aside></div>
          <div class="grupo"><h2>Opção do evento de Natal</h2>${n.evento ? `<p class="apoio">Peças do andar 35, que dependem do evento. Podem substituir as de cima.${nivel === "40" ? " As de nível 30 também têm versão de nível 40, mas a fonte só publica os números da versão 30." : ""}</p><div class="bl">${`<ul class="linhas duas">${n.evento.map((x) => linhaPeca(por.get(x), nomeEspaco(por.get(x)), pri)).join("")}</ul>`}</div>` : `<p class="apoio">Existem versões de nível 10 e 20 dessas peças, mas a fonte só publica os números das versões de nível 30 e 40. ${PENDENTE}</p>`}</div>`;
        $("#c-copiar-conj").addEventListener("click", () => copiar([`**${b.nome}, equipamento no nível ${nivel}** (sugestão pelos bônus)`, `Prioridade: ${pri.join(", ")}`, textoConjunto(b, conjuntos, nivel), new URL(linkConjunto(b.id, nivel), location.href).href].join("\n")));
      };
      sb.addEventListener("change", () => verConj(true));
      sn.addEventListener("click", (e) => { const x = e.target.closest("button"); if (x) { nivel = x.dataset.n; verConj(true); } });

      ver(); verConj();
      iniciarAbas((t, clicou) => { if (clicou) t === "builds" ? verConj(true) : ver(true); })(p.get("aba") || "catalogo");
    },

    async regras() {
      const r = await avisos($("#avisos"));
      $("#guilda").innerHTML = r.guilda.map((g) => `<li id="regra-guilda-${esc(g.numero)}"><span>${esc(g.numero)}</span><p>${esc(g.texto)}</p></li>`).join("");
      $("#div-bloco").hidden = !r.divergencias.length;
      $("#divergencias").innerHTML = r.divergencias.map((d) => `<div><h3>${esc(d.titulo)}</h3>${dl([["Servidor", esc(d.servidor)], ["Wiki", esc(d.wiki)], ["Decisão", esc(d.decisao)]])}</div>`).join("");
      if (/^#regra-/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  };

  // ---------- início ----------
  const btn = $(".menu"), nav = $("#nav");
  btn.addEventListener("click", () => btn.setAttribute("aria-expanded", nav.classList.toggle("aberto")));
  nav.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("aberto")) { btn.click(); btn.focus(); } });

  iniciarModal();
  addEventListener("popstate", () => { M.pilha = []; rota(); });
  ler("config").then((c) => {
    $$("[data-href]").forEach((e) => (e.href = c[e.dataset.href]));
    const d = new Date(`${c.atualizadoEm}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
    $$("[data-txt]").forEach((e) => (e.textContent = e.dataset.txt === "data" ? d : c[e.dataset.txt]));
  }).catch(() => {});
  PAGINA[document.body.dataset.pagina]().catch((e) => {
    console.error(e);
    $("#conteudo").insertAdjacentHTML("beforeend", `<div class="larg" style="padding-block:32px">${falha("Parte desta página não carregou.")}</div>`);
    $("#conteudo > :last-child [data-tentar]").onclick = () => location.reload();
  });
  rota();
})();
