// "O que faço no meu nível": andar, chefe, monstros, armas e pontos para um nível.
import { $, esc, slug, plural, num, faixa, nivelEntre, lerVarios, lerAndares, parametros, trocarParametros, paisagem } from "./nucleo.js";
import { ref, linha, linhas, TIPO_CHEFE, pintar, esqLinhas, PENDENTE } from "./interface.js";
import { azulejo, linkBuild, TIPOS_ARMA } from "./pecas.js";
import { linkCalc } from "./detalhes.js";

export async function iniciarNivel() {
  const f = $("#form-nivel"), inp = $("#nv"), sb = $("#nv-build"), saida = $("#nivel-saida"), p = parametros();
  saida.innerHTML = `<div class="nivel__grade">${esqLinhas(5)}${esqLinhas(5)}</div>`;
  const [d, ands] = await Promise.all([lerVarios("config", "equipamentos", "builds", "classes", "conjuntos"), lerAndares()]);
  const { config, equipamentos, builds, classes, conjuntos } = d, max = config.nivelMaximo;
  let guardado = {}; try { guardado = JSON.parse(localStorage.getItem("aeon-nivel")) || {}; } catch { /* sem armazenamento, segue com o padrão */ }
  sb.insertAdjacentHTML("beforeend", classes.map((c) => { const l = builds.filter((b) => b.classe === c.id); return l.length ? `<optgroup label="${esc(c.cargo)}">${l.map((b) => `<option value="${esc(b.id)}">${esc(b.nome)}</option>`).join("")}</optgroup>` : ""; }).join(""));
  inp.max = max; $("#nv-faixa").max = max;
  const limitar = (n) => Math.max(1, Math.min(max, parseInt(n, 10) || 1));
  let nv = limitar(p.get("nivel") || guardado.nivel || 1);
  sb.value = p.get("build") || guardado.build || ""; if (sb.selectedIndex < 0) sb.value = "";

  const normais = ands.filter((a) => !a.especial), chefesTodos = normais.flatMap((a) => a.chefes.map((c) => ({ a, c, n: nivelEntre(c.nivel)[0] }))).sort((x, y) => x.n - y.n);
  const alcance = (a) => { const l = a.monstros.map((m) => nivelEntre(m.nivel)); return [Math.min(...l.map((x) => x[0])), Math.max(...l.map((x) => x[1]))]; };

  function ver() {
    // Andar: o primeiro que ainda tem monstros do seu nível. Acima de todos, o último andar normal.
    const a = normais.find((x) => alcance(x)[1] >= nv) || normais[normais.length - 1], [ini, fim] = alcance(a);
    const evento = ands.filter((x) => x.especial && alcance(x)[0] <= nv);
    const perto = a.monstros.map((m) => ({ m, r: nivelEntre(m.nivel) })).filter(({ r }) => r[0] <= nv + 1 && r[1] >= nv - 2).sort((x, y) => y.r[1] - x.r[1] || y.r[0] - x.r[0]);
    const mons = (perto.length ? perto : a.monstros.map((m) => ({ m, r: nivelEntre(m.nivel) })).sort((x, y) => y.r[1] - x.r[1])).slice(0, 5);
    const prox = chefesTodos.find((x) => x.n >= nv), ja = [...chefesTodos].reverse().find((x) => x.n <= nv && x !== prox);
    const b = builds.find((x) => x.id === sb.value), cj = b && conjuntos.builds[b.id], tipos = cj ? cj.tiposArma : TIPOS_ARMA;
    const armas = tipos.map((t) => equipamentos.filter((i) => i.tipo === t && !i.evento && i.ataque && i.nivel <= nv).sort((x, y) => y.ataque - x.ataque || y.nivel - x.nivel)[0]).filter(Boolean).sort((x, y) => y.nivel - x.nivel).slice(0, 4);
    const faseCj = cj && Object.keys(cj.niveis).map(Number).filter((n) => n <= nv).pop();
    const c = b && classes.find((x) => x.id === b.classe), pts = nv * config.pontosPorNivel + (c && !c.stat ? Math.floor(nv / config.jackBonus.aCadaNiveis) * config.jackBonus.pontos : 0);
    const marco = [25, 50, 75].filter((m) => m <= pts).pop();
    const cartaoChefe = (x, rot) => `<li><a class="li" ${ref("chefe", `${x.a.numero}-${slug(x.c.nome)}`)}><b>${esc(x.c.nome)}</b><span class="d">Nv ${esc(x.c.nivel)}</span><span class="s">${rot}. ${TIPO_CHEFE[x.c.tipo]}, andar ${x.a.numero}</span></a></li>`;
    saida.innerHTML = `<div class="nivel__grade">
      <a class="destaque-andar" href="andares.html?andar=${a.numero}" ${pintar(a.cor)}><img src="${paisagem(a.numero, true)}" alt=""><span class="destaque-andar__t"><strong>${a.numero}</strong><span><b>${esc(a.cidade)}</b><span>${fim >= nv ? `Monstros do nível ${ini} ao ${fim}` : `Os monstros vão até o nível ${fim}, abaixo do seu`}</span></span></span></a>
      <div><h3>Chefe para mirar</h3><ul class="linhas">${prox ? cartaoChefe(prox, prox.n === nv ? "No seu nível" : `${prox.n - nv === 1 ? "Falta" : "Faltam"} ${plural(prox.n - nv, "nível", "níveis")}`) : ""}${ja ? cartaoChefe(ja, "Já dá para enfrentar") : ""}</ul>
        ${evento.map((e) => `<p class="apoio">No evento de Natal, o <a href="andares.html?andar=${e.numero}">andar ${e.numero}</a> tem monstros do nível ${alcance(e).join(" ao ")}.</p>`).join("")}</div>
      <div><h3>${perto.length ? "Monstros do seu nível" : "Os mais fortes do andar"}</h3>${linhas(mons.map(({ m }) => linha("monstro", `${a.numero}-${slug(m.nome)}`, m.nome, `Nv ${esc(faixa(m.nivel))}`, a.zonas.filter((z) => z.monstros.includes(m.nome)).slice(0, 2).map((z) => esc(z.nome)).join(", ") || "Zona não informada")))}</div></div>
      <div class="nivel__armas"><div class="cab cab--p"><h3>Armas com mais ataque que você já pode usar</h3>${b ? `<a class="seta" href="${linkBuild(b.id, faseCj)}">${faseCj ? `Conjunto do nível ${faseCj}` : "Ver a build"}</a>` : `<a class="seta" href="arsenal.html?nivel=${nv}">Tudo até o nível ${nv}</a>`}</div><ul class="vitrine">${armas.map(azulejo).join("")}</ul></div>
      <p class="nivel__pontos"><strong>${num(pts)}</strong><span>pontos de stat no nível ${nv}. ${marco ? `Já dá para abrir a habilidade de ${marco} pontos em um stat.` : "A primeira habilidade abre com 25 pontos em um stat."} <a href="${c ? `${linkCalc(c.id)}&nivel=${nv}` : `calculadora.html?nivel=${nv}`}">Distribuir na calculadora</a></span></p>
      ${b ? `<p class="nota">Armas dos tipos sugeridos para ${esc(b.nome)}. ${PENDENTE}</p>` : ""}`;
    $("#nivel-aviso").textContent = `Resultado para o nível ${nv}: andar ${a.numero}, ${a.cidade}`;
  }
  const arrastar = () => { const r = $("#nv-faixa"); r.value = nv; r.style.setProperty("--p", `${((nv - 1) / (max - 1)) * 100}%`); };
  const mudar = (n, escrever = true) => { nv = limitar(n); if (escrever) inp.value = nv; arrastar(); trocarParametros({ nivel: nv, build: sb.value }); try { localStorage.setItem("aeon-nivel", JSON.stringify({ nivel: nv, build: sb.value })); } catch { /* idem */ } ver(); };
  inp.value = nv; arrastar(); ver();
  inp.addEventListener("input", () => inp.value && mudar(inp.value, false));
  inp.addEventListener("blur", () => (inp.value = nv));
  $("#nv-faixa").addEventListener("input", (e) => mudar(e.target.value));
  sb.addEventListener("change", () => mudar(nv));
  f.addEventListener("submit", (e) => { e.preventDefault(); mudar(inp.value); });
  if (p.get("nivel")) $("#nivel").scrollIntoView();
}
