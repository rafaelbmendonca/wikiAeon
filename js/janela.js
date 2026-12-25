// Janela de detalhes. O endereço guarda o que está aberto: qualquer-pagina.html#tipo:id
import { $, espera, copiar } from "./nucleo.js";
import { TIPOS } from "./detalhes.js";
import { falha } from "./interface.js";

const J = { vistos: new Set(), pilha: [], atual: null };
const el = () => $("#janela");

function lerHash() {
  let h = decodeURIComponent(location.hash.slice(1));
  h = h.replace(/^(build|classe)-(?!.*:)/, "$1:"); // links antigos, já colados no Discord
  const i = h.indexOf(":"), tipo = h.slice(0, i), id = h.slice(i + 1);
  if (tipo === "build") { location.replace(`build.html?id=${encodeURIComponent(id)}`); return null; }
  return i > 0 && TIPOS[tipo] ? [tipo, id, h] : null;
}
export const andarDoHash = () => +(decodeURIComponent(location.hash).match(/^#(?:chefe|monstro|zona|npc):(\d+)-/)?.[1] || 0);

function vestir({ cls = "", estilo = "", tipo = "", sub = "", fundo = "", fig = "" }, titulo) {
  const c = $("#janela-capa");
  c.className = `capa ${cls}`; c.setAttribute("style", estilo.replace(/^style="|"$/g, ""));
  $("#janela-fundo").innerHTML = fundo; $("#janela-tipo").innerHTML = tipo; $("#janela-sub").innerHTML = sub; $("#janela-fig").innerHTML = fig;
  // O tamanho do nome depende da maior palavra, para nunca quebrar no meio.
  const t = $("#janela-titulo");
  t.textContent = titulo; t.style.setProperty("--letras", Math.max(6, ...titulo.split(/\s+/).map((p) => p.length))); t.classList.toggle("longo", titulo.length > 24);
}

async function mostrar(tipo, id, chave, titulo = "") {
  const d = el(), corpo = $("#janela-corpo"), acoes = $("#janela-extra"), primeira = !J.vistos.has(chave);
  J.atual = chave;
  const pedido = TIPOS[tipo].ver(id); pedido.catch(() => {});
  $("#janela-voltar").hidden = !J.pilha.length;
  if (primeira) {
    vestir({ cls: "capa--espera", tipo: '<span class="esq" style="width:8em"></span>' }, titulo || "\u00a0");
    corpo.innerHTML = TIPOS[tipo].esq(); corpo.setAttribute("aria-busy", "true"); acoes.innerHTML = "";
    $("#aviso-leitor").textContent = "Carregando detalhes";
  }
  if (!d.open) { d.showModal(); document.documentElement.classList.add("travada"); }
  $("#janela-rolo").scrollTop = 0; $("#janela-lado").scrollTop = 0; $("#janela-titulo").focus();
  try {
    // Na primeira vez o desenho de espera fica pelo menos 0,3 s, para não piscar.
    const [r] = await Promise.all([pedido, primeira ? espera(300) : 0]);
    if (J.atual !== chave) return;
    J.vistos.add(chave);
    vestir(r.capa, r.titulo); corpo.innerHTML = r.html; acoes.innerHTML = r.acoes || "";
    $("#aviso-leitor").textContent = "Detalhes carregados";
  } catch (e) {
    if (J.atual !== chave) return;
    if (!e.sumiu) console.error(e);
    vestir({}, e.sumiu ? "Não encontrado" : "Falha ao carregar");
    corpo.innerHTML = e.sumiu ? "<p>Este link aponta para algo que não existe mais na wiki.</p>" : falha();
    $("[data-tentar]", corpo)?.addEventListener("click", () => mostrar(tipo, id, chave, titulo));
    $("#aviso-leitor").textContent = $("#janela-titulo").textContent;
  } finally { if (J.atual === chave) corpo.removeAttribute("aria-busy"); }
}

function rota(titulo) {
  const h = lerHash(), d = el();
  if (h) mostrar(h[0], h[1], h[2], titulo);
  else if (d.open) { J.atual = null; d.close(); }
}
function abrir(hash, titulo) {
  $("#busca-janela").close();
  if (el().open) { J.pilha.push(location.hash); history.replaceState(history.state, "", hash); } else { J.pilha = []; history.pushState({ janela: true }, "", hash); }
  rota(titulo);
}
function fechar() {
  J.pilha = [];
  if (history.state?.janela) history.back();
  else { history.replaceState(null, "", location.pathname + location.search); rota(); }
}

export function iniciarJanela() {
  const d = el();
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-janela]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); abrir(a.getAttribute("href"), a.dataset.titulo || ($("b", a) || a).textContent.trim());
  });
  $("#janela-copiar").addEventListener("click", () => copiar(location.href));
  $("#janela-voltar").addEventListener("click", () => { history.replaceState(history.state, "", J.pilha.pop()); rota(); });
  $("#janela-fechar").addEventListener("click", fechar);
  d.addEventListener("cancel", (e) => { e.preventDefault(); fechar(); });
  d.addEventListener("click", (e) => { if (e.target === d) fechar(); });
  d.addEventListener("close", () => { document.documentElement.classList.remove("travada"); document.body.append($("#toast")); });
  addEventListener("popstate", () => { J.pilha = []; rota(); });
  rota();
}
