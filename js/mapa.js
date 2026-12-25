// Mapa do andar com os pontos das zonas e o zoom.
import { $, $$, esc, slug } from "./nucleo.js";
import { ref } from "./interface.js";

export function desenharMapa(el, a) {
  const chefes = new Set(a.chefes.map((c) => c.zona));
  const pts = a.zonas.filter((z) => z.x !== null).map((z) => {
    const cl = [z.tipo === "cidade" && "pt--cidade", chefes.has(z.nome) && "pt--chefe", z.x > 82 && "pt--d", z.x < 18 && "pt--e"].filter(Boolean).join(" ");
    return `<li><a class="pt ${cl}" style="left:${z.x}%;top:${z.y}%" ${ref("zona", `${a.numero}-${slug(z.nome)}`)} data-titulo="${esc(z.nome)}" aria-label="${esc(z.nome)}${chefes.has(z.nome) ? ", tem chefe" : ""}"><i></i><span aria-hidden="true">${esc(z.nome)}</span></a></li>`;
  }).join("");
  el.innerHTML = `<div class="mapa__janela" tabindex="-1"><div class="mapa__plano"><img src="${esc(a.mapa)}" alt="Mapa do andar ${a.numero} visto de cima"><ul>${pts}</ul></div></div>
    <div class="mapa__pe"><ul class="chaves" aria-hidden="true"><li><span class="pt pt--cidade"><i></i></span>Cidade</li><li><span class="pt pt--chefe"><i></i></span>Tem chefe</li><li><span class="pt"><i></i></span>Zona</li></ul>
    <div class="mapa__zoom"><button class="redondo" type="button" data-z="-1" aria-label="Afastar o mapa" disabled>−</button><button class="redondo" type="button" data-z="1" aria-label="Aproximar o mapa">+</button></div></div>`;
  const jan = $(".mapa__janela", el), plano = $(".mapa__plano", el), img = $("img", el); let z = 1;
  const medir = () => { // o mapa inteiro cabe na janela no zoom 1
    const maxH = innerWidth > 940 ? Math.max(360, Math.min(innerHeight - 320, 820)) : Math.min(innerHeight * 0.82, 820), base = Math.min(el.clientWidth, maxH * (img.naturalWidth / img.naturalHeight || 1));
    plano.style.width = `${base * z}px`;
  };
  const falhou = () => { plano.innerHTML = '<p class="mapa__falta">O mapa deste andar não carregou. As listas de zonas continuam funcionando.</p>'; $(".mapa__pe", el).remove(); };
  img.addEventListener("load", medir); img.addEventListener("error", falhou);
  if (img.complete && img.naturalWidth) medir();
  new ResizeObserver(() => img.isConnected && medir()).observe(el);
  $$("[data-z]", el).forEach((b) => b.addEventListener("click", () => {
    const cx = (jan.scrollLeft + jan.clientWidth / 2) / jan.scrollWidth, cy = (jan.scrollTop + jan.clientHeight / 2) / jan.scrollHeight;
    z = Math.max(1, Math.min(3, z + 0.5 * b.dataset.z)); medir(); el.classList.toggle("perto", z > 1.4);
    jan.scrollLeft = cx * jan.scrollWidth - jan.clientWidth / 2; jan.scrollTop = cy * jan.scrollHeight - jan.clientHeight / 2;
    $("[data-z='-1']", el).disabled = z === 1; $("[data-z='1']", el).disabled = z === 3;
  }));
}
