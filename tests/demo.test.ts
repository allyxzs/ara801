import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PROJETO_DEMO, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { gerarSrt, projetoDeJson } from "../src/projeto.ts";

test("demo determinística com valores conferidos", () => {
  const relatorio = relatorioDemo();
  assert.equal(relatorio, relatorioDemo());
  assert.match(relatorio, /6 cenas · 1920×1080 a 30 fps · meta de 40s/);
  assert.match(relatorio, /duração total estimada: 38\.0s \(meta 40s, desvio -2\.0s\)/);
  assert.match(relatorio, /legendas SRT geradas: 10/);
  assert.match(relatorio, /\[2\] 00:00:06:00 Mãos que dobram \(close, 9\.0s da narração, dissolve\)/);
});

test("exemplo/projeto-demo.json é o projeto da demo", () => {
  const bruto = JSON.parse(readFileSync(new URL("../exemplo/projeto-demo.json", import.meta.url), "utf-8"));
  const projeto = projetoDeJson(bruto);
  assert.equal(projeto.titulo, PROJETO_DEMO.titulo);
  assert.equal(projeto.cenas.length, 6);
  assert.equal(gerarSrt(projeto), gerarSrt(PROJETO_DEMO));
});

test("gráfico determinístico da linha do tempo", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.match(svg, /Linha do tempo de “O farol de papel” — 6 cenas, 38\.0s estimados \(meta 40s\)/);
  assert.match(svg, /meta 40s/);
});
