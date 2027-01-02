// Small fixed-angle steps share the actual clip yaw curve.
// A target difference is always wrapped to the shortest rotation.
export const wrapAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const turnEase=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
export function planTurn(error){
 const e=wrapAngle(error),m=Math.abs(e);
 if(m<=Math.PI/24+1e-8)return null; // residual <7.5°: small head/body alignment
 const degrees=m>=Math.PI/8?30:15;
 return {name:'Turn'+(e>0?'Left':'Right')+degrees,delta:Math.sign(e)*degrees*Math.PI/180};
}
