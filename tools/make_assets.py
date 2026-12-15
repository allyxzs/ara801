#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
REAL de `./bin/ara801 demo` — cenas, durações e total desenhados são os
que o programa imprime, parseados na hora. A cena é a ilha de edição:
monitor de programa com timecode, timeline com blocos proporcionais,
trilhas A1/CC e playhead. No GIF o playhead toca a timeline."""
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"
CORES = [(232, 163, 61), (79, 157, 166), (198, 93, 78),
         (125, 140, 92), (142, 108, 200), (217, 194, 106)]


def fonte(nome, tam):
    return ImageFont.truetype(FD + nome, tam)


SANS = lambda t: fonte("DejaVuSans.ttf", t)            # noqa: E731
SANS_B = lambda t: fonte("DejaVuSans-Bold.ttf", t)     # noqa: E731
MONO = lambda t: fonte("DejaVuSansMono.ttf", t)        # noqa: E731
MONO_B = lambda t: fonte("DejaVuSansMono-Bold.ttf", t)  # noqa: E731


def ler_demo():
    saida = subprocess.run(
        [str(RAIZ / "bin" / "ara801"), "demo"],
        capture_output=True, text=True, check=True, cwd=RAIZ,
    ).stdout
    cenas = []
    for _n, tc, titulo, plano, dur in re.findall(
            r"\[(\d+)\] (\d\d:\d\d:\d\d:\d\d) (.+?) \((.+?), ([\d.]+)s ", saida):
        cenas.append({"tc": tc, "titulo": titulo, "plano": plano, "dur": float(dur)})
    total = re.search(r"duração total estimada: ([\d.]+)s \(meta (\d+)s", saida)
    legendas = re.search(r"legendas SRT geradas: (\d+)", saida)
    if len(cenas) != 6 or not total or not legendas:
        sys.exit("demo inesperada: não consegui parsear cenas/total/legendas")
    return {"cenas": cenas, "total": float(total.group(1)),
            "meta": total.group(2), "legendas": legendas.group(1)}


def cena(dados, progresso=0.4):
    img = Image.new("RGB", (L, A), (14, 16, 21))
    d = ImageDraw.Draw(img, "RGBA")
    d.text((34, 18), "ARA 801 — Estúdio de Vídeo", font=SANS_B(24), fill=(232, 235, 244))
    d.text((786, 26), "ilha de edição · 127.0.0.1:8010", font=MONO(12),
           fill=(139, 147, 167), anchor="ra")
    d.line([(34, 54), (786, 54)], fill=(38, 43, 56))

    posicao = progresso * dados["total"]
    # cena sob o playhead
    acumulado, atual = 0.0, 0
    for i, c in enumerate(dados["cenas"]):
        if posicao < acumulado + c["dur"]:
            atual = i
            break
        acumulado += c["dur"]
    else:
        atual = len(dados["cenas"]) - 1

    # monitor de programa
    d.rounded_rectangle([34, 70, 514, 300], 10, fill=(5, 7, 10), outline=(44, 50, 66), width=2)
    mx0, my0, mx1, my1 = 46, 82, 502, 256
    for y in range(my0, my1):
        t = (y - my0) / (my1 - my0)
        if t < 0.62:
            cor = (int(38 + 190 * t), int(57 + 80 * t), int(107 - 20 * t))
        else:
            cor = (29, 78, 94)
        d.line([(mx0, y), (mx1, y)], fill=cor)
    d.ellipse([372, 116, 424, 168], fill=(255, 214, 110))
    d.ellipse([358, 102, 438, 182], fill=(255, 200, 100, 60))
    d.polygon([(70, 190), (150, 118), (230, 190)], fill=(35, 44, 68))
    d.ellipse([52, 92, 62, 102], fill=(255, 90, 78))
    d.text((68, 90), "PGM", font=MONO(12), fill=(255, 90, 78))
    legenda = {
        0: "Toda noite, o farol de papel acende…",
        1: "Marina dobra a última folha…",
        2: "MARINA: Se a luz apagar…",
        3: "E o barco encontra o fio de luz.",
        4: "(só o mar ao fundo)",
        5: "Quando o sol nasce, o farol dorme.",
    }[atual]
    d.text(((mx0 + mx1) // 2, 228), legenda, font=SANS_B(16), fill=(255, 255, 255), anchor="ma")
    seg = int(posicao)
    quadros = int((posicao - seg) * 30)
    d.text((46, 262), f"00:00:{seg:02d}:{quadros:02d}", font=MONO_B(30), fill=(126, 226, 168))
    d.text((502, 272), f"cena {atual + 1} · {dados['cenas'][atual]['titulo']}",
           font=SANS(13), fill=(167, 174, 194), anchor="ra")

    # painel lateral
    d.rounded_rectangle([530, 70, 786, 300], 10, fill=(22, 25, 34), outline=(38, 43, 56))
    d.text((548, 84), "CENA SELECIONADA", font=SANS_B(11), fill=(139, 147, 167))
    c = dados["cenas"][atual]
    d.text((548, 108), f"{atual + 1}. {c['titulo']}", font=SANS_B(16), fill=(232, 235, 244))
    d.text((548, 134), f"{c['plano']} · {c['dur']:.1f}s · {c['tc']}",
           font=MONO(12), fill=(232, 163, 61))
    d.text((548, 166), f"total {dados['total']:.1f}s de {dados['meta']}s de meta",
           font=SANS(14), fill=(201, 210, 232))
    d.text((548, 190), f"{dados['legendas']} legendas SRT geradas", font=SANS(14),
           fill=(159, 216, 180))
    d.text((548, 224), "⚠ cena 5 sem duração nem fala", font=SANS(13), fill=(242, 193, 78))
    d.text((548, 246), "— assumidos 3,0s padrão", font=SANS(13), fill=(242, 193, 78))

    # timeline
    tx0, tx1 = 82, 786
    d.text((34, 316), "TIMELINE — arraste os blocos para remontar", font=SANS_B(11),
           fill=(139, 147, 167))
    d.text((786, 314), f"{dados['total']:.1f}s / meta {dados['meta']}s", font=MONO(12),
           fill=(126, 226, 168), anchor="ra")
    escala = (tx1 - tx0) / dados["total"]
    for s in range(0, int(dados["total"]) + 1, 5):
        x = tx0 + s * escala
        d.line([(x, 338), (x, 346)], fill=(57, 65, 90), width=2)
        d.text((x, 330), f"{s}s", font=MONO(10), fill=(107, 115, 140), anchor="ma")
    d.rounded_rectangle([34, 350, 74, 414], 4, fill=(29, 32, 41))
    d.text((54, 374), "V1", font=MONO(13), fill=(139, 147, 167), anchor="ma")
    x = tx0
    for i, c in enumerate(dados["cenas"]):
        w = c["dur"] * escala - 3
        borda = (255, 255, 255) if i == atual else None
        d.rounded_rectangle([x, 350, x + w, 414], 6, fill=CORES[i], outline=borda,
                            width=3 if borda else 1)
        max_chars = max(int(w / 7.2), 4)
        titulo = f"{i + 1}. {c['titulo']}"
        if len(titulo) > max_chars:
            titulo = titulo[:max_chars - 1] + "…"
        d.text((x + 8, 358), titulo, font=SANS_B(12), fill=(20, 22, 28))
        detalhe = f"{c['plano']} · {c['dur']:.1f}s"
        if len(detalhe) > max_chars:
            detalhe = f"{c['dur']:.1f}s"
        d.text((x + 8, 378), detalhe, font=MONO(10.5), fill=(20, 22, 28))
        x += c["dur"] * escala
    # playhead
    px = tx0 + posicao * escala
    d.line([(px, 344), (px, 420)], fill=(255, 90, 78), width=3)
    d.polygon([(px - 7, 338), (px + 7, 338), (px, 350)], fill=(255, 90, 78))
    # trilhas A1 e CC
    d.rounded_rectangle([34, 422, 74, 444], 4, fill=(29, 32, 41))
    d.text((54, 427), "A1", font=MONO(12), fill=(139, 147, 167), anchor="ma")
    for bx in range(tx0, tx1 - 4, 6):
        d.line([(bx, 426), (bx, 440)], fill=(38, 84, 62), width=3)
    return img


def main():
    dados = ler_demo()
    cena(dados, 0.4).save(RAIZ / "assets" / "print.png")
    quadros = [cena(dados, i / 11) for i in range(12)]
    quadros[0].save(RAIZ / "assets" / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=160, loop=0)
    print("assets/print.png e assets/demo.gif gerados (820x460, playhead em 12 quadros)")


if __name__ == "__main__":
    main()
