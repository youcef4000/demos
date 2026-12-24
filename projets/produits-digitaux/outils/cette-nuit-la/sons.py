#!/usr/bin/env python3
"""Les sons du cadeau : dix-huit prises de son réelles, du domaine public (radio aporee / archive.org).
Aucune musique, aucun instrument, rien de synthétique. Les noms et les lieux affichés sont dans sites/cette-nuit-la/js/son.js.
Usage : python3 -I sons.py [--originaux DOSSIER] [cle ...]     (ffmpeg et curl)
Écrit aussi js/silhouettes.js : le volume réel de chaque boucle au fil du temps, dessiné à côté de son nom.
Chaque boucle dure une minute environ ; le fondu de raccord est fait par le site. Crête à -3 dB : deux sons mélangés ne saturent jamais."""
import array, json, math, operator, pathlib, re, subprocess, sys, tempfile, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
SORTIE = pathlib.Path(__file__).resolve().parents[4] / 'sites' / 'cette-nuit-la' / 'sons'
DOUX = 'acompressor=threshold=-30dB:ratio=3:attack=15:release=350:knee=6'  # rapproche les sons forts des silences
# cle: (prise, début, durée, filtres, niveau en LUFS)
SONS = {
 'mer': ('aporee_47896_54429', 48.6, 60.4, 'highpass=f=35,highshelf=f=5500:g=-2.5', -19),
 'galets': ('aporee_57620_65956', 140, 66, 'highpass=f=60,highshelf=f=6000:g=-2', -20),
 'lac': ('aporee_68492_79317', 5, 62, 'highpass=f=80', -20),
 'ruisseau': ('aporee_14767_17225', 28, 62, 'highpass=f=60', -21),
 'cascade': ('aporee_47314_53761', 20, 62, 'highpass=f=50,highshelf=f=4500:g=-5', -21),
 'pluie': ('aporee_48133_54753', 17, 62, 'highpass=f=60', -21),
 'tente': ('aporee_57881_66293', 19, 62, 'highpass=f=80', -21),
 'orage': ('aporee_41035_46829', 252, 88, 'highpass=f=55:p=2,' + DOUX, -19),
 'vent': ('aporee_55629_63589', 4, 66, 'highpass=f=90:p=2', -20),
 'desert': ('aporee_44293_50371', 142, 64, 'highpass=f=130:p=2', -20),
 'feu': ('aporee_40321_46050', 0, 58, 'highpass=f=150:p=2,highpass=f=150:p=2', -24),
 'ronron': ('aporee_66401_76770', 2, 58, 'highpass=f=110:p=2', -19),
 'grillons': ('aporee_65622_75786', 2, 62, 'highpass=f=200:p=2', -24),
 'grenouilles': ('aporee_68070_78823', 11, 66, 'highpass=f=200:p=2', -22),
 'rossignol': ('aporee_67568_78218', 2, 66, 'highpass=f=250:p=2,' + DOUX, -23),
 'merle': ('aporee_45002_51132', 4, 76, 'highpass=f=200:p=2,' + DOUX, -23),
 'aube': ('aporee_63516_73088', 100, 66, 'highpass=f=250:p=2,highpass=f=200:p=2', -23),
 'hiboux': ('aporee_55185_63075', 128, 85, 'highpass=f=90,' + DOUX, -21),
}
# deuxième prise, réelle elle aussi, posée derrière la première
FOND = {
 'feu': ('aporee_27776_32009', 1, 58, 'highpass=f=120:p=2', -26),  # un second feu, plus près : les crépitements
}


def lancer(*a): return subprocess.run(a, capture_output=True, text=True, check=True)
def original(prise, dossier):
    deja = list(dossier.glob(prise + '.*'))
    if deja: return deja[0]
    fichiers = json.load(urllib.request.urlopen(f'https://archive.org/metadata/{prise}/files', timeout=60))['result']
    noms = sorted((f['name'] for f in fichiers if re.search(r'\.(mp3|wav|flac|ogg)$', f['name'], re.I) and f.get('source') == 'original'), key=lambda n: not n.lower().endswith('.mp3'))
    but = dossier / (prise + pathlib.Path(noms[0]).suffix.lower()); lancer('curl', '-fsSL', '-o', str(but), f'https://archive.org/download/{prise}/' + urllib.parse.quote(noms[0])); return but
def niveau(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.rsplit('Summary', 1)[1]
    return float(re.search(r'I:\s+(-?[\d.]+)', r)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', r)[1])
def couper(reglage, dossier, but):  # coupe, filtre, puis règle le niveau moyen
    prise, debut, duree, filtres, cible = reglage; brut = but.with_suffix('.brut.wav')
    lancer('ffmpeg', '-y', '-v', 'error', '-ss', str(debut), '-t', str(duree), '-i', str(original(prise, dossier)), '-af', filtres, '-ac', '2', '-ar', '44100', '-c:a', 'pcm_f32le', str(brut))
    lancer('ffmpeg', '-y', '-v', 'error', '-i', str(brut), '-af', f'volume={cible - niveau(brut)[0]:.2f}dB', '-c:a', 'pcm_f32le', str(but)); brut.unlink()
def faire(cle, dossier, tmp):
    a = tmp / f'{cle}.wav'; couper(SONS[cle], dossier, a); fin = f'alimiter=limit={0.58 if cle == "feu" else 0.66}:attack=4:release=90:level=false'; mp3 = SORTIE / f'{cle}.mp3'; entrees, melange = ['-i', str(a)], ['-af', fin]
    if cle in FOND: b = tmp / f'{cle}-fond.wav'; couper(FOND[cle], dossier, b); entrees += ['-i', str(b)]; melange = ['-filter_complex', f'[0][1]amix=inputs=2:normalize=0,{fin}']
    lancer('ffmpeg', '-y', '-v', 'error', *entrees, *melange, '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', str(mp3)); l, c = niveau(mp3); return f'{cle:12} {l:6.1f} LUFS  crête {c:5.1f} dB  {mp3.stat().st_size // 1024:5} Ko'

def silhouette(cle, n=44):  # le volume relevé à n instants (60 ms), de 0 à 9, sur 20 dB sous le plus fort
    a = array.array('h', subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SORTIE / f'{cle}.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout); k = len(a) // n
    v = [10 * math.log10(sum(map(operator.mul, b, b)) / 960 + 1) for b in (a[i * k:i * k + 960] for i in range(n))]; return ''.join(str(max(0, min(9, round(9 * (1 - (max(v) - x) / 20))))) for x in v)


if __name__ == '__main__':
    a = sys.argv[1:]; tmp = pathlib.Path(tempfile.mkdtemp()); dossier = tmp
    if '--originaux' in a: i = a.index('--originaux'); dossier = pathlib.Path(a[i + 1]); del a[i:i + 2]
    SORTIE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as t:
        print('\n'.join(t.map(lambda c: faire(c, dossier, tmp), a or list(SONS))))
        formes = dict(zip(SONS, t.map(silhouette, SONS)))
    (SORTIE.parent / 'js' / 'silhouettes.js').write_text('// Écrit par outils/cette-nuit-la/sons.py : le volume réel de chaque enregistrement, relevé à 44 instants.\nexport const SILHOUETTES = ' + json.dumps(formes, indent=1) + ';\n', encoding='utf8')
