import test from 'node:test';
import assert from 'node:assert/strict';
import {planTurn,turnEase,wrapAngle} from './turn.js';
test('turn planner selects nearest supported stride and shortest direction',()=>{
 assert.equal(planTurn(.01),null);
 assert.equal(planTurn(Math.PI/8).name,'TurnLeft30');
 assert.equal(planTurn(-.3).name,'TurnRight15');
 assert.equal(planTurn(Math.PI*1.7).name,'TurnRight30');
 assert.equal(planTurn(.3).delta,Math.PI/12);
 assert.ok(Math.abs(wrapAngle(Math.PI*2+.2)-.2)<.00001);
});
test('successive turns converge to a small residual and yaw eases at both ends',()=>{
 for(const goal of [-Math.PI,Math.PI/2,-Math.PI*.625,.37]){
   let angle=0,steps=0,plan;
   while((plan=planTurn(goal-angle))){angle+=plan.delta;assert.ok(++steps<=12);}
   assert.ok(Math.abs(wrapAngle(goal-angle))<=Math.PI/24+1e-8);
 }
 assert.equal(turnEase(0),0);assert.equal(turnEase(1),1);assert.equal(turnEase(.5),.5);
 assert.ok(turnEase(.01)<.001);
});
