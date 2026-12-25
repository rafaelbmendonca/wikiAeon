// Regras e textos dos equipamentos.
import { esc, slug, plural, num, lista, maiuscula, paisagem } from "./nucleo.js";
import { simbolo, tier, ref, pintar } from "./interface.js";

export const ESPACO = {
  arma: ["Arma", "Armas"], capacete: ["Capacete", "Capacetes"], peitoral: ["Peitoral", "Peitorais"], perneira: ["Perneira", "Perneiras"],
  underarmor: ["Underarmor", "Underarmors"], escudo: ["Escudo", "Escudos"], capa: ["Capa", "Capas"], acessorio: ["Acessório", "Acessórios"]
};
export const TIPOS_ARMA = ["One-Handed Sword", "Dagger", "Rapier", "Spear", "Katana", "Greatsword", "Greathammer"];
export const TIERS = ["Z", "S", "A", "B", "C"];
export const ROLLS = { B: 1, A: 2, S: 3, Z: 4 };
const SEM_PORCENTO = new Set(["Max HP", "SP Max", "Parry", "Speed"]);

export const valor = (k, v) => `${v < 0 ? "−" : "+"}${num(Math.abs(v))}${SEM_PORCENTO.has(k) ? "" : "%"}`;
export const nomeEspaco = (i) => i.tipo || ESPACO[i.espaco][0];
const ordemPor = (pri) => ([x], [y]) => (pri.includes(x) ? pri.indexOf(x) : 9) - (pri.includes(y) ? pri.indexOf(y) : 9);

// Bônus em uma linha; os que a build procura vêm antes e em destaque.
export function bonusTxt(i, max = 99, pri = []) {
  const b = Object.entries(i.bonus || {}).sort(ordemPor(pri));
  return b.slice(0, max).map(([k, v]) => (pri.includes(k) ? `<strong>${valor(k, v)} ${esc(k)}</strong>` : `${valor(k, v)} ${esc(k)}`)).join(", ") + (b.length > max ? ` e mais ${b.length - max}` : "");
}
export const resumo = (i, max = 2, pri = []) => (i.espaco === "arma" ? (i.ataque ? `<strong>${num(i.ataque)}</strong> de ataque` : "Ataque não informado") : bonusTxt(i, max, pri) || "Sem bônus");

// Imagem recortada ou, sem imagem, o símbolo do espaço.
export const figura = (i, alt = "", cls = "") => (i.imagem
  ? `<img class="fig ${cls}" src="img/itens/${esc(i.imagem)}" alt="${esc(alt)}" loading="lazy" decoding="async" data-esp="${i.espaco}">`
  : simbolo(`esp-${i.espaco}`, "fig--sem"));
export const placa = (i, comTier = true) => `<span class="placa ${i.tier === "Z" ? "placa--z" : ""}">${figura(i)}${comTier ? tier(i.tier) : ""}</span>`;
document.addEventListener("error", (e) => { const m = e.target; if (m.dataset?.esp) m.outerHTML = simbolo(`esp-${m.dataset.esp}`, "fig--sem"); }, true);

export function ondeCurto(i, comAndar = false) {
  const o = i.origens || [], d = o.filter((x) => x.tipo === "drop"), l = o.find((x) => x.tipo === "loja"), t = o.find((x) => x.tipo === "troca"), m = o.find((x) => x.tipo === "missao");
  return [d.length && `${esc(d[0].de)}${comAndar ? `, andar ${d[0].andar}` : ""}, ${esc((d[0].chance || "chance pendente").toLowerCase())}${d.length > 1 ? ` e mais ${d.length - 1}` : ""}`,
    l && `Loja, ${num(l.preco)} Col`, t && `${num(t.preco)} candy canes em Myujen`, m && `Missão ${esc(m.nome)}`,
    ...(i.receitas || []).map((r) => `${esc(r.pericia)}${r.nivel ? ` ${r.nivel}` : ""}`)].filter(Boolean).slice(0, 2).join(" ou ") || "Origem não informada";
}
export const azulejo = (i) => `<li><a class="peca" ${ref("item", slug(i.nome))} data-titulo="${esc(i.nome)}">${placa(i)}<b>${esc(i.nome)}</b><span class="k">${esc(nomeEspaco(i))}, nv ${i.nivel}</span><span class="v">${resumo(i)}</span><span class="k">${ondeCurto(i)}</span></a></li>`;

// "Acerta mais críticos, fura parte da defesa e recarrega as skills mais rápido."
export function oQueFaz(i, textos) {
  const t = Object.keys(textos).filter((k) => i.bonus?.[k]).map((k) => textos[k]);
  if (t.length) return `${maiuscula(lista(t))}.`;
  if (ROLLS[i.tier]) return `Não tem bônus fixo. O tier ${i.tier} sorteia ${plural(ROLLS[i.tier], "stat extra", "stats extras")}.`;
  return i.espaco === "arma" ? "Não tem bônus fixo." : "A fonte não lista bônus para esta peça.";
}

// ---------- barras da ficha ----------
const barra = (rot, txt, p, forte = false) => `<div class="barra ${forte ? "barra--forte" : ""}"><span>${esc(rot)}</span><span class="barra__t" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, Math.round(p)))}%"></i></span><b>${txt}</b></div>`;
const tetoRoll = (rolls, k) => { const r = rolls.find((x) => x.nome === k) || (/^(Slash|Pierce|Blunt) Damage$/.test(k) && rolls.find((x) => x.nome.startsWith("Dano do tipo"))); return r ? Math.max(...r.faixa.match(/\d+/g).map(Number)) : 0; };
export function barras(i, todas, rolls, textos) {
  const arma = i.espaco === "arma", iguais = todas.filter((x) => (arma ? x.tipo === i.tipo : x.espaco === i.espaco));
  const maior = (f) => Math.max(...iguais.map((x) => Math.abs(f(x) || 0)));
  const lugar = Object.keys(textos), b = Object.entries(i.bonus || {}).sort(([x], [y]) => lugar.indexOf(x) - lugar.indexOf(y)).map(([k, v]) => { const teto = (arma && tetoRoll(rolls, k)) || maior((x) => x.bonus?.[k]); return barra(k, valor(k, v), (Math.abs(v) / teto) * 100); });
  const h = [arma && i.ataque && barra("Ataque", num(i.ataque), (i.ataque / maior((x) => x.ataque)) * 100, true), ...b, arma && i.durabilidade && barra("Durabilidade", num(i.durabilidade), (i.durabilidade / maior((x) => x.durabilidade)) * 100)].filter(Boolean);
  if (!h.length) return "";
  const nota = arma ? `Barra cheia no ataque e na durabilidade é o maior valor entre as armas ${esc(i.tipo)}.${b.length ? " Nos bônus, é o máximo que um roll alcança." : ""}` : `Barra cheia é o maior valor do jogo neste espaço (${ESPACO[i.espaco][0].toLowerCase()}).`;
  return `<div class="barras">${h.join("")}</div><p class="nota">${nota}</p>`;
}

// O que alguém derruba: peças com imagem primeiro, materiais em uma linha de texto.
export function drops(l, por) {
  const chance = (d) => (d.chance ? esc(d.chance) : "Chance pendente"), ficha = (d) => `${ref("item", slug(d.item))} data-titulo="${esc(d.item)}"`;
  const pecas = l.filter((d) => por.has(d.item)).sort((a, b) => TIERS.indexOf(por.get(b.item).tier) < 0 ? -1 : TIERS.indexOf(por.get(a.item).tier) < 0 ? 1 : TIERS.indexOf(por.get(a.item).tier) - TIERS.indexOf(por.get(b.item).tier));
  const resto = l.filter((d) => !por.has(d.item));
  return (pecas.length ? `<ul class="drops">${pecas.map((d) => `<li><a ${ficha(d)}>${placa(por.get(d.item))}<b>${esc(d.item)}</b><span class="k">${chance(d)}</span></a></li>`).join("")}</ul>` : "")
    + (resto.length ? `<p class="materiais">${pecas.length ? "Também: " : ""}${resto.map((d) => `<a ${ficha(d)}>${esc(d.item)}</a> (${chance(d).toLowerCase()})`).join(", ")}</p>` : "");
}

// Cartão de lugar, com a cor e a paisagem do andar.
export const cartaoLugar = (a, attr, nome, sub, dir) => `<li><a class="lugar" ${attr} ${pintar(a.cor)}><img src="${paisagem(a.numero, true)}" alt="" loading="lazy"><span><b>${esc(nome)}</b><span>${sub}</span></span>${dir ? `<strong class="${dir.length > 6 ? "peq" : ""}">${dir}</strong>` : ""}</a></li>`;

// ---------- conjuntos por build ----------
export const aceitaEscudo = (cj, tipos) => tipos.filter((t) => cj.escudoCom.includes(t));
export const pecasFixas = (n) => [["capacete", n.capacete], ["peitoral", n.peitoral], ["perneira", n.perneira], ["underarmor", n.underarmor], ["capa", n.capa], ...(n.acessorio || []).map((x) => ["acessorio", x])].filter((x) => x[1]);
export const linkBuild = (id, nivel) => `build.html?${new URLSearchParams({ id, ...(nivel ? { nivel } : {}) })}`;
export function somar(n, por, pri) {
  const s = {};
  pecasFixas(n).forEach(([, x]) => Object.entries(por.get(x).bonus || {}).forEach(([k, v]) => (s[k] = +((s[k] || 0) + v).toFixed(2))));
  return Object.entries(s).sort(ordemPor(pri));
}
export function textoConjunto(cj, id, nv) {
  const c = cj.builds[id], n = c && c.niveis[nv]; if (!n) return "";
  return [`Armas: ${n.arma.join(", ")}`, ...pecasFixas(n).filter(([e]) => e !== "acessorio").map(([e, x]) => `${ESPACO[e][0]}: ${x}`),
    n.escudo && `Escudo: ${n.escudo}${aceitaEscudo(cj, c.tiposArma).length < c.tiposArma.length ? ` (só com ${cj.escudoCom.join(", ")})` : ""}`,
    n.acessorio && `Acessórios: ${n.acessorio.join(" e ")}`].filter(Boolean).join("\n");
}
export function textoArma(cj, id) {
  const t = cj.builds[id]?.tiposArma || [];
  return !t.length || t.length === TIPOS_ARMA.length ? "Arma à sua escolha" : t.length === cj.escudoCom.length ? "Arma que aceita escudo" : t.join(" ou ");
}
// Arma ou escudo que ilustra a build: a peça da capa ou a do mesmo tipo que já dá para usar neste nível.
export function pecaCapa(b, cj, por, nv) {
  const capa = por.get(b.capa), n = cj.builds[b.id]?.niveis[nv];
  if (!n) return capa;
  const l = [...n.arma, n.escudo].filter(Boolean).map((x) => por.get(x));
  return l.find((x) => x.nome === b.capa) || l.find((x) => nomeEspaco(x) === nomeEspaco(capa) && x.imagem) || l.find((x) => x.imagem) || capa;
}
