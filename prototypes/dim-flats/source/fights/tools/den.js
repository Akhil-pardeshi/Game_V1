// node den.js fight offset: like rate.js for the two hidden rescues, with the animals a player can have by then
const{E,F,land}=require('./land.js');const id=process.argv[2],off=+process.argv[3],mode=process.argv[4]||'hard',only=+process.argv[5]||0;process.argv[2]=__dirname+'/../engine.js';const S=require('./sim.js');
const team=id==='den1'?['ferret','eagle']:id==='net'?['ferret','eagle']:['ferret','eagle','gorilla'],f=F.LAND_FIGHTS[id];
const play=s=>{while(s.status==='playing'){s=S.turn(s);if(s.status==='playing'){S.endTurn(s);if(s.status==='playing'){S.E.nextTurn(s);if(s.status==='playing')S.E.aimAll(s)}}}return s.status==='won'?1:0};
const t0=Date.now(),c=[];for(let seed=off;c.length<(only?0:5);seed++){const s=E.newBattle(f.goal,1,seed,team,F.fightSetup(id,mode)),W=(r,q)=>s.walls.some(w=>w[0]==r&&w[1]==q),goal=s.units.filter(u=>u.side==='net').map(u=>[u.r,u.c]);
if([...goal,...s.tunnels].some(([r,q])=>W(r+1,q))||s.walls.length<9||s.walls.length>11||new Set(s.walls.map(w=>w[1])).size<5||E.CELLS.filter(([r,q])=>!W(r,q)&&W(r+1,q)).length>5)continue;c.push(seed)}
let n=0,w=0;while(Date.now()-t0<(only?1:18000)){n++;w+=play(E.newBattle(f.goal,1,n*7919,team,F.fightSetup(id,mode)))}if(only)c.push(only);
const res=c.map(x=>[x,0,0]);for(let i=1;Date.now()-t0<46000;i++)for(const r of res){r[2]++;r[1]+=play(land(id,mode,team,r[0],i*7919))}
console.log(id,mode,'random',(w/n*100).toFixed(0)+'% of',n,'| boards',res.map(r=>r[0]+':'+(r[1]/r[2]*100).toFixed(0)).join(' '),'of',res[0][2]);
