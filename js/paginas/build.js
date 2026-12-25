import { $, esc, slug, plural, copiar, lerVarios, parametros, trocarParametros } from "../nucleo.js";
import { simbolo, ref, selo, PENDENTE, cab, chip, linha, linhas, memoria, arquetipo, pintar, esqLinhas, claro } from "../interface.js";
import { ESPACO, ROLLS, TIPOS_ARMA, figura, nomeEspaco, bonusTxt, valor, resumo, ondeCurto, pecasFixas, aceitaEscudo, somar, textoConjunto, textoArma, linkBuild, pecaCapa } from "../pecas.js";
import { escolha } from "../cartoes.js";
import { linkCalc } from "../detalhes.js";

export default async function () {
  $("#corpo").innerHTML = `<div class="duas">${esqLinhas(8)}${esqLinhas(5)}</div>`;
  const { builds, classes, config, memorias, equipamentos: eq, conjuntos: cj, stats } = await lerVarios("builds", "classes", "config", "memorias", "equipamentos", "conjuntos", "stats"), p = parametros();
  const b = builds.find((x) => x.id === (p.get("id") || p.get("build")));
  if (!b) { document.title = "Build não encontrada · AEON Wiki"; $("#heroi").innerHTML = '<h1>Build não encontrada</h1><p class="leitura">Este link aponta para uma build que não existe mais na wiki.</p>'; $("#corpo").innerHTML = '<p class="sec"><a class="btn" href="builds.html">Ver todas as builds</a></p>'; return; }
  const c = classes.find((x) => x.id === b.classe), f = arquetipo(config, b.arquetipos[0]), por = new Map(eq.map((i) => [i.nome, i])), con = cj.builds[b.id], alt = b.tipo === "alternativa";
  const NIVEIS = con ? Object.keys(con.niveis) : [], max = String(config.nivelMaximo); let nv = NIVEIS.includes(p.get("nivel")) ? p.get("nivel") : NIVEIS[NIVEIS.length - 1] || max;
  document.title = `${b.nome} · AEON Wiki`;
  const sec = $("#cor"); sec.style.setProperty("--cor", f.cor); sec.style.setProperty("--sobre", `var(--${claro(f.cor) ? "tinta" : "branco"})`);
  $("#marca").innerHTML = simbolo(b.classe, "marca-dagua");
  $("#heroi").innerHTML = `<h1>${esc(b.nome)}</h1><p class="leitura">${esc(c.resumo)}</p><p class="heroi-build__k"><a ${ref("classe", c.id)} data-titulo="${esc(c.cargo)}">${esc(c.cargo)}</a>, ${alt ? "com pontos divididos" : "com foco na profissão"}. ${textoArma(cj, b.id)}.</p>
    <div class="acoes"><button class="btn btn--sobre" type="button" id="copiar">Copiar build</button><a class="btn btn--linha" href="${linkCalc(b.classe, b.pontos.distribuicao)}">Abrir na calculadora</a></div>`;

  // ---------- partes que não mudam com o nível ----------
  const cartaoMem = (n) => memoria(n, memorias.lista.find((x) => x.nome === n));
  const marcos = b.marcosChave.map((m) => `<li>${esc(m).replace(/^([\d/]+):? /, "<b>$1</b>")}</li>`).join("");
  const rel = b.relacionadas.map((r) => builds.find((x) => x.id === r)).filter(Boolean);
  const fixas = `${b.memorias.length || b.memoriasComunidade.length ? `<section class="sec">${cab("Memórias desta build", "Todas as memórias", "memorias.html")}${b.memorias.length ? `<ul class="mems">${b.memorias.map(cartaoMem).join("")}</ul>` : '<p class="leitura apoio">A wiki ainda não tem memórias indicadas para esta build.</p>'}${b.memoriasComunidade.length ? `<h3 class="vista">Vistas em builds da comunidade</h3><ul class="mems">${b.memoriasComunidade.map(cartaoMem).join("")}</ul>` : ""}</section>` : ""}
    <div class="duas sec duas--topo"><section>${cab("Raça")}${b.raca.length ? linhas(b.raca.map((r) => linha("raca", slug(r.nome), r.nome, "", `${esc([r.motivo, r.obs].filter(Boolean).join(". "))} ${r.status === "pendente" ? PENDENTE : ""}`))) : '<p class="leitura apoio">Nenhuma raça indicada.</p>'}</section>
    <section>${cab("Arma e rolls")}<p class="leitura">${esc(b.arma.texto)} ${b.arma.status === "pendente" && !/pendente/i.test(b.arma.texto) ? PENDENTE : ""}</p>${b.rolls.length ? `<p class="leitura">Rolls para procurar: ${b.rolls.map(esc).join(", ")}.</p>` : ""}${b.notas.map((n) => `<p class="leitura">${esc(n)}</p>`).join("")}${b.comunidade ? `<p class="nota">Baseada em "${esc(b.comunidade.titulo)}". ${esc(b.comunidade.resumo)}</p>` : ""}<p class="nota">Origem: ${selo(config, b.status)}</p></section></div>
    ${rel.length ? `<p class="outra">${alt ? "Prefere concentrar os pontos?" : "Quer dividir os pontos?"} ${rel.map((r) => `<a class="btn" href="${linkBuild(r.id, nv === max ? "" : nv)}">Ver ${esc(r.nome)}</a>`).join("")}</p>` : ""}`;

  // ---------- equipamento, muda com o nível ----------
  $("#corpo").innerHTML = `${con ? `<div class="fase"><b id="r-fase">Seu nível</b><div class="chips" id="fase" role="group" aria-labelledby="r-fase">${NIVEIS.map((n) => chip(n, n, n === nv)).join("")}</div><span class="selo ${con.status === "pendente" ? "selo--pendente" : ""}">${con.status === "pendente" ? "Sugestão pelos bônus, falta validar" : esc(config.status[con.status].rotulo)}</span></div><div id="conjunto"></div>` : '<p class="leitura apoio sec">Esta build ainda não tem equipamento sugerido.</p>'}${fixas}`;

  function pontos() {
    // Foco: todos os pontos que o nível dá. Pontos divididos: a divisão é pensada para o nível máximo.
    const d = alt ? b.pontos.distribuicao : { [Object.keys(b.pontos.distribuicao)[0]]: +nv * config.pontosPorNivel };
    return `<h2>Pontos no nível ${alt ? max : nv}</h2>${Object.entries(d).map(([k, v]) => { const s = stats.find((x) => x.original === k); return `<div class="barra barra--forte"><a ${ref("stat", s.id)} data-titulo="${esc(s.nome)}">${esc(k)}</a><span class="barra__t" aria-hidden="true"><i style="width:${v}%"></i></span><b>${v}</b></div>`; }).join("")}${marcos ? `<ul class="marcos">${marcos}</ul>` : ""}`;
  }
  function ver() {
    const capa = pecaCapa(b, cj, por, nv);
    $("#peca").innerHTML = `<a ${ref("item", slug(capa.nome))} data-titulo="${esc(capa.nome)}">${figura(capa, "").replace('loading="lazy"', "")}<span><b>${esc(capa.nome)}</b><span>${ondeCurto(capa, true)}</span></span></a>`;
    if (!con) return;
    const n = con.niveis[nv], pri = con.prioridade, comEscudo = aceitaEscudo(cj, con.tiposArma);
    const maior = (t) => eq.filter((x) => x.tipo === t && x.nivel <= +nv && !x.evento && x.ataque).sort((x, y) => y.ataque - x.ataque)[0];
    const porqueArma = (i) => { const m = maior(i.tipo); return i.ataque >= m.ataque ? "Maior ataque do tipo neste nível" : `${m.ataque - i.ataque} de ataque a menos que ${esc(m.nome)}, compensado ${ROLLS[i.tier] ? `por ${plural(ROLLS[i.tier], "stat extra", "stats extras")} do tier ${i.tier}` : "pelos bônus"}`; };
    const vaga = (i, rot, motivo = "", reserva = null, obs = "") => `<li class="vaga"><a ${ref("item", slug(i.nome))} data-titulo="${esc(i.nome)}"><span class="placa ${i.tier === "Z" ? "placa--z" : ""}">${figura(i)}</span><span><span class="k">${esc(rot)}${i.nivel ? `, nv ${i.nivel}` : ""}</span><b>${esc(i.nome)}</b><span class="vaga__b">${i.espaco === "arma" ? `${resumo(i)}${i.bonus ? `, ${bonusTxt(i, 99, pri)}` : ""}` : bonusTxt(i, 99, pri) || "Sem bônus"}</span><span class="k">${ondeCurto(i, true)}</span>${motivo ? `<span class="k">${motivo}</span>` : ""}</span></a>${obs ? `<p class="k">${obs}</p>` : ""}${reserva ? `<p class="k">Enquanto não cai: <a ${ref("item", slug(reserva.nome))} data-titulo="${esc(reserva.nome)}">${esc(reserva.nome)}</a>, ${ondeCurto(reserva)}</p>` : ""}</li>`;
    const semBonus = (i) => (Object.keys(i.bonus || {}).some((k) => pri.includes(k)) ? "" : "Sem bônus da build neste espaço, vale a peça mais resistente");
    const semTipo = con.tiposArma.filter((t) => !n.arma.some((x) => por.get(x).tipo === t)), poucas = con.tiposArma.length <= 2;
    const armas = `<section>${cab(n.arma.length > 1 ? "Armas" : "Arma")}<p class="leitura apoio">${con.obsArma ? esc(con.obsArma) : con.tiposArma.length === TIPOS_ARMA.length ? "O tipo ideal ainda não foi validado. Escolha o que você prefere jogar." : "A melhor de cada tipo para este nível."}</p><ul class="vagas">${n.arma.map((x) => vaga(por.get(x), por.get(x).tipo, porqueArma(por.get(x)))).join("")}</ul>${semTipo.length ? `<p class="nota">Ainda não existe ${semTipo.join(" nem ")} até o nível ${nv}.</p>` : ""}</section>`;
    const armadura = `<section>${cab("Equipamento")}<ul class="vagas">${[...pecasFixas(n), ...(n.escudo ? [["escudo", n.escudo]] : [])].map(([e, x]) => vaga(por.get(x), ESPACO[e][0], semBonus(por.get(x)), n.reserva?.[e] ? por.get(n.reserva[e]) : null, e === "escudo" && comEscudo.length < con.tiposArma.length ? `Só com ${cj.escudoCom.slice(0, -1).join(", ")} ou ${cj.escudoCom.slice(-1)}` : "")).join("")}</ul></section>`;
    $("#conjunto").innerHTML = `<div class="menu-build"><div>${poucas ? armas + armadura : armadura + armas}</div>
      <aside class="painel">${pontos()}<h2>O conjunto soma</h2><dl class="soma">${somar(n, por, pri).map(([k, v]) => `<div class="${pri.includes(k) ? "soma--pri" : ""}"><dt>${esc(k)}</dt><dd>${valor(k, v)}</dd></div>`).join("")}</dl><p>Sem contar arma e escudo. Em destaque, o que a build procura: ${pri.map(esc).join(", ")}.</p><button class="btn btn--branco" type="button" id="copiar-conj">Copiar conjunto</button><details><summary>Como escolhemos</summary><p>${esc(cj.criterio)}</p></details></aside></div>
      <section class="sec">${cab("Opção do evento de Natal")}${n.evento ? `<p class="leitura apoio">Peças do andar 35, que dependem do evento. Podem substituir as de cima.${nv === "40" ? " As de nível 30 também têm versão de nível 40, mas a fonte só publica os números da versão 30." : ""}</p><ul class="vagas vagas--3">${n.evento.map((x) => vaga(por.get(x), nomeEspaco(por.get(x)))).join("")}</ul>` : `<p class="leitura apoio">Existem versões de nível 10 e 20 dessas peças, mas a fonte só publica os números das versões de nível 30 e 40. ${PENDENTE}</p>`}</section>`;
    $("#copiar-conj").addEventListener("click", () => copiar([`**${b.nome}, equipamento no nível ${nv}** (sugestão pelos bônus)`, `Prioridade: ${pri.join(", ")}`, textoConjunto(cj, b.id, nv), new URL(linkBuild(b.id, nv), location.href).href].join("\n")));
  }
  if (con) escolha($("#fase"), (v) => { nv = v; trocarParametros({ id: b.id, nivel: nv }); ver(); });
  ver();
  $("#copiar").addEventListener("click", () => copiar([`**${b.nome}** (${c.cargo} / ${c.traco})`, `Pontos: ${b.pontos.foco}`, `Marcos: ${b.marcosChave.join(" · ")}`,
    b.raca.length && `Raça: ${b.raca.map((r) => `${r.nome} (${r.motivo})`).join(" ou ")}`, b.memorias.length && `Memórias: ${b.memorias.join(", ")}`,
    con && `Equipamento no nível ${max} (sugestão pelos bônus)\n${textoConjunto(cj, b.id, max)}`, b.rolls.length && `Rolls: ${b.rolls.join(", ")}`, `Status: ${config.status[b.status].rotulo}`, new URL(linkBuild(b.id), location.href).href].filter(Boolean).join("\n")));
}
