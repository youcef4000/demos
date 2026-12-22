import{LOGO,PORTES,REGLES,nb,da}from'../js/immeuble.js';
import{gain,mensuel}from'../js/modele.js';
import{Verre}from'../js/verre.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
const L=PORTES.photo.lecons;
/* chiffres d'exemple : part des spectateurs encore là, toutes les vingt secondes */
const T=[[100,97,95,94,92,91,90,88,87,86,85,84],[100,96,93,92,90,89,87,86,84,83,82,80],[100,95,92,90,88,86,84,61,57,55,53,52],[100,97,94,92,91,90,88,87,86,84,83,82],[100,94,90,88,86,85,83,81,80,78,77,75],[100,98,97,96,95,94,94,93,92,91,91,90]];
const G=[78,71,41,69,66,74],J=[182,164,171,210,238,305,322,196,188,204,226,251,331,348,215,201,219,240,262,352,371,228,236,241,259,288,389,402,247,263];
const tot=J.reduce((a,b)=>a+b,0),sem=J.slice(-7).reduce((a,b)=>a+b,0);
$('#titre').textContent='214 personnes sont montées chez toi cette semaine.';
$('#soustitre').textContent='Une sur deux est revenue pour une deuxième leçon. La leçon 3 en perd plus que les autres : regarde juste en dessous.';
/* fenêtres : une ligne par leçon, une fenêtre toutes les vingt secondes */
const chrono=i=>`${Math.floor(i*20/60)} min ${String(i*20%60).padStart(2,'0')}`;
let pire={d:0};T.forEach((l,a)=>l.forEach((v,i)=>{const d=i?l[i-1]-v:0;if(d>pire.d)pire={d,a,i}}));
$('#fuite').innerHTML=`À ${chrono(pire.i)} de « ${L[pire.a]} », <b>${pire.d} spectateurs sur 100 sortent d’un coup</b>. Dans les autres leçons, ils partent un par un.`;
let table=false;
function fenetres(){$('#fenetres').innerHTML=table?`<div class="defile"><table><tr><th>Leçon</th>${T[0].map((_,i)=>`<th>${i*20}\u00a0s</th>`).join('')}</tr>${T.map((l,a)=>`<tr><th>${L[a]}</th>${l.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table></div>`
  :T.map((l,a)=>`<div class="rang"><span>${L[a]}</span><div role="img" aria-label="${L[a]} : ${l.at(-1)} % des spectateurs restent jusqu’au bout">${l.map((v,i)=>`<i class="${a===pire.a&&i===pire.i?'fuite':''}" style="--v:${((v-45)/55).toFixed(2)}" data-bulle="${chrono(i)} : ${v} % encore là"></i>`).join('')}</div></div>`).join('')+'<div class="echelle"><span></span><div><span>début</span><span>2 min</span><span>4 min</span></div></div><p class="legende">50 % encore là <i></i> 100 %</p>'}
fenetres();$('#tabl').onclick=e=>{table=!table;e.target.textContent=table?'Voir les fenêtres':'Voir le tableau';e.target.setAttribute('aria-expanded',table);fenetres()};
/* minutes par jour */
$('#tot').textContent=`${nb(tot)} minutes en trente jours`;
function trace(){const B=$('#trace'),W=Math.max(300,B.clientWidth),H=W<520?190:210,g=44,b=26,m=450,x=i=>g+i*(W-g-6)/29,y=v=>8+(H-b-8)*(1-v/m),j0=new Date;const jour=i=>new Date(+j0-(29-i)*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  const d=J.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  B.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Minutes regardées par jour : ${J[0]} il y a trente jours, ${J.at(-1)} aujourd’hui, avec un pic chaque week-end">${[0,150,300,450].map(v=>`<path d="M${g} ${y(v)}H${W}" stroke="#33101a" stroke-opacity="${v?.16:.5}"/><text x="${g-8}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}<path d="${d}L${x(29)} ${y(0)}L${x(0)} ${y(0)}Z" fill="#2b50c0" fill-opacity=".13"/><path d="${d}" fill="none" stroke="#2b50c0" stroke-width="2.500" stroke-linejoin="round"/>${[0,10,20,29].map(i=>`<text x="${x(i)}" y="${H-6}" text-anchor="${i?i===29?'end':'middle':'start'}">${jour(i)}</text>`).join('')}<g id="rep" visibility="hidden"><path d="M0 8V${H-b}" stroke="#33101a" stroke-width="1"/><circle r="6" fill="#2b50c0" stroke="#f4f6ee" stroke-width="2.500"/></g></svg>`;
  const s=$('svg',B),r=$('#rep');s.onpointermove=e=>{const R=s.getBoundingClientRect(),i=Math.max(0,Math.min(29,Math.round(((e.clientX-R.left)*W/R.width-g)/((W-g-6)/29))));r.setAttribute('visibility','visible');r.setAttribute('transform',`translate(${x(i)} 0)`);$('circle',r).setAttribute('cy',y(J[i]));montre(`${jour(i)} : ${J[i]} min`,R.left+x(i)*R.width/W,R.top+y(J[i])*R.height/H)};s.onpointerleave=()=>{r.setAttribute('visibility','hidden');bulle.hidden=true}}
const bulle=$('#bulle');function montre(t,X,Y){bulle.hidden=false;bulle.textContent=t;bulle.style.left=Math.max(8,Math.min(innerWidth-bulle.offsetWidth-8,X-bulle.offsetWidth/2))+'px';bulle.style.top=Math.max(8,Y-bulle.offsetHeight-12)+'px'}
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-bulle]');if(b){const r=b.getBoundingClientRect();montre(b.dataset.bulle,r.left+r.width/2,r.top)}else if(!e.target.closest?.('#trace'))bulle.hidden=true});
trace();let tt;addEventListener('resize',()=>{clearTimeout(tt);tt=setTimeout(trace,150)});
/* la paie, calculée avec les vraies règles */
{const abonnes=1200,part=9,amenes=11,g=gain({abonnes,temps:part,amenes}),gestes=Math.round(tot/4*.67),mg=gestes*REGLES.gesteMin,pm=tot/(tot+mg);
$('#paye').innerHTML=`<h2>Ta paie de ${new Date().toLocaleDateString('fr-FR',{month:'long'})}</h2><strong>${da(g.temps+g.parrain)}</strong><small>Virement le 10 du mois prochain</small><dl><div><dt>Minutes regardées<small>${nb(tot)} min</small></dt><dd>${da(g.temps*pm)}</dd></div><div><dt>Gestes réussis<small>${nb(gestes)} gestes, 5 min chacun</small></dt><dd>${da(g.temps*(1-pm))}</dd></div><div><dt>Gens que tu as amenés<small>${amenes} premières clés, 20 %</small></dt><dd>${da(g.parrain)}</dd></div></dl><p>Exemple pour ${nb(abonnes)} abonnés dans l’immeuble, qui passent ${part} % de leur temps chez toi.</p>`}
/* réussite */
$('#gestes').innerHTML=G.map((v,i)=>`<div class="barre"><span>${L[i]}</span><i style="--w:${v}%"></i><b>${v}\u00a0%</b></div>`).join('')+'<p>Même leçon, même souci : au contre-jour, six personnes sur dix ratent la première fois. Retourne ce passage en deux gestes au lieu d’un.</p>';
/* questions */
$('#questions').innerHTML=[['Nassim, leçon 1','Ça marche aussi avec la lampe de mon téléphone ?'],['Lina, leçon 3','Mon visage reste noir même quand je tourne. Je fais quoi ?']].map(([n,q])=>`<li><b>${n}</b><p>${q}</p><form><input aria-label="Répondre à ${n}" placeholder="Ta réponse" required maxlength="280"><button>Répondre</button></form></li>`).join('');
$('#questions').onsubmit=e=>{e.preventDefault();const p=document.createElement('p');p.className='repondu';p.textContent='Tu as répondu : '+$('input',e.target).value;e.target.replaceWith(p)};
/* dates */
$('#dates').innerHTML=[['Contre-jour sans visage noir','À retourner : trop de gens décrochent','Planifier'],['Photographier un plat','À relire avant mars 2027','Toujours vrai'],['Un œuf, une lampe','À relire avant décembre 2028','Toujours vrai']].map(([a,b,c])=>`<li><span><b>${a}</b>${b}</span><button type="button">${c}</button></li>`).join('');
$('#dates').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=document.createElement('span');s.className='ok';s.textContent=b.textContent==='Planifier'?'Demandé':'Relu aujourd’hui';b.replaceWith(s)};
const v=new Verre;v.fond($('#fond img'),$('#fond'),50);$$('.cannelures').forEach(c=>v.pose(c));
