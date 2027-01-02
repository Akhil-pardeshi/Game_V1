// the friendly boss on the walk and in its talk, and the boss before; all otters on the walk
const { chromium } = require('playwright');(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2,hasTouch:true})).newPage(),er=[];p.on('pageerror',e=>er.push(e.message));p.on('requestfailed',r=>er.push(r.url()));
await p.goto('file:///home/user/sw/map/page/index.html');await p.waitForTimeout(500);await p.tap('#play');await p.waitForTimeout(700);for(let i=0;i<2;i++){await p.evaluate(()=>document.querySelector('#pair button')?.click());await p.waitForTimeout(300)}
console.log(await p.evaluate(()=>Object.keys(Walk)+' | '+Walk.things.map(t=>t.k)));
const go=async(k,n)=>{await p.evaluate(k=>{const e=Walk.things.find(t=>t.k===k);if(e){Walk.me.x=e.x-2.4;Walk.me.y=e.y+1.2;Walk.me.row=1}},k);await p.waitForTimeout(1300);await p.screenshot({path:`/tmp/q-${n}.png`})};
await go('beacon','red');await go('miller','miller');await go('scout','scout');
await p.evaluate(()=>{for(const k of['ram','stove','pup','mast','net','rock','mill','box'])Walk.G.done[k]=1;const e=Walk.things.find(t=>t.k==='beacon');Walk.me.x=e.x-2.4;Walk.me.y=e.y+1.2;Walk.win('boss')});await p.waitForTimeout(3500);await p.screenshot({path:'/tmp/q-talk.png'});
for(let i=0;i<14;i++){const open=await p.evaluate(()=>document.querySelector('#dStore').open);if(open)break;await p.evaluate(()=>document.querySelector('#talk').click());await p.waitForTimeout(700)}await p.waitForTimeout(600);await p.screenshot({path:'/tmp/q-blue.png'});
console.log(er);await b.close()})()
