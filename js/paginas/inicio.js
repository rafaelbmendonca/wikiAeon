import { $, esc, slug, faixa, ler, lerVarios, paisagem } from "../nucleo.js";
import { ref, pintar, chip, memoria, esqCartoes, esqLinhas } from "../interface.js";
import { figura, nomeEspaco, oQueFaz } from "../pecas.js";
import { cartaoBuild, escolha } from "../cartoes.js";
import { ligarBusca } from "../busca.js";
import { iniciarNivel } from "../nivel.js";

export default async function () {
  ligarBusca($("#q"), $("#q-res"));
  $("#raros").innerHTML = `<li>${esqLinhas(5, false)}</li>`; $("#memorias").innerHTML = `<li>${esqLinhas(4, false)}</li>`; $("#builds").innerHTML = esqCartoes(4);
  const nivel = iniciarNivel();

  const ind = await ler("andares/indice");
  $("#destinos").innerHTML = ind.map((a) => `<li><a class="destino" href="andares.html?andar=${a.numero}" ${pintar(a.cor)}><img src="${paisagem(a.numero, true)}" alt=""><span><strong>${a.numero}</strong><span><b>${esc(a.cidade)}${a.especial ? ", Natal" : ""}</b><span>Monstros nv ${esc(faixa(a.nivelMonstros))}</span></span></span></a></li>`).join("");

  const { inicio, equipamentos, memorias, builds, config, conjuntos, bonus } = await lerVarios("inicio", "equipamentos", "memorias", "builds", "config", "conjuntos", "bonus");
  const por = new Map(equipamentos.map((i) => [i.nome, i]));
  $("#total-pecas").textContent = `Ver as ${equipamentos.length} peças`; $("#total-builds").textContent = `Ver as ${builds.length} builds`;

  const d = por.get(inicio.destaque), drop = (d.origens || []).find((o) => o.tipo === "drop");
  $("#destaque").innerHTML = `<a class="cartaz" ${ref("item", slug(d.nome))} data-titulo="${esc(d.nome)}">${d.tier ? `<span class="cartaz__letra" aria-hidden="true">${esc(d.tier)}</span>` : ""}${figura(d)}<b>${esc(d.nome)}</b><span>${esc(nomeEspaco(d))}${d.tier ? ` de tier ${esc(d.tier)}` : ""}. ${drop ? `Cai de ${esc(drop.de)}, no andar ${drop.andar}, com ${esc(drop.chance)} de chance.` : esc(oQueFaz(d, bonus))}</span></a>`;
  $("#raros").innerHTML = inicio.dropsRaros.map((n) => por.get(n)).map((i) => { const l = i.origens.filter((o) => o.tipo === "drop"), o = l[0];
    return `<li><a class="raro" ${ref("item", slug(i.nome))} data-titulo="${esc(i.nome)}"><span class="raro__f">${figura(i)}</span><span><b>${esc(i.nome)}</b><span>${l.map((x) => esc(x.de)).join(" e ")}, andar ${o.andar}</span></span><strong>${esc(o.chance)}</strong></a></li>`; }).join("");
  $("#memorias").innerHTML = inicio.memorias.map((n) => memoria(n, memorias.lista.find((m) => m.nome === n))).join("");

  const ctx = { config, conjuntos, por }, ver = (f) => ($("#builds").innerHTML = (f ? builds.filter((b) => b.arquetipos.includes(f)) : inicio.builds.map((id) => builds.find((b) => b.id === id))).map((b) => cartaoBuild(b, ctx)).join(""));
  $("#filtro-builds").innerHTML = chip("", "Em destaque", true) + config.arquetipos.map((a) => chip(a.id, esc(a.curto))).join("");
  escolha($("#filtro-builds"), ver); ver("");
  await nivel;
}
