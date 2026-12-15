<p align="center">
  <img src="assets/logo.svg" width="180" alt="Ilha de edição com monitor, timecode e timeline">
</p>

<h1 align="center">ARA 801 — Estúdio de Vídeo</h1>

<p align="center"><em>A ilha acende, o corte é seu.</em></p>

<p align="center">
  <img src="assets/demo.gif" width="820" alt="Playhead tocando a timeline da ilha de edição, com monitor de programa e timecode">
</p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Ilha de edição do ARA 801: monitor com a cena 3, painel da cena e timeline com seis blocos">
</p>

O **Estúdio de Vídeo** é roteiro, geração e montagem de vídeos curtos
**100% na sua máquina**: modelo de projeto com cenas, planos e
transições, estimativa de tempo de narração por palavras, legendas
**SRT** com timecodes, **lista de planos** em Markdown/CSV, **roteiro
formatado**, plano de montagem com o **comando ffmpeg montado** (ele
gera o comando; quem executa é você) e **validação** de durações, fala
longa demais e meta. TypeScript no Node 22+ (type stripping nativo),
zero dependências, sem nuvem, sem conta, sem telemetria.

É o agente **801** da família ARA, na leva **8xx Criação & Mídia**.

## O curta de demonstração

`./bin/ara801 demo` monta **"O farol de papel"**, curta fictício de 6
cenas em 1920×1080 a 30 fps com meta de 40s. Valores conferidos,
sempre os mesmos em qualquer máquina:

| # | Início | Cena | Plano | Duração | Origem | Transição |
|---|---|---|---|---|---|---|
| 1 | 00:00:00:00 | Abertura no quebra-mar | plano geral | 6,0s | declarada | fade |
| 2 | 00:00:06:00 | Mãos que dobram | close | 9,0s | da narração (20 palavras ≈ 8,0s + respiro) | dissolve |
| 3 | 00:00:15:00 | A promessa | plano médio | 5,0s | declarada | corte |
| 4 | 00:00:20:00 | O barco volta | aéreo | 8,0s | declarada | wipe |
| 5 | 00:00:28:00 | Detalhe da chama | detalhe | 3,0s | padrão (sem duração nem fala) | dissolve |
| 6 | 00:00:31:00 | Amanhecer | plano geral | 7,0s | declarada | fade |

- **Duração total estimada: 38,0s** (meta 40s, desvio de −2,0s).
- **10 legendas SRT** geradas — a primeira vai de `00:00:00,000` a
  `00:00:04,138` ("Toda noite, o farol de papel acende para"), a última
  de `00:00:35,820` a `00:00:38,000` ("ele acende de novo."). A cena 5,
  muda, não gera legenda.
- **Validação:** um único aviso — a cena 5 não tem duração nem fala e
  assumiu os 3,0s padrão. É de propósito: a demo mostra o validador
  trabalhando.
- A estimativa de narração usa 150 palavras por minuto (narração calma
  em português): 12 palavras ≈ 4,8s.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Linha do tempo das seis cenas da demo com a marca da meta de 40 segundos, gerada pelo próprio código">
</p>

## Como rodar

Pré-requisito: Node 22.18+ (TypeScript com type stripping nativo, nada
para baixar).

```sh
./bin/ara801 demo                              # o curta de demonstração
./bin/ara801 serve                             # ilha de edição em http://127.0.0.1:8010
./bin/ara801 srt > legendas.srt                # legendas da demo
./bin/ara801 srt meu-projeto.json              # legendas do seu projeto
./bin/ara801 roteiro                           # roteiro formatado
./bin/ara801 planos                            # lista de planos (Markdown)
./bin/ara801 planos --csv                      # lista de planos (CSV)
./bin/ara801 validar meu-projeto.json          # problemas: duração, fala, meta
./bin/ara801 montagem                          # passos + comando ffmpeg
./bin/ara801 grafico                           # SVG da linha do tempo
./bin/ara801 --help                            # ajuda completa
```

Sem arquivo, os comandos usam a demo. O formato do projeto está em
[`exemplo/projeto-demo.json`](exemplo/projeto-demo.json): título, meta
em segundos, fps, resolução e cenas com plano, locação, descrição,
duração opcional, narração/diálogo e transição (`corte`, `fade`,
`dissolve`, `wipe`, `zoom`). Cena sem duração tem o tempo estimado pela
fala (+1s de respiro); sem fala também, assume 3s e a validação avisa.

O plano de montagem normaliza cada `cenaNN.mp4` para a resolução/fps do
projeto, concatena na ordem da linha do tempo e queima `legendas.srt`:

```sh
ffmpeg -i cena01.mp4 -i cena02.mp4 … -filter_complex '[0:v]trim=duration=6.0,scale=1920:1080:…' \
  -map "[saida]" -c:v libx264 -pix_fmt yuv420p 'o-farol-de-papel.mp4'
```

## A ilha de edição web

`./bin/ara801 serve` abre o console em `http://127.0.0.1:8010` (só
localhost): **monitor de programa** com a legenda da cena e timecode
grande em verde de fósforo, botão de tocar que avança o **playhead**,
painel da cena selecionada com validação e o início do SRT, e a
**timeline** horizontal com blocos coloridos proporcionais à duração —
**arrastáveis** para remontar o curta (a linha do tempo recalcula na
hora), com trilhas V1, A1 e CC.

### API (local)

| Rota | Resposta |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara801",...}` |
| `GET /api/demo` | projeto, linha do tempo, total, legendas, problemas, montagem |
| `GET /api/srt` | legendas SRT da demo (texto) |
| `GET /api/roteiro` | roteiro formatado (texto) |
| `GET /api/planos?formato=csv` | lista de planos (Markdown ou CSV) |
| `POST /api/validar` | analisa um projeto JSON enviado no corpo |

## Testes

```sh
make test    # node --test tests/*.test.ts (20 testes)
make check   # testes + gráfico byte a byte + demo
```

Os testes cobrem o núcleo (estimativa de narração, origens de duração,
timecodes SRT/quadros, quebra de legendas, SRT conferido, planos
Markdown/CSV, roteiro, comando ffmpeg, validação completa, JSON
inválido), a demo/gráfico determinísticos, a CLI e o servidor (página,
health, demo, textos e `POST /api/validar`).

## Privacidade

Local e privado por construção: nenhum byte sai da máquina, o servidor
escuta só em `127.0.0.1`, não há log de acesso, as respostas levam
`Cache-Control: no-store` e a página não carrega CDN nem fonte externa.
O ffmpeg nunca é executado pelo agente — o comando é só texto para você
revisar e rodar.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
