const{E,F}=require('./land.js');const out={};
for(const g of['hold','rescue','break','clear','boss','net','lost']){const id={hold:'mill',rescue:'pup',break:'box',clear:'patrol',boss:'boss',net:'net',lost:'lost'}[g];const L=[];
for(let seed=1;seed<4000&&L.length<9;seed++){const s=E.newBattle(F.LAND_FIGHTS[id].goal,1,seed,['ferret','eagle','gorilla'],F.fightSetup(id,'hard'));const W=(r,c)=>s.walls.some(w=>w[0]==r&&w[1]==c);
const goal=s.units.filter(u=>['home','box','net'].includes(u.side)||u.kind==='beacon').map(u=>[u.r,u.c]);
if([...goal,...s.tunnels].some(([r,c])=>W(r+1,c)))continue;if(s.walls.length<9||s.walls.length>11)continue;const cols=new Set(s.walls.map(w=>w[1])).size;if(cols<5)continue;
if(g==='hold'&&Math.abs(goal[0][1]-3)>1)continue;
// a walkable tile right behind a wall is half hidden: keep them few
const hid=E.CELLS.filter(([r,c])=>!W(r,c)&&W(r+1,c)).length;if(hid>5)continue;L.push(seed)}out[g]=L}
console.log(JSON.stringify(out));
for(const x of[14,124]){const s=E.newBattle(x===14?'clear':'hold',1,x,['ferret'],F.fightSetup(x===14?'ram':'stove','hard'));console.log(x,s.walls.length,JSON.stringify(s.walls),JSON.stringify(s.tunnels),s.units.filter(u=>u.side!='you').map(u=>u.kind+u.r+','+u.c).join(' '))}
