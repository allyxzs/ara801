# Changelog

## 1.0.0 — 2026-12-15

- Primeira versão do ARA 801 — Estúdio de Vídeo (família 8xx Criação & Mídia).
- Núcleo TypeScript zero dependências: modelo de projeto (cenas, planos,
  transições), estimativa de narração por palavras, legendas SRT com
  timecodes, lista de planos Markdown/CSV, roteiro formatado, plano de
  montagem com comando ffmpeg gerado (não executado) e validação.
- CLI: `demo`, `grafico`, `serve`, `srt`, `roteiro`, `planos`, `validar`,
  `montagem`.
- Interface web em ilha de edição (127.0.0.1:8010): monitor de programa
  com timecode, timeline com blocos arrastáveis, playhead e trilhas A1/CC.
