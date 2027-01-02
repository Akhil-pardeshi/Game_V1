// A fight of the Dim Flats on its painted board. seed: the board. wave: which drones come, where and when.
const fs=require('fs'),D=__dirname+'/../',T='/tmp/land'+process.pid+'.js';
fs.writeFileSync(T,fs.readFileSync(D+'engine.js','utf8')+'\nmodule.exports.arrival=arrival;module.exports.addDrone=addDrone;module.exports.setupOf=setupOf;');
const E=require(T),F=require(D+'fights.js');
function land(id,mode,team,seed,wave){const f=F.LAND_FIGHTS[id],setup=F.fightSetup(id,mode),s=E.newBattle(f.goal,1,seed,team,setup);
 if(wave){s.units=s.units.filter(u=>u.side!=='foe'||u.kind==='beacon');s.made=0;s.rng=wave>>>0;for(let i=0;i<setup.start;i++){const p=E.arrival(s,2);if(p)E.addDrone(s,...p)}E.aimAll(s)}return s}
module.exports={E,F,land};
