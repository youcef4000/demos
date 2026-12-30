"""Les sons des vidéos, fabriqués ici : aucun droit à payer. Sert aux fichiers <vidéo>/sons.py."""
import wave
import numpy as np

SR = 44100
t = lambda d: np.arange(int(SR * d)) / SR
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

def pince(midi, d=0.5):
    x = t(d); f = hz(midi)
    return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x) * np.exp(-x * 14)) * np.exp(-x * 8) * np.minimum(1, x * 400)

def cloche(midi, d=2.6):
    x = t(d); f = hz(midi)
    return sum(a * np.sin(2 * np.pi * f * r * x) * np.exp(-x * v) for r, a, v in ((1, 1, 1.6), (2.01, 0.45, 2.6), (2.99, 0.22, 4), (4.2, 0.1, 6))) * np.minimum(1, x * 300)

def souffle(d=0.45):
    x = t(d); b = np.random.default_rng(3).normal(size=len(x))
    b = np.convolve(b, np.ones(24) / 24, 'same')
    return b * np.sin(np.pi * x / d) ** 2

class Piste:
    def __init__(self, duree):
        self.duree, self.n = duree, int(SR * duree); self.son = np.zeros(self.n)

    def poser(self, son, a, volume=1.0):
        i = int(a * SR)
        if i >= self.n: return
        son = son[: self.n - i]
        self.son[i : i + len(son)] += son * volume

    def nappe(self, volume=0.035):  # la, fa, do, sol : un accord toutes les quatre secondes
        accords = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]
        for k in range(int(self.duree // 4) + 1):
            x = t(4.6); env = np.minimum(1, x / 0.9) * np.minimum(1, (4.6 - x) / 0.9)
            self.poser(sum(np.sin(2 * np.pi * hz(m) * x + i) + 0.5 * np.sin(2 * np.pi * hz(m) * 1.003 * x) for i, m in enumerate(accords[k % 4])) * env, k * 4, volume)

    def ecrire(self, sortie):
        fondu = np.ones(self.n); m = int(SR * 0.5); fondu[-m:] = np.linspace(1, 0, m)
        p = np.tanh(self.son * fondu * 1.1); p *= 0.8 / np.abs(p).max()
        with wave.open(sortie, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((p * 32767).astype('<i2').tobytes())
