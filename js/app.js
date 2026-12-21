/* AEON Wiki — a interface de todas as páginas é gerada a partir dos arquivos em /data.
   Para atualizar conteúdo, edite os JSONs; este arquivo não precisa mudar.
   Cada página declara <body data-pagina="..."> e só o trecho dela é executado. */
(function () {
  "use strict";

  const ARQUIVOS = ["config", "classes", "stats", "builds", "memorias", "equipamentos", "racas", "armas", "regras"];
  const D = {};

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (v) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const params = new URLSearchParams(location.search);

  async function carregar() {
    const res = await Promise.all(ARQUIVOS.map((n) => fetch(`data/${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`Falha ao carregar data/${n}.json`);
      return r.json();
    })));
    ARQUIVOS.forEach((n, i) => (D[n] = res[i]));
  }

  // ---------- utilidades ----------
  const statPorId = (id) => D.stats.find((s) => s.id === id);
  const statPorOriginal = (nome) => D.stats.find((s) => s.original === nome);
  const classePorId = (id) => D.classes.find((c) => c.id === id);
  const arqNome = (id) => (D.config.arquetipos.find((a) => a.id === id) || {}).nome || id;
  const memoria = (nome) => D.memorias.lista.find((m) => m.nome === nome);
  const equipItem = (nome) => {
    for (const g of D.equipamentos) { const it = g.itens.find((i) => i.nome === nome); if (it) return it; }
    return null;
  };
  const statRotulo = (s) => (s ? `${s.nome} (${s.original})` : "—");
  const pontosMaxTraco = () => Math.min(D.config.capTraco, D.config.nivelMaximo * D.config.pontosPorNivel);
  const alcancavel = (pontos) => pontos <= pontosMaxTraco();
  const avisoInalcancavel = () => `<span class="inalcancavel">não alcançável no nível ${D.config.nivelMaximo}</span>`;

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

  function destacar(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView();
    el.classList.remove("destaque"); void el.offsetWidth; el.classList.add("destaque");
  }

  const linkCalc = (classe, dist) => {
    const p = new URLSearchParams({ classe });
    if (dist) p.set("d", Object.entries(dist).map(([k, v]) => `${k}:${v}`).join(","));
    return `calculadora.html?${p}`;
  };

  // ---------- comum a todas as páginas ----------
  function aplicarConfig() {
    $$("[data-bind]").forEach((el) => (el.textContent = D.config[el.dataset.bind] ?? ""));
    $$("[data-bind-href]").forEach((el) => (el.href = D.config[el.dataset.bindHref] ?? "#"));
  }

  function iniciarMenu() {
    const btn = $(".menu-btn"), nav = $("#nav");
    if (!btn) return;
    btn.addEventListener("click", () => { const ab = nav.classList.toggle("aberto"); btn.setAttribute("aria-expanded", ab); });
  }

  function renderRegras() {
    const guilda = $("#lista-guilda");
    if (guilda) {
      guilda.innerHTML = (D.regras.guilda || []).map((r) => `<li class="regra-guilda" id="regra-guilda-${esc(r.numero)}">
        <span class="regra-guilda__num" aria-hidden="true">${esc(r.numero)}°</span><p>${esc(r.texto)}</p></li>`).join("");
    }
    const lista = $("#lista-regras");
    if (lista) {
      lista.innerHTML = D.regras.regras.map((r) => `<article class="card regra" id="regra-${esc(r.id)}">
        <h3>${esc(r.titulo)} ${selo(r.status)}</h3><p>${esc(r.texto)}</p><p class="card__meta">Fonte: ${esc(r.fonte)}</p></article>`).join("");
    }
    const bloco = $("#bloco-divergencias");
    if (bloco) {
      const div = D.regras.divergencias || [];
      bloco.hidden = div.length === 0;
      $("#lista-divergencias").innerHTML = div.map((d) => `<article class="card divergencia">
        <h3>${esc(d.titulo)}</h3>
        <dl><dt>Servidor</dt><dd>${esc(d.servidor)}</dd><dt>Wiki</dt><dd>${esc(d.wiki)}</dd><dt>Decisão</dt><dd>${esc(d.decisao)}</dd></dl>
      </article>`).join("");
    }
  }

  // ---------- início ----------
  const PAGINAS = [
    { href: "classes.html", titulo: "Classes", desc: "Os 9 cargos do servidor, o traço de cada um e as habilidades por pontos.", conta: () => `${D.classes.length} classes` },
    { href: "builds.html", titulo: "Builds", desc: "Builds com foco na profissão e alternativas que dividem pontos.", conta: () => `${D.builds.length} builds` },
    { href: "calculadora.html", titulo: "Calculadora", desc: "Distribua pontos até o nível máximo e veja o que cada stat libera.", conta: () => `Nível máx. ${D.config.nivelMaximo}` },
    { href: "mecanicas.html", titulo: "Mecânicas", desc: "Stats, memórias e capacidade, armas, rolls e raças.", conta: () => "4 seções" },
    { href: "equipamentos.html", titulo: "Equipamentos", desc: "Peças de destaque para dano, crítico e defesa.", conta: () => `${D.equipamentos.reduce((a, g) => a + g.itens.length, 0)} itens` },
    { href: "regras.html", titulo: "Regras", desc: "Regras da guilda, sugestões e avisos do servidor.", conta: () => `${(D.regras.guilda || []).length} regras da guilda` }
  ];

  function paginaInicio() {
    $("#atalhos").innerHTML = D.config.arquetipos.map((a) => {
      const n = D.builds.filter((b) => b.arquetipos.includes(a.id)).length;
      return `<a class="atalho" href="builds.html?arquetipo=${esc(a.id)}"><strong>${esc(a.nome)}</strong><span>${n} build${n === 1 ? "" : "s"}</span></a>`;
    }).join("");
    $("#lista-paginas").innerHTML = PAGINAS.map((p) => `<a class="card card--link" href="${p.href}">
      <h3>${esc(p.titulo)}</h3><p>${esc(p.desc)}</p><span class="card__meta">${esc(p.conta())}</span></a>`).join("");
    renderRegras();
    iniciarBusca();
  }

  function indiceBusca() {
    const itens = [];
    D.builds.forEach((b) => {
      const c = classePorId(b.classe);
      itens.push({ tipo: b.tipo === "alternativa" ? "Build alternativa" : "Build", titulo: b.nome, href: `builds.html#build-${b.id}`,
        texto: [b.nome, c && c.cargo, c && c.traco, ...b.memorias, ...b.memoriasComunidade, ...b.equipamento, ...b.rolls, ...b.raca.map((r) => r.nome), b.arma.texto, b.pontos.foco].join(" ") });
    });
    D.classes.forEach((c) => itens.push({ tipo: "Classe", titulo: `${c.cargo} (${c.traco})`, href: `classes.html#classe-${c.id}`, texto: [c.cargo, c.traco, c.habilidade.nome, c.resumo, c.stat].join(" ") }));
    D.stats.forEach((s) => s.marcos.forEach((m) => itens.push({ tipo: "Habilidade de stat", titulo: `${m.nome} (${s.original} ${m.pontos})`, href: "mecanicas.html#stats", texto: [m.nome, m.efeito, s.nome, s.original].join(" ") })));
    D.memorias.lista.forEach((m) => itens.push({ tipo: "Memória", titulo: `${m.nome} (${m.tier})`, href: "mecanicas.html#memorias", texto: [m.nome, m.efeito].join(" ") }));
    D.equipamentos.forEach((g) => g.itens.forEach((i) => itens.push({ tipo: "Equipamento", titulo: i.nome, href: "equipamentos.html", texto: [i.nome, i.slot, i.bonus].join(" ") })));
    D.racas.forEach((r) => itens.push({ tipo: "Raça", titulo: r.nome, href: "mecanicas.html#racas", texto: [r.nome, r.bonus].join(" ") }));
    Object.entries(D.armas.tierList).forEach(([t, l]) => l.forEach((n) => itens.push({ tipo: `Arma tier ${t}`, titulo: n, href: "mecanicas.html#armas", texto: n })));
    D.armas.tipos.forEach((t) => itens.push({ tipo: "Tipo de arma", titulo: t.nome, href: "mecanicas.html#armas", texto: t.nome }));
    (D.regras.guilda || []).forEach((r) => itens.push({ tipo: "Regra da guilda", titulo: `Regra ${r.numero}`, href: `regras.html#regra-guilda-${r.numero}`, texto: r.texto }));
    D.regras.regras.forEach((r) => itens.push({ tipo: "Regra", titulo: r.titulo, href: `regras.html#regra-${r.id}`, texto: [r.titulo, r.texto].join(" ") }));
    itens.forEach((i) => (i.n = norm(i.texto + " " + i.titulo)));
    return itens;
  }

  function iniciarBusca() {
    const idx = indiceBusca();
    const input = $("#busca"), caixa = $("#resultados-busca"), lista = $("#lista-resultados");
    let ultimos = [];
    input.addEventListener("input", () => {
      const termos = norm(input.value).split(/\s+/).filter(Boolean);
      if (!termos.length) { caixa.hidden = true; return; }
      ultimos = idx.filter((i) => termos.every((t) => i.n.includes(t))).slice(0, 12);
      caixa.hidden = false;
      lista.innerHTML = ultimos.length
        ? ultimos.map((r) => `<a href="${esc(r.href)}" class="card resultado"><span class="item-nome">${esc(r.titulo)}</span><span class="tag">${esc(r.tipo)}</span></a>`).join("")
        : `<p class="vazio">Nada encontrado para "${esc(input.value)}".</p>`;
    });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && ultimos.length) location.href = ultimos[0].href; });
  }

  // ---------- classes ----------
  function paginaClasses() {
    $("#lista-classes").innerHTML = D.classes.map((c) => {
      const s = statPorId(c.stat);
      const marcos = s ? s.marcos.map((m) => `<li><b>${m.pontos}</b> ${esc(m.nome)}${alcancavel(m.pontos) ? "" : ` ${avisoInalcancavel()}`}</li>`).join("") : "";
      return `<article class="card" id="classe-${esc(c.id)}">
        <h3><span class="card__simbolo" aria-hidden="true">${esc(c.simbolo)}</span>${esc(c.cargo)}</h3>
        <p class="card__meta">Traço: ${esc(c.traco)} · Stat: ${esc(statRotulo(s))} · Limite ${c.cap}</p>
        <p>${esc(c.resumo)}</p>
        <p><span class="item-nome">${esc(c.habilidade.nome)}:</span> ${esc(c.habilidade.efeito)}</p>
        ${marcos ? `<ul class="lista-regras">${marcos}</ul>` : ""}
        <div>${c.arquetipos.map((a) => `<span class="tag">${esc(arqNome(a))}</span>`).join("")}</div>
        <div class="card__rodape">
          <a class="btn btn--fantasma btn--mini" href="builds.html?classe=${esc(c.id)}">Ver builds</a>
          <a class="btn btn--fantasma btn--mini" href="${linkCalc(c.id)}">Abrir na calculadora</a>
        </div>
      </article>`;
    }).join("");
    if (location.hash) destacar(location.hash.slice(1));
  }

  // ---------- builds ----------
  const filtro = { arquetipo: params.get("arquetipo") || "", classe: params.get("classe") || "", tipo: params.get("tipo") || "" };

  function atualizarUrlBuilds() {
    const p = new URLSearchParams();
    Object.entries(filtro).forEach(([k, v]) => v && p.set(k, v));
    history.replaceState(null, "", `${location.pathname}${p.toString() ? `?${p}` : ""}${location.hash}`);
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
    const alternativa = b.tipo === "alternativa";
    const bloco = (titulo, conteudo) => conteudo ? `<div class="build__bloco"><h4>${titulo}</h4>${conteudo}</div>` : "";
    const racas = b.raca.length ? `<ul>${b.raca.map((r) =>
      `<li><span class="item-nome">${esc(r.nome)}</span>: ${esc(r.motivo)} ${r.status !== "wiki" ? selo(r.status) : ""}${r.obs ? `<br><span class="item-efeito">${esc(r.obs)}</span>` : ""}</li>`).join("")}</ul>` : "";
    const relacionadas = (b.relacionadas || []).map((id) => D.builds.find((x) => x.id === id)).filter(Boolean);
    return `<article class="card build ${alternativa ? "build--alt" : ""}" id="build-${esc(b.id)}">
      <div class="build__topo">
        <div>
          <h3><span class="card__simbolo" aria-hidden="true">${esc(c ? c.simbolo : "")}</span>${esc(b.nome)}</h3>
          <div class="build__classe">${esc(c ? `${c.cargo} (${c.traco})` : "")}</div>
        </div>
        ${selo(b.status)}
      </div>
      <div>${alternativa ? `<span class="tag tag--alt">Alternativa</span>` : `<span class="tag tag--foco">Foco na profissão</span>`}${b.arquetipos.map((a) => `<span class="tag">${esc(arqNome(a))}</span>`).join("")}</div>
      <div class="build__foco">
        <strong>Pontos:</strong> ${esc(b.pontos.foco)} ${alternativa ? "" : selo("sugestao")}
        ${!alternativa && c && c.stat ? `<div class="item-efeito">A habilidade de 100 pontos ainda não é alcançável no nível ${D.config.nivelMaximo}.</div>` : ""}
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
        ${b.comunidade ? bloco("Origem", `<p><span class="selo selo--comunidade">Comunidade</span> <span class="item-nome">${esc(b.comunidade.titulo)}</span><br><span class="item-efeito">${esc(b.comunidade.resumo)}</span></p>`) : ""}
      </details>
      ${relacionadas.length ? `<p class="build__rel">${alternativa ? "Versão com foco total:" : "Versão alternativa:"} ${relacionadas.map((r) => `<a href="#build-${esc(r.id)}" data-rel="${esc(r.id)}">${esc(r.nome)}</a>`).join(", ")}</p>` : ""}
      <div class="card__rodape">
        <button class="btn btn--primario btn--mini" data-copiar="${esc(b.id)}" type="button">Copiar build</button>
        <a class="btn btn--fantasma btn--mini" href="${linkCalc(b.classe, b.pontos.distribuicao)}">Abrir na calculadora</a>
      </div>
    </article>`;
  }

  function textoBuild(b) {
    const c = classePorId(b.classe);
    const linhas = [
      `**${b.nome}** (${c ? `${c.cargo} / ${c.traco}` : ""})`,
      `Tipo: ${b.tipo === "alternativa" ? "Alternativa (pontos divididos)" : "Foco na profissão"}`,
      `Arquétipos: ${b.arquetipos.map(arqNome).join(", ")}`,
      `Pontos: ${b.pontos.foco}`,
      `Marcos: ${b.marcosChave.join(" · ")}`
    ];
    if (b.raca.length) linhas.push(`Raça: ${b.raca.map((r) => `${r.nome} (${r.motivo})`).join(" ou ")}`);
    if (b.memorias.length) linhas.push(`Memórias: ${b.memorias.join(", ")}`);
    if (b.equipamento.length) linhas.push(`Equipamento: ${b.equipamento.join(", ")}`);
    if (b.rolls.length) linhas.push(`Rolls: ${b.rolls.join(", ")}`);
    linhas.push(`Status: ${D.config.status[b.status].rotulo}`);
    linhas.push(`Link: ${location.href.split(/[?#]/)[0]}#build-${b.id}`);
    return linhas.join("\n");
  }

  function renderChips() {
    const chips = [{ id: "", nome: "Todos" }, ...D.config.arquetipos];
    $("#filtro-arquetipo").innerHTML = chips.map((a) =>
      `<button type="button" class="chip" data-arq="${esc(a.id)}" aria-pressed="${filtro.arquetipo === a.id}">${esc(a.nome)}</button>`).join("");
    $$("#filtro-arquetipo .chip").forEach((ch) => ch.addEventListener("click", () => { filtro.arquetipo = ch.dataset.arq; renderChips(); renderBuilds(); }));
  }

  function renderBuilds() {
    atualizarUrlBuilds();
    const lista = D.builds.filter((b) =>
      (!filtro.arquetipo || b.arquetipos.includes(filtro.arquetipo)) && (!filtro.classe || b.classe === filtro.classe) && (!filtro.tipo || b.tipo === filtro.tipo));
    $("#lista-builds").innerHTML = lista.map(buildCard).join("");
    $("#builds-vazio").hidden = lista.length > 0;
    $$("#lista-builds [data-copiar]").forEach((btn) => btn.addEventListener("click", () => copiar(textoBuild(D.builds.find((b) => b.id === btn.dataset.copiar)))));
    $$("#lista-builds [data-rel]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      if (!document.getElementById(`build-${a.dataset.rel}`)) { limparFiltros(); }
      destacar(`build-${a.dataset.rel}`);
    }));
  }

  function limparFiltros() {
    filtro.arquetipo = filtro.classe = filtro.tipo = "";
    $("#filtro-classe").value = ""; $("#filtro-tipo").value = "";
    renderChips(); renderBuilds();
  }

  function paginaBuilds() {
    const selC = $("#filtro-classe"), selT = $("#filtro-tipo");
    selC.insertAdjacentHTML("beforeend", D.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.cargo)}</option>`).join(""));
    selC.value = filtro.classe; selT.value = filtro.tipo;
    selC.addEventListener("change", () => { filtro.classe = selC.value; renderBuilds(); });
    selT.addEventListener("change", () => { filtro.tipo = selT.value; renderBuilds(); });
    $("#legenda").innerHTML = "Selos: " + ["servidor", "sugestao", "wiki", "pendente"].map(selo).join("") + `<span class="selo selo--comunidade">Comunidade</span>`;
    const hashInicial = location.hash;
    renderChips(); renderBuilds();
    if (hashInicial) {
      const id = hashInicial.slice(1);
      if (!document.getElementById(id)) limparFiltros();
      destacar(id);
    }
  }

  // ---------- calculadora ----------
  const calc = { classe: "", nivel: 40, pontos: {} };

  function totalPontos() {
    const c = classePorId(calc.classe);
    let t = calc.nivel * D.config.pontosPorNivel;
    if (c && c.stat === null) t += Math.floor(calc.nivel / D.config.jackBonus.aCadaNiveis) * D.config.jackBonus.pontos;
    return t;
  }
  const capDe = (statId) => { const c = classePorId(calc.classe); return c && c.stat === statId ? D.config.capTraco : D.config.capPadrao; };
  const usados = () => Object.values(calc.pontos).reduce((a, b) => a + b, 0);

  function paginaCalculadora() {
    const sel = $("#calc-classe"), nivel = $("#calc-nivel");
    sel.innerHTML = D.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.cargo)} (${esc(c.traco)})</option>`).join("");
    nivel.max = D.config.nivelMaximo;
    calc.nivel = D.config.nivelMaximo; nivel.value = calc.nivel;
    calc.classe = classePorId(params.get("classe")) ? params.get("classe") : D.classes[0].id;
    sel.value = calc.classe;
    D.stats.forEach((s) => (calc.pontos[s.id] = 0));

    sel.addEventListener("change", () => { calc.classe = sel.value; limitarPontos(); renderCalc(); });
    nivel.addEventListener("input", () => {
      calc.nivel = Math.max(1, Math.min(D.config.nivelMaximo, parseInt(nivel.value, 10) || 1));
      limitarPontos(); renderCalc();
    });
    nivel.addEventListener("blur", () => (nivel.value = calc.nivel));
    $("#calc-foco").addEventListener("click", aplicarFoco);
    $("#calc-zerar").addEventListener("click", () => { D.stats.forEach((s) => (calc.pontos[s.id] = 0)); renderCalc(); });
    $("#calc-copiar").addEventListener("click", () => copiar(textoCalc()));

    const d = params.get("d");
    if (d) {
      d.split(",").forEach((par) => { const [k, v] = par.split(":"); const s = statPorOriginal(k); if (s) calc.pontos[s.id] = parseInt(v, 10) || 0; });
      limitarPontos(); renderCalc();
    } else if (params.get("classe")) aplicarFoco();
    else renderCalc();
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
  function paginaMecanicas() {
    $("#aba-stats").innerHTML = `<div class="tabela-wrap"><table>
      <thead><tr><th>Stat</th><th>A cada 10 pontos</th><th>25</th><th>50</th><th>75</th><th>100</th></tr></thead>
      <tbody>${D.stats.map((s) => `<tr><td><span class="item-nome">${esc(s.nome)}</span><br><span class="item-efeito">${esc(s.original)}</span></td>
        <td>${esc(s.por10)}</td>
        ${s.marcos.map((m) => `<td><span class="item-nome">${esc(m.nome)}</span>${m.status ? ` ${selo(m.status)}` : ""}${alcancavel(m.pontos) ? "" : `<br>${avisoInalcancavel()}`}<br><span class="item-efeito">${esc(m.efeito)}</span></td>`).join("")}</tr>`).join("")}
      </tbody></table></div>
      <p class="nota">Cada nível dá 2 pontos. Limite de 75 por stat, exceto o stat do seu traço (100). ${esc(D.config.nivelMaximoNota)} ${esc(statPorId("taming").obs)}</p>`;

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

    const abrir = (id) => {
      if (!$(`#aba-${id}`)) id = "stats";
      $$("#abas-mecanicas button").forEach((b) => b.setAttribute("aria-selected", b.dataset.aba === id));
      $$(".aba").forEach((p) => (p.hidden = p.id !== `aba-${id}`));
    };
    $$("#abas-mecanicas button").forEach((btn) => btn.addEventListener("click", () => { abrir(btn.dataset.aba); history.replaceState(null, "", `#${btn.dataset.aba}`); }));
    abrir(location.hash.slice(1));
    window.addEventListener("hashchange", () => abrir(location.hash.slice(1)));
  }

  // ---------- equipamentos ----------
  function paginaEquipamentos() {
    $("#lista-equip").innerHTML = D.equipamentos.map((g) => `<article class="card">
      <h3>${esc(g.grupo)}</h3><p class="card__meta">${esc(arqNome(g.arquetipo))}</p>
      <ul class="lista-regras">${g.itens.map((i) => `<li><span class="item-nome">${esc(i.nome)}</span> <span class="item-efeito">(${esc(i.slot)}${i.nivel ? `, Nv ${i.nivel}` : ""})</span><br>${esc(i.bonus)}</li>`).join("")}</ul>
    </article>`).join("");
  }

  // ---------- regras ----------
  function paginaRegras() {
    renderRegras();
    if (location.hash) destacar(location.hash.slice(1));
  }

  // ---------- início ----------
  const PAGINA = {
    inicio: paginaInicio, classes: paginaClasses, builds: paginaBuilds, calculadora: paginaCalculadora,
    mecanicas: paginaMecanicas, equipamentos: paginaEquipamentos, regras: paginaRegras
  };

  iniciarMenu();
  carregar().then(() => {
    aplicarConfig();
    (PAGINA[document.body.dataset.pagina] || (() => {}))();
  }).catch((err) => {
    console.error(err);
    document.getElementById("conteudo").insertAdjacentHTML("afterbegin",
      `<div class="secao"><div class="card"><h3>Não foi possível carregar os dados</h3><p>${esc(err.message)}. Abra o site por um servidor (GitHub Pages ou "python -m http.server"), não direto pelo arquivo.</p></div></div>`);
  });
})();
