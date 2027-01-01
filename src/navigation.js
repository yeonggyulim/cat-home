// Floor-plane navigation for the 3D room. Furniture bounds include a clearance
// margin for the kitten's body, so a route is valid for the pet, not just a point.
export const FLOOR={minX:-1.94,maxX:1.94,minZ:-1.43,maxZ:1.43};
export const BLOCKS=[
 {name:'sofa',minX:-.36,maxX:1.91,minZ:-1.85,maxZ:-.77},
 {name:'tower',minX:-2.22,maxX:-1.09,minZ:-1.7,maxZ:-.65},
 {name:'side-table',minX:-2.5,maxX:-1.36,minZ:-.76,maxZ:.28},
 {name:'bed',minX:-2.23,maxX:-.95,minZ:.18,maxZ:1.32},
 {name:'food',minX:1.25,maxX:2.0,minZ:.42,maxZ:1.58}
];
export const SPOTS=[[-.77,-.49],[.4,-.46],[1.33,-.25],[.13,.20],[-.56,1.02],[-.78,.14],[.02,-.60],[.86,.39],[.75,1.19]];
export const TARGETS={feed:[1.18,.78],greet:[.22,1.0],cuddle:[.25,1.05],rest:[-.69,.78]};
const EPS=1e-8,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function walkable(p){const [x,z]=p;return x>=FLOOR.minX-EPS&&x<=FLOOR.maxX+EPS&&z>=FLOOR.minZ-EPS&&z<=FLOOR.maxZ+EPS&&!BLOCKS.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ)}
// Liang-Barsky segment/rectangle intersection, including edges.
function intersects(a,b,r){
 let lo=0,hi=1;const dx=b[0]-a[0],dz=b[1]-a[1];
 for(const [p,q] of [[-dx,a[0]-r.minX],[dx,r.maxX-a[0]],[-dz,a[1]-r.minZ],[dz,r.maxZ-a[1]]]){
  if(Math.abs(p)<EPS){if(q<0)return false;continue}
  const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;
 }
 return true;
}
export function segmentClear(a,b){return walkable(a)&&walkable(b)&&!BLOCKS.some(r=>intersects(a,b,r))}
const margin=.065;
const CORNERS=BLOCKS.flatMap(r=>[[r.minX-margin,r.minZ-margin],[r.minX-margin,r.maxZ+margin],[r.maxX+margin,r.minZ-margin],[r.maxX+margin,r.maxZ+margin]]).filter(walkable);
// Visibility graph over obstacle corners is sufficient for shortest paths around
// rectangular floor footprints. Include a small grid of interior safe nodes to
// make overlapping rectangles and narrow turns robust.
const GRID=[];
for(let x=-1.8;x<=1.81;x+=.32)for(let z=-1.3;z<=1.31;z+=.32)if(walkable([x,z]))GRID.push([x,z]);
const NAV=[...CORNERS,...GRID];
export function route(a,b){
 if(!walkable(a)||!walkable(b))return [];
 if(segmentClear(a,b))return [b];
 const nodes=[a,b,...NAV],cost=nodes.map(()=>Infinity),parent=nodes.map(()=>-1),done=new Set();cost[0]=0;
 while(done.size<nodes.length){
  let at=-1;for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(at<0||cost[i]+dist(nodes[i],b)<cost[at]+dist(nodes[at],b)))at=i;
  if(at<0||!Number.isFinite(cost[at]))return [];
  if(at===1){let path=[];while(at!==0){path.unshift(nodes[at]);at=parent[at];if(at<0)return []}return path}
  done.add(at);
  for(let i=1;i<nodes.length;i++){if(done.has(i)||i===at)continue;let next=cost[at]+dist(nodes[at],nodes[i]);if(next<cost[i]&&segmentClear(nodes[at],nodes[i])){cost[i]=next;parent[i]=at}}
 }
 return [];
}
