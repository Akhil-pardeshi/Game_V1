const{E,F,land}=require('./land.js'),fs=require('fs');const SEED=require('./seeds.json');
for(const id in SEED){const s=land(id,'hard',['ferret','eagle'],SEED[id],0);fs.mkdirSync(__dirname+'/../boards/'+id,{recursive:true});fs.writeFileSync(__dirname+'/../boards/'+id+'/board.json',JSON.stringify({cells:E.CELLS,walls:s.walls,tunnels:s.tunnels}))}
