"""Bruits de papier et de crayon seulement, sans musique : une partie du public n'en écoute pas pendant le Ramadan."""
import sys, wave
import numpy as np

SR = 44100
sortie, duree = sys.argv[1], float(sys.argv[2])
n = int(SR * duree); piste = np.zeros(n); alea = np.random.default_rng(7)

def poser(son, a, volume):
    i = int(a * SR); son = son[: max(0, n - i)]; piste[i : i + len(son)] += son * volume

def bruit(d, grave):  # bruit filtré : plus « grave » est grand, plus le son est sourd
    b = np.convolve(alea.normal(size=int(SR * d)), np.ones(grave) / grave, 'same')
    return b / np.abs(b).max()

def feuille(d=0.3):
    x = np.linspace(0, 1, int(SR * d))
    grain = np.interp(x, np.linspace(0, 1, 26), alea.uniform(0.25, 1, 26))
    return (bruit(d, 5) * 0.55 + bruit(d, 16) * 0.6) * grain * np.sin(np.pi * x ** 0.6) ** 2

def pose(d=0.14):
    x = np.linspace(0, 1, int(SR * d)); return bruit(d, 60) * np.exp(-x * 9)

def crayon(d=0.11):
    x = np.linspace(0, 1, int(SR * d)); return bruit(d, 3) * np.sin(np.pi * x) * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * x))

F, DEBUT, DUREE = 30, 84, 60
for k in range(12): poser(feuille(0.24), max(0, k * 6 - 6) / F, 0.42); poser(pose(), max(0, k * 6) / F, 0.35)
for k in range(5): poser(feuille(0.36), (DEBUT + k * DUREE - 1) / F, 0.6); poser(pose(), (DEBUT + k * DUREE + 9) / F, 0.6)
for k in range(5): poser(crayon(), (DEBUT + 16 + k * 7) / F, 0.4)
for k in range(10): poser(crayon(0.09), (DEBUT + DUREE + 15 + k * 3.4) / F, 0.26)
for k in range(8): poser(crayon(0.08), (DEBUT + 3 * DUREE + 15 + k * 4) / F, 0.3)
piste *= 0.7 / np.abs(piste).max()
with wave.open(sortie, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((piste * 32767).astype('<i2').tobytes())
