import { $, esc, plural, lerVarios, parametros, trocarParametros } from "../nucleo.js";
import { chip, simbolo, ref, statRot, selo, esqCartoes } from "../interface.js";
import { cartaoBuild, escolha } from "../cartoes.js";

export default async function () {
  $("#lista").innerHTML = esqCartoes(6);
  const { builds, classes, config, conjuntos, equipamentos, stats } = await lerVarios("builds", "classes", "config", "conjuntos", "equipamentos", "stats"), p = parametros();
  const ctx = { config, conjuntos, por: new Map(equipamentos.map((i) => [i.nome, i])) }, sc = $("#f-classe");
  sc.insertAdjacentHTML("beforeend", classes.map((c) => `<option value="${c.id}">${esc(c.cargo)}</option>`).join(""));
  const ver = (mudou) => {
    const f = funcao(); if (mudou) trocarParametros({ arquetipo: f, classe: sc.value });
    const l = builds.filter((b) => (!f || b.arquetipos.includes(f)) && (!sc.value || b.classe === sc.value));
    $("#lista").innerHTML = l.map((b) => cartaoBuild(b, ctx)).join(""); $("#conta").textContent = plural(l.length, "build", "builds"); $("#vazio").hidden = !!l.length;
  };
  $("#f-funcao").innerHTML = chip("", "Todas") + config.arquetipos.map((a) => chip(a.id, esc(a.curto))).join("");
  const funcao = escolha($("#f-funcao"), () => ver(true));
  funcao(config.arquetipos.some((a) => a.id === p.get("arquetipo")) ? p.get("arquetipo") : "");
  sc.value = p.get("classe") || ""; if (sc.selectedIndex < 0) sc.value = "";
  sc.addEventListener("change", () => ver(true));
  $("#limpar").addEventListener("click", () => { funcao(""); sc.value = ""; ver(true); sc.focus(); });
  $("#legenda").innerHTML = `Origem das builds: ${[...new Set(builds.map((b) => b.status))].map((s) => `${selo(config, s)} ${esc(config.status[s].descricao)}`).join(" ")}`;
  ver();
  $("#lista-classes").innerHTML = classes.map((c) => { const s = stats.find((x) => x.id === c.stat); return `<li><a class="classe" ${ref("classe", c.id)} data-titulo="${esc(c.cargo)}">${simbolo(c.id)}<span><b>${esc(c.cargo)}</b><span class="k">${s ? statRot(s) : "Todos os stats até 75"}</span><span class="leitura">${esc(c.resumo)}</span></span></a></li>`; }).join("");
  if (location.hash === "#classes") $("#classes").scrollIntoView();
}
