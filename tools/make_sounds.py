"""Builds assets/sounds/*.ogg from the CC0 packs listed in assets/sounds/CREDITS.md.
Usage: python3 tools/make_sounds.py DOWNLOAD_DIR  (one folder per OpenGameArt slug, zips unpacked to <name>_x)."""
import subprocess, sys
import numpy as np

SRC, RATE = sys.argv[1], 22050
RACE, WOW = 'racing-car-engine-sound-loops/', 'war-on-water-sndfx/sndfx_x/'
CAR = 'car-sound-effects-pack-low-quality/car_sound_effects_pack_x/'
# name: (file, start seconds, length, saturation). Saturation adds harmonics a phone speaker can play.
LOOPS = {
    **{f'race{i}': (RACE + ('loop_0.wav' if i == 0 else f'loop_{i}_0.wav'), 0, 2, 3.5) for i in range(6)},
    'v8': ('engine-sounds2/engine_sound.mp3', 4, 2.2, 2), 'diesel': ('engine-sounds2/engine_sound_1.mp3', 11, 2.2, 3),
    'mech': ('enginemechanic-working-sound/loop.flac', 0, 1.8, 2), 'chug': ('steamboat-engine-sound/steamboat_engine.wav', 1, 2.5, 2),
    'sedan': (CAR + 'Car_Engine_Loop.ogg', 0, 2.8, 1.5), 'van': ('car-1-1/car1.wav', 5, 2.2, 2),
    'moto': ('motor-sound-effect/motor_looping_0.mp3', 0, 1, 2), 'growl': ('underwater-or-space-engine-rumble/underwater_engine.mp3', 8, 2.5, 2.5),
    'deep': ('underwater-or-space-engine-rumble/deep_rumble.ogg', 8, 2.5, 4), 'prop': (WOW + 'airplane1.ogg', 3, 2.5, 2.5),
    'float': (WOW + 'airplane2.ogg', 3, 2.5, 2), 'turbo': (WOW + 'paratroopersplane.ogg', 1, 2.5, 1.5),
    'buzz': ('propeller-cartoon-loop/propeller_cartoon_loop.wav', 0, 1.67, 2.5), 'rotor': (WOW + 'helicopter.ogg', 0, 2.5, 2.5),
    'rocket': ('rocket-engine/rocket_engine.001.wav', 1, 3, 3), 'hover': ('hovermobile-sfx/hovermobile_sfx_.wav', 1, 3, 3),
    # horns: a steady middle slice that can be held for any length
    'beep': (CAR + 'Car_Horn.ogg', 0.08, 0.3, 0), 'signal': ('car-signal/car2.wav', 0.1, 0.5, 0),
    'ship': (WOW + 'ship1.ogg', 0.4, 1.6, 0), 'blare': ('their-coming-generic-horn-sound/theircoming3_0.ogg', 0.3, 2, 2),
    'bell': ('bicycle-horn/bicycle-horn-1.wav', 0, 0.7, 0), 'siren': ('sirens-and-alarm-noise/siren_0.mp3', 2, 3, 0),
}

for name, (path, start, length, drive) in LOOPS.items():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(length), '-i', f'{SRC}/{path}', '-ac', '1',
                          '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    S = np.fft.rfft(x)
    S[np.fft.rfftfreq(len(x), 1 / RATE) < 35] = 0
    x = np.fft.irfft(S, len(x))
    x /= np.abs(x).max()
    if drive:
        x = np.tanh(drive * x)
    if name != 'bell':   # crossfade the tail into the head so the loop has no click
        n = min(int(RATE * 0.06), len(x) // 4)
        fade = np.linspace(0, 1, n)
        x[:n] = x[:n] * np.sqrt(fade) + x[-n:] * np.sqrt(1 - fade)
        x = x[:-n]
    x *= 0.22 / np.sqrt((x ** 2).mean())   # same loudness for all
    x = 0.95 * np.tanh(x / 0.95)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libvorbis',
                    '-q:a', '3', f'assets/sounds/{name}.ogg'], input=x.astype(np.float32).tobytes(), check=True)
    print(name, round(len(x) / RATE, 2), 'rms', round(float(np.sqrt((x ** 2).mean())), 2), 'peak', round(float(np.abs(x).max()), 2))
