import { $, esc } from "../nucleo.js";
import { dl, cab } from "../interface.js";
import { avisos } from "../cartoes.js";

export default async function () {
  const r = await avisos($("#avisos"));
  $("#guilda").innerHTML = r.guilda.map((g) => `<li id="regra-guilda-${esc(g.numero)}"><span aria-hidden="true">${+g.numero}</span><p class="leitura">${esc(g.texto)}</p></li>`).join("");
  if (r.divergencias.length) $("#divergencias").innerHTML = `${cab("Diferenças em relação à wiki externa")}<div class="avisos">${r.divergencias.map((d) => `<article><div><h3>${esc(d.titulo)}</h3></div>${dl([["Servidor", esc(d.servidor)], ["Wiki", esc(d.wiki)], ["Decisão", esc(d.decisao)]])}</article>`).join("")}</div>`;
  if (/^#regra-/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
