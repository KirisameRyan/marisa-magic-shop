import math
import subprocess
import wave
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


WORK = Path(__file__).resolve().parent
OUT = WORK.parent
ASSETS = OUT.parent
FFMPEG = r"C:\Program Files\EVCapture\ffmpeg.exe"
SIZE = (1920, 1080)
RATE = 48000
INK, MUTED, RED = "#292822", "#605b4f", "#953e30"
PAPER = "#f5f0e6"

# Left column title, left column deck, right column visual, narrator.
SCENES = [
    ("发刊号", "白露", "丙午东海道 · 第一期来稿", "bailu",
     "白露写到房子、车和钱，用了三个感叹号。写到照顾母亲的那半年，他只用了一句话。"),
    ("企划介绍", "丙午东海道", "记录青年人的成长经历", "project",
     "这里是丙午东海道。我们想听年轻人讲讲，自己是怎么走到今天的。"),
    ("企划介绍", "两种讲法", "个人采访  /  投稿故事", "project",
     "有人愿意坐下来聊，有人更愿意自己写。于是，我们开了个人采访和投稿故事两个栏目。"),
    ("投稿故事 / 白露", "一条出路", "白露曾经很看重自己的体育特长", "sport",
     "第一期，我们先读白露的来稿。他小时候被教练看中，一度觉得，练体育能让自己走出那个家。"),
    ("投稿故事 / 白露", "下雨那天", "一次车祸改变了他原先的打算", "rain",
     "后来有一天下雨，他骑车出门，被车撞伤了腿。他原先想走的那条路，也在那之后断了。"),
    ("投稿故事 / 白露", "房子、车和钱", "白露回想起家里曾经留下的东西", "anger",
     "那段时间，他一遍遍想着家里卖掉的房子和车。他觉得，如果当时有钱，很多事可能会不一样。"),
    ("投稿故事 / 白露", "照顾她半年", "母亲病重以后，白露照顾了她半年", "care",
     "往后写到母亲病重，他只交代了这么一件事：自己照顾了她半年。那半年怎么过的，他没再写。"),
    ("投稿故事 / 白露", "编者按", "读到这里，我们想多停一会儿", "editor",
     "他对母亲的怨在前面，照顾她的半年也在这里。再翻回去读，听见的还是同一个人在说话。"),
    ("个人采访 / C01", "软金圣", "丙午东海道 · 第一篇访谈", "chat",
     "同一期，我们也带来第一篇访谈。软金圣回头讲起中学时的一段关系，还有后来，他怎么开始听别人讲自己的故事。"),
    ("个人采访 / C01", "要是有人能听", "软金圣回望中学时的自己", "listen",
     "他说，如果那时候也有一个地方能吐露心声，自己大概会过得好一点。"),
    ("丙午东海道", "想讲的话", "雾雨 Wiki · 丙午东海道", "end",
     "如果你也有一段想讲的经历，可以从一件具体的事写起。投稿和采访入口在简介里。"),
]

PANELS = {
    "sport": ("白露来稿 · 节选", "初见端倪", "我被一个教练看中，\n他推荐我去练体育。"),
    "rain": ("白露来稿 · 节选", "觉醒时刻", "有一天下雨。\n我骑车出门找朋友玩，\n路上被车撞了，腿骨折了。"),
    "anger": ("白露来稿 · 节选", "觉醒时刻", "我的房子，\n我的车，\n我的钱。"),
    "care": ("白露来稿 · 节选", "一切都结束了", "最后照顾了她半年。"),
    "editor": ("丙午东海道 · 编辑部", "编者按", "这半年的日子是什么样，\n他没往下讲。"),
}


@lru_cache
def font(size, family="sans"):
    names = {"sans": "msyh.ttc", "bold": "msyhbd.ttc", "serif": "simsun.ttc"}
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / names[family]), size)


def lines(text, limit=27):
    if len(text) <= limit:
        return [text]
    candidates = [i + 1 for i, ch in enumerate(text[:limit]) if ch in "，。？："]
    cuts = [i for i in candidates if i >= 8 and len(text) - i <= limit + 3]
    cut = min(cuts, key=lambda i: abs(len(text) / 2 - i)) if cuts else limit
    return [text[:cut], *lines(text[cut:], limit)]


def say(draw, xy, text, size, fill=INK, family="sans", spacing=10, anchor=None):
    draw.multiline_text(xy, text, font=font(size, family), fill=fill, spacing=spacing, anchor=anchor)


def make_background():
    rng = np.random.default_rng(20)
    y, x = np.ogrid[:1080, :1920]
    tint = 2.8 - 8 * (((x - 960) / 1500) ** 2 + ((y - 400) / 910) ** 2)
    grain = rng.normal(0, 0.9, (1080, 1920))
    rgb = np.array([243, 237, 225])[None, None, :] + (tint + grain)[:, :, None]
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


BASE = make_background()


def paste_card(canvas, card, x, y, angle=0):
    card = card.convert("RGBA").rotate(angle, Image.Resampling.BICUBIC, expand=True)
    shadow = Image.new("RGBA", card.size, (39, 26, 15, 0))
    shadow.putalpha(card.getchannel("A").point(lambda p: p * 63 // 255))
    layer = Image.new("RGBA", SIZE)
    layer.paste(shadow, (x + 9, y + 12))
    canvas.paste(layer.filter(ImageFilter.GaussianBlur(20)), (0, 0), layer.filter(ImageFilter.GaussianBlur(20)))
    canvas.paste(card, (x, y), card)


def image_card(folder, page, size, crop=None):
    with Image.open(ASSETS / folder / f"{page:02d}.png") as source:
        cropped = source.crop(crop) if crop else source
        return ImageOps.contain(cropped.convert("RGB"), size, Image.Resampling.LANCZOS)


def right_column(canvas, kind):
    if kind == "bailu":
        card = image_card("bailu-editorial-3x4", 1, (475, 633))
        paste_card(canvas, card, 1151, 152, 4)
        return
    card = Image.new("RGB", (720, 585), PAPER)
    d = ImageDraw.Draw(card)
    d.rectangle((1, 1, 718, 583), outline="#d8cdbb", width=2)
    if kind in PANELS:
        label, header, body = PANELS[kind]
        say(d, (52, 43), label, 23, MUTED)
        d.line((52, 92, 668, 92), fill="#d4c6b4", width=2)
        say(d, (52, 136), header, 45, family="serif")
        d.line((52, 216, 123, 216), fill=RED, width=3)
        say(d, (52, 269), body, 47, family="serif", spacing=32)
    elif kind == "project":
        say(d, (57, 43), "丙午东海道", 24, MUTED)
        d.line((57, 102, 663, 102), fill="#d7ccbd", width=2)
        say(d, (57, 148), "个人采访", 53, family="serif")
        say(d, (58, 233), "访谈与口述整理", 29, MUTED)
        d.line((57, 306, 663, 306), fill="#d7ccbd", width=2)
        say(d, (57, 346), "投稿故事", 53, family="serif")
        say(d, (58, 430), "自述、授权改编和虚构故事", 29, MUTED)
    elif kind == "chat":
        card = image_card("interview-chat/C01-final", 1, (750, 620), (40, 25, 1040, 850))
        paste_card(canvas, card, 1036, 190)
        return
    elif kind == "listen":
        say(d, (48, 41), "C01 访谈节选", 24, MUTED)
        say(d, (57, 136), "软金圣", 24, MUTED)
        d.rounded_rectangle((47, 190, 669, 457), radius=21, fill="#ffffff")
        say(d, (80, 225), "我觉得，如果那时候的我\n也有一个能这样吐露心声的地方，\n大概会过得好一点。", 35, spacing=30)
    elif kind == "end":
        say(d, (57, 52), "投稿与采访", 43, family="serif")
        d.line((57, 124, 663, 124), fill="#d7ccbd", width=2)
        say(d, (57, 173), "在霧雨魔法店反馈页留言", 36)
        say(d, (57, 262), "「故事投稿」或「采访意向」", 35, RED)
        say(d, (57, 360), "初次联系请写化名和简短梗概。", 28, MUTED)
        say(d, (57, 429), "入口见视频简介", 26, MUTED)
    paste_card(canvas, card, 1034, 210)


def frame(i, scene, cover=False):
    label, title, deck, kind, narration = scene
    canvas = BASE.copy()
    right_column(canvas, kind)
    d = ImageDraw.Draw(canvas)
    d.line((105, 133, 1815, 133), fill="#a99b86", width=2)
    say(d, (106, 67), "丙午东海道", 33, family="serif")
    say(d, (1815, 73), "发刊号", 24, MUTED, anchor="ra")
    say(d, (108, 298), label, 31, RED, family="bold")
    say(d, (103, 376), title, 136 if i == 0 else 104, family="serif")
    d.line((108, 576, 188, 576), fill=RED, width=4)
    say(d, (108, 624), deck, 32, MUTED)
    d.line((105, 873, 1815, 873), fill="#b9ab98", width=2)
    if cover:
        say(d, (108, 920), "企划介绍  /  第一期来稿", 40, family="bold")
    else:
        d.rounded_rectangle((105, 898, 1815, 1024), radius=10, fill="#302b24")
        say(d, (960, 960), "\n".join(lines(narration, 31)), 38, "#fff9ee",
            spacing=7, anchor="mm")
    return canvas


def timecode(seconds, comma=False):
    ms = round(seconds * 1000)
    m, s = divmod(ms // 1000, 60)
    return f"{m // 60:02}:{m % 60:02}:{s:02}{',' if comma else '.'}{ms % 1000:03}"


def run(*args):
    subprocess.run(args, cwd=WORK, check=True)


def make_audio(voices, starts, length):
    size = round(length * RATE)
    audio = np.zeros((size, 2), np.float32)
    for voice, start in zip(voices, starts):
        begin = round((start + 0.4) * RATE)
        audio[begin:begin + len(voice)] += voice[:, None] * 0.91

    chords = [(48, 55, 62, 64), (45, 52, 59, 60), (41, 48, 55, 57), (43, 50, 57, 60)]
    for i in range(math.ceil(length / 3.5)):
        for j, midi in enumerate(chords[i % len(chords)]):
            begin = round((0.15 + i * 3.5 + j * 0.34) * RATE)
            count = min(round(3.7 * RATE), size - begin)
            if count <= 0:
                continue
            t = np.arange(count) / RATE
            freq = 440 * 2 ** ((midi - 69) / 12)
            env = (1 - np.exp(-t * 26)) * np.exp(-t * 1.45) * np.minimum(1, (3.7 - t) * 6)
            tone = np.sin(2 * np.pi * freq * t) + 0.18 * np.sin(4.008 * np.pi * freq * t)
            pan = (0.85, 0.58) if j % 2 else (0.58, 0.85)
            audio[begin:begin + count] += (env * tone * 0.039)[:, None] * pan
    audio[-2 * RATE:] *= np.linspace(1, 0, 2 * RATE)[:, None]
    with wave.open(str(WORK / "mix.wav"), "wb") as result:
        result.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        result.writeframes((np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())


def main():
    for i, scene in enumerate(SCENES):
        (WORK / f"line-{i:02}.txt").write_text(scene[-1], encoding="utf-8")
    run("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(WORK / "voice.ps1"), str(WORK))
    voices = []
    for i in range(len(SCENES)):
        raw = subprocess.check_output([FFMPEG, "-loglevel", "error", "-i", f"line-{i:02}.wav",
                                       "-af", "highpass=f=85,acompressor=threshold=0.12:ratio=2:makeup=1.5",
                                       "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], cwd=WORK)
        voices.append(np.frombuffer(raw, dtype="<f4"))
    durations = [max(6.4, math.ceil((len(v) / RATE + 0.95) * 25) / 25) for v in voices]
    durations[-1] += 1.8
    starts = np.r_[0, np.cumsum(durations)[:-1]]
    total = sum(durations)
    make_audio(voices, starts, total)
    frames = [frame(i, scene) for i, scene in enumerate(SCENES)]
    intro = frame(0, SCENES[0], cover=True)
    intro.resize((1280, 720), Image.Resampling.LANCZOS).save(OUT / "封面.jpg", quality=94)
    manifest = []
    for i, (canvas, duration) in enumerate(zip(frames, durations)):
        canvas.save(WORK / f"frame-{i:02}.jpg", quality=94, subsampling=0)
        if i:
            # Fade the graphic area only. Keep the current subtitle sharp.
            for j in range(1, 6):
                blend = Image.blend(frames[i - 1], canvas, j / 6)
                blend.paste(canvas.crop((0, 875, 1920, 1080)), (0, 875))
                path = f"transition-{i:02}-{j}.jpg"
                blend.save(WORK / path, quality=91, subsampling=0)
                manifest.extend([f"file '{path}'", "duration 0.04"])
        manifest.extend([f"file 'frame-{i:02}.jpg'", f"duration {duration - (0.2 if i else 0):.2f}"])
    manifest.append(f"file 'frame-{len(frames) - 1:02}.jpg'")
    (WORK / "frames.ffconcat").write_text("\n".join(manifest) + "\n", encoding="ascii")
    srt = []
    for i, (scene, start, dur) in enumerate(zip(SCENES, starts, durations), 1):
        cue = "\n".join(lines(scene[-1], 31))
        srt.append(f"{i}\n{timecode(start, True)} --> {timecode(start + dur, True)}\n{cue}\n")
    (OUT / "旁白字幕.srt").write_text("\n".join(srt), encoding="utf-8")
    run(FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
        "-i", "frames.ffconcat", "-i", "mix.wav", "-vf", "fps=25,scale=out_color_matrix=bt709,format=yuv420p",
        "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-threads", "4",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{total:.2f}",
        str(OUT / "丙午东海道·发刊号.mp4"))
    print("Chapters", [(i + 1, timecode(starts[i])) for i in (0, 1, 3, 8, 10)], "End", timecode(total))


if __name__ == "__main__":
    main()
