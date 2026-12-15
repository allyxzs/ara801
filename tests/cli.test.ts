import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

const RAIZ = new URL("..", import.meta.url).pathname;

function rodar(...args: string[]): string {
  return execFileSync("./bin/ara801", args, { cwd: RAIZ, encoding: "utf-8" });
}

test("CLI: versão, demo, srt e planos do exemplo", () => {
  assert.match(rodar("--version"), /ara801-estudio-de-video 1\.0\.0/);
  assert.match(rodar("demo"), /duração total estimada: 38\.0s/);
  assert.match(rodar("srt", "exemplo/projeto-demo.json"), /00:00:35,820 --> 00:00:38,000/);
  assert.match(rodar("planos", "--csv"), /^cena,titulo,plano/m);
  assert.match(rodar("montagem"), /ffmpeg -i cena01\.mp4/);
  assert.match(rodar("--help"), /ilha de edição/);
});
