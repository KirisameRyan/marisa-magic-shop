from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont


WORK = Path(__file__).resolve().parent
OUT = WORK.parent
ASSETS = OUT.parent
FFMPEG = r"C:\Program Files\EVCapture\ffmpeg.exe"
FONTS = Path("C:/Windows/Fonts")


LEFT, RIGHT = 116, 964
INK, MUTED, RED = "#262823", "#57564c", "#873c32"


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def card(filename, export_name, title):
    canvas = Image.new("RGB", (1080, 1440), "#f5f0e7")
    draw = ImageDraw.Draw(canvas)
    draw.text((LEFT, 117), "丙午东海道", fill=INK, font=font("simsun.ttc", 33))
    draw.text((RIGHT, 117), "发刊号", fill=MUTED, font=font("msyh.ttc", 26), anchor="ra")
    draw.line((LEFT, 185, RIGHT, 185), fill="#a29a8c", width=2)
    draw.text((LEFT - 3, 270), title, fill=INK, font=font("simsun.ttc", 96))
    draw.line((LEFT, 413, LEFT + 72, 413), fill=RED, width=4)
    if title == "企划介绍":
        paragraphs = [
            [
                "丙午东海道是雾雨 Wiki 下属的一个企划。",
                "记录互联网上的一些青少年的成长经历。",
            ],
            [
                "我们尤其关注那些在家庭、学校、社区或",
                "网络里难以找到位置的人。以平等互助的",
                "姿态与其展开交谈与对话。一方面是想探寻",
                "互联网上的诸多亚文化社群。另一方面是想",
                "了解发生在他们身上的故事，以及他怎样理",
                "解自己的选择与处境，甚至今后的选择。",
            ],
        ]
        body_font = font("msyh.ttc", 41)
        y = 505
        for paragraph in paragraphs:
            for line in paragraph:
                if body_font.getlength(line) > RIGHT - LEFT:
                    raise ValueError(f"Text exceeds column width: {line}")
                draw.text((LEFT, y), line, fill=INK, font=body_font)
                y += 73
            y += 36
    else:
        for y, label, name, color in [
            (540, "来稿", "白露", RED),
            (815, "访谈 C01", "软金圣", "#43674a"),
        ]:
            draw.line((LEFT, y, RIGHT, y), fill="#bdb3a5", width=2)
            draw.text((LEFT, y + 29), label, fill=color, font=font("msyhbd.ttc", 32))
            draw.text((LEFT - 3, y + 97), name, fill=INK, font=font("simsun.ttc", 84))
        draw.line((LEFT, 1090, RIGHT, 1090), fill="#bdb3a5", width=2)
    image = WORK / filename
    canvas.save(image)
    shutil.copyfile(image, OUT / export_name)
    return image


def pages(folder, delays):
    return [(ASSETS / folder / f"{page:02}.png", seconds)
            for page, seconds in enumerate(delays, 1)]


opening = card("intro.png", "01-企划介绍.png", "企划介绍")
contents = card("contents.png", "02-目录.png", "目录")

scenes = [(opening, 10), (contents, 2)]
scenes += pages("bailu-editorial-3x4", [2, 22, 13, 18, 25, 26, 25, 22, 17, 14, 15, 16, 13, 17])
print(f"Interview starts at {sum(seconds for _, seconds in scenes)} seconds", flush=True)
interview_cover = WORK / "c01-cover.png"
shutil.copyfile(ASSETS / "interview-chat" / "C01-软金圣-封面.png", interview_cover)
scenes.append((interview_cover, 2))
scenes += pages("interview-chat/C01-final", [13, 30, 34, 26, 44, 30, 25, 24, 28])

manifest = WORK / "shots.ffconcat"
entries = [f"file '{path.as_posix()}'\nduration {seconds}\n" for path, seconds in scenes]
entries.append(f"file '{scenes[-1][0].as_posix()}'\n")
manifest.write_text("".join(entries), encoding="ascii")
length = sum(seconds for _, seconds in scenes)
video = OUT / "丙午东海道·发刊号（10秒片头无声版）.mp4"
encode_target = WORK / "encode.mp4"
subprocess.run([
    FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
    "-i", str(manifest), "-vf", "fps=25,scale=out_color_matrix=bt709,format=yuv420p",
    "-an", "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-threads", "4",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-movflags", "+faststart", "-t", str(length), str(encode_target),
], check=True)
shutil.copyfile(encode_target, video)
print(f"{len(scenes)} cards, {length} seconds", flush=True)
