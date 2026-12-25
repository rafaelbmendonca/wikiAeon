// Base usada por todos os módulos: seletores, texto, leitura dos dados e copiar.

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const norm = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "");
export const slug = (v) => norm(v).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const num = (n) => Number(n).toLocaleString("pt-BR");
export const lista = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);
export const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const faixa = (n) => String(n).replace("–", " a "); // "1–4" vira "1 a 4"
export const nivelEntre = (n) => { const [a, b = a] = String(n).split("–").map(Number); return [a, b]; };

// ---------- dados: cada arquivo é buscado uma vez, só quando alguém precisa ----------
const cache = new Map();
export function ler(nome) {
  if (!cache.has(nome)) {
    cache.set(nome, fetch(`data/${nome}.json`).then((r) => {
      if (!r.ok) throw new Error(`data/${nome}.json respondeu ${r.status}`);
      return r.json();
    }).catch((e) => { cache.delete(nome); throw e; }));
  }
  return cache.get(nome);
}
export const lerVarios = async (...nomes) => Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await ler(n)])));
// Todos os andares, cada um com a cor e o tema que ficam no índice.
export const lerAndares = async () => Promise.all((await ler("andares/indice")).map((i) => lerAndar(i.numero)));
export async function lerAndar(n) {
  const [indice, a] = await Promise.all([ler("andares/indice"), ler(`andares/andar-${n}`)]);
  const i = indice.find((x) => x.numero === a.numero);
  return { ...a, cor: i.cor, tema: i.tema };
}
export const paisagem = (n, alto = false) => `img/paisagens/andar-${n}${alto ? "-alto" : ""}.webp`;

// ---------- endereço da página ----------
export const parametros = () => new URLSearchParams(location.search);
export function trocarParametros(o) {
  const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v));
  history.replaceState(history.state, "", location.pathname + (q.size ? `?${q}` : "") + location.hash);
}

// ---------- aviso rápido e copiar ----------
const aberta = () => $("dialog[open]") || document.body;
export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  aberta().append(t); // dentro da janela aberta, para ficar por cima dela
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
}
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); toast("Copiado"); } catch {
    const ta = document.createElement("textarea");
    ta.value = texto; aberta().append(ta); ta.select();
    toast(document.execCommand("copy") ? "Copiado" : "Não deu para copiar"); ta.remove();
  }
}
