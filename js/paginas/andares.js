import { $, esc, slug, plural, faixa, ler, lerAndar, lerVarios, paisagem, parametros } from "../nucleo.js";
import { ref, linha, linhas, cab, tier, fixa, TIPO_CHEFE, pintar, falha, esqLinhas } from "../interface.js";
import { drops } from "../pecas.js";
import { desenharMapa } from "../mapa.js";
import { andarDoHash } from "../janela.js";

export default async function () {
  const ind = await ler("andares/indice"); let mostrado = null;
  async function ir() {
    const n = +parametros().get("andar") || andarDoHash() || ind[0].numero, i = ind.find((x) => x.numero === n) || ind[0];
    if (mostrado === i.numero) return; mostrado = i.numero;
    document.title = `Andar ${i.numero}, ${i.cidade} · AEON Wiki`;
    $("#heroi").innerHTML = `<img src="${paisagem(i.numero)}" alt="">`;
    $("#placar").innerHTML = `<div class="placar" ${pintar(i.cor)}><strong aria-hidden="true">${i.numero}</strong><div><h1><span class="sr">Andar ${i.numero}: </span>${esc(i.cidade)}</h1><p>${esc(i.tema)}<br>Monstros do nível ${esc(i.nivelMonstros.replace("–", " ao "))}.</p></div></div>
      <nav class="trocar" id="trocar" aria-label="Trocar de andar">${ind.map((x) => `<a href="?andar=${x.numero}" ${x === i ? 'aria-current="page"' : ""} aria-label="Andar ${x.numero}, ${esc(x.cidade)}" ${pintar(x.cor)}><img src="${paisagem(x.numero, true)}" alt=""><b>${x.numero}</b></a>`).join("")}</nav>`;
    const el = $("#andar"); el.innerHTML = `<div class="duas"><span class="esq esq--mapa"></span><div>${esqLinhas(8)}</div></div>`;
    let a, eq, mem, fun;
    try { [a, { equipamentos: eq, memorias: mem, funcoes: fun }] = await Promise.all([lerAndar(i.numero), lerVarios("equipamentos", "memorias", "funcoes")]); } catch (e) { console.error(e); el.innerHTML = falha(); mostrado = null; $("[data-tentar]", el).onclick = ir; return; }
    if (mostrado !== i.numero) return;
    const por = new Map(eq.map((x) => [x.nome, x])), efeito = new Map(mem.lista.map((m) => [m.nome, m]));
    const memLinha = (nome, sub = "") => { const m = efeito.get(nome); return linha("memoria", slug(nome), nome, m ? tier(m.tier) : "", m ? esc(m.efeito) : sub); };
    const ordem = { andar: 0, medio: 1, campo: 2 }, chefes = [...a.chefes].sort((x, y) => ordem[x.tipo] - ordem[y.tipo] || y.nivel - x.nivel);
    const onde = (m) => a.zonas.filter((z) => z.monstros.includes(m)).map((z) => z.nome);
    const npcs = (l) => l.map((p) => `<a ${ref("npc", `${a.numero}-${slug(p.nome)}`)} data-titulo="${esc(p.nome)}">${esc(p.nome.replace(/ \(.*\)$/, ""))}</a> <span class="k">(${esc(fun[p.funcao] || p.funcao)})</span>`).join(", ");
    const semLugar = a.npcs.filter((p) => !a.zonas.some((z) => z.npcs.includes(p.nome)));
    const comNpc = a.zonas.filter((z) => z.npcs.length).sort((x, y) => (y.tipo === "cidade") - (x.tipo === "cidade"));
    el.innerHTML = `<div class="duas" ${pintar(a.cor)}>
        <section class="fica">${cab("Mapa")}<p class="leitura apoio">Toque num ponto para ver quem mora ali e o que cai.</p><div class="mapa"></div></section>
        <section>${cab("Chefes e drops")}<div class="chefes">${chefes.map((c) => { const ms = a.memorias.filter((m) => m.de.includes(c.nome));
          return `<article><h3><a ${ref("chefe", `${a.numero}-${slug(c.nome)}`)}>${esc(c.nome)}</a></h3><b class="chefes__nv">Nv ${esc(c.nivel)}</b><p>${TIPO_CHEFE[c.tipo]}, em ${esc(c.zona)}</p>${drops(c.drops, por) || '<p class="k">A fonte não lista peças para este chefe.</p>'}${ms.length ? `<p class="chefes__mem">Memórias: ${ms.map((m) => `<a ${ref("memoria", slug(m.nome))}>${esc(m.nome)}</a>`).join(", ")}</p>` : ""}</article>`; }).join("")}</div></section>
      </div>
      <section class="sec" id="monstros">${cab("Monstros")}<table class="tabela tabela--clic"><thead><tr><th scope="col">Nome</th><th scope="col">Nível</th><th scope="col">Onde</th><th scope="col">O que cai</th></tr></thead><tbody>${a.monstros.map((m) => { const z = onde(m.nome); return `<tr><th scope="row"><a ${ref("monstro", `${a.numero}-${slug(m.nome)}`)}>${esc(m.nome)}</a></th><td data-r="Nível">${esc(faixa(m.nivel))}</td><td data-r="Onde">${z.length ? esc(z.slice(0, 3).join(", ")) + (z.length > 3 ? ` e mais ${z.length - 3}` : "") : "Não informado"}</td><td data-r="Cai">${m.drops.map((d) => `${esc(d.item)}${d.chance ? ` (${esc(d.chance)})` : ""}`).join(", ") || "Nenhuma peça"}</td></tr>`; }).join("")}</tbody></table></section>
      <section class="sec">${cab("Memórias que caem aqui")}<p class="leitura apoio">Estas caem de qualquer monstro do andar.</p>${linhas(a.memoriasQualquerMonstro.map((x) => memLinha(x)), "linhas--col")}</section>
      <section class="sec">${cab(plural(a.npcs.length, "NPC", "NPCs"))}<dl class="quem">${comNpc.map((z) => `<div><dt><a ${ref("zona", `${a.numero}-${slug(z.nome)}`)}>${esc(z.nome)}</a></dt><dd>${npcs(z.npcs.map((x) => a.npcs.find((p) => p.nome === x)))}</dd></div>`).join("")}${semLugar.length ? `<div><dt>Lugar não informado</dt><dd>${npcs(semLugar)}</dd></div>` : ""}</dl></section>
      <div class="duas sec"><section>${cab("Todas as zonas")}${linhas(a.zonas.map((z) => { const c = a.chefes.filter((x) => x.zona === z.nome).length; return linha("zona", `${a.numero}-${slug(z.nome)}`, z.nome, [c && plural(c, "chefe", "chefes"), z.monstros.length && plural(z.monstros.length, "monstro", "monstros"), z.npcs.length && plural(z.npcs.length, "NPC", "NPCs")].filter(Boolean).join(", ")); }))}</section>
      <section>${cab("Missões principais")}<ol class="linhas">${a.missoesPrincipais.map((q) => fixa(q.nome, `Nv ${q.nivel}`)).join("")}</ol><p class="nota">O andar tem ${plural(a.missoesTotal, "missão", "missões")} no total. <a href="${esc(a.fonte)}" target="_blank" rel="noopener">Ver todas no link-start.co</a></p></section></div>`;
    desenharMapa($(".mapa", el), a);
  }
  $("#placar").addEventListener("click", (e) => { const l = e.target.closest("#trocar a"); if (!l || e.ctrlKey || e.metaKey) return; e.preventDefault(); history.pushState(null, "", l.getAttribute("href")); ir(); $("#trocar [aria-current]").focus({ preventScroll: true }); });
  addEventListener("popstate", ir);
  await ir();
  if (location.hash === "#monstros") $("#monstros")?.scrollIntoView();
}
