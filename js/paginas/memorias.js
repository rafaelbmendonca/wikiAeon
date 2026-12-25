import { $, esc, norm, slug, plural, lista, lerVarios, lerAndares, parametros, trocarParametros } from "../nucleo.js";
import { ref, chip, linha, linhas, cab, dl, PENDENTE, arquetipo, esqLinhas } from "../interface.js";
import { escolha } from "../cartoes.js";

const semSufixo = (x) => x.replace(/ \([A-Z]\)$/, "");
export default async function () {
  $("#lista").innerHTML = esqLinhas(8);
  const [{ memorias, config }, ands] = await Promise.all([lerVarios("memorias", "config"), lerAndares()]), p = parametros(), q = $("#m-q");
  // Quem derruba cada memória, juntando todos os andares.
  const onde = new Map(), somar = (n, t) => onde.set(n, [...(onde.get(n) || []), t]);
  ands.forEach((a) => { a.memorias.forEach((m) => m.de.forEach((d) => somar(m.nome, `${d}, andar ${a.numero}`))); a.memoriasQualquerMonstro.forEach((n) => somar(n, `qualquer monstro do andar ${a.numero}`)); });
  const cai = (n) => { const l = onde.get(n); return l ? `Cai de ${esc(l.slice(0, 2).join(" e "))}${l.length > 2 ? ` e mais ${l.length - 2}` : ""}` : ""; };
  const nomes = new Set(memorias.lista.map((m) => m.nome)), sem = [...onde.keys()].filter((n) => !nomes.has(n)).sort((a, b) => a.localeCompare(b));
  const rank = (memorias.regras.find((r) => /^Rank máximo/.test(r)) || ""), teto = Object.fromEntries([...rank.matchAll(/([A-Z]) (\d+)/g)].map((m) => [m[1], m[2]]));

  const ver = (mudou) => {
    const f = filtro(), t = norm(q.value).split(/\s+/).filter(Boolean); if (mudou) trocarParametros({ q: q.value.trim(), funcao: f });
    const l = memorias.lista.filter((m) => (!f || m.tags.includes(f)) && t.every((w) => norm(`${m.nome} ${m.efeito} ${m.categoria} ${cai(m.nome)}`).includes(w)));
    const s = f ? [] : sem.filter((n) => t.every((w) => norm(`${n} ${cai(n)}`).includes(w)));
    $("#lista").innerHTML = ["Z", "S", "A", "B", "C"].map((k) => { const g = l.filter((m) => m.tier === k); if (!g.length) return "";
      return `<section class="patamar"><div><h2 class="tier tier--g tier--${k.toLowerCase()}"><span class="sr">Tier </span>${k}</h2>${teto[k] ? `<p>Rank máximo ${teto[k]}</p>` : ""}</div><ul>${g.map((m) => { const c = cai(m.nome);
        return `<li><h3>${m.categoria === "Skill" ? esc(m.nome) : `<a ${ref("memoria", slug(m.nome))}>${esc(m.nome)}</a>`}</h3><p class="leitura">${esc(m.efeito)}</p><p class="k">${esc(m.categoria)}, ${lista(m.tags.map((x) => arquetipo(config, x).curto.toLowerCase()))}${c ? `<br>${c}` : ""}</p></li>`; }).join("")}</ul></section>`; }).join("");
    $("#sem").innerHTML = s.length ? `${cab("Caem no jogo, efeito a confirmar")}<p class="leitura apoio">Sabemos quem derruba, mas a fonte não explica o efeito. Se você tem uma delas, conte para a staff no Discord.</p>${linhas(s.map((n) => linha("memoria", slug(n), n, "", cai(n))), "linhas--col")}` : "";
    $("#m-conta").textContent = l.length + s.length ? `${plural(l.length + s.length, "memória", "memórias")}` : ""; $("#m-vazio").hidden = !!(l.length + s.length);
  };
  $("#m-filtro").innerHTML = chip("", "Todas") + config.arquetipos.filter((a) => memorias.lista.some((m) => m.tags.includes(a.id))).map((a) => chip(a.id, esc(a.curto))).join("");
  const filtro = escolha($("#m-filtro"), () => ver(true)); q.value = p.get("q") || ""; filtro(p.get("funcao") || ""); if (!$("#m-filtro [aria-pressed=true]")) filtro("");
  q.addEventListener("input", () => ver(true)); q.form.addEventListener("submit", (e) => e.preventDefault());
  $("#m-limpar").addEventListener("click", () => { q.value = ""; filtro(""); ver(true); q.focus(); });
  ver();
  $("#regras-memorias").innerHTML = `${cab("Como funciona")}<div class="duas duas--topo"><ul class="linhas leitura">${memorias.regras.map((r) => `<li><p>${esc(r)}</p></li>`).join("")}</ul><div><h3>Conjuntos</h3>${dl(memorias.sets.map((s) => [esc(s.nome), `<b>${esc(s.chefe.replace(/ \(Floor (\d+)\)/, ", andar $1"))}</b>${s.pecas.length ? s.pecas.map((x) => `<a ${ref("memoria", slug(semSufixo(x)))}>${esc(x)}</a>`).join(", ") : "Peças não listadas na fonte."}`]))}<p class="nota">${esc(memorias.obsSets.replace(/ ?Pendente de validação\.?/i, ""))} ${PENDENTE}</p></div></div>`;
}
