"""Speech for the studio. Reads one JSON job from stdin, writes a WAV and phoneme timings per item.
{"model": "...onnx", "items": [{"text", "speaker", "rate", "wav", "json"}]}"""
import json, sys, wave
from piper_tts import PiperVoice, SynthesisConfig

job = json.load(sys.stdin)
voice = PiperVoice.load(job["model"])
for it in job["items"]:
    pcm, ph, rate, pos = [], [], 22050, 0
    cfg = SynthesisConfig(speaker_id=it.get("speaker", 0), length_scale=1 / it.get("rate", 1), noise_scale=it.get("noise", 0.6), noise_w_scale=0.7)
    for ch in voice.synthesize(it["text"].lower(), cfg, include_alignments=True):
        rate = ch.sample_rate
        if not ch.phoneme_alignments:
            sys.exit("The voice model reports no phoneme timings; run: node tools/setup.mjs")
        for a in ch.phoneme_alignments:
            n = int(a.num_samples); ph.append([a.phoneme, pos / rate, n / rate]); pos += n
        pcm.append(ch.audio_int16_bytes)
        pos = sum(len(b) for b in pcm) // 2
    with wave.open(it["wav"], "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(b"".join(pcm))
    json.dump({"rate": rate, "phonemes": ph}, open(it["json"], "w", encoding="utf-8"), ensure_ascii=False)
