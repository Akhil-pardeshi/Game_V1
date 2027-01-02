module.exports=(S,up)=>{const a=(type,id,r,c,x={})=>({type,id,r,c,...x});return [
['dig',S(['ferret','eagle','gorilla'],up,[['ferret',4,3],['eagle',6,1],['gorilla',5,5],['beam',1,3,3]]),[a('dig','ferret',2,3),'end',a('move','ferret',5,3)]],
['slip',S(['ferret','eagle','gorilla'],up,[['ferret',3,2],['eagle',6,1],['gorilla',5,5],['beam',2,2,3],['ram',2,3,3],['burst',3,1,3],['ram',2,1,2]]),[a('move','ferret',1,2)]],
['lift',S(['ferret','eagle','gorilla'],up,[['ferret',7,0],['eagle',5,2],['gorilla',5,3],['beam',4,1,3]]),[a('lift','eagle',1,3,{target:'gorilla'}),'end']],
['throw',S(['ferret','eagle','gorilla'],up,[['ferret',7,0],['eagle',6,1],['gorilla',6,2],['beam',2,2,3],['ram',5,4,5]]),[a('rubble','gorilla',2,2),'end']],
['roll',S(['armadillo','eagle','gorilla'],up,[['armadillo',6,2],['eagle',5,3],['gorilla',7,1],['ram',3,2,3],['beam',4,4,4]]),[a('roll','armadillo',3,2),a('move','armadillo',5,2),'end',a('roll','armadillo',null)].slice(0,3)],
['cloud',S(['skunk','eagle','gorilla'],up,[['skunk',5,2],['eagle',4,2],['gorilla',5,3],['beam',3,2,3],['ram',4,1,2],['burst',1,2,3]]),[a('spray','skunk',3,2),'end',a('spray','skunk',0,0,{none:1}),'end']],
['spray1',S(['skunk','eagle','gorilla'],{skunk:1},[['skunk',5,2],['eagle',4,2],['gorilla',5,3],['beam',3,2,3],['ram',4,1,2]]),[a('spray','skunk',3,2),'end']],
]};
