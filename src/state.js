export const KEY='cat-home-v1';
const clamp=v=>Math.min(100,Math.max(0,v));
const count=v=>Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
export const dateKey=(ts=Date.now())=>new Date(ts).toLocaleDateString('en-CA');
const daily=()=>({fed:0,played:0,petted:0,called:0});
export function init(now=Date.now()){return {name:'모카',h:82,p:75,b:18,started:now,last:now,date:dateKey(now),treats:3,toys:3,care:daily(),journal:[{at:now,text:'우리 집에 처음 왔어요!'}]}}
export function refresh(data,now=Date.now()){
 let s={...data};const hours=Math.min(12,Math.max(0,(now-s.last)/3600000));
 s.h=clamp(s.h-hours*3);s.p=clamp(s.p-hours*2);s.b=clamp(s.b);s.last=now;
 s.treats=Math.min(3,count(s.treats));s.toys=Math.min(3,count(s.toys));
 const previous=s.care||{};
 s.care={fed:count(previous.fed??(3-s.treats)),played:count(previous.played??(3-s.toys)),petted:count(previous.petted),called:count(previous.called)};
 if(dateKey(now)!==s.date){s.date=dateKey(now);s.treats=3;s.toys=3;s.care=daily();}
 return s;
}
export function status(s){return s.b>=90?'개냥이':s.b>=65?'단짝 친구':s.b>=40?'익숙해졌어요':'아직 낯설어요'}
export function level(s){return Math.min(5,1+Math.floor(s.b/20))}
export function callChance(s){return s.b>=90?1:Math.max(.12,Math.min(.94,.15+s.b*.006+s.h*.0018+s.p*.0012))}
export function mood(s){if(s.h<40)return '배가 고파요';if(s.p<40)return '놀고 싶어요';if(s.b>=90)return '집사 곁이 제일 좋아요';if(s.h>=75&&s.p>=75)return '오늘은 기분이 좋아요';return '편안하게 쉬고 있어요'}
export function action(data,kind,random=Math.random,now=Date.now()){
 let s=refresh(data,now),text='',motion='idle';
 if(kind==='call'){if(random()<callChance(s)){text=s.name+'가 고개를 들고 다가와요!';motion='approach';s.b=clamp(s.b+1);s.care.called++;}else{text=s.h<40?'배가 고픈가 봐요. 간식을 준비해 볼까요?':s.p<40?'조금 심심한가 봐요. 공으로 놀아주세요.':s.name+'가 귀를 쫑긋했어요. 지금은 혼자 있고 싶은가 봐요.';motion='meow';}}
 else if(kind==='feed'){if(s.treats<=0)return {s,text:'오늘 무료 간식은 모두 사용했어요. 내일 다시 만나요.',motion:'idle'};s.treats--;s.h=clamp(s.h+22);s.b=clamp(s.b+3);s.care.fed++;text=s.name+'가 간식 냄새를 맡고 달려와요!';motion='feed';}
 else if(kind==='play'){if(s.toys<=0)return {s,text:'오늘 무료 놀이 횟수를 모두 사용했어요. 잠시 쉬어가요.',motion:'idle'};s.toys--;s.p=clamp(s.p+25);s.h=clamp(s.h-3);s.b=clamp(s.b+4);s.care.played++;text='공을 따라 신나게 뛰어다녀요!';motion='play';}
 else if(kind==='cuddle'||kind==='pet'){if(s.b<30&&random()>.55){text='아직 조금 낯선가 봐요. 천천히 친해져 봐요.';motion='meow'}else{s.b=clamp(s.b+(kind==='pet'?1:2));s.p=clamp(s.p+3);s.care.petted++;text=s.name+'가 눈을 감고 쓰다듬을 받아줘요.';motion=kind==='pet'?'sit':'cuddle';}}
 else return {s,text,motion};
 s.journal=[{at:now,text},...(s.journal||[])].slice(0,40);return {s,text,motion};
}
export function load(storage=localStorage){try{const o=JSON.parse(storage.getItem(KEY));if(o&&typeof o.name==='string'&&Number.isFinite(o.h)&&Number.isFinite(o.p)&&Number.isFinite(o.b)&&Number.isFinite(o.started)&&Number.isFinite(o.last)){const {care:_,...defaults}=init();return refresh({...defaults,...o,journal:Array.isArray(o.journal)?o.journal.filter(x=>x&&Number.isFinite(x.at)&&typeof x.text==='string').slice(0,40):defaults.journal});}}catch{}return init()}
export function save(s,storage=localStorage){try{storage.setItem(KEY,JSON.stringify(s))}catch{}}
