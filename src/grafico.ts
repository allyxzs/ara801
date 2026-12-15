// grafico.ts — SVG determinístico do ARA 801: a linha do tempo das
// cenas da demo como blocos de ilha de edição, largura proporcional à
// duração, régua de segundos e marca da meta. Gerado pelo próprio
// código; o CI confere byte a byte contra assets/grafico.svg.

import { PROJETO_DEMO } from "./demo.ts";
import { duracaoTotalSeg, linhaDoTempo } from "./projeto.ts";

function escapar(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const CORES = ["#e8a33d", "#4f9da6", "#c65d4e", "#7d8c5c", "#8e6cc8", "#d9c26a"];

export function gerarGrafico(): string {
  const projeto = PROJETO_DEMO;
  const linhas = linhaDoTempo(projeto);
  const total = duracaoTotalSeg(projeto);
  const largura = 820;
  const altura = 460;
  const margemE = 48;
  const margemD = 48;
  const util = largura - margemE - margemD;
  const escala = util / Math.max(total, projeto.metaSeg);
  const topoBlocos = 150;
  const alturaBloco = 92;

  const blocos = linhas
    .map((linha, i) => {
      const x = margemE + linha.inicioSeg * escala;
      const w = Math.max(linha.duracaoSeg * escala - 3, 8);
      const cor = CORES[i % CORES.length];
      // miniatura: céu + faixa inferior, como um quadro de filme
      return [
        `  <g>`,
        `    <rect x="${x.toFixed(1)}" y="${topoBlocos}" width="${w.toFixed(1)}" height="${alturaBloco}" rx="6" fill="${cor}"/>`,
        `    <rect x="${x.toFixed(1)}" y="${topoBlocos + alturaBloco - 26}" width="${w.toFixed(1)}" height="26" fill="#14161c" fill-opacity="0.35"/>`,
        `    <text x="${(x + w / 2).toFixed(1)}" y="${topoBlocos + 34}" text-anchor="middle" font-family="monospace" font-size="17" font-weight="bold" fill="#14161c">${linha.indice + 1}</text>`,
        `    <text x="${(x + w / 2).toFixed(1)}" y="${topoBlocos + 56}" text-anchor="middle" font-family="monospace" font-size="12" fill="#14161c">${linha.duracaoSeg.toFixed(1)}s</text>`,
        `    <text x="${(x + w / 2).toFixed(1)}" y="${topoBlocos + alturaBloco + 24}" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" fill="#d8dce6">${escapar(linha.cena.plano)}</text>`,
        `    <text x="${(x + w / 2).toFixed(1)}" y="${topoBlocos + alturaBloco + 44}" text-anchor="middle" font-family="monospace" font-size="11" fill="#8b93a7">${linha.cena.transicao}</text>`,
        `  </g>`,
      ].join("\n");
    })
    .join("\n");

  const regua: string[] = [];
  for (let s = 0; s <= Math.ceil(Math.max(total, projeto.metaSeg)); s += 5) {
    const x = margemE + s * escala;
    regua.push(
      `  <line x1="${x.toFixed(1)}" y1="${topoBlocos - 18}" x2="${x.toFixed(1)}" y2="${topoBlocos - 8}" stroke="#8b93a7" stroke-width="1.5"/>`,
      `  <text x="${x.toFixed(1)}" y="${topoBlocos - 26}" text-anchor="middle" font-family="monospace" font-size="11" fill="#8b93a7">${s}s</text>`,
    );
  }
  const xMeta = margemE + projeto.metaSeg * escala;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Linha do tempo das cenas da demonstração do ARA 801">
  <rect width="${largura}" height="${altura}" fill="#14161c"/>
  <text x="48" y="52" font-family="Georgia, serif" font-size="27" font-weight="bold" fill="#eef0f6">ARA 801 · Estúdio de Vídeo</text>
  <text x="48" y="80" font-family="Georgia, serif" font-size="16" fill="#a7aec2">Linha do tempo de “${escapar(projeto.titulo)}” — ${linhas.length} cenas, ${total.toFixed(1)}s estimados (meta ${projeto.metaSeg}s)</text>
${regua.join("\n")}
${blocos}
  <line x1="${xMeta.toFixed(1)}" y1="${topoBlocos - 34}" x2="${xMeta.toFixed(1)}" y2="${topoBlocos + alturaBloco + 56}" stroke="#e4572e" stroke-width="2" stroke-dasharray="6 5"/>
  <text x="${xMeta.toFixed(1)}" y="${topoBlocos + alturaBloco + 78}" text-anchor="middle" font-family="monospace" font-size="12" fill="#e4572e">meta ${projeto.metaSeg}s</text>
  <rect x="48" y="${altura - 62}" width="${util}" height="26" rx="4" fill="#1d2029"/>
  <text x="64" y="${altura - 44}" font-family="monospace" font-size="13" fill="#a7aec2">V1 ${"▬".repeat(28)}  A1 narração + mar   CC legendas SRT</text>
</svg>
`;
}
