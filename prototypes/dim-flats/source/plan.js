// Top view of the new Dim Flats walk map. Units are tiles; 1 tile = 40 px. node plan.js -> plan.png
const { chromium } = require('playwright'), fs = require('fs');
const PATH = 'M3.2,5.2 C8.5,3 13.5,7.2 20,5.2 S31.8,3 32.2,7.4 C32.6,11.5 25,12 18,14.6 C11,17.2 3.4,17.6 3.8,21.8 C4.2,26 13,22.8 18,24 S27.5,26 32.4,23.8';
const MAIN = [ // place along the path from 0 to 1
  [.075, 1, 'Stray Ram drone'], [.165, 2, 'Eagle’s stove. The eagle joins'], [.27, 3, 'Otter pup in the pass'], [.43, 4, 'Signal box that holds the bridge'],
  [.57, 5, 'Gorilla in a net. The gorilla joins'], [.725, 6, 'Mill stove'], [.825, 7, 'Signal box that holds the gate'], [1, 8, 'Boss drone Beacon, below the dish']];
const SIDE = [['A', 'Lost otters', .2, [11.6, 8.9]], ['B', 'Old camp', .385, [32.4, 13.2]], ['C', 'Drone patrol', .61, [15, 18.8]], ['D', 'Ruined tower', .8, [21.4, 20.2]], ['E', 'Last otter', .945, [29.4, 20.9]]];
const html = `<!DOCTYPE html><meta charset=utf-8><style>
@font-face{font-family:P;font-weight:600;src:url(chakra-petch-latin-600-normal.woff2)}@font-face{font-family:P;font-weight:700;src:url(chakra-petch-latin-700-normal.woff2)}
body{margin:0;width:1440px;background:#262322;color:#fff3d6;font:600 29px/1.25 P}svg{display:block}
.key{display:grid;grid-template-columns:1fr 1fr;gap:14px 40px;padding:30px 44px 40px}.key div{display:flex;gap:16px;align-items:center}
.n{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:#ff4a26;color:#fff;font-weight:700;border:3px solid #1a0f0e}.o{background:#ffc83d;color:#1a0f0e}
h2{grid-column:1/-1;font:700 32px/1 P;margin:8px 0 0;color:#ffc83d}</style><svg id=s width=1440 height=1160 viewBox="0 0 36 29"></svg><div class=key id=k></div><script>
const MAIN=${JSON.stringify(MAIN)},SIDE=${JSON.stringify(SIDE)},s=document.getElementById('s'),NS='http://www.w3.org/2000/svg';
const el=(t,a,x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;s.append(e);return e};
const line=(d,c,w,o={})=>el('path',{d,fill:'none',stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',...o});
const P='${PATH}',INK='#1a0f0e';
el('rect',{width:36,height:29,fill:'#3f5d3a'});
let q=7;const R=()=>(q=q*16807%2147483647)/2147483647;
const probe=line(P,'none',0),L=probe.getTotalLength(),at=f=>{const p=probe.getPointAtLength(L*f);return[p.x,p.y]};
const RIVER='M-1,10.8 C6,10.6 12,11.6 18,14.6 S29,18 37,18';
const side=SIDE.map(([n,,f,p])=>{const a=at(f);return 'M'+a+' Q'+[(a[0]+p[0])/2+(p[1]-a[1])*.12,(a[1]+p[1])/2]+' '+p});
const dots=[...Array(300)].map((_,i)=>at(i/299)),far=(x,y)=>Math.min(...dots.map(d=>Math.hypot(d[0]-x,d[1]-y)),...SIDE.map(o=>Math.hypot(o[3][0]-x,o[3][1]-y)+1));
const rv=line(RIVER,'none',0),rl=rv.getTotalLength(),rd=[...Array(80)].map((_,i)=>rv.getPointAtLength(rl*i/79));
line(P,INK,4.5);
for(const [i,d] of side.entries()){line(d,INK,2.3);}
for(const o of SIDE)el('circle',{cx:o[3][0],cy:o[3][1],r:1.9,fill:'#b98a4e',stroke:INK,'stroke-width':.15});
for(const d of side)line(d,'#b98a4e',2);line(P,'#b98a4e',4.2);
// trees fill what cannot be walked on
for(let y=.4;y<29.5;y+=1.15)for(let x=.3;x<36.5;x+=1.2){const a=x+(R()-.5)*.7,b=y+(R()-.5)*.6;if(far(a,b)<2.85||Math.min(...rd.map(p=>Math.hypot(p.x-a,p.y-b)))<1.7)continue;const r=.62+R()*.25;el('circle',{cx:a,cy:b,r,fill:['#2c4a34','#355a3a','#274231'][Math.floor(R()*3)],stroke:INK,'stroke-width':.09});el('circle',{cx:a-.18,cy:b-.2,r:r*.45,fill:'#4d7a48'})}
line(RIVER,INK,2.05);line(RIVER,'#4fa3b8',1.8);line(RIVER,'#8fd0dc',.12,{'stroke-dasharray':'1.6 1.3'});
// bridge
const b=at(.5),b0=at(.49),b1=at(.51),turn=Math.atan2(b1[1]-b0[1],b1[0]-b0[0])*180/Math.PI;el('rect',{x:-1.6,y:-.75,width:3.2,height:1.5,rx:.1,fill:'#8a5a32',stroke:INK,'stroke-width':.14,transform:'translate('+b+') rotate('+turn+')'});for(let i=-1.1;i<1.5;i+=.55)el('path',{d:'M'+i+',-.75v1.5',stroke:INK,'stroke-width':.08,transform:'translate('+b+') rotate('+turn+')'});
// the way to walk
side.forEach(d=>line(d,'#ffe9b8',.2,{'stroke-dasharray':'.05 .5'}));
line(P,INK,.78);line(P,'#ffe9b8',.5);
for(const f of [.12,.22,.33,.38,.46,.54,.64,.69,.775,.93]){const a=at(f-.004),c=at(f+.004),t=Math.atan2(c[1]-a[1],c[0]-a[0])*180/Math.PI;el('path',{d:'M-.55,-.7L.65,0L-.55,.7L-.25,0Z',fill:'#fff',stroke:INK,'stroke-width':.13,'stroke-linejoin':'round',transform:'translate('+at(f)+') rotate('+t+')'})}
const word=(x,y,t,z=.85,c='#fff3d6',an='middle')=>el('text',{x,y,'text-anchor':an,'font-family':'P','font-weight':700,'font-size':z,fill:c,stroke:INK,'stroke-width':.24,'paint-order':'stroke','stroke-linejoin':'round'},t);
const bar=(f,c)=>{const a=at(f-.003),d=at(f+.003),t=Math.atan2(d[1]-a[1],d[0]-a[0])*180/Math.PI;el('rect',{x:-.32,y:-2.1,width:.64,height:4.2,rx:.12,fill:c,stroke:INK,'stroke-width':.14,transform:'translate('+at(f)+') rotate('+t+')'})};
bar(.665,'#9b9c9f');bar(.875,'#c9502f');
const put=(p,n,main)=>{el('circle',{cx:p[0],cy:p[1],r:main?.95:.82,fill:main?'#ff4a26':'#ffc83d',stroke:INK,'stroke-width':.18});el('text',{x:p[0],y:p[1]+.42,'text-anchor':'middle','font-family':'P','font-weight':700,'font-size':1.2,fill:main?'#fff':INK},n)};
MAIN.forEach(m=>put(at(m[0]),m[1],1));SIDE.forEach(o=>put(o[3],o[0],0));
const h=at(0);el('path',{d:'M-1,.8V-.3L0,-1.2L1,-.3V.8Z',fill:'#8bd645',stroke:INK,'stroke-width':.18,'stroke-linejoin':'round',transform:'translate('+h+')'});
word(h[0]+.1,h[1]+2.05,'START');const z=at(1);word(z[0]+.1,z[1]-1.35,'BOSS',.95,'#ff8a5f');
word(b[0]+.4,b[1]+2,'Bridge');const k=at(.665);word(k[0]+3.6,k[1]+1.9,'Fallen rock');const g=at(.875);word(g[0],g[1]+3.2,'Gate');word(3.3,11.1,'River',.85,'#d9f6fb');
// what one phone screen shows today: about 7.5 by 13 tiles
document.getElementById('k').innerHTML='<h2>Needed fights, in this order</h2>'+MAIN.map(m=>'<div><span class=n>'+m[1]+'</span>'+m[2]+'</div>').join('')+'<h2>Optional fights, on side trails</h2>'+SIDE.map(o=>'<div><span class="n o">'+o[0]+'</span>'+o[1]+'</div>').join('');
window.L=L;</script>`;
fs.writeFileSync('plan.html', html);
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log(e.message)); await p.goto('file://' + __dirname + '/plan.html'); await p.waitForTimeout(300); console.log('path tiles', await p.evaluate(() => L)); await p.screenshot({ path: 'plan.png', fullPage: true }); await b.close(); })();
