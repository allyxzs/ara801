// demo.ts — projeto fictício determinístico da demonstração.
// "O farol de papel": curta de 6 cenas, mesmos valores em qualquer máquina.

import {
  contarPalavras,
  duracaoTotalSeg,
  estimarNarracaoSeg,
  gerarSrt,
  linhaDoTempo,
  planoMontagem,
  timecodeQuadros,
  validarProjeto,
} from "./projeto.ts";
import type { Projeto } from "./projeto.ts";

export const PROJETO_DEMO: Projeto = {
  titulo: "O farol de papel",
  metaSeg: 40,
  fps: 30,
  largura: 1920,
  altura: 1080,
  cenas: [
    {
      id: "abertura",
      titulo: "Abertura no quebra-mar",
      plano: "plano geral",
      locacao: "EXT. QUEBRA-MAR - ENTARDECER",
      descricao: "O farol de papel acende sobre as pedras enquanto o céu escurece.",
      duracaoSeg: 6,
      narracao: "Toda noite, o farol de papel acende para quem volta do mar.",
      transicao: "fade",
    },
    {
      id: "maos",
      titulo: "Mãos que dobram",
      plano: "close",
      locacao: "INT. OFICINA - NOITE",
      descricao: "Mãos de Marina dobram a última folha e colam a janelinha do farol.",
      narracao:
        "Marina dobra a última folha, cola a janela e sopra a vela com cuidado de quem guarda um segredo antigo.",
      transicao: "dissolve",
    },
    {
      id: "fala",
      titulo: "A promessa",
      plano: "plano médio",
      locacao: "INT. OFICINA - NOITE",
      descricao: "Marina olha para a chama e fala baixinho, como quem reza.",
      duracaoSeg: 5,
      dialogo: "MARINA: Se a luz apagar, o barco perde o caminho de casa.",
      transicao: "corte",
    },
    {
      id: "aereo",
      titulo: "O barco volta",
      plano: "aéreo",
      locacao: "EXT. BAÍA - NOITE",
      descricao: "Vista aérea: o barco risca a água escura seguindo o fio de luz.",
      duracaoSeg: 8,
      narracao: "E o barco, longe, encontra o fio de luz.",
      transicao: "wipe",
    },
    {
      id: "detalhe",
      titulo: "Detalhe da chama",
      plano: "detalhe",
      locacao: "INT. FAROL DE PAPEL - NOITE",
      descricao: "A chama dança atrás do papel encerado, sem fala: só o mar ao fundo.",
      transicao: "dissolve",
    },
    {
      id: "encerramento",
      titulo: "Amanhecer",
      plano: "plano geral",
      locacao: "EXT. QUEBRA-MAR - AMANHECER",
      descricao: "O sol nasce, Marina apaga a vela e guarda o farol na caixa de madeira.",
      duracaoSeg: 7,
      narracao: "Quando o sol nasce, o farol dorme. Amanhã, ele acende de novo.",
      transicao: "fade",
    },
  ],
};

export function relatorioDemo(): string {
  const projeto = PROJETO_DEMO;
  const linhas = linhaDoTempo(projeto);
  const total = duracaoTotalSeg(projeto);
  const srt = gerarSrt(projeto);
  const legendas = srt.trim() === "" ? 0 : srt.trim().split(/\n\n/).length;
  const problemas = validarProjeto(projeto);
  const { comando } = planoMontagem(projeto);
  const saida: string[] = [
    "ARA 801 — Estúdio de Vídeo · ilha de edição de demonstração",
    `Projeto fictício "${projeto.titulo}": roteiro, montagem e legendas 100% locais.`,
    "",
    `${projeto.cenas.length} cenas · ${projeto.largura}×${projeto.altura} a ${projeto.fps} fps · meta de ${projeto.metaSeg}s`,
    "",
  ];
  for (const linha of linhas) {
    const cena = linha.cena;
    saida.push(
      `[${linha.indice + 1}] ${timecodeQuadros(linha.inicioSeg, projeto.fps)} ${cena.titulo} ` +
        `(${cena.plano}, ${linha.duracaoSeg.toFixed(1)}s ${{ declarada: "declarada", narracao: "da narração", padrao: "padrão" }[linha.origemDuracao]}, ${cena.transicao})`,
    );
    const falado = cena.narracao ?? cena.dialogo;
    if (falado) {
      saida.push(
        `    fala: ${contarPalavras(falado)} palavras ≈ ${estimarNarracaoSeg(falado).toFixed(1)}s de narração`,
      );
    }
  }
  saida.push(
    "",
    `duração total estimada: ${total.toFixed(1)}s (meta ${projeto.metaSeg}s, desvio ${(total - projeto.metaSeg).toFixed(1)}s)`,
    `legendas SRT geradas: ${legendas}`,
    `validação: ${problemas.length === 0 ? "nenhum problema" : problemas.map((p) => `${p.nivel}: ${p.mensagem}`).join("; ")}`,
    "",
    "comando de montagem (gerado, não executado):",
    comando,
  );
  return saida.join("\n") + "\n";
}
