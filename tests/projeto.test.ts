import assert from "node:assert/strict";
import test from "node:test";
import { PROJETO_DEMO } from "../src/demo.ts";
import {
  contarPalavras,
  duracaoCena,
  duracaoTotalSeg,
  estimarNarracaoSeg,
  gerarRoteiro,
  gerarSrt,
  linhaDoTempo,
  listaDePlanos,
  planoMontagem,
  projetoDeJson,
  quebrarLegendas,
  timecodeQuadros,
  timecodeSrt,
  validarProjeto,
} from "../src/projeto.ts";
import type { Projeto } from "../src/projeto.ts";

test("contagem de palavras e estimativa de narração", () => {
  assert.equal(contarPalavras("  Toda noite, o farol acende  "), 5);
  assert.equal(contarPalavras(""), 0);
  // 150 ppm = 2,5 palavras/s: 12 palavras ≈ 4,8s
  assert.equal(estimarNarracaoSeg("um dois três quatro cinco seis sete oito nove dez onze doze"), 4.8);
  assert.equal(estimarNarracaoSeg(""), 0);
});

test("duração da cena: declarada, narração e padrão", () => {
  const base = PROJETO_DEMO.cenas[0];
  assert.deepEqual(duracaoCena(base), { seg: 6, origem: "declarada" });
  assert.deepEqual(duracaoCena(PROJETO_DEMO.cenas[1]), { seg: 9, origem: "narracao" });
  assert.deepEqual(duracaoCena(PROJETO_DEMO.cenas[4]), { seg: 3, origem: "padrao" });
});

test("linha do tempo da demo soma 38s na meta de 40s", () => {
  const linha = linhaDoTempo(PROJETO_DEMO);
  assert.equal(linha.length, 6);
  assert.equal(linha[0].inicioSeg, 0);
  assert.equal(linha[1].inicioSeg, 6);
  assert.equal(linha[5].inicioSeg, 31);
  assert.equal(duracaoTotalSeg(PROJETO_DEMO), 38);
});

test("timecodes SRT e de quadros", () => {
  assert.equal(timecodeSrt(0), "00:00:00,000");
  assert.equal(timecodeSrt(65.25), "00:01:05,250");
  assert.equal(timecodeSrt(3661.5), "01:01:01,500");
  assert.equal(timecodeQuadros(6, 30), "00:00:06:00");
  assert.equal(timecodeQuadros(6.5, 30), "00:00:06:15");
  assert.equal(timecodeQuadros(38, 30), "00:00:38:00");
});

test("quebra de legendas respeita o limite", () => {
  const legendas = quebrarLegendas("Toda noite, o farol de papel acende para quem volta do mar.");
  assert.deepEqual(legendas, ["Toda noite, o farol de papel acende para", "quem volta do mar."]);
  for (const legenda of legendas) assert.ok(legenda.length <= 42);
});

test("SRT da demo: 10 legendas, primeira e última conferidas", () => {
  const srt = gerarSrt(PROJETO_DEMO);
  const blocos = srt.trim().split(/\n\n/);
  assert.equal(blocos.length, 10);
  assert.match(blocos[0], /^1\n00:00:00,000 --> 00:00:04,138\nToda noite/);
  assert.match(blocos[9], /^10\n00:00:35,820 --> 00:00:38,000\nele acende de novo\.$/);
  // cena muda (detalhe da chama, 28–31s) não gera legenda própria
  assert.ok(!/\n00:00:(29|30),/.test(srt));
});

test("lista de planos em Markdown e CSV", () => {
  const md = listaDePlanos(PROJETO_DEMO, "markdown");
  assert.match(md, /# Lista de planos — O farol de papel/);
  assert.match(md, /\| 2 \| Mãos que dobram \| close \| INT\. OFICINA - NOITE \| 00:00:06:00 \| 9\.0s \| dissolve \|/);
  const csv = listaDePlanos(PROJETO_DEMO, "csv");
  const linhas = csv.trim().split("\n");
  assert.equal(linhas[0], "cena,titulo,plano,locacao,inicio,fim,duracao_seg,transicao");
  assert.equal(linhas.length, 7);
  assert.match(linhas[6], /^6,Amanhecer,plano geral,/);
});

test("roteiro formatado com cabeçalhos e diálogo", () => {
  const roteiro = gerarRoteiro(PROJETO_DEMO);
  assert.match(roteiro, /^O FAROL DE PAPEL/);
  assert.match(roteiro, /1\. EXT\. QUEBRA-MAR - ENTARDECER {2}\(plano geral, 6\.0s, fade\)/);
  assert.match(roteiro, /NARRADOR \(V\.O\.\)/);
  assert.match(roteiro, / {20}MARINA\n {10}Se a luz apagar/);
  assert.match(roteiro, /FIM — duração estimada 38\.0s \(meta 40s\)/);
});

test("plano de montagem monta o comando ffmpeg sem executar", () => {
  const { comando, passos } = planoMontagem(PROJETO_DEMO);
  assert.match(comando, /^ffmpeg -i cena01\.mp4/);
  assert.match(comando, /concat=n=6:v=1:a=0,subtitles=legendas\.srt/);
  assert.match(comando, /scale=1920:1080/);
  assert.match(comando, /'o-farol-de-papel\.mp4'$/);
  assert.equal(passos.length, 4);
});

test("validação da demo aponta só o aviso da cena muda", () => {
  const problemas = validarProjeto(PROJETO_DEMO);
  assert.equal(problemas.length, 1);
  assert.equal(problemas[0].nivel, "aviso");
  assert.equal(problemas[0].cena, 5);
});

test("validação pega fala longa, transição ruim e meta estourada", () => {
  const projeto: Projeto = {
    titulo: "Teste",
    metaSeg: 10,
    fps: 30,
    largura: 1280,
    altura: 720,
    cenas: [
      {
        id: "a", titulo: "Apressada", plano: "", locacao: "INT. X - DIA",
        descricao: "", duracaoSeg: 2,
        narracao: "uma frase bem longa demais para caber em dois segundos de cena com certeza absoluta",
        transicao: "giro" as Projeto["cenas"][number]["transicao"],
      },
      {
        id: "b", titulo: "Longa", plano: "geral", locacao: "EXT. Y - DIA",
        descricao: "", duracaoSeg: 30, transicao: "corte",
      },
    ],
  };
  const mensagens = validarProjeto(projeto).map((p) => `${p.nivel}: ${p.mensagem}`).join("\n");
  assert.match(mensagens, /erro: cena 1 .* pede ~\d/);
  assert.match(mensagens, /erro: cena 1 com transição desconhecida: giro/);
  assert.match(mensagens, /aviso: cena 1 sem plano/);
  assert.match(mensagens, /aviso: duração total 32\.0s acima da meta de 10s/);
});

test("projeto vazio e JSON inválido", () => {
  const vazio = projetoDeJson({ titulo: "Nada", cenas: [] });
  assert.deepEqual(validarProjeto(vazio), [{ nivel: "erro", mensagem: "projeto sem nenhuma cena" }]);
  assert.throws(() => projetoDeJson({}), /sem lista de cenas/);
  assert.throws(() => projetoDeJson("não"), /objeto JSON/);
  const minimo = projetoDeJson({ cenas: [{ titulo: "Só título" }] });
  assert.equal(minimo.metaSeg, 60);
  assert.equal(minimo.cenas[0].transicao, "corte");
  assert.equal(duracaoTotalSeg(minimo), 3);
});
