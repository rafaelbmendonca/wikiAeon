// Cartões e listas usados por mais de uma página.
import { $, esc, lerVarios, lista } from "./nucleo.js";
import { simbolo, arquetipo, pintar, selo } from "./interface.js";
import { figura, linkBuild, pecaCapa, textoArma } from "./pecas.js";

export function cartaoBuild(b, { config, conjuntos, por }) {
  const f = arquetipo(config, b.arquetipos[0]), nv = String(config.nivelMaximo);
  return `<li><a class="cartao-build" href="${linkBuild(b.id)}" ${pintar(f.cor)}><span class="cartao-build__f">${simbolo(b.classe, "marca-dagua")}${figura(pecaCapa(b, conjuntos, por, nv))}</span>
    <span class="cartao-build__t"><b>${esc(b.nome)}</b><span>${lista(b.arquetipos.map((a, i) => { const c = arquetipo(config, a).curto; return i ? c.toLowerCase() : c; }))}</span><span class="cartao-build__p"><strong>${Object.entries(b.pontos.distribuicao).map(([s, n]) => `${n} em ${esc(s)}`).join(", ")}</strong><br>${textoArma(conjuntos, b.id)}</span></span></a></li>`;
}

export async function avisos(el) {
  const { regras, config } = await lerVarios("regras", "config");
  el.innerHTML = regras.regras.map((r) => `<article id="regra-${esc(r.id)}"><div><h3>${esc(r.titulo)}</h3>${selo(config, r.status)}</div><p class="leitura">${esc(r.texto)}</p></article>`).join("");
  return regras;
}

// Grupo de botões em que só um fica ligado. Devolve uma função para ler ou trocar o valor.
export function escolha(el, aoTrocar) {
  const ver = (v) => [...el.children].forEach((b) => b.setAttribute?.("aria-pressed", b.dataset.v === v));
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { ver(b.dataset.v); aoTrocar(b.dataset.v); } });
  return (v) => { if (v !== undefined) ver(v); return $("[aria-pressed=true]", el)?.dataset.v || ""; };
}
