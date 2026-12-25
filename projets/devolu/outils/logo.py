from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont('98df7e80c0.woff2'); gs=f.getGlyphSet(); cm=f.getBestCmap(); print(f['head'].unitsPerEm)
def trace(ch,dx,dy=0,k=1):
    p=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}'.replace('.0','')); gs[cm[ord(ch)]].draw(TransformPen(p,(k,0,0,-k,dx,dy))); return p.getCommands()
def b(ch): q=BoundsPen(gs); gs[cm[ord(ch)]].draw(q); return q.bounds, gs[cm[ord(ch)]].width
for c in 'DEÉVOLU': print(c,b(c))
def lame(x,y,h,l,p=.5):
    """accent taillé en lame, parallèle au jambage du V"""
    dx=h*p; n=lambda v:str(round(v,1))
    return f"M{n(x)} {n(-y)}C{n(x+dx*.25)} {n(-y-h*.42)} {n(x+dx*.55-l*.32)} {n(-y-h*.8)} {n(x+dx-l*.5)} {n(-y-h*.96)}C{n(x+dx-l*.2)} {n(-y-h*1.03)} {n(x+dx+l*.35)} {n(-y-h*1.01)} {n(x+dx+l*.5)} {n(-y-h*.9)}C{n(x+dx+l*.55)} {n(-y-h*.8)} {n(x+dx*.62+l*.3)} {n(-y-h*.42)} {n(x+l*.12)} {n(-y+h*.02)}Z"
esp=78; x=0; out=[]; k={('E','V'):-34,('V','O'):-40,('O','L'):4,('D','E'):0,('L','U'):-26}
mot='DEVOLU'
for i,c in enumerate(mot):
    out.append(trace(c,x)); 
    if c=='E': ex=x
    x+=b(c)[1]+esp+(k.get((c,mot[i+1]),0) if i<5 else 0)
acc=lame(ex+262,752,196,56); W=x-esp-10
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 -962 {W-30:.0f} 990"><path fill="currentColor" d="{"".join(out)}"/><path class="accent" fill="currentColor" d="{acc}"/></svg>'
open('mot.svg','w').write(svg)
mono=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -730 690 770"><path fill="currentColor" d="{trace("D",0)}"/><path class="accent" fill="currentColor" d="{lame(272,206,300,74)}"/></svg>'
open('mono.svg','w').write(mono); print(len(svg),len(mono))
P=[('#6B1226','#F0D3CF','#fff'),('#1F4A38','#F3CDCF','#fff'),('#22397A','#F5E7B0','#fff'),('#643A20','#C5DAE6','#fff')]
h='<meta charset=utf8><style>body{margin:0;display:grid;grid-template-columns:repeat(4,1fr);width:1600px}div{padding:40px 36px;display:grid;gap:26px}.a svg{height:54px}.b svg{height:26px}.c svg{height:120px}</style>'
for a,b_,c in P: h+=f'<div style="background:#fff;color:{a}"><span class=a>{svg}</span><span class=b>{svg}</span><span class=c>{mono}</span></div>'
for a,b_,c in P: h+=f'<div style="background:{a};color:{b_}"><span class=a>{svg}</span><span class=b>{svg}</span><span class=c>{mono}</span></div>'
open('s.html','w').write(h)
