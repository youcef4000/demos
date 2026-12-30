"""Bande-son fabriquée ici (aucun droit à payer) : une note par carte, une cloche au total, une nappe douce."""
import json, sys, wave
import numpy as np

SR = 44100
sortie, duree = sys.argv[1], float(sys.argv[2])
r = json.load(open(sys.argv[3], encoding='utf8'))  # repères de la voix, en secondes (mêmes calculs que temps.js)
n = int(SR * duree)
piste = np.zeros(n)
t = lambda d: np.arange(int(SR * d)) / SR
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

def poser(son, a, volume=1.0):
    i = int(a * SR)
    if i >= n: return
    son = son[: n - i]
    piste[i : i + len(son)] += son * volume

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

# Nappe : la, fa, do, sol, un accord toutes les quatre secondes
accords = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]
for k in range(int(duree // 4) + 1):
    x = t(4.6); env = np.minimum(1, x / 0.9) * np.minimum(1, (4.6 - x) / 0.9)
    poser(sum(np.sin(2 * np.pi * hz(m) * x + i) + 0.5 * np.sin(2 * np.pi * hz(m) * 1.003 * x) for i, m in enumerate(accords[k % 4])) * env, k * 4, 0.035)

for k, note in enumerate((69, 72, 74, 76, 67, 79, 81)):  # les cartes : ça monte
    poser(pince(note), r[f'c{k}'] + 0.23, 0.34)
T2, T3 = r['appli'] - 0.27, r['gratuit'] - 0.13
T1 = max(r['total'] - 0.27, r['c6'] + 0.57)
poser(souffle(), T1 - 0.05, 0.9)
poser(cloche(69), T1 + 0.3, 0.4); poser(cloche(45, 1.6), T1 + 0.3, 0.4)
poser(souffle(), T2 - 0.1, 0.9); poser(pince(76), r['previent'] - 0.2, 0.25); poser(pince(81), r['resilies'] - 0.27, 0.2)
poser(souffle(), T3 - 0.35, 0.9)
for k, m in enumerate((69, 76, 81)): poser(cloche(m, 3), T3 + 0.1 + k * 0.12, 0.2)

fondu = np.ones(n); m = int(SR * 0.5); fondu[-m:] = np.linspace(1, 0, m)
piste = np.tanh(piste * fondu * 1.1); piste *= 0.8 / np.abs(piste).max()
with wave.open(sortie, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((piste * 32767).astype('<i2').tobytes())
