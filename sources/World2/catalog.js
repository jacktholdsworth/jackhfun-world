export const HOME = 'https://jackh.fun';
export const destinations = [
 {id:'few',name:'Few-Shot',place:'The puzzle shop',description:'Teach an AI today’s rule with three cards.',type:'Daily puzzle',url:HOME+'/games/few-shot',x:-22,z:-15,colour:0xb86c43},
 {id:'same',name:'Same Same',place:'The picture house',description:'Link two pictures in as few taps as you can.',type:'Daily puzzle',url:HOME+'/games/same-same',x:20,z:-15,colour:0x688c9c},
 {id:'flock',name:'Flock Off!',place:'The sheep farm',description:'Bring the flock home across twenty fields.',type:'Sheepdog trial',url:HOME+'/games/flock-off',x:-22,z:14,colour:0x7d8554},
 {id:'writing',name:'Writing',place:'The mill library',description:'Ideas about AI, games and the people making them.',type:'Read',url:HOME+'/blog',x:21,z:14,colour:0xa96c55},
 {id:'lab',name:'Coming soon',place:'The workshop',description:'Double Take and Floaty are in development, not playable yet.',type:'In development',url:HOME+'/',x:0,z:-25,colour:0xa78a52}
];
export const villageCottages=[[-9,-1,4.4,3.8,2.4],[9,-1,4.4,3.8,2.5]];
export const villageFences=[[-31,11,-26,11],[-31,11,-31,25],[-31,25,-13,25],[-13,19,-13,25],[-26,19,-13,19]];
export const villageTrees=[[-10,-15],[-9,-19],[10,-15],[12,17],[-9,15],[-4,16],[7,16],[10,-23],[-11,-24]];
export function worldObstacles(){
 const boxes=[[-22,-15,5,4.2],[20,-15,5.7,4.1],[-22,14,5.8,4.4],[21,14,6,5],[0,-24,7,4.3],...villageCottages.map(a=>a.slice(0,4))].map(([x,z,w,d])=>({x,z,hx:w/2+.65,hz:d/2+.65}));
 for(const [x1,z1,x2,z2] of villageFences)boxes.push({x:(x1+x2)/2,z:(z1+z2)/2,hx:Math.abs(x2-x1)/2+.55,hz:Math.abs(z2-z1)/2+.55});
 for(const [x,z] of villageTrees)boxes.push({x,z,hx:.6,hz:.6});
 return boxes;
}
export const spawn={x:0,z:8};
export const mailSpots=[[-12,7],[-18,-8],[11,-8],[18,6],[-5,-20],[10,19],[-20,22],[22,22],[0,-9],[-8,19]];
export function ukDate(now=new Date()){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function dailyMail(date=ukDate()){
 let n=2166136261; for(const c of date) n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;
 const spots=mailSpots.map(p=>[...p]);
 for(let i=spots.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[spots[i],spots[j]]=[spots[j],spots[i]]}
 return spots.slice(0,5);
}
export function formatTime(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')+'.'+Math.floor(s*10%10)}
