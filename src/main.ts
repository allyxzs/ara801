// main.ts — CLI do ARA 801 Estúdio de Vídeo.
//
//   bin/ara801 demo                 demonstração determinística
//   bin/ara801 serve [--porta N]    ilha de edição em http://127.0.0.1:8010
//   bin/ara801 grafico [arquivo]    SVG da linha do tempo da demo
//   bin/ara801 srt [projeto.json]   legendas SRT (demo ou arquivo)
//   bin/ara801 roteiro [arquivo]    roteiro formatado
//   bin/ara801 planos [arquivo] [--csv]  lista de planos
//   bin/ara801 validar [arquivo]    problemas do projeto
//   bin/ara801 montagem [arquivo]   plano + comando ffmpeg (não executa)
//   bin/ara801 --help / --version
//
// Sem arquivo, os comandos usam o projeto fictício da demo.
// Tudo local: nenhum byte sai desta máquina.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { PROJETO_DEMO, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import {
  gerarRoteiro,
  gerarSrt,
  listaDePlanos,
  planoMontagem,
  projetoDeJson,
  validarProjeto,
} from "./projeto.ts";
import type { Projeto } from "./projeto.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 801 · Estúdio de Vídeo ${VERSAO}
A ilha acende, o corte é seu.

Roteiro, geração e montagem de vídeos curtos 100% locais (TypeScript no
Node 22+, zero dependências): cenas e planos, estimativa de narração,
legendas SRT com timecodes, lista de planos, roteiro formatado, plano
de montagem com comando ffmpeg montado (gerado, nunca executado) e
validação de durações e meta.

Uso:
  ./bin/ara801 demo                 demonstração com "O farol de papel"
  ./bin/ara801 serve                ilha de edição em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara801 serve --porta 8010
  ./bin/ara801 grafico              imprime o SVG da linha do tempo
  ./bin/ara801 grafico arq.svg      grava o gráfico em arq.svg
  ./bin/ara801 srt                  legendas SRT da demo
  ./bin/ara801 srt projeto.json     legendas SRT do seu projeto
  ./bin/ara801 roteiro [arquivo]    roteiro formatado
  ./bin/ara801 planos [arquivo]     lista de planos em Markdown
  ./bin/ara801 planos --csv         lista de planos em CSV
  ./bin/ara801 validar [arquivo]    problemas (duração, fala, meta)
  ./bin/ara801 montagem [arquivo]   passos + comando ffmpeg
  ./bin/ara801 help                 esta ajuda

Sem arquivo, srt/roteiro/planos/validar/montagem usam a demo.
Formato do projeto: veja exemplo/projeto-demo.json.
`;

function carregarProjeto(args: string[]): Projeto {
  const arquivo = args.find((a) => !a.startsWith("--"));
  if (!arquivo) return PROJETO_DEMO;
  return projetoDeJson(JSON.parse(readFileSync(arquivo, "utf-8")));
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "versao":
        console.log(`ara801-estudio-de-video ${VERSAO}`);
        return 0;
      case "demo":
        process.stdout.write(relatorioDemo());
        return 0;
      case "grafico": {
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, gerarGrafico());
          console.log(`gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(gerarGrafico());
        }
        return 0;
      }
      case "serve":
      case "servir": {
        const i = args.indexOf("--porta");
        const porta = i >= 0 ? Number(args[i + 1]) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          console.error("erro: porta inválida");
          return 2;
        }
        servir(porta);
        return 0;
      }
      case "srt":
        process.stdout.write(gerarSrt(carregarProjeto(args)));
        return 0;
      case "roteiro":
        process.stdout.write(gerarRoteiro(carregarProjeto(args)));
        return 0;
      case "planos":
        process.stdout.write(listaDePlanos(carregarProjeto(args), args.includes("--csv") ? "csv" : "markdown"));
        return 0;
      case "validar": {
        const projeto = carregarProjeto(args);
        const problemas = validarProjeto(projeto);
        if (problemas.length === 0) {
          console.log(`"${projeto.titulo}": nenhum problema — pode montar.`);
          return 0;
        }
        for (const problema of problemas) {
          console.log(`${problema.nivel}: ${problema.mensagem}`);
        }
        return problemas.some((p) => p.nivel === "erro") ? 1 : 0;
      }
      case "montagem": {
        const { comando: cmd, passos } = planoMontagem(carregarProjeto(args));
        console.log(passos.join("\n"));
        console.log("\n" + cmd);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
        return 2;
    }
  } catch (erro) {
    console.error(`erro: ${(erro as Error).message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
