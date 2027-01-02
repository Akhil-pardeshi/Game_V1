const { chromium } = require('playwright');(async()=>{const b=await chromium.launch(),er=[];const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>er.push(e.message));await p.goto('file://'+__dirname+'/page/index.html');await p.waitForTimeout(500);await p.tap('#pick button:nth-child(3)');await p.tap('#play');
const settle=async()=>{for(let i=0;i<30;i++){if(await p.isHidden('#talk'))return;await p.waitForTimeout(170);await p.click('#pair button:last-child')}};await settle();
// look at ruins near the start
const words=await p.evaluate(async()=>{const o=[];for(const l of MAP.look){Object.assign(Walk.me,{x:4.7,y:5.7});o.push(l[4])}return new Set(o).size});
const read=[];for(const [x,y] of [[3.6,2.2],[7,7],[13,2.6],[8.5,1.8]]){await p.evaluate(([x,y])=>Walk.go(x,y),[x,y]);for(let i=0;i<60&&await p.isHidden('#talk');i++)await p.waitForTimeout(100);read.push(await p.textContent('#line'));await settle();}
// say no to the first fight, it must not ask again at once and must still block
await p.evaluate(()=>Walk.go(...MAP.spot.ram));for(let i=0;i<60&&await p.isHidden('#talk');i++)await p.waitForTimeout(100);await settle();await p.waitForTimeout(600);const quiet=await p.isHidden('#talk');await p.evaluate(()=>Walk.go(20,5));await p.waitForTimeout(2500);await settle();const x=await p.evaluate(()=>Walk.me.x);
await p.tap('#map');await p.waitForTimeout(400);await p.screenshot({path:'m1.png'});const fit=await p.evaluate(()=>{const d=document.getElementById('dMap');return [d.scrollHeight,d.clientHeight]});await p.tap('#mClose');await p.tap('#again');await p.waitForTimeout(200);await p.tap('#sure');await p.waitForTimeout(200);
await p.setViewportSize({width:360,height:600});await p.waitForTimeout(300);const wide=await p.evaluate(()=>document.documentElement.scrollWidth);
const f=await p.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();(function k(){n++;performance.now()-t>3000?r(n/3|0):requestAnimationFrame(k)})()}));
console.log({words,read,quiet,blockedAt:x,fit,wide,startShown:await p.isVisible('#play'),keepHidden:await p.isHidden('#keep'),fps:f,er});await b.close()})()
