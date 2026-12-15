// servidor.ts — HTTP local do ARA 801, só em 127.0.0.1:8010.
// Sem log de acesso, Cache-Control: no-store, sem rede externa.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { PROJETO_DEMO } from "./demo.ts";
import { PAGINA_HTML } from "./pagina.ts";
import {
  duracaoTotalSeg,
  gerarRoteiro,
  gerarSrt,
  linhaDoTempo,
  listaDePlanos,
  planoMontagem,
  projetoDeJson,
  validarProjeto,
} from "./projeto.ts";

export const PORTA_PADRAO = 8010;
const LIMITE_CORPO = 512 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(corpo);
}

function responderTexto(res: ServerResponse, status: number, texto: string, tipo = "text/plain"): void {
  res.writeHead(status, {
    "content-type": `${tipo}; charset=utf-8`,
    "content-length": Buffer.byteLength(texto),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(texto);
}

async function lerJson(req: IncomingMessage): Promise<unknown> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new Error("corpo da requisição grande demais");
    pedacos.push(buffer);
  }
  return JSON.parse(Buffer.concat(pedacos).toString("utf-8"));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    void tratar(req, res).catch((erro: Error) => {
      responderJson(res, 400, { ok: false, erro: erro.message });
    });
  });
}

async function tratar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;

  if (caminho === "/" && req.method === "GET") {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'",
    });
    res.end(PAGINA_HTML);
    return;
  }
  if (caminho === "/api/health" && req.method === "GET") {
    responderJson(res, 200, { ok: true, agente: "ara801", nome: "Estúdio de Vídeo", versao: "1.0.0" });
    return;
  }
  if (caminho === "/api/demo" && req.method === "GET") {
    const srt = gerarSrt(PROJETO_DEMO);
    responderJson(res, 200, {
      projeto: PROJETO_DEMO,
      linha: linhaDoTempo(PROJETO_DEMO),
      totalSeg: duracaoTotalSeg(PROJETO_DEMO),
      legendas: srt.trim() === "" ? 0 : srt.trim().split(/\n\n/).length,
      problemas: validarProjeto(PROJETO_DEMO),
      montagem: planoMontagem(PROJETO_DEMO),
    });
    return;
  }
  if (caminho === "/api/srt" && req.method === "GET") {
    responderTexto(res, 200, gerarSrt(PROJETO_DEMO));
    return;
  }
  if (caminho === "/api/roteiro" && req.method === "GET") {
    responderTexto(res, 200, gerarRoteiro(PROJETO_DEMO));
    return;
  }
  if (caminho === "/api/planos" && req.method === "GET") {
    const formato = url.searchParams.get("formato") === "csv" ? "csv" : "markdown";
    responderTexto(res, 200, listaDePlanos(PROJETO_DEMO, formato),
      formato === "csv" ? "text/csv" : "text/markdown");
    return;
  }
  if (caminho === "/api/validar" && req.method === "POST") {
    const projeto = projetoDeJson(await lerJson(req));
    responderJson(res, 200, {
      totalSeg: duracaoTotalSeg(projeto),
      linha: linhaDoTempo(projeto),
      problemas: validarProjeto(projeto),
      srt: gerarSrt(projeto),
    });
    return;
  }
  responderJson(res, 404, { ok: false, erro: "rota não encontrada nesta ilha de edição" });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(
      `ARA 801 — ilha de edição acesa em http://127.0.0.1:${porta} (só nesta máquina; Ctrl+C desliga o console)`,
    );
  });
  return servidor;
}
