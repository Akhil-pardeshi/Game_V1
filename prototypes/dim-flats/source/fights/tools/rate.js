// node rate.js fight offset: how often the computer player wins on some boards, next to the average of random boards
const{E,F,land}=require('./land.js');process.argv[2]=[process.argv[2]];const id=process.argv[2][0],off=+process.argv[3];const eng=require.resolve;process.argv[2]=__dirname+'/../engine.js';const S=require('./sim.js');
const team={pup:['ferret','eagle'],lost:['ferret','eagle'],camp:['ferret','eagle'],mast:['ferret','eagle'],net:['ferret','eagle']}[id]||['ferret','eagle','gorilla'];const mode='hard';
const play=s=>{while(s.status==='playing'){s=S.turn(s);if(s.status==='playing'){S.endTurn(s);if(s.status==='playing'){S.E.nextTurn(s);if(s.status==='playing')S.E.aimAll(s)}}}return s.status==='won'?1:0};
const f=F.LAND_FIGHTS[id],t0=Date.now();const c=[];
for(let seed=off;c.length<6;seed++){const s=E.newBattle(f.goal,1,seed,team,F.fightSetup(id,mode)),W=(r,q)=>s.walls.some(w=>w[0]==r&&w[1]==q);const goal=s.units.filter(u=>['home','box','net'].includes(u.side)||u.kind==='beacon').map(u=>[u.r,u.c]);
if([...goal,...s.tunnels].some(([r,q])=>W(r+1,q))||s.walls.length<9||s.walls.length>11||new Set(s.walls.map(w=>w[1])).size<5||(f.goal==='hold'&&Math.abs(goal[0][1]-3)>1)||E.CELLS.filter(([r,q])=>!W(r,q)&&W(r+1,q)).length>5)continue;c.push(seed)}
let n=0,w=0;while(Date.now()-t0<22000||n<8){n++;w+=play(E.newBattle(f.goal,1,n*7919,team,F.fightSetup(id,mode)))}
const res=c.map(x=>[x,0,0]);const t1=Date.now();for(let i=1;Date.now()-t1<48000||i<3;i++)for(const r of res){r[2]++;r[1]+=play(land(id,mode,team,r[0],i*7919))}
console.log(id,'random',(w/n*100).toFixed(0)+'% of',n,'| boards',res.map(r=>r[0]+':'+(r[1]/r[2]*100).toFixed(0)).join(' '),'of',res[0][2]);
