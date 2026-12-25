// Busca em toda a wiki. A resposta já traz o principal: onde cai, o que faz.
import { $, $$, esc, norm, slug, faixa, lerVarios, lerAndares, ler } from "./nucleo.js";
import { ref, tier, simbolo, falha, esqLinhas } from "./interface.js";
import { figura, nomeEspaco, ondeCurto, ESPACO, linkBuild } from "./pecas.js";

let indice = null;
async function montar() {
  const { equipamentos, memorias, builds, classes, racas, stats } = await lerVarios("equipamentos", "memorias", "builds", "classes", "racas", "stats");
  const ands = await lerAndares(), fun = await ler("funcoes"), m = new Map();
  const add = (tipo, id, nome, rot, img = "", extra = "", href = "") => { const k = `${tipo}:${id}`; if (!m.has(k)) m.set(k, { nome, rot, img, attr: href ? `href="${href}"` : ref(tipo, id), n: norm(nome), x: norm(`${nome} ${rot} ${extra}`) }); };
  equipamentos.forEach((i) => add("item", slug(i.nome), i.nome, `${esc(nomeEspaco(i))}, nv ${i.nivel}. ${ondeCurto(i, true)}`, figura(i), `${ESPACO[i.espaco][0]} ${Object.keys(i.bonus || {}).join(" ")}`));
  memorias.lista.filter((x) => x.categoria !== "Skill").forEach((x) => add("memoria", slug(x.nome), x.nome, `Memória. ${esc(x.efeito)}`, tier(x.tier)));
  ands.forEach((a) => {
    a.chefes.forEach((c) => add("chefe", `${a.numero}-${slug(c.nome)}`, c.nome, `Chefe, nv ${esc(c.nivel)}, andar ${a.numero}, em ${esc(c.zona)}`, "", "boss"));
    a.monstros.forEach((c) => add("monstro", `${a.numero}-${slug(c.nome)}`, c.nome, `Monstro, nv ${esc(faixa(c.nivel))}, andar ${a.numero}`));
    a.zonas.forEach((z) => add("zona", `${a.numero}-${slug(z.nome)}`, z.nome, `${z.tipo === "cidade" ? "Cidade" : "Zona"}, andar ${a.numero}`));
    a.npcs.forEach((p) => add("npc", `${a.numero}-${slug(p.nome)}`, p.nome, `NPC, ${esc(fun[p.funcao] || p.funcao)}, andar ${a.numero}`, "", p.funcao));
    [...a.chefes, ...a.monstros].forEach((c) => c.drops.forEach((d) => add("item", slug(d.item), d.item, `Item. ${esc(c.nome)}, andar ${a.numero}`)));
  });
  builds.forEach((b) => { const c = classes.find((x) => x.id === b.classe); add("build", b.id, b.nome, `Build de ${esc(c.cargo)}`, simbolo(b.classe), c.traco, linkBuild(b.id)); });
  classes.forEach((c) => add("classe", c.id, c.cargo, `Classe, ${esc(c.traco)}`, simbolo(c.id)));
  stats.forEach((s) => add("stat", s.id, s.nome, `Stat, ${esc(s.original)}`));
  racas.forEach((r) => add("raca", slug(r.nome), r.nome, `Raça. ${esc(r.bonus)}`));
  ands.forEach((a) => [...a.memorias.map((x) => [x.nome, x.de[0]]), ...a.memoriasQualquerMonstro.map((x) => [x, "qualquer monstro"])].forEach(([n, de]) => add("memoria", slug(n), n, `Memória. Cai de ${esc(de)}, andar ${a.numero}`)));
  return [...m.values()];
}

export function ligarBusca(inp, res) {
  const buscar = async () => {
    const q = norm(inp.value).trim();
    if (!q) { res.hidden = true; res.innerHTML = ""; return; }
    res.hidden = false;
    if (!indice) {
      res.innerHTML = `<div class="res__p">${esqLinhas(4, false)}</div>`;
      try { indice = await montar(); } catch (e) { console.error(e); res.innerHTML = `<div class="res__p">${falha("A busca não carregou.")}</div>`; $("[data-tentar]", res).onclick = buscar; return; }
      if (norm(inp.value).trim() !== q) return;
    }
    const t = q.split(/\s+/), nota = (i) => (i.n === q ? 0 : i.n.startsWith(q) ? 1 : t.every((w) => i.n.includes(w)) ? 2 : 3);
    const r = indice.filter((i) => t.every((w) => i.x.includes(w))).sort((a, b) => nota(a) - nota(b)).slice(0, 12);
    res.innerHTML = r.length ? `<ul>${r.map((i) => `<li><a class="achado" ${i.attr} data-titulo="${esc(i.nome)}"><span class="achado__f">${i.img}</span><span><b>${esc(i.nome)}</b><span>${i.rot}</span></span></a></li>`).join("")}</ul>`
      : `<p class="res__p">Nada encontrado para "${esc(inp.value)}". Tente o nome em inglês, como aparece no jogo.</p>`;
  };
  const links = () => $$("a", res);
  inp.addEventListener("input", buscar);
  inp.addEventListener("focus", () => inp.value && res.hidden && buscar());
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !res.hidden && !inp.closest("dialog")) { e.preventDefault(); res.hidden = true; }
    if (e.key === "ArrowDown") { e.preventDefault(); links()[0]?.focus(); }
  });
  inp.form.addEventListener("submit", async (e) => { e.preventDefault(); await buscar(); const a = links(); if (a.length === 1 || (indice && a.length && norm(inp.value).trim() === norm($("b", a[0]).textContent))) a[0].click(); else (a[0] || inp).focus(); });
  res.addEventListener("keydown", (e) => {
    const l = links(), i = l.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); l[Math.min(i + 1, l.length - 1)].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? l[i - 1] : inp).focus(); }
    if (e.key === "Escape" && !inp.closest("dialog")) { res.hidden = true; inp.focus(); }
  });
}

// Botão de lupa do menu: abre a busca em qualquer página. A tecla "/" também abre.
export function iniciarBuscaGeral() {
  const d = $("#busca-janela"), inp = $("input", d);
  ligarBusca(inp, $(".res", d));
  const abrir = () => { d.showModal(); inp.select(); };
  $$("[data-buscar]").forEach((b) => b.addEventListener("click", abrir));
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-fechar], a:not([data-janela])")) d.close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "/" && !$("dialog[open]") && !e.target.closest("input, select, textarea")) { e.preventDefault(); abrir(); } });
}
