// projeto.ts — núcleo do ARA 801 Estúdio de Vídeo.
//
// Modelo de projeto de vídeo curto (cenas, planos, narração, transições),
// estimativa de tempo de narração, legendas SRT com timecodes, lista de
// planos (shot list), roteiro formatado, plano de montagem com comando
// ffmpeg montado (só gera o comando — nunca executa) e validação.
// TypeScript no Node 22+ (type stripping), zero dependências, tudo local.

export type Transicao = "corte" | "fade" | "dissolve" | "wipe" | "zoom";

export const TRANSICOES: Transicao[] = ["corte", "fade", "dissolve", "wipe", "zoom"];

export interface Cena {
  id: string;
  titulo: string;
  /** enquadramento: "plano geral", "close", "detalhe", "aéreo"… */
  plano: string;
  /** locação no formato de roteiro, ex.: "INT. FAROL - NOITE" */
  locacao: string;
  descricao: string;
  /** duração declarada em segundos; se ausente, estima pela narração */
  duracaoSeg?: number;
  narracao?: string;
  /** fala de personagem, ex.: "MARINA: A luz voltou." */
  dialogo?: string;
  transicao: Transicao;
}

export interface Projeto {
  titulo: string;
  /** duração-alvo em segundos */
  metaSeg: number;
  fps: number;
  largura: number;
  altura: number;
  cenas: Cena[];
}

export interface CenaNaLinha {
  cena: Cena;
  indice: number;
  inicioSeg: number;
  fimSeg: number;
  duracaoSeg: number;
  /** de onde veio a duração: declarada, estimada da narração ou padrão */
  origemDuracao: "declarada" | "narracao" | "padrao";
}

/** Palavras por minuto de uma narração calma em português. */
export const PPM_PADRAO = 150;

export function contarPalavras(texto: string): number {
  const limpo = texto.trim();
  return limpo === "" ? 0 : limpo.split(/\s+/).length;
}

/** Segundos para narrar o texto (1 casa decimal, mínimo 0). */
export function estimarNarracaoSeg(texto: string, ppm: number = PPM_PADRAO): number {
  const palavras = contarPalavras(texto);
  if (palavras === 0 || ppm <= 0) return 0;
  return Math.round((palavras / ppm) * 60 * 10) / 10;
}

export function textoFalado(cena: Cena): string {
  return [cena.narracao ?? "", cena.dialogo ?? ""].join(" ").trim();
}

/** Duração efetiva da cena: declarada > estimativa da fala > padrão 3s. */
export function duracaoCena(cena: Cena): { seg: number; origem: CenaNaLinha["origemDuracao"] } {
  if (cena.duracaoSeg !== undefined && cena.duracaoSeg > 0) {
    return { seg: cena.duracaoSeg, origem: "declarada" };
  }
  const falado = textoFalado(cena);
  if (falado !== "") {
    // respiro de entrada/saída sobre a estimativa pura
    return { seg: Math.round((estimarNarracaoSeg(falado) + 1) * 10) / 10, origem: "narracao" };
  }
  return { seg: 3, origem: "padrao" };
}

/** Linha do tempo cumulativa do projeto. */
export function linhaDoTempo(projeto: Projeto): CenaNaLinha[] {
  const linhas: CenaNaLinha[] = [];
  let cursor = 0;
  projeto.cenas.forEach((cena, indice) => {
    const { seg, origem } = duracaoCena(cena);
    linhas.push({
      cena,
      indice,
      inicioSeg: Math.round(cursor * 10) / 10,
      fimSeg: Math.round((cursor + seg) * 10) / 10,
      duracaoSeg: seg,
      origemDuracao: origem,
    });
    cursor += seg;
  });
  return linhas;
}

export function duracaoTotalSeg(projeto: Projeto): number {
  const linhas = linhaDoTempo(projeto);
  return linhas.length === 0 ? 0 : linhas[linhas.length - 1].fimSeg;
}

/** Timecode HH:MM:SS,mmm (formato SRT). */
export function timecodeSrt(seg: number): string {
  const totalMs = Math.round(seg * 1000);
  const ms = totalMs % 1000;
  const s = Math.floor(totalMs / 1000) % 60;
  const m = Math.floor(totalMs / 60000) % 60;
  const h = Math.floor(totalMs / 3600000);
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${dois(h)}:${dois(m)}:${dois(s)},${String(ms).padStart(3, "0")}`;
}

/** Timecode de ilha de edição HH:MM:SS:FF na taxa de quadros dada. */
export function timecodeQuadros(seg: number, fps: number): string {
  const totalQuadros = Math.round(seg * fps);
  const ff = totalQuadros % fps;
  const s = Math.floor(totalQuadros / fps) % 60;
  const m = Math.floor(totalQuadros / (fps * 60)) % 60;
  const h = Math.floor(totalQuadros / (fps * 3600));
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${dois(h)}:${dois(m)}:${dois(s)}:${dois(ff)}`;
}

/** Quebra um texto falado em legendas de até ~42 caracteres por linha. */
export function quebrarLegendas(texto: string, maxCaracteres = 42): string[] {
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  const legendas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    if (atual === "") {
      atual = palavra;
    } else if (atual.length + 1 + palavra.length <= maxCaracteres) {
      atual += " " + palavra;
    } else {
      legendas.push(atual);
      atual = palavra;
    }
  }
  if (atual !== "") legendas.push(atual);
  return legendas;
}

/**
 * Legendas SRT do projeto: cada cena com fala vira uma ou mais legendas,
 * distribuídas proporcionalmente ao tamanho do texto dentro da cena.
 */
export function gerarSrt(projeto: Projeto): string {
  const blocos: string[] = [];
  let numero = 1;
  for (const linha of linhaDoTempo(projeto)) {
    const falado = textoFalado(linha.cena);
    if (falado === "") continue;
    const legendas = quebrarLegendas(falado);
    const totalCaracteres = legendas.reduce((soma, l) => soma + l.length, 0);
    let cursor = linha.inicioSeg;
    legendas.forEach((legenda, i) => {
      const fatia = (linha.duracaoSeg * legenda.length) / totalCaracteres;
      const fim = i === legendas.length - 1 ? linha.fimSeg : cursor + fatia;
      blocos.push(`${numero}\n${timecodeSrt(cursor)} --> ${timecodeSrt(fim)}\n${legenda}`);
      numero++;
      cursor = fim;
    });
  }
  return blocos.join("\n\n") + (blocos.length > 0 ? "\n" : "");
}

function escaparCsv(campo: string): string {
  return /[",\n]/.test(campo) ? `"${campo.replaceAll('"', '""')}"` : campo;
}

/** Lista de planos (shot list) em Markdown ou CSV. */
export function listaDePlanos(projeto: Projeto, formato: "markdown" | "csv"): string {
  const linhas = linhaDoTempo(projeto);
  if (formato === "csv") {
    const cabecalho = "cena,titulo,plano,locacao,inicio,fim,duracao_seg,transicao";
    const corpo = linhas.map((l) =>
      [
        String(l.indice + 1),
        escaparCsv(l.cena.titulo),
        escaparCsv(l.cena.plano),
        escaparCsv(l.cena.locacao),
        timecodeQuadros(l.inicioSeg, projeto.fps),
        timecodeQuadros(l.fimSeg, projeto.fps),
        l.duracaoSeg.toFixed(1),
        l.cena.transicao,
      ].join(","),
    );
    return [cabecalho, ...corpo].join("\n") + "\n";
  }
  const cabecalho =
    `# Lista de planos — ${projeto.titulo}\n\n` +
    `| Cena | Título | Plano | Locação | Início | Duração | Transição |\n` +
    `|---|---|---|---|---|---|---|\n`;
  const corpo = linhas
    .map(
      (l) =>
        `| ${l.indice + 1} | ${l.cena.titulo} | ${l.cena.plano} | ${l.cena.locacao} | ` +
        `${timecodeQuadros(l.inicioSeg, projeto.fps)} | ${l.duracaoSeg.toFixed(1)}s | ${l.cena.transicao} |`,
    )
    .join("\n");
  return cabecalho + corpo + "\n";
}

/** Roteiro formatado (cabeçalho de cena, ação, diálogo centrado). */
export function gerarRoteiro(projeto: Projeto): string {
  const linhas: string[] = [
    projeto.titulo.toUpperCase(),
    `Vídeo curto · meta de ${projeto.metaSeg}s · ${projeto.largura}×${projeto.altura} a ${projeto.fps} fps`,
    "",
  ];
  for (const linha of linhaDoTempo(projeto)) {
    const cena = linha.cena;
    linhas.push(
      `${linha.indice + 1}. ${cena.locacao}  (${cena.plano}, ${linha.duracaoSeg.toFixed(1)}s, ${cena.transicao})`,
      "",
      cena.descricao,
      "",
    );
    if (cena.narracao) {
      linhas.push("                    NARRADOR (V.O.)", `          ${cena.narracao}`, "");
    }
    if (cena.dialogo) {
      const [quem, ...resto] = cena.dialogo.split(":");
      if (resto.length > 0) {
        linhas.push(`                    ${quem.trim().toUpperCase()}`, `          ${resto.join(":").trim()}`, "");
      } else {
        linhas.push(`          ${cena.dialogo}`, "");
      }
    }
  }
  linhas.push(`FIM — duração estimada ${duracaoTotalSeg(projeto).toFixed(1)}s (meta ${projeto.metaSeg}s)`);
  return linhas.join("\n") + "\n";
}

function citarShell(texto: string): string {
  return `'${texto.replaceAll("'", `'\\''`)}'`;
}

/**
 * Plano de montagem: monta (mas NÃO executa) o comando ffmpeg que
 * normaliza cada cena para a resolução/fps do projeto, concatena na
 * ordem da linha do tempo e queima as legendas geradas.
 */
export function planoMontagem(projeto: Projeto): { comando: string; passos: string[] } {
  const linhas = linhaDoTempo(projeto);
  const entradas = linhas.map((l) => `-i cena${String(l.indice + 1).padStart(2, "0")}.mp4`);
  const filtros = linhas.map(
    (l) =>
      `[${l.indice}:v]trim=duration=${l.duracaoSeg.toFixed(1)},` +
      `scale=${projeto.largura}:${projeto.altura}:force_original_aspect_ratio=decrease,` +
      `pad=${projeto.largura}:${projeto.altura}:(ow-iw)/2:(oh-ih)/2,fps=${projeto.fps},setsar=1[v${l.indice}]`,
  );
  const rotulos = linhas.map((l) => `[v${l.indice}]`).join("");
  filtros.push(`${rotulos}concat=n=${linhas.length}:v=1:a=0,subtitles=legendas.srt[saida]`);
  const saida = `${projeto.titulo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mp4`;
  const comando =
    `ffmpeg ${entradas.join(" ")} -filter_complex ${citarShell(filtros.join(";"))} ` +
    `-map "[saida]" -c:v libx264 -pix_fmt yuv420p ${citarShell(saida)}`;
  const passos = [
    `1. Grave ou gere cena01.mp4…cena${String(linhas.length).padStart(2, "0")}.mp4 na ordem da lista de planos.`,
    `2. Gere as legendas: ./bin/ara801 srt > legendas.srt`,
    `3. Rode o comando abaixo (o ARA 801 só monta o comando; quem executa é você).`,
    `4. Confira o total: ${duracaoTotalSeg(projeto).toFixed(1)}s estimados para meta de ${projeto.metaSeg}s.`,
  ];
  return { comando, passos };
}

export interface Problema {
  cena?: number;
  nivel: "erro" | "aviso";
  mensagem: string;
}

/** Validação do projeto: durações, fala longa demais, meta, transições. */
export function validarProjeto(projeto: Projeto): Problema[] {
  const problemas: Problema[] = [];
  if (projeto.cenas.length === 0) {
    problemas.push({ nivel: "erro", mensagem: "projeto sem nenhuma cena" });
    return problemas;
  }
  for (const linha of linhaDoTempo(projeto)) {
    const cena = linha.cena;
    const n = linha.indice + 1;
    if (linha.origemDuracao === "padrao") {
      problemas.push({
        cena: n,
        nivel: "aviso",
        mensagem: `cena ${n} (${cena.titulo}) sem duração nem fala — assumidos 3,0s padrão`,
      });
    }
    if (!TRANSICOES.includes(cena.transicao)) {
      problemas.push({ cena: n, nivel: "erro", mensagem: `cena ${n} com transição desconhecida: ${cena.transicao}` });
    }
    if (cena.plano.trim() === "") {
      problemas.push({ cena: n, nivel: "aviso", mensagem: `cena ${n} sem plano de câmera definido` });
    }
    const falado = textoFalado(cena);
    if (falado !== "" && linha.origemDuracao === "declarada") {
      const necessario = estimarNarracaoSeg(falado);
      if (necessario > linha.duracaoSeg) {
        problemas.push({
          cena: n,
          nivel: "erro",
          mensagem:
            `cena ${n} (${cena.titulo}): fala de ${contarPalavras(falado)} palavras pede ` +
            `~${necessario.toFixed(1)}s mas a cena tem ${linha.duracaoSeg.toFixed(1)}s`,
        });
      }
    }
  }
  const total = duracaoTotalSeg(projeto);
  const desvio = Math.round((total - projeto.metaSeg) * 10) / 10;
  if (Math.abs(desvio) > projeto.metaSeg * 0.1) {
    problemas.push({
      nivel: "aviso",
      mensagem:
        `duração total ${total.toFixed(1)}s ${desvio > 0 ? "acima" : "abaixo"} da meta de ` +
        `${projeto.metaSeg}s (desvio de ${desvio > 0 ? "+" : ""}${desvio.toFixed(1)}s)`,
    });
  }
  return problemas;
}

/** Lê e valida minimamente um projeto JSON vindo de arquivo/API. */
export function projetoDeJson(dados: unknown): Projeto {
  if (typeof dados !== "object" || dados === null) {
    throw new Error("projeto deve ser um objeto JSON");
  }
  const p = dados as Record<string, unknown>;
  if (!Array.isArray(p.cenas)) throw new Error("projeto sem lista de cenas");
  const cenas: Cena[] = p.cenas.map((bruta, i) => {
    const c = bruta as Record<string, unknown>;
    const texto = (chave: string, padrao = "") =>
      typeof c[chave] === "string" ? (c[chave] as string) : padrao;
    return {
      id: texto("id", `cena-${i + 1}`),
      titulo: texto("titulo", `Cena ${i + 1}`),
      plano: texto("plano"),
      locacao: texto("locacao", "INT. ESTÚDIO - DIA"),
      descricao: texto("descricao"),
      duracaoSeg: typeof c.duracaoSeg === "number" ? c.duracaoSeg : undefined,
      narracao: texto("narracao") || undefined,
      dialogo: texto("dialogo") || undefined,
      transicao: (texto("transicao", "corte") as Transicao),
    };
  });
  const numero = (chave: string, padrao: number) =>
    typeof p[chave] === "number" ? (p[chave] as number) : padrao;
  return {
    titulo: typeof p.titulo === "string" ? p.titulo : "Sem título",
    metaSeg: numero("metaSeg", 60),
    fps: numero("fps", 30),
    largura: numero("largura", 1920),
    altura: numero("altura", 1080),
    cenas,
  };
}
