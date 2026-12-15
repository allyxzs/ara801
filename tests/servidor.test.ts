import assert from "node:assert/strict";
import test from "node:test";
import { criarServidor } from "../src/servidor.ts";
import type { AddressInfo } from "node:net";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const porta = (servidor.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    servidor.close();
  }
}

test("página é a ilha de edição com timeline", async () => {
  await comServidor(async (base) => {
    const resposta = await fetch(base + "/");
    assert.equal(resposta.status, 200);
    const html = await resposta.text();
    for (const trecho of ["ilha de edição", "timecode", "Timeline", "playhead", "monitor"]) {
      assert.ok(html.includes(trecho), `página sem ${trecho}`);
    }
    assert.equal(resposta.headers.get("cache-control"), "no-store");
  });
});

test("health e demo JSON", async () => {
  await comServidor(async (base) => {
    const health = (await (await fetch(base + "/api/health")).json()) as Record<string, unknown>;
    assert.equal(health.ok, true);
    assert.equal(health.agente, "ara801");
    const demo = (await (await fetch(base + "/api/demo")).json()) as {
      totalSeg: number;
      legendas: number;
      linha: unknown[];
      problemas: unknown[];
    };
    assert.equal(demo.totalSeg, 38);
    assert.equal(demo.legendas, 10);
    assert.equal(demo.linha.length, 6);
    assert.equal(demo.problemas.length, 1);
  });
});

test("srt, roteiro e planos em texto", async () => {
  await comServidor(async (base) => {
    const srt = await (await fetch(base + "/api/srt")).text();
    assert.match(srt, /^1\n00:00:00,000 --> /);
    const roteiro = await (await fetch(base + "/api/roteiro")).text();
    assert.match(roteiro, /EXT\. QUEBRA-MAR/);
    const csv = await (await fetch(base + "/api/planos?formato=csv")).text();
    assert.match(csv, /^cena,titulo,plano/);
  });
});

test("POST /api/validar analisa projeto enviado e 404 no resto", async () => {
  await comServidor(async (base) => {
    const resposta = await fetch(base + "/api/validar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        titulo: "Curto",
        metaSeg: 10,
        cenas: [{ titulo: "Única", plano: "geral", duracaoSeg: 10, narracao: "Oi, mundo." }],
      }),
    });
    assert.equal(resposta.status, 200);
    const dados = (await resposta.json()) as { totalSeg: number; problemas: unknown[]; srt: string };
    assert.equal(dados.totalSeg, 10);
    assert.deepEqual(dados.problemas, []);
    assert.match(dados.srt, /Oi, mundo\./);
    const naoAchou = await fetch(base + "/nada");
    assert.equal(naoAchou.status, 404);
  });
});
