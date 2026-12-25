import { $, $$, esc, norm, plural, lerVarios, parametros, trocarParametros } from "../nucleo.js";
import { simbolo, esqPecas, cab, PENDENTE, arquetipo } from "../interface.js";
import { ESPACO, TIPOS_ARMA, TIERS, figura, azulejo } from "../pecas.js";

const POR_VEZ = 48, VITRINE = { "One-Handed Sword": "Crimson Blade", Dagger: "Heartsplinter", Rapier: "Regina's Sting", Spear: "Heartskewer", Katana: "Yukibeni", Greatsword: "Kurenai", Greathammer: "Kingsmaul" };
const semPendente = (t) => esc(t.replace(/ ?Pendente de validação\.?/i, ""));

export default async function () {
  $("#grade").innerHTML = esqPecas(12);
  const { equipamentos: eq, armas, config } = await lerVarios("equipamentos", "armas", "config"), p = parametros();
  $("#total").textContent = eq.length;
  const conta = (k) => eq.filter((i) => i.tipo === k || i.espaco === k).length;
  $("#tipos-arma").innerHTML = TIPOS_ARMA.map((t) => `<button type="button" class="tipo" data-v="${t}">${figura(eq.find((i) => i.nome === VITRINE[t]) || eq.find((i) => i.tipo === t && i.imagem))}<span>${t}<small>${plural(conta(t), "peça", "peças")}</small></span></button>`).join("");
  $("#tipos-resto").innerHTML = `<button type="button" class="chip chip--e" data-v="arma">Todas as armas</button>${Object.entries(ESPACO).filter(([k]) => k !== "arma").map(([k, v]) => `<button type="button" class="chip chip--e" data-v="${k}">${simbolo(`esp-${k}`)}${v[1]}</button>`).join("")}`;

  const f = { q: $("#f-q"), tier: $("#f-tier"), andar: $("#f-andar"), nivel: $("#f-nivel"), ordem: $("#f-ordem") }, opt = (v, t) => `<option value="${v}">${t}</option>`;
  f.andar.insertAdjacentHTML("beforeend", [...new Set(eq.map((i) => i.andar).filter(Boolean))].sort((a, b) => a - b).map((a) => opt(a, `Andar ${a}${a === 35 ? " (Natal)" : ""}`)).join(""));
  const niveis = [...new Set([5, 10, 15, 20, 25, 30, 35, +p.get("nivel")])].filter((n) => n > 0 && n < config.nivelMaximo).sort((a, b) => a - b);
  f.nivel.insertAdjacentHTML("beforeend", niveis.map((n) => opt(n, `Até ${n}`)).join(""));
  const texto = new Map(eq.map((i) => [i, norm([i.nome, i.tipo, ESPACO[i.espaco][0], ...Object.keys(i.bonus || {}), i.efeito, ...(i.origens || []).map((o) => o.de || o.npc || o.nome), ...(i.receitas || []).flatMap((r) => [r.pericia, ...r.materiais.map((m) => m[0])])].join(" "))]));
  const rank = (i) => (i.tier ? TIERS.indexOf(i.tier) : 9), nome = (a, b) => a.nome.localeCompare(b.nome);
  const ORDEM = { "": (a, b) => rank(a) - rank(b) || b.nivel - a.nivel || nome(a, b), nivel: (a, b) => a.nivel - b.nivel || nome(a, b), "nivel-desc": (a, b) => b.nivel - a.nivel || rank(a) - rank(b) || nome(a, b), ataque: (a, b) => (b.ataque || 0) - (a.ataque || 0) || nome(a, b), nome };
  const botoes = $$("[data-v]", $("#tipos")); let tipo = botoes.some((b) => b.dataset.v === p.get("tipo")) ? p.get("tipo") : "", mostrando = POR_VEZ;

  function ver(mudou) {
    const v = Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e.value.trim()])), t = norm(v.q).split(/\s+/).filter(Boolean);
    if (mudou) { mostrando = POR_VEZ; trocarParametros({ ...v, tipo }); }
    botoes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === tipo));
    const l = eq.filter((i) => (!tipo || i.espaco === tipo || i.tipo === tipo) && (!v.tier || (v.tier === "sem" ? !i.tier : i.tier === v.tier)) && (!v.andar || i.andar === +v.andar) && (!v.nivel || i.nivel <= +v.nivel) && t.every((w) => texto.get(i).includes(w))).sort(ORDEM[v.ordem] || ORDEM[""]);
    $("#grade").innerHTML = l.slice(0, mostrando).map(azulejo).join("");
    $("#conta").textContent = `${plural(l.length, "peça", "peças")}${tipo && tipo !== "arma" ? ` em ${ESPACO[tipo] ? ESPACO[tipo][1].toLowerCase() : tipo}` : ""}${l.length > mostrando ? `, mostrando ${mostrando}` : ""}`;
    $("#vazio").hidden = !!l.length; $("#mais").hidden = l.length <= mostrando;
    $("#limpar-tudo").hidden = !(tipo || Object.values(v).some(Boolean));
  }
  const limpar = () => { Object.values(f).forEach((e) => (e.value = "")); tipo = ""; ver(true); f.q.focus(); };
  Object.entries(f).forEach(([k, e]) => { e.value = p.get(k) || ""; if (e.selectedIndex < 0) e.value = ""; e.addEventListener(k === "q" ? "input" : "change", () => ver(true)); });
  $("#tipos").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { tipo = tipo === b.dataset.v ? "" : b.dataset.v; ver(true); } });
  $("#limpar").addEventListener("click", limpar); $("#limpar-tudo").addEventListener("click", limpar);
  $("#mais").addEventListener("click", () => { const n = mostrando; mostrando += POR_VEZ; ver(); $$("#grade a")[n]?.focus({ preventScroll: true }); });
  ver();

  const v = (n) => String(n).replace(".", ",");
  $("#golpes").innerHTML = `${cab("Como cada arma bate")}<table class="tabela tabela--num"><thead><tr>${["Tipo", "Golpes", "Dano por golpe", "Golpe final", "Sequência", "Alcance", "Tempo (s)", "Movimento"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${armas.tipos.map((t) => `<tr><th scope="row">${esc(t.nome)}</th>${[["Golpes", t.hits], ["Dano por golpe", t.porHit], ["Golpe final", t.finisher], ["Sequência", t.total], ["Alcance", t.alcance], ["Tempo (s)", t.swing]].map(([r, n]) => `<td data-r="${r}">${v(n)}</td>`).join("")}<td data-r="Movimento">${esc(t.mov.replace("finisher", "golpe final"))}</td></tr>`).join("")}</tbody></table><p class="nota">${esc(armas.obsTipos)}</p>`;
  $("#rolls").innerHTML = `${cab("Tiers e rolls")}<div class="duas duas--topo"><div class="leitura"><p>${esc(armas.tiers)}</p><p class="nota">${esc(armas.obsTierList)}</p></div><div><table class="tabela"><thead><tr><th scope="col">Roll</th><th scope="col">Faixa</th><th scope="col">Função sugerida</th></tr></thead><tbody>${armas.rolls.map((r) => `<tr><th scope="row">${esc(r.nome)}</th><td data-r="Faixa">${esc(r.faixa)}</td><td data-r="Função">${r.tags.map((t) => esc(arquetipo(config, t).curto)).join(", ")}</td></tr>`).join("")}</tbody></table><p class="nota">${semPendente(armas.obsRolls)} ${PENDENTE}</p></div></div>`;
  if (/^#(golpes|rolls)$/.test(location.hash)) $(location.hash).scrollIntoView();
}
