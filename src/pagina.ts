// pagina.ts — a interface é uma ILHA DE EDIÇÃO: console escuro, monitor
// de programa com timecode grande, régua de segundos e timeline
// horizontal com blocos de cena clicáveis e arrastáveis (reordenar
// recalcula a linha do tempo no cliente). Sem CDN, sem fonte externa.

export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 801 — Estúdio de Vídeo · ilha de edição</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; background:#0e1015; color:#e8ebf4;
         font-family: "Segoe UI", system-ui, sans-serif; }
  .ilha { max-width:1180px; margin:0 auto; padding:16px 16px 28px; }
  .topo { display:flex; justify-content:space-between; align-items:baseline;
          border-bottom:1px solid #262b38; padding-bottom:8px; }
  .topo h1 { font-size:22px; margin:0; letter-spacing:.03em; }
  .topo h1 b { color:#e8a33d; }
  .topo span { font-family:ui-monospace, Menlo, monospace; font-size:12px; color:#8b93a7; }
  .console { display:grid; grid-template-columns:1.65fr 1fr; gap:16px; margin-top:16px; }
  /* monitor de programa */
  .monitor { background:#05070a; border:1px solid #2c3242; border-radius:10px;
             padding:12px; box-shadow:inset 0 0 0 1px #000, 0 14px 34px rgba(0,0,0,.5); }
  .tela { position:relative; aspect-ratio:16/9; border-radius:4px; overflow:hidden;
          background:linear-gradient(180deg,#26396b 0%,#7a5a7e 45%,#e8975a 62%,#1d4e5e 63%,#12333f 100%); }
  .tela .sol { position:absolute; width:11%; aspect-ratio:1; border-radius:50%;
          background:#ffd66e; right:22%; top:26%; box-shadow:0 0 42px 14px rgba(255,200,100,.55); }
  .tela .serra { position:absolute; bottom:37%; left:4%; width:0; height:0;
          border-left:90px solid transparent; border-right:90px solid transparent;
          border-bottom:74px solid #232c44; }
  .tela .legenda-monitor { position:absolute; left:0; right:0; bottom:9%; text-align:center;
          font-size:19px; color:#fff; text-shadow:0 1px 3px #000, 0 0 12px rgba(0,0,0,.7);
          padding:0 12%; }
  .tela .rec { position:absolute; top:12px; left:14px; font-family:ui-monospace, monospace;
          font-size:12px; color:#ff5a4e; letter-spacing:.14em; }
  .tela .rec i { display:inline-block; width:9px; height:9px; border-radius:50%;
          background:#ff5a4e; margin-right:6px; }
  .barra-monitor { display:flex; align-items:center; gap:16px; margin-top:10px; }
  #timecode { font-family:ui-monospace, Menlo, monospace; font-size:34px; font-weight:700;
          color:#7ee2a8; letter-spacing:.06em; text-shadow:0 0 14px rgba(80,220,150,.35); }
  .barra-monitor button { background:#1d2029; color:#e8ebf4; border:1px solid #39415a;
          border-radius:6px; padding:9px 18px; font-size:15px; cursor:pointer; }
  .barra-monitor button:hover { background:#e8a33d; color:#14161c; border-color:#e8a33d; }
  #cena-atual { color:#a7aec2; font-size:14px; }
  /* painel lateral: roteiro/legenda/validação */
  .painel { background:#161922; border:1px solid #262b38; border-radius:10px; padding:14px 16px; }
  .painel h2 { font-size:12px; letter-spacing:.2em; text-transform:uppercase;
          color:#8b93a7; margin:0 0 10px; font-weight:600; }
  #detalhe { font-size:15px; line-height:1.55; }
  #detalhe .locacao { font-family:ui-monospace, monospace; font-size:13px; color:#e8a33d; }
  #detalhe .fala { font-style:italic; color:#c9d2e8; }
  #validacao { margin-top:14px; font-size:13.5px; color:#f2c14e; line-height:1.6; }
  #srt { margin-top:14px; background:#0b0d12; border:1px solid #262b38; border-radius:6px;
          padding:10px 12px; font-family:ui-monospace, monospace; font-size:11.5px;
          line-height:1.55; color:#9fd8b4; max-height:168px; overflow:auto; white-space:pre-wrap; }
  /* timeline */
  .timeline-caixa { margin-top:16px; background:#12141b; border:1px solid #262b38;
          border-radius:10px; padding:14px 16px 18px; }
  .timeline-caixa h2 { font-size:12px; letter-spacing:.2em; text-transform:uppercase;
          color:#8b93a7; margin:0 0 8px; font-weight:600; display:flex; justify-content:space-between; }
  .timeline-caixa h2 output { color:#7ee2a8; font-family:ui-monospace, monospace; letter-spacing:0; }
  #regua { position:relative; height:20px; margin-left:44px; }
  #regua span { position:absolute; transform:translateX(-50%);
          font-family:ui-monospace, monospace; font-size:10.5px; color:#6b738c; }
  #regua span::after { content:""; display:block; width:1px; height:7px;
          background:#39415a; margin:1px auto 0; }
  .trilha { display:flex; align-items:stretch; gap:8px; margin-top:6px; }
  .trilha .rotulo { width:36px; flex:none; display:flex; align-items:center; justify-content:center;
          font-family:ui-monospace, monospace; font-size:12px; color:#8b93a7;
          background:#1d2029; border-radius:4px; }
  #blocos { position:relative; flex:1; display:flex; gap:3px; min-height:86px; }
  .bloco { border-radius:6px; padding:8px 9px; cursor:grab; color:#14161c; overflow:hidden;
          border:2px solid transparent; min-width:44px; }
  .bloco.ativo { border-color:#fff; box-shadow:0 0 0 2px #e8a33d; }
  .bloco.arrastando { opacity:.45; }
  .bloco b { display:block; font-size:13.5px; line-height:1.25; }
  .bloco small { font-family:ui-monospace, monospace; font-size:11px; opacity:.85; }
  .bloco .transicao { display:inline-block; margin-top:6px; background:rgba(20,22,28,.75);
          color:#e8ebf4; border-radius:10px; padding:1px 8px; font-size:10.5px;
          font-family:ui-monospace, monospace; }
  #playhead { position:absolute; top:-6px; bottom:-6px; width:2px; background:#ff5a4e;
          pointer-events:none; left:0; }
  #playhead::before { content:""; position:absolute; top:-2px; left:-6px;
          border:7px solid transparent; border-top:9px solid #ff5a4e; }
  .trilha-audio .faixa { flex:1; height:34px; border-radius:4px;
          background:repeating-linear-gradient(90deg,#1e4634 0 3px,#173626 3px 6px);
          border:1px solid #26543e; }
  .trilha-cc .faixa { flex:1; height:26px; border-radius:4px; background:#232838;
          border:1px solid #39415a; color:#a7aec2; font-family:ui-monospace, monospace;
          font-size:11px; display:flex; align-items:center; padding:0 10px; }
  footer { margin-top:16px; font-size:13px; color:#6b738c; text-align:center; }
  @media (max-width:860px){ .console{grid-template-columns:1fr;} }
</style>
</head>
<body>
<div class="ilha">
  <div class="topo">
    <h1>ARA <b>801</b> — Estúdio de Vídeo</h1>
    <span>ilha de edição · 127.0.0.1:8010 · nada sai da máquina</span>
  </div>

  <div class="console">
    <div class="monitor">
      <div class="tela">
        <div class="sol"></div><div class="serra"></div>
        <div class="rec"><i></i>PGM</div>
        <div class="legenda-monitor" id="legenda-monitor">carregando o projeto…</div>
      </div>
      <div class="barra-monitor">
        <button id="tocar" type="button">▶ tocar</button>
        <div id="timecode">00:00:00:00</div>
        <div id="cena-atual"></div>
      </div>
    </div>
    <div class="painel">
      <h2>Cena selecionada</h2>
      <div id="detalhe">—</div>
      <div id="validacao"></div>
      <h2 style="margin-top:16px">Legendas SRT (início)</h2>
      <div id="srt">…</div>
    </div>
  </div>

  <div class="timeline-caixa">
    <h2><span>Timeline — arraste os blocos para remontar</span><output id="total"></output></h2>
    <div id="regua"></div>
    <div class="trilha">
      <div class="rotulo">V1</div>
      <div id="blocos"><div id="playhead"></div></div>
    </div>
    <div class="trilha trilha-audio"><div class="rotulo">A1</div><div class="faixa"></div></div>
    <div class="trilha trilha-cc"><div class="rotulo">CC</div>
      <div class="faixa" id="cc-faixa">legendas SRT geradas do roteiro</div></div>
  </div>
  <footer>Roteiro, geração e montagem de vídeos curtos — local e privado, TypeScript sem dependências.</footer>
</div>

<script>
"use strict";
const CORES = ["#e8a33d","#4f9da6","#c65d4e","#7d8c5c","#8e6cc8","#d9c26a"];
let projeto = null, ordem = [], selecionada = 0, tocando = false, relogio = null, posicao = 0;

const $ = (id) => document.getElementById(id);
function tc(seg, fps) {
  const q = Math.round(seg * fps), dois = (n) => String(n).padStart(2, "0");
  return dois(Math.floor(q / (fps * 3600))) + ":" + dois(Math.floor(q / (fps * 60)) % 60) +
         ":" + dois(Math.floor(q / fps) % 60) + ":" + dois(q % fps);
}
function duracoes() { return ordem.map((i) => projeto.linha[i].duracaoSeg); }
function total() { return duracoes().reduce((a, b) => a + b, 0); }

function desenhar() {
  const blocos = $("blocos");
  blocos.querySelectorAll(".bloco").forEach((b) => b.remove());
  const soma = total();
  ordem.forEach((indiceCena, pos) => {
    const linha = projeto.linha[indiceCena], cena = linha.cena;
    const bloco = document.createElement("div");
    bloco.className = "bloco" + (pos === selecionada ? " ativo" : "");
    bloco.style.background = CORES[indiceCena % CORES.length];
    bloco.style.flex = linha.duracaoSeg + " 1 0";
    bloco.draggable = true;
    bloco.innerHTML = "<b>" + (pos + 1) + ". " + cena.titulo + "</b><small>" +
      cena.plano + " · " + linha.duracaoSeg.toFixed(1) + "s</small><br>" +
      '<span class="transicao">' + cena.transicao + "</span>";
    bloco.onclick = () => { selecionada = pos; posicao = inicioDe(pos); desenhar(); };
    bloco.ondragstart = (e) => { bloco.classList.add("arrastando");
      e.dataTransfer.setData("text/plain", String(pos)); };
    bloco.ondragend = () => bloco.classList.remove("arrastando");
    bloco.ondragover = (e) => e.preventDefault();
    bloco.ondrop = (e) => {
      e.preventDefault();
      const de = +e.dataTransfer.getData("text/plain");
      const [movida] = ordem.splice(de, 1);
      ordem.splice(pos, 0, movida);
      selecionada = pos; posicao = inicioDe(pos); desenhar();
    };
    blocos.appendChild(bloco);
  });
  const regua = $("regua");
  regua.innerHTML = "";
  for (let s = 0; s <= soma; s += 5) {
    const marca = document.createElement("span");
    marca.style.left = (100 * s / soma) + "%";
    marca.textContent = s + "s";
    regua.appendChild(marca);
  }
  $("total").textContent = soma.toFixed(1) + "s de " + projeto.projeto.metaSeg + "s de meta";
  mostrarCena();
  moverPlayhead();
}
function inicioDe(pos) { return duracoes().slice(0, pos).reduce((a, b) => a + b, 0); }
function mostrarCena() {
  const linha = projeto.linha[ordem[selecionada]], cena = linha.cena;
  $("legenda-monitor").textContent = cena.narracao || cena.dialogo || cena.descricao;
  $("cena-atual").textContent = "cena " + (selecionada + 1) + " · " + cena.titulo;
  $("detalhe").innerHTML =
    '<div class="locacao">' + cena.locacao + "</div>" +
    "<b>" + cena.titulo + "</b> — " + cena.plano + ", " + linha.duracaoSeg.toFixed(1) +
    "s (" + linha.origemDuracao + "), transição " + cena.transicao + "<br>" +
    cena.descricao +
    (cena.narracao ? '<br><span class="fala">“' + cena.narracao + '”</span>' : "") +
    (cena.dialogo ? '<br><span class="fala">' + cena.dialogo + "</span>" : "");
  $("timecode").textContent = tc(posicao, projeto.projeto.fps);
}
function moverPlayhead() {
  const blocos = $("blocos");
  $("playhead").style.left = (100 * posicao / total()) + "%";
  $("timecode").textContent = tc(posicao, projeto.projeto.fps);
}
$("tocar").onclick = () => {
  tocando = !tocando;
  $("tocar").textContent = tocando ? "❚❚ pausar" : "▶ tocar";
  if (!tocando) { clearInterval(relogio); return; }
  if (posicao >= total()) posicao = 0;
  relogio = setInterval(() => {
    posicao += 0.1;
    if (posicao >= total()) { posicao = total(); $("tocar").click(); }
    let acumulado = 0;
    for (let pos = 0; pos < ordem.length; pos++) {
      acumulado += duracoes()[pos];
      if (posicao < acumulado) {
        if (pos !== selecionada) { selecionada = pos; desenhar(); }
        break;
      }
    }
    moverPlayhead();
  }, 100);
};

fetch("/api/demo").then((r) => r.json()).then((dados) => {
  projeto = dados;
  ordem = dados.linha.map((_, i) => i);
  $("validacao").innerHTML = dados.problemas.length
    ? dados.problemas.map((p) => "⚠ " + p.mensagem).join("<br>")
    : "✓ validação limpa";
  $("cc-faixa").textContent = dados.legendas + " legendas SRT · total " +
    dados.totalSeg.toFixed(1) + "s · meta " + dados.projeto.metaSeg + "s";
  desenhar();
}).catch(() => { $("legenda-monitor").textContent = "não consegui falar com a API local."; });
fetch("/api/srt").then((r) => r.text()).then((texto) => {
  $("srt").textContent = texto.split("\\n\\n").slice(0, 4).join("\\n\\n") + "\\n…";
}).catch(() => {});
</script>
</body>
</html>
`;
