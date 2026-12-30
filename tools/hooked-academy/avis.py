# Prépare un avis d'élève (message vocal ou capture) pour les landings : fichier du site + entrée de data/avis.js.
#   python3 tools/hooked-academy/avis.py <fichier> <nom-du-fichier> --nom Prénom --ville Ville --formation creative|ia|both
#   ex. : python3 tools/hooked-academy/avis.py ~/vocal.opus 01 --nom Prénom --ville Oran --formation ia --texte "ce qu'il dit"
# Vocal (opus, ogg, m4a, mp3…) : son égalisé, AAC mono lisible partout (iPhone compris), forme d'onde calculée du vrai son.
# Capture (png, jpg, webp) : webp, 1080 px de large au plus. Les informations cachées (lieu, appareil, date) sont retirées.
# Avant : l'accord de la personne, et sur les captures le numéro, la photo et le nom de famille floutés.
import argparse, array, json, pathlib, subprocess

p = argparse.ArgumentParser()
p.add_argument('fichier'); p.add_argument('id')
p.add_argument('--nom', required=True); p.add_argument('--ville', default='')
p.add_argument('--formation', required=True, choices=['creative', 'ia', 'both'])
p.add_argument('--texte', default='')
p.add_argument('--sortie', default='')
a = p.parse_args()
site = pathlib.Path(__file__).resolve().parents[2] / 'sites/hooked-academy'
out = pathlib.Path(a.sortie) if a.sortie else site / 'assets/avis'
out.mkdir(parents=True, exist_ok=True)
e = {}
if pathlib.Path(a.fichier).suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(a.fichier)).convert('RGB')
    if im.width > 1080: im = im.resize((1080, round(im.height * 1080 / im.width)), Image.LANCZOS)
    im.save(out / f'{a.id}.webp', quality=84, method=6)
    e = {'type': 'image', 'src': f'assets/avis/{a.id}.webp', 'w': im.width, 'h': im.height}
else:
    f = out / f'{a.id}.m4a'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.fichier, '-vn', '-map_metadata', '-1', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', str(f)], check=True)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], check=True, capture_output=True).stdout
    s = array.array('h', raw[: len(raw) // 2 * 2])
    n = 48
    step = max(1, len(s) // n)
    rms = [(sum(x * x for x in s[i * step:(i + 1) * step]) / step) ** 0.5 for i in range(n)]
    top = max(rms) or 1
    e = {'type': 'audio', 'src': f'assets/avis/{a.id}.m4a', 'dur': round(len(s) / 8000, 1), 'pics': [round(100 * (x / top) ** 0.7) for x in rms]}
e |= {'nom': a.nom, 'ville': a.ville, 'formation': a.formation}
if a.texte: e['texte'] = {'fr': a.texte}
print('  ' + json.dumps(e, ensure_ascii=False) + ',')
