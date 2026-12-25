// Pedaços de interface reaproveitados pelas páginas e pelas janelas. Todos devolvem HTML em texto.
import { esc, slug } from "./nucleo.js";

export const simbolo = (id, cls = "") => `<svg class="sim ${cls}" aria-hidden="true"><use href="img/simbolos.svg#${esc(id)}"/></svg>`;
const icone = (d) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${d}</svg>`;
export const SETA = icone('<path d="M4 12h15M13 6l6 6-6 6"/>');
export const LUPA = icone('<circle cx="11" cy="11" r="6.500"/><path d="m16 16 5 5"/>');

// Link que abre uma janela de detalhes (tipo:id).
export const ref = (tipo, id) => `href="#${tipo}:${esc(id)}" data-janela aria-haspopup="dialog"`;
export const selo = (cfg, s) => (cfg.status[s] ? `<span class="selo selo--${esc(s)}" title="${esc(cfg.status[s].descricao)}">${esc(cfg.status[s].rotulo)}</span>` : "");
export const PENDENTE = '<span class="selo selo--pendente">Pendente de validação</span>';
export const tier = (t, cls = "") => (t ? `<span class="tier tier--${esc(t.toLowerCase())} ${cls}"><span class="sr">Tier </span>${esc(t)}</span>` : "");
export const cab = (titulo, link = "", href = "") => `<div class="cab"><h2>${titulo}</h2>${link ? `<a class="seta" href="${href}">${link}${SETA}</a>` : ""}</div>`;
export const chip = (valor, texto, ligado = false) => `<button class="chip" type="button" data-v="${esc(valor)}" aria-pressed="${ligado}">${texto}</button>`;

export const linha = (tipo, id, nome, dir = "", sub = "") =>
  `<li><a class="li" ${ref(tipo, id)}><b>${esc(nome)}</b>${dir ? `<span class="d">${dir}</span>` : ""}${sub ? `<span class="s">${sub}</span>` : ""}</a></li>`;
export const fixa = (nome, dir = "", sub = "") => `<li><div class="li"><b>${esc(nome)}</b>${dir ? `<span class="d">${dir}</span>` : ""}${sub ? `<span class="s">${sub}</span>` : ""}</div></li>`;
export const linhas = (itens, cls = "") => `<ul class="linhas ${cls}">${itens.join("")}</ul>`;
export const bloco = (titulo, html) => (html ? `<section><h3>${titulo}</h3>${html}</section>` : "");
export const dl = (pares) => `<dl class="dl">${pares.filter((p) => p && p[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;

export const TIPO_CHEFE = { andar: "Chefe do andar", medio: "Subchefe", campo: "Chefe de campo" };
export const arquetipo = (cfg, id) => cfg.arquetipos.find((a) => a.id === id) || { nome: id, curto: id, cor: "#15171A" };
export const statRot = (s) => (s ? `${esc(s.nome)} (${esc(s.original)})` : "Nenhum");
// Texto escuro sobre cor clara, texto branco sobre cor escura.
export function claro(cor) {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(cor.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2;
}
export const pintar = (cor) => `style="--cor:${esc(cor)};--sobre:var(--${claro(cor) ? "tinta" : "branco"})"`;

// Memória com o efeito já visível.
export const memoria = (nome, m, extra = "") => {
  const dentro = `${m ? tier(m.tier) : ""}<span><b>${esc(nome)}</b><span class="s">${m ? esc(m.efeito) : "Efeito ainda não confirmado."}</span>${extra ? `<span class="k">${extra}</span>` : ""}</span>`;
  return `<li>${m && m.categoria === "Skill" ? `<div class="mem">${dentro}</div>` : `<a class="mem" ${ref("memoria", slug(nome))} data-titulo="${esc(nome)}">${dentro}</a>`}</li>`;
};

// ---------- enquanto carrega ----------
export function esqLinhas(n, titulo = true) {
  const w = [58, 44, 66, 50, 38, 62, 47];
  return `<div aria-hidden="true">${titulo ? '<span class="esq esq--h"></span>' : ""}${Array.from({ length: n }, (_, i) => `<div class="esq-l"><span class="esq" style="width:${w[i % 7]}%"></span><span class="esq"></span></div>`).join("")}</div>`;
}
export const esqTexto = (n) => `<div aria-hidden="true">${Array.from({ length: n }, (_, i) => `<span class="esq esq--t" style="width:${i === n - 1 ? 60 : 100}%"></span>`).join("")}</div>`;
export const esqPecas = (n) => Array.from({ length: n }, () => '<li aria-hidden="true"><span class="esq esq--peca"></span><span class="esq esq--t" style="width:70%"></span><span class="esq esq--t" style="width:45%"></span></li>').join("");
export const esqCartoes = (n) => Array.from({ length: n }, () => '<li aria-hidden="true"><span class="esq esq--cartao"></span></li>').join("");

export const falha = (msg = "Não deu para carregar estes dados.") =>
  `<div class="falha"><p>${esc(msg)} Confira a conexão e tente de novo.</p><button class="btn" type="button" data-tentar>Tentar de novo</button></div>`;
