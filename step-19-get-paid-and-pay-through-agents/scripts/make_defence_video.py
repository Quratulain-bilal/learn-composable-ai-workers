# -*- coding: utf-8 -*-
import asyncio, os, textwrap, math, wave, struct
from pathlib import Path

# Step 09 defence video (milestone 1): one contract end-to-end, one rule that holds
# on every runtime and why, and one design call I made myself.
# Generates card slides (Pillow) + narration (edge-tts, SAPI fallback) + mp4 (moviepy).

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "defence-video"
OUT.mkdir(exist_ok=True)
SLIDES_DIR = OUT / "slides"
AUDIO_DIR = OUT / "audio"
SLIDES_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

VOICE = "en-US-AriaNeural"  # change if you like (edge-tts voice)

SLIDES = [
    {
        "title": "Step 9 - The Equipment Contracts",
        "subtitle": "Milestone 1 defence - Ledger Desk (Sunrise Bakery)",
        "bullets": [
            "Browser and computer held to contracts (outside any runtime)",
            "8 allow-listed equipment tools, fail-closed",
            "Design call: fixed flows/scripts, not free-form",
        ],
        "narration": (
            "Assalam o alaikum. This is my Step 9 defence for the equipment contracts. "
            "I held the browser and the computer to contracts outside any runtime. "
            "I exposed only eight allow-listed equipment tools, wired fail closed. "
            "My design call was fixed browser flows and fixed scripts, not free form."
        ),
    },
    {
        "title": "Contract end to end: Browser",
        "subtitle": "browser/sunrise.yaml -> contract -> session -> gated submit",
        "bullets": [
            "browser/<company>.yaml: allowed hosts, sign-in ref, mayRead/maySubmit",
            "parseBrowserFile() validates at load (bad host/scheme refused)",
            "Session: one Browser per company, fresh session per run, allow-list enforced",
            "submit_remittance_advice: maySubmit + authorize + approval (action hash/revision)",
            "  + portal-state check, then submit. Page text = untrusted data.",
        ],
        "narration": (
            "End to end, the browser contract lives in browser slash company dot yaml. "
            "It lists allowed hosts, the vault sign-in reference, and what may be read or submitted. "
            "parseBrowserFile validates it at load, so a bad host or scheme is refused. "
            "The session module opens one browser per company, a fresh session per run, and enforces the allow list. "
            "Submitting remittance advice is gated: it checks may submit, then authorize and a signed approval bound to the revision and action hash, "
            "then checks the portal state so it never submits twice, and only then submits. Page text is treated as untrusted data."
        ),
    },
    {
        "title": "Contract end to end: Computer",
        "subtitle": "computer/sunrise.yaml -> machine -> named jobs -> checked output",
        "bullets": [
            "computer/<company>.yaml: image, jobs, hosts=[], limits (idle/time/cost)",
            "One machine per company; files persist (R2/snapshot), process does not",
            "Tools: start/run named job/read-write-save/stop - NO shell, NO raw host",
            "Outputs are untrusted until checked against records; no keys inside",
        ],
        "narration": (
            "The computer contract lives in computer slash company dot yaml. "
            "It pins the image, the named jobs, empty hosts by default, and the idle time and cost limits. "
            "There is one machine per company. Working files persist in storage, but the process stops when idle. "
            "The model only gets small tools to start, run a named job, read or write files, save, and stop. "
            "There is no shell, no raw host, and no path outside the working folder. Outputs are untrusted until checked against records, and no keys go inside the sandbox."
        ),
    },
    {
        "title": "One rule on every runtime (and why)",
        "subtitle": "The runtime decides; the bricks govern",
        "bullets": [
            "Only src/runtime/<adapter>/ may import a runtime/harness package",
            "Only src/models/ may call a model provider",
            "authorize + DSoR door + records live OUTSIDE the runtime (never the session)",
            "Why: swapping the runtime must never weaken a rule (architecture check passes)",
        ],
        "narration": (
            "One rule that holds on every runtime is the boundary rule. "
            "Only the runtime adapter folder may import a runtime or harness package, and only the model port may call a model provider. "
            "Authorize, the door, and the records live outside the runtime, never in a session. "
            "This matters because swapping the runtime must never weaken a rule. The architecture check enforces this and it passes."
        ),
    },
    {
        "title": "My design call (I chose it)",
        "subtitle": "Committed before the code",
        "bullets": [
            "A) Browser = fixed sign-in/submit flows, model reads only",
            "   Computer = fixed scripts only, no free-form  (I chose A)",
            "B) Let the model drive the browser / write free-form code",
            "Why A: page text is untrusted; submit stays gated; no free-form reaches machine",
            "Would change if: a reviewed one-off need appears, with the same checks & budget",
        ],
        "narration": (
            "My design call. Option A: the browser uses fixed sign in and submit flows and the model only reads. "
            "The computer runs fixed scripts only, no free form. Option B was to let the model drive the browser or write free form code. "
            "I chose A because page text is untrusted and submit must stay gated, and no free form code should reach the machine. "
            "I would change this only for a reviewed one off need, with the same checks and budget. Thank you."
        ),
    },
]

W, H = 1280, 720
BG = (15, 23, 42)        # slate-900
FG = (226, 232, 240)     # slate-200
ACCENT = (56, 189, 248)  # sky-400
MUTED = (148, 163, 184)  # slate-400
GREEN = (74, 222, 128)


def load_font(size, bold=False):
    from PIL import ImageFont
    # Windows fonts
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/calibrib.ttf" if bold else "C:/Windows/Fonts/calibri.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def wrap(text, width=46):
    return textwrap.fill(text, width=width)


def make_slide(i, slide):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # header bar
    d.rectangle([0, 0, W, 110], fill=(30, 41, 59))
    d.rectangle([0, 108, W, 112], fill=ACCENT)
    # title
    title_font = load_font(44, bold=True)
    sub_font = load_font(26)
    body_font = load_font(28)
    small_font = load_font(22)
    d.text((60, 28), slide["title"], font=title_font, fill=FG)
    d.text((60, 78), slide["subtitle"], font=sub_font, fill=ACCENT)
    # bullets
    y = 160
    for b in slide["bullets"]:
        color = GREEN if b.strip().startswith("Why") or b.strip().startswith("A)") else FG
        if b.strip().startswith("B)") :
            color = MUTED
        prefix = " " if b.startswith("  ") else "• "
        text = ("  " + b.strip()) if b.startswith("  ") else b
        # wrap long bullets
        lines = textwrap.wrap(text, width=60) or [text]
        for j, line in enumerate(lines):
            pfx = prefix if j == 0 else "  "
            d.text((80, y), (pfx + line) if j == 0 else ("    " + line), font=body_font, fill=color)
            y += 42
        y += 6
    # footer
    d.text((60, H - 50), f"Step 09 - Equipment Contracts - {i+1}/{len(SLIDES)}", font=small_font, fill=MUTED)
    d.text((W - 420, H - 50), "Ledger Desk / Sunrise Bakery", font=small_font, fill=MUTED)
    path = SLIDES_DIR / f"slide-{i:02d}.png"
    img.save(path)
    return path


async def tts_edge(text, out_path):
    import edge_tts
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(str(out_path))


def tts_sapi(text, out_path):
    # Offline fallback via Windows SAPI -> wav, then leave as wav
    import win32com.client
    speaker = win32com.client.Dispatch("SAPI.SpVoice")
    stream = win32com.client.Dispatch("SAPI.SpFileStream")
    # 3 = SSFMCreateForWrite
    stream.Open(str(out_path), 3, False)
    speaker.AudioOutputStream = stream
    speaker.Rate = 0
    speaker.Speak(text)
    stream.Close()


def make_silence_wav(out_path, seconds=4):
    framerate = 22050
    nframes = int(seconds * framerate)
    with wave.open(str(out_path), 'w') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(framerate)
        for _ in range(nframes):
            wf.writeframes(struct.pack('<h', 0))


def ensure_audio(i, text):
    mp3 = AUDIO_DIR / f"narration-{i:02d}.mp3"
    wav = AUDIO_DIR / f"narration-{i:02d}.wav"
    # try edge-tts
    try:
        asyncio.run(tts_edge(text, mp3))
        if mp3.exists() and mp3.stat().st_size > 1000:
            return mp3
    except Exception as e:
        print(f"  edge-tts failed: {e}")
    # fallback SAPI
    try:
        tts_sapi(text, wav)
        if wav.exists() and wav.stat().st_size > 1000:
            return wav
    except Exception as e:
        print(f"  SAPI failed: {e}")
    # last resort silence
    make_silence_wav(wav, seconds=max(4, len(text.split()) / 2.5))
    return wav


def build_video(slide_paths, audio_paths, out_path):
    from moviepy import ImageClip, AudioFileClip, concatenate_videoclips
    clips = []
    for img, aud in zip(slide_paths, audio_paths):
        audio = AudioFileClip(str(aud))
        duration = audio.duration + 0.8  # small pause
        clip = ImageClip(str(img)).with_duration(duration).with_audio(audio)
        clips.append(clip)
    video = concatenate_videoclips(clips, method="compose")
    video.write_videofile(str(out_path), fps=24, codec="libx264", audio_codec="aac")
    for c in clips:
        try: c.close()
        except: pass
    video.close()


def main():
    print("Generating slides...")
    slide_paths = []
    for i, s in enumerate(SLIDES):
        p = make_slide(i, s)
        slide_paths.append(p)
        print(f"  slide {i}: {p.name}")

    print("Generating narration...")
    audio_paths = []
    for i, s in enumerate(SLIDES):
        p = ensure_audio(i, s["narration"])
        audio_paths.append(p)
        print(f"  audio {i}: {p.name}")

    out_mp4 = OUT / "step-09-defence.mp4"
    print("Building video...")
    build_video(slide_paths, audio_paths, out_mp4)
    print(f"Done: {out_mp4}")


if __name__ == "__main__":
    main()