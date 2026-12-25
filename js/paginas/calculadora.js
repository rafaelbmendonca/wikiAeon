import { $, esc, slug, plural, copiar, toast, lerVarios, parametros } from "../nucleo.js";
import { dl, linha, linhas, simbolo } from "../interface.js";
import { linkCalc } from "../detalhes.js";

export default async function () {
  const { classes, stats, config, racas } = await lerVarios("classes", "stats", "config", "racas"), p = parametros();
  $("#lista-stats").innerHTML = linhas(stats.map((s) => linha("stat", s.id, s.nome, esc(s.original), `A cada 10 pontos: ${esc(s.por10)}`)));
  $("#nota-nivel").textContent = config.nivelMaximoNota;
  $("#lista-racas").innerHTML = linhas(racas.map((r) => linha("raca", slug(r.nome), r.nome, esc(r.chance), esc(r.bonus))));
  if (/^#(stats|racas)$/.test(location.hash)) $(location.hash).scrollIntoView();

  const cl = $("#c-classe"), nv = $("#c-nivel"), pts = Object.fromEntries(stats.map((s) => [s.id, 0])), max = config.nivelMaximo;
  let nivel = Math.max(1, Math.min(max, parseInt(p.get("nivel"), 10) || max));
  cl.innerHTML = classes.map((c) => `<option value="${c.id}">${esc(c.cargo)}</option>`).join(""); nv.max = max; nv.value = nivel;
  if (classes.some((c) => c.id === p.get("classe"))) cl.value = p.get("classe");
  const classe = () => classes.find((c) => c.id === cl.value);
  const total = () => nivel * config.pontosPorNivel + (classe().stat ? 0 : Math.floor(nivel / config.jackBonus.aCadaNiveis) * config.jackBonus.pontos);
  const cap = (id) => (classe().stat === id ? config.capTraco : config.capPadrao);
  const soma = () => Object.values(pts).reduce((a, b) => a + b, 0);
  $("#c-stats").innerHTML = stats.map((s) => `<div class="st" data-s="${s.id}"><label for="r-${s.id}"><b>${esc(s.nome)}</b> <small></small></label><output for="r-${s.id}">0</output>
    <div class="st__c"><button class="redondo" type="button" data-d="-5" aria-label="Tirar 5 de ${esc(s.nome)}">−</button><input type="range" id="r-${s.id}" min="0" value="0"><button class="redondo" type="button" data-d="5" aria-label="Pôr 5 em ${esc(s.nome)}">+</button></div></div>`).join("");

  const ver = () => { // atualiza no lugar, para não interromper quem está arrastando
    const t = total(), u = soma();
    $("#c-livres").textContent = t - u; $("#c-total").textContent = `${t - u === 1 ? "ponto livre" : "pontos livres"}, ${u} de ${t} usados`;
    $("#c-simbolo").innerHTML = simbolo(cl.value, "marca-dagua");
    stats.forEach((s) => {
      const e = $(`[data-s="${s.id}"]`), r = $("input", e), v = pts[s.id], tr = classe().stat === s.id;
      r.max = cap(s.id); r.value = v; r.style.setProperty("--p", `${(v / cap(s.id)) * 100}%`); $("output", e).textContent = v;
      $("small", e).textContent = `${s.original}, até ${cap(s.id)}${tr ? ", stat da profissão" : ""}`; e.classList.toggle("st--t", tr);
      $("[data-d='-5']", e).disabled = v === 0; $("[data-d='5']", e).disabled = v >= cap(s.id) || t - u <= 0;
    });
    const h = stats.flatMap((s) => s.marcos.filter((m) => m.pontos <= pts[s.id]).map((m) => [`${esc(s.original)} ${m.pontos}`, `<b>${esc(m.nome)}</b>${esc(m.efeito)}`]));
    const inatas = stats.reduce((a, s) => a + s.desbloqueios.filter(([x]) => x <= pts[s.id]).length, 0);
    $("#c-hab").innerHTML = (h.length ? dl(h) : "<p>Chegue a 25 pontos em um stat para liberar a primeira habilidade.</p>") + (inatas ? `<p>Também libera ${plural(inatas, "memória inata", "memórias inatas")}, que ocupam capacidade.</p>` : "");
  };
  const por = (id, v) => { const livre = total() - soma() + pts[id]; pts[id] = Math.max(0, Math.min(v || 0, cap(id), livre)); };
  const ajustar = () => { stats.forEach((s) => (pts[s.id] = Math.min(pts[s.id], cap(s.id)))); let ex = soma() - total(); for (const s of [...stats].reverse()) { if (ex <= 0) break; const x = Math.min(pts[s.id], ex); pts[s.id] -= x; ex -= x; } };
  const zerar = () => stats.forEach((s) => (pts[s.id] = 0));
  const ordenar = () => [...stats].sort((x, y) => (y.id === classe().stat) - (x.id === classe().stat)).forEach((s) => $("#c-stats").append($(`[data-s="${s.id}"]`)));
  $("#c-stats").addEventListener("input", (e) => { por(e.target.closest(".st").dataset.s, +e.target.value); ver(); });
  $("#c-stats").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (!b) return; const id = b.closest(".st").dataset.s; por(id, pts[id] + +b.dataset.d); ver(); });
  cl.addEventListener("change", () => { ajustar(); ordenar(); ver(); });
  nv.addEventListener("input", () => { nivel = Math.max(1, Math.min(max, parseInt(nv.value, 10) || 1)); ajustar(); ver(); });
  nv.addEventListener("blur", () => (nv.value = nivel));
  $("#c-foco").addEventListener("click", () => { const s = classe().stat; if (!s) { toast("Mestre dos truques não tem stat de profissão"); return; } zerar(); por(s, config.capTraco); ver(); });
  $("#c-zerar").addEventListener("click", () => { zerar(); ver(); });
  $("#c-copiar").addEventListener("click", () => {
    const c = classe(), com = stats.filter((s) => pts[s.id]), h = stats.flatMap((s) => s.marcos.filter((m) => m.pontos <= pts[s.id]).map((m) => m.nome));
    const link = linkCalc(c.id, Object.fromEntries(com.map((s) => [s.original, pts[s.id]]))) + (nivel === max ? "" : `&nivel=${nivel}`);
    copiar([`**${c.cargo} (${c.traco}), nível ${nivel}**`, `Stats: ${com.map((s) => `${s.original} ${pts[s.id]}`).join(" / ") || "nenhum ponto"} (${soma()} de ${total()})`, h.length && `Habilidades: ${h.join(", ")}`, new URL(link, location.href).href].filter(Boolean).join("\n"));
  });
  ordenar();
  if (p.get("d")) p.get("d").split(",").forEach((x) => { const [k, v] = x.split(":"), s = stats.find((y) => y.original === k); if (s) por(s.id, parseInt(v, 10)); });
  else if (p.get("classe") && classe().stat) por(classe().stat, config.capTraco);
  ver();
}
