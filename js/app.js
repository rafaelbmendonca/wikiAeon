// Entrada do site. Liga o que é comum a todas as páginas e carrega o módulo da página atual.
// Para mudar conteúdo, edite os arquivos de /data; o código não precisa mudar.
import { $, $$, ler } from "./nucleo.js";
import { falha } from "./interface.js";
import { iniciarJanela } from "./janela.js";
import { iniciarBuscaGeral } from "./busca.js";

const btn = $(".menu"), nav = $("#nav");
const menu = (abrir) => { nav.classList.toggle("aberto", abrir); btn.setAttribute("aria-expanded", abrir); };
btn.addEventListener("click", () => menu(!nav.classList.contains("aberto")));
document.addEventListener("click", (e) => { if (!e.target.closest(".barra-menu")) menu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("aberto")) { menu(false); btn.focus(); } });

iniciarBuscaGeral();
iniciarJanela();
ler("config").then((c) => {
  $$("[data-href]").forEach((e) => (e.href = c[e.dataset.href]));
  const d = new Date(`${c.atualizadoEm}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  $$("[data-txt]").forEach((e) => (e.textContent = e.dataset.txt === "data" ? d : c[e.dataset.txt]));
}).catch(() => {});

import(`./paginas/${document.body.dataset.pagina}.js`).then((m) => m.default()).catch((e) => {
  console.error(e);
  $("#conteudo").insertAdjacentHTML("beforeend", `<div class="larg">${falha("Parte desta página não carregou.")}</div>`);
  $("#conteudo > :last-child [data-tentar]").onclick = () => location.reload();
});
