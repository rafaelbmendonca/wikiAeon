/* AEON Wiki — toda a interface é gerada a partir dos arquivos em /data.
   Para atualizar conteúdo, edite os JSONs; este arquivo não precisa mudar. */
(function () {
  "use strict";

  const ARQUIVOS = ["config", "classes", "stats", "builds", "memorias", "equipamentos", "racas", "armas", "regras"];
  const D = {};
  const estado = { arquetipo: "", classe: "" };
  const calc = { classe: "", nivel: 40, pontos: {} };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  async function carregar() {
    const res = await Promise.all(ARQUIVOS.map((n) => fetch(`data/${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`Falha ao carregar data/${n}.json`);
      return r.json();
    })));
    ARQUIVOS.forEach((n, i) => (D[n] = res[i]));
  }

  // ---------- utilidades de dados ----------
  const statPorId = (id) => D.stats.find((s) => s.id === id);
  const classePorId = (id) => D.classes.find((c) => c.id === id);
  const arqNome = (id) => (D.config.arquetipos.find((a) => a.id === id) || {}).nome || id;
  const memoria = (nome) => D.memorias.lista.find((m) => m.nome === nome);
  const equipItem = (nome) => {
    for (const g of D.equipamentos) { const it = g.itens.find((i) => i.nome === nome); if (it) return it; }
    return null;
  };
  const statRotulo = (s) => (s ? `${s.nome} (${s.original})` : "—");

  function selo(status) {
    const s = D.config.status[status];
    if (!s) return "";
    return `<span class="selo selo--${esc(status)}" title="${esc(s.descricao)}">${esc(s.rotulo)}</span>`;
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2200);
  }

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); toast("Copiado!"); }
    catch {
      const ta = document.createElement("textarea"); ta.value = texto; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Copiado!"); } catch { toast("Não foi possível copiar"); }
      ta.remove();
    }
  }

  // ---------- config ----------
  function aplicarConfig() {
    $$("[data-bind]").forEach((el) => (el.textContent = D.config[el.dataset.bind] ?? ""));
    $$("[data-bind-href]").forEach((el) => (el.href = D.config[el.dataset.bindHref] ?? "#"));
    document.title = `${D.config.nomeServidor} · Wiki de builds`;
  }

  // ---------- hero ----------
  function renderAtalhos() {
    $("#atalhos").innerHTML = D.config.arquetipos.map((a) => {
      const n = D.builds.filter((b) => b.arquetipos.includes(a.id)).length;
      return `<button type="button" class="atalho" data-arq="${esc(a.id)}"><strong>${esc(a.nome)}</strong><span>${n} build${n === 1 ? "" : "s"}</span></button>`;
    }).join("");
    $$("#atalhos .atalho").forEach((b) => b.addEventListener("click", () => {
      estado.arquetipo = b.dataset.arq; estado.classe = ""; $("#filtro-classe").value = "";
      renderFiltros(); renderBuilds(); $("#builds").scrollIntoView();
    }));
  }

  // ---------- classes ----------
  function renderClasses() {
    $("#lista-classes").innerHTML = D.classes.map((c) => {
      const s = statPorId(c.stat);
      const marcos = s ? s.marcos.map((m) => `<li><b>${m.pontos}</b> ${esc(m.nome)}</li>`).join("") : "";
      return `<article class="card" id="classe-${esc(c.id)}">
        <h3><span class="card__simbolo" aria-hidden="true">${esc(c.simbolo)}</span>${esc(c.cargo)}</h3>
        <p class="card__meta">Traço: ${esc(c.traco)} · Stat: ${esc(statRotulo(s))} · Limite ${c.cap}</p>
        <p>${esc(c.resumo)}</p>
        <p><span class="item-nome">${esc(c.habilidade.nome)}:</span> ${esc(c.habilidade.efeito)}</p>
        ${marcos ? `<ul class="lista-regras">${marcos}</ul>` : ""}
        <div>${c.arquetipos.map((a) => `<span class="tag">${esc(arqNome(a))}</span>`).join("")}</div>
        <div class="card__rodape">
          <button class="btn btn--fantasma btn--mini" data-ver-classe="${esc(c.id)}" type="button">Ver builds</button>
          <button class="btn btn--fantasma btn--mini" data-calc-classe="${esc(c.id)}" type="button">Abrir na calculadora</button>
        </div>
      </article>`;
    }).join("");
    $$("[data-ver-classe]").forEach((b) => b.addEventListener("click", () => {
      estado.classe = b.dataset.verClasse; estado.arquetipo = ""; $("#filtro-classe").value = estado.classe;
      renderFiltros(); renderBuilds(); $("#builds").scrollIntoView();
    }));
    $$("[data-calc-classe]").forEach((b) => b.addEventListener("click", () => {
      $("#calc-classe").value = b.dataset.calcClasse; calc.classe = b.dataset.calcClasse; aplicarFoco(); $("#calculadora").scrollIntoView();
    }));
  }

  // ---------- builds ----------
  function renderFiltros() {
    const chips = [{ id: "", nome: "Todos" }, ...D.config.arquetipos];
    $("#filtro-arquetipo").innerHTML = chips.map((a) =>
      `<button type="button" class="chip" data-arq="${esc(a.id)}" aria-pressed="${estado.arquetipo === a.id}">${esc(a.nome)}</button>`).join("");
    $$("#filtro-arquetipo .chip").forEach((c) => c.addEventListener("click", () => { estado.arquetipo = c.dataset.arq; renderFiltros(); renderBuilds(); }));
  }

  function preencherSelectClasse() {
    const sel = $("#filtro-classe");
    sel.insertAdjacentHTML("beforeend", D.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.cargo)}</option>`).join(""));
    sel.addEventListener("change", () => { estado.classe = sel.value; renderBuilds(); });
    $("#legenda").innerHTML = "Selos: " + ["servidor", "wiki", "pendente"].map(selo).join("") + `<span class="selo selo--comunidade">Comunidade</span>`;
  }

  function listaMemorias(nomes) {
    return nomes.map((n) => {
      const m = memoria(n);
      return `<li><span class="item-nome">${esc(n)}</span>${m ? ` <span class="tag">${esc(m.tier)}</span><br><span class="item-efeito">${esc(m.efeito)}</span>` : ""}</li>`;
    }).join("");
  }

  function listaEquip(nomes) {
    return nomes.map((n) => {
      const it = equipItem(n);
      return `<li><span class="item-nome">${esc(n)}</span>${it ? ` <span class="item-efeito">(${esc(it.slot)}${it.nivel ? `, Nv ${it.nivel}` : ""}): ${esc(it.bonus)}</span>` : ""}</li>`;
    }).join("");
  }

  function buildCard(b) {
    const c = classePorId(b.classe);
    const regraServidor = c && c.stat;
    const bloco = (titulo, conteudo) => conteudo ? `<div class="build__bloco"><h4>${titulo}</h4>${conteudo}</div>` : "";
    const racas = b.raca.length ? `<ul>${b.raca.map((r) =>
      `<li><span class="item-nome">${esc(r.nome)}</span>: ${esc(r.motivo)} ${r.status !== "wiki" ? selo(r.status) : ""}${r.obs ? `<br><span class="item-efeito">${esc(r.obs)}</span>` : ""}</li>`).join("")}</ul>` : "";
    return `<article class="card build" id="build-${esc(b.id)}">
      <div class="build__topo">
        <div>
          <h3><span class="card__simbolo" aria-hidden="true">${esc(c ? c.simbolo : "")}</span>${esc(b.nome)}</h3>
          <div class="build__classe">${esc(c ? `${c.cargo} (${c.traco})` : "")}</div>
        </div>
        ${selo(b.status)}
      </div>
      <div>${b.arquetipos.map((a) => `<span class="tag">${esc(arqNome(a))}</span>`).join("")}</div>
      <div class="build__foco">
        <strong>Pontos:</strong> ${esc(b.pontos.foco)} ${regraServidor ? selo("servidor") : ""}
        <div class="item-efeito">${esc(b.pontos.depois)}</div>
      </div>
      ${bloco("Marcos-chave", `<ul>${b.marcosChave.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`)}
      ${bloco("Raça", racas)}
      ${bloco("Memórias", b.memorias.length ? `<ul>${listaMemorias(b.memorias)}</ul>` : "")}
      <details>
        <summary>Mais detalhes</summary>
        ${bloco("Arma", `<p>${esc(b.arma.texto)} ${b.arma.status !== "wiki" ? selo(b.arma.status) : ""}</p>`)}
        ${bloco("Equipamento", b.equipamento.length ? `<ul>${listaEquip(b.equipamento)}</ul>` : "")}
        ${bloco("Rolls de arma", b.rolls.length ? `<p>${b.rolls.map((r) => `<span class="tag">${esc(r)}</span>`).join("")}</p>` : "")}
        ${bloco("Memórias vistas na comunidade", b.memoriasComunidade.length ? `<p>${b.memoriasComunidade.map((r) => `<span class="tag">${esc(r)}</span>`).join("")}</p><p class="item-efeito">Efeito não confirmado na wiki. Pendente de validação.</p>` : "")}
        ${bloco("Observações", b.notas.length ? `<ul>${b.notas.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "")}
        ${b.comunidade ? bloco("Referência da comunidade", `<p><span class="selo selo--comunidade">Comunidade</span> <span class="item-nome">${esc(b.comunidade.titulo)}</span><br><span class="item-efeito">${esc(b.comunidade.resumo)}</span></p>`) : ""}
      </details>
      <div class="card__rodape">
        <button class="btn btn--primario btn--mini" data-copiar="${esc(b.id)}" type="button">Copiar build</button>
        ${regraServidor ? `<button class="btn btn--fantasma btn--mini" data-calc-classe="${esc(b.classe)}" type="button">Abrir na calculadora</button>` : ""}
      </div>
    </article>`;
  }

  function textoBuild(b) {
    const c = classePorId(b.classe);
    const linhas = [
      `**${b.nome}** (${c ? `${c.cargo} / ${c.traco}` : ""})`,
      `Arquétipos: ${b.arquetipos.map(arqNome).join(", ")}`,
      `Pontos: ${b.pontos.foco}`,
      `Marcos: ${b.marcosChave.join(" · ")}`
    ];
    if (b.raca.length) linhas.push(`Raça: ${b.raca.map((r) => `${r.nome} (${r.motivo})`).join(" ou ")}`);
    if (b.memorias.length) linhas.push(`Memórias: ${b.memorias.join(", ")}`);
    if (b.equipamento.length) linhas.push(`Equipamento: ${b.equipamento.join(", ")}`);
    if (b.rolls.length) linhas.push(`Rolls: ${b.rolls.join(", ")}`);
    linhas.push(`Status: ${D.config.status[b.status].rotulo}`);
    linhas.push(`Fonte: ${location.href.split("#")[0]}#build-${b.id}`);
    return linhas.join("\n");
  }

  function renderBuilds() {
    const lista = D.builds.filter((b) =>
      (!estado.arquetipo || b.arquetipos.includes(estado.arquetipo)) && (!estado.classe || b.classe === estado.classe));
    $("#lista-builds").innerHTML = lista.map(buildCard).join("");
    $("#builds-vazio").hidden = lista.length > 0;
    $$("#lista-builds [data-copiar]").forEach((btn) => btn.addEventListener("click", () => {
      copiar(textoBuild(D.builds.find((b) => b.id === btn.dataset.copiar)));
    }));
    $$("#lista-builds [data-calc-classe]").forEach((btn) => btn.addEventListener("click", () => {
      $("#calc-classe").value = btn.dataset.calcClasse; calc.classe = btn.dataset.calcClasse; aplicarFoco(); $("#calculadora").scrollIntoView();
    }));
  }

  // ---------- calculadora ----------
  function totalPontos() {
    const c = classePorId(calc.classe);
    let t = calc.nivel * D.config.pontosPorNivel;
    if (c && c.stat === null) t += Math.floor(calc.nivel / D.config.jackBonus.aCadaNiveis) * D.config.jackBonus.pontos;
    return t;
  }
  const capDe = (statId) => { const c = classePorId(calc.classe); return c && c.stat === statId ? D.config.capTraco : D.config.capPadrao; };
  const usados = () => Object.values(calc.pontos).reduce((a, b) => a + b, 0);

  function iniciarCalc() {
    const sel = $("#calc-classe");
    sel.innerHTML = D.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.cargo)} (${esc(c.traco)})</option>`).join("");
    calc.classe = D.classes[0].id;
    D.stats.forEach((s) => (calc.pontos[s.id] = 0));
    sel.addEventListener("change", () => { calc.classe = sel.value; limitarPontos(); renderCalc(); });
    $("#calc-nivel").addEventListener("input", (e) => {
      const n = Math.max(1, Math.min(D.config.nivelMaximo, parseInt(e.target.value, 10) || 1));
      calc.nivel = n; limitarPontos(); renderCalc();
    });
    $("#calc-nivel").addEventListener("blur", (e) => (e.target.value = calc.nivel));
    $("#calc-foco").addEventListener("click", aplicarFoco);
    $("#calc-zerar").addEventListener("click", () => { D.stats.forEach((s) => (calc.pontos[s.id] = 0)); renderCalc(); });
    $("#calc-copiar").addEventListener("click", () => copiar(textoCalc()));
    renderCalc();
  }

  function limitarPontos() {
    D.stats.forEach((s) => (calc.pontos[s.id] = Math.min(calc.pontos[s.id], capDe(s.id))));
    let excesso = usados() - totalPontos();
    for (const s of [...D.stats].reverse()) {
      if (excesso <= 0) break;
      const tira = Math.min(calc.pontos[s.id], excesso); calc.pontos[s.id] -= tira; excesso -= tira;
    }
  }

  function aplicarFoco() {
    const c = classePorId(calc.classe);
    D.stats.forEach((s) => (calc.pontos[s.id] = 0));
    if (c && c.stat) calc.pontos[c.stat] = Math.min(totalPontos(), D.config.capTraco);
    renderCalc();
    if (c && !c.stat) toast("Mestre dos truques não tem stat de profissão");
  }

  function definir(statId, valor) {
    const livre = totalPontos() - usados() + calc.pontos[statId];
    calc.pontos[statId] = Math.max(0, Math.min(valor, capDe(statId), livre));
    renderCalc();
  }

  function renderCalc() {
    const c = classePorId(calc.classe);
    const total = totalPontos(), u = usados(), livre = total - u;
    $("#calc-resumo").innerHTML = `
      <div class="contador">Total <b>${total}</b></div>
      <div class="contador">Usados <b>${u}</b></div>
      <div class="contador ${livre > 0 ? "contador--alerta" : ""}">Livres <b>${livre}</b></div>`;

    $("#calc-stats").innerHTML = D.stats.map((s) => {
      const cap = capDe(s.id), v = calc.pontos[s.id], traco = c && c.stat === s.id;
      return `<div class="stat-linha ${traco ? "stat-linha--traco" : ""}">
        <div class="stat-linha__cab"><strong>${esc(statRotulo(s))}</strong><span>${traco ? "Stat do traço · " : ""}limite ${cap}</span></div>
        <div class="stat-linha__ctrl">
          <button class="passo" type="button" data-passo="${s.id}" data-d="-5" aria-label="Remover 5 de ${esc(s.nome)}">−</button>
          <input type="range" min="0" max="${cap}" step="1" value="${v}" data-range="${s.id}" aria-label="${esc(s.nome)}">
          <button class="passo" type="button" data-passo="${s.id}" data-d="5" aria-label="Adicionar 5 em ${esc(s.nome)}">+</button>
          <output>${v}</output>
        </div>
      </div>`;
    }).join("");
    $$("[data-range]").forEach((r) => r.addEventListener("input", () => definir(r.dataset.range, parseInt(r.value, 10))));
    $$("[data-passo]").forEach((b) => b.addEventListener("click", () => definir(b.dataset.passo, calc.pontos[b.dataset.passo] + parseInt(b.dataset.d, 10))));

    const habs = [];
    D.stats.forEach((s) => {
      const v = calc.pontos[s.id];
      s.marcos.filter((m) => m.pontos <= v).forEach((m) => habs.push(`<li><b>${esc(s.original)} ${m.pontos} · ${esc(m.nome)}</b>: ${esc(m.efeito)}</li>`));
      const inatas = (s.desbloqueios || []).filter(([p]) => p <= v).length;
      if (inatas) habs.push(`<li><b>${esc(s.original)}</b>: ${inatas} memória${inatas > 1 ? "s" : ""} inata${inatas > 1 ? "s" : ""} liberada${inatas > 1 ? "s" : ""} (custam capacidade)</li>`);
    });
    $("#calc-habilidades").innerHTML = habs.length ? habs.join("") : `<li class="vazio">Distribua pontos para ver as habilidades liberadas.</li>`;
  }

  function textoCalc() {
    const c = classePorId(calc.classe);
    const dist = D.stats.filter((s) => calc.pontos[s.id] > 0).map((s) => `${s.original} ${calc.pontos[s.id]}`).join(" / ") || "nenhum ponto";
    const marcos = D.stats.flatMap((s) => s.marcos.filter((m) => m.pontos <= calc.pontos[s.id]).map((m) => `${m.nome} (${s.original} ${m.pontos})`));
    return [`**${c.cargo} (${c.traco}) · Nível ${calc.nivel}**`, `Stats: ${dist} (${usados()}/${totalPontos()} pontos)`,
      marcos.length ? `Habilidades: ${marcos.join(", ")}` : ""].filter(Boolean).join("\n");
  }

  // ---------- mecânicas ----------
  function renderMecanicas() {
    $("#aba-stats").innerHTML = `<div class="tabela-wrap"><table>
      <thead><tr><th>Stat</th><th>A cada 10 pontos</th><th>25</th><th>50</th><th>75</th><th>100</th></tr></thead>
      <tbody>${D.stats.map((s) => `<tr><td><span class="item-nome">${esc(s.nome)}</span><br><span class="item-efeito">${esc(s.original)}</span></td>
        <td>${esc(s.por10)}</td>
        ${s.marcos.map((m) => `<td><span class="item-nome">${esc(m.nome)}</span>${m.status ? ` ${selo(m.status)}` : ""}<br><span class="item-efeito">${esc(m.efeito)}</span></td>`).join("")}</tr>`).join("")}
      </tbody></table></div>
      <p class="nota">Cada nível dá 2 pontos. Limite de 75 por stat, exceto o stat do seu traço (100). ${esc(statPorId("taming").obs)}</p>`;

    const m = D.memorias;
    $("#aba-memorias").innerHTML = `<ul class="lista-regras">${m.regras.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
      <div class="tabela-wrap"><table><thead><tr><th>Memória</th><th>Tier</th><th>Categoria</th><th>Efeito</th></tr></thead>
      <tbody>${m.lista.map((x) => `<tr><td class="item-nome">${esc(x.nome)}</td><td>${esc(x.tier)}</td><td>${esc(x.categoria)}</td><td>${esc(x.efeito)}</td></tr>`).join("")}</tbody></table></div>
      <h3 class="sub">Memory Sets</h3>
      <div class="tabela-wrap"><table><thead><tr><th>Set</th><th>Chefe</th><th>Peças conhecidas</th><th>Bônus 2/4 peças</th></tr></thead>
      <tbody>${m.sets.map((s) => `<tr><td class="item-nome">${esc(s.nome)}</td><td>${esc(s.chefe)}</td><td>${s.pecas.length ? esc(s.pecas.join(", ")) : "Não listadas"}</td><td>${s.bonus ? esc(s.bonus) : selo("pendente")}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">${esc(m.obsSets)}</p>`;

    const a = D.armas;
    $("#aba-armas").innerHTML = `<div class="tabela-wrap"><table>
      <thead><tr><th>Tipo</th><th>Golpes</th><th>Dano/golpe</th><th>Finisher</th><th>Sequência</th><th>Alcance</th><th>Swing (s)</th><th>Movimento</th></tr></thead>
      <tbody>${a.tipos.map((t) => `<tr><td class="item-nome">${esc(t.nome)}</td><td class="num">${t.hits}</td><td class="num">${t.porHit}</td><td class="num">${t.finisher}</td><td class="num">${t.total}</td><td class="num">${t.alcance}</td><td class="num">${t.swing}</td><td>${esc(t.mov)}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">${esc(a.obsTipos)}</p>
      <h3 class="sub">Tiers e rolls</h3><p class="nota">${esc(a.tiers)}</p>
      <div class="tabela-wrap"><table><thead><tr><th>Roll</th><th>Faixa</th><th>Arquétipo sugerido</th></tr></thead>
      <tbody>${a.rolls.map((r) => `<tr><td class="item-nome">${esc(r.nome)}</td><td>${esc(r.faixa)}</td><td>${r.tags.map((t) => `<span class="tag">${esc(arqNome(t))}</span>`).join("")}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">${selo("pendente")} ${esc(a.obsRolls)}</p>
      <h3 class="sub">Tier list de armas</h3>
      <div class="tabela-wrap"><table><tbody>${Object.entries(a.tierList).map(([t, l]) => `<tr><th>${esc(t)}</th><td>${l.map((x) => `<span class="tag">${esc(x)}</span>`).join("")}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">${esc(a.obsTierList)}</p>`;

    $("#aba-racas").innerHTML = `<div class="tabela-wrap"><table>
      <thead><tr><th>Raça</th><th>Chance</th><th>Bônus</th><th>Combina com</th></tr></thead>
      <tbody>${D.racas.map((r) => `<tr><td class="item-nome">${esc(r.nome)}</td><td>${esc(r.chance)}</td><td>${esc(r.bonus)}</td><td>${r.tags.map((t) => `<span class="tag">${esc(arqNome(t))}</span>`).join("")}</td></tr>`).join("")}</tbody></table></div>
      <p class="nota">A raça é sorteada na criação do personagem e só muda com reroll (vindo de códigos). O slot mantém a raça mesmo após wipes. A coluna "Combina com" é uma sugestão pelo bônus.</p>`;

    $$("#abas-mecanicas button").forEach((btn) => btn.addEventListener("click", () => abrirAba(btn.dataset.aba)));
  }

  function abrirAba(id) {
    $$("#abas-mecanicas button").forEach((b) => b.setAttribute("aria-selected", b.dataset.aba === id));
    $$(".aba").forEach((p) => (p.hidden = p.id !== id));
  }

  // ---------- equipamentos e regras ----------
  function renderEquip() {
    $("#lista-equip").innerHTML = D.equipamentos.map((g) => `<article class="card">
      <h3>${esc(g.grupo)}</h3><p class="card__meta">${esc(arqNome(g.arquetipo))}</p>
      <ul class="lista-regras">${g.itens.map((i) => `<li><span class="item-nome">${esc(i.nome)}</span> <span class="item-efeito">(${esc(i.slot)}${i.nivel ? `, Nv ${i.nivel}` : ""})</span><br>${esc(i.bonus)}</li>`).join("")}</ul>
    </article>`).join("");
  }

  function renderRegras() {
    $("#lista-regras").innerHTML = D.regras.regras.map((r) => `<article class="card regra">
      <h3>${esc(r.titulo)} ${selo(r.status)}</h3><p>${esc(r.texto)}</p><p class="card__meta">Fonte: ${esc(r.fonte)}</p></article>`).join("");
    $("#lista-divergencias").innerHTML = D.regras.divergencias.map((d) => `<article class="card divergencia">
      <h3>${esc(d.titulo)}</h3>
      <dl><dt>Servidor</dt><dd>${esc(d.servidor)}</dd><dt>Wiki</dt><dd>${esc(d.wiki)}</dd><dt>Decisão</dt><dd>${esc(d.decisao)}</dd></dl>
    </article>`).join("");
  }

  // ---------- busca ----------
  function indice() {
    const itens = [];
    D.builds.forEach((b) => {
      const c = classePorId(b.classe);
      itens.push({ tipo: "Build", titulo: b.nome, alvo: `build-${b.id}`, acao: () => { estado.arquetipo = ""; estado.classe = ""; $("#filtro-classe").value = ""; renderFiltros(); renderBuilds(); },
        texto: [b.nome, c && c.cargo, c && c.traco, ...b.memorias, ...b.memoriasComunidade, ...b.equipamento, ...b.rolls, ...b.raca.map((r) => r.nome), b.arma.texto, b.pontos.foco].join(" ") });
    });
    D.classes.forEach((c) => itens.push({ tipo: "Classe", titulo: `${c.cargo} (${c.traco})`, alvo: `classe-${c.id}`, texto: [c.cargo, c.traco, c.habilidade.nome, c.resumo, c.stat].join(" ") }));
    D.stats.forEach((s) => s.marcos.forEach((m) => itens.push({ tipo: "Habilidade de stat", titulo: `${m.nome} (${s.original} ${m.pontos})`, alvo: "mecanicas", aba: "aba-stats", texto: [m.nome, m.efeito, s.nome, s.original].join(" ") })));
    D.memorias.lista.forEach((m) => itens.push({ tipo: "Memória", titulo: `${m.nome} (${m.tier})`, alvo: "mecanicas", aba: "aba-memorias", texto: [m.nome, m.efeito].join(" ") }));
    D.equipamentos.forEach((g) => g.itens.forEach((i) => itens.push({ tipo: "Equipamento", titulo: i.nome, alvo: "equipamentos", texto: [i.nome, i.slot, i.bonus].join(" ") })));
    D.racas.forEach((r) => itens.push({ tipo: "Raça", titulo: r.nome, alvo: "mecanicas", aba: "aba-racas", texto: [r.nome, r.bonus].join(" ") }));
    Object.entries(D.armas.tierList).forEach(([t, l]) => l.forEach((n) => itens.push({ tipo: `Arma tier ${t}`, titulo: n, alvo: "mecanicas", aba: "aba-armas", texto: n })));
    D.armas.tipos.forEach((t) => itens.push({ tipo: "Tipo de arma", titulo: t.nome, alvo: "mecanicas", aba: "aba-armas", texto: t.nome }));
    itens.forEach((i) => (i.n = norm(i.texto + " " + i.titulo)));
    return itens;
  }

  function iniciarBusca() {
    const idx = indice();
    const input = $("#busca"), secao = $("#resultados-busca"), lista = $("#lista-resultados");
    let ultimos = [];
    const buscar = () => {
      const termos = norm(input.value).split(/\s+/).filter(Boolean);
      if (!termos.length) { secao.hidden = true; return; }
      ultimos = idx.filter((i) => termos.every((t) => i.n.includes(t))).slice(0, 30);
      secao.hidden = false;
      lista.innerHTML = ultimos.length ? ultimos.map((r, k) =>
        `<a href="#${esc(r.alvo)}" class="card resultado" data-k="${k}"><span class="item-nome">${esc(r.titulo)}</span><span class="tag">${esc(r.tipo)}</span></a>`).join("")
        : `<p class="vazio">Nada encontrado para "${esc(input.value)}".</p>`;
      $$(".resultado", lista).forEach((a) => a.addEventListener("click", (e) => {
        e.preventDefault();
        const r = ultimos[+a.dataset.k];
        if (r.acao) r.acao();
        if (r.aba) abrirAba(r.aba);
        const el = document.getElementById(r.alvo);
        if (el) { el.scrollIntoView(); el.classList.remove("destaque"); void el.offsetWidth; el.classList.add("destaque"); }
      }));
    };
    input.addEventListener("input", buscar);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && ultimos.length) $(".resultado", lista).click(); });
    $("#limpar-busca").addEventListener("click", () => { input.value = ""; secao.hidden = true; input.focus(); });
  }

  // ---------- menu ----------
  function iniciarMenu() {
    const btn = $(".menu-btn"), nav = $("#nav");
    btn.addEventListener("click", () => { const ab = nav.classList.toggle("aberto"); btn.setAttribute("aria-expanded", ab); });
    $$("#nav a").forEach((a) => a.addEventListener("click", () => { nav.classList.remove("aberto"); btn.setAttribute("aria-expanded", "false"); }));
  }

  // ---------- início ----------
  carregar().then(() => {
    aplicarConfig();
    renderAtalhos();
    renderClasses();
    preencherSelectClasse();
    renderFiltros();
    renderBuilds();
    iniciarCalc();
    renderMecanicas();
    renderEquip();
    renderRegras();
    iniciarBusca();
    iniciarMenu();
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
  }).catch((err) => {
    console.error(err);
    document.getElementById("conteudo").insertAdjacentHTML("afterbegin",
      `<div class="secao"><div class="card"><h3>Não foi possível carregar os dados</h3><p>${esc(err.message)}. Abra o site por um servidor (GitHub Pages ou "python -m http.server"), não direto pelo arquivo.</p></div></div>`);
  });
})();
