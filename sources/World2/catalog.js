export const HOME = 'https://jackh.fun';
export const destinations = [
 {id:'few',name:'Few-Shot',place:'The puzzle shop',description:'Teach an AI today’s rule with three cards.',type:'Daily puzzle',url:HOME+'/games/few-shot',x:-22,z:-15,colour:0xb86c43},
 {id:'same',name:'Same Same',place:'The picture house',description:'Link two pictures in as few taps as you can.',type:'Daily puzzle',url:HOME+'/games/same-same',x:20,z:-15,colour:0x688c9c},
 {id:'flock',name:'Flock Off!',place:'The sheep farm',description:'Bring the flock home across twenty fields.',type:'Sheepdog trial',url:HOME+'/games/flock-off',x:-22,z:14,colour:0x7d8554},
 {id:'writing',name:'Writing',place:'The mill library',description:'Ideas about AI, games and the people making them.',type:'Read',url:HOME+'/blog',x:21,z:14,colour:0xa96c55},
 {id:'lab',name:'Coming soon',place:'The workshop',description:'Double Take and Floaty are in development, not playable yet.',type:'In development',url:HOME+'/#play-now',x:0,z:-25,colour:0xa78a52}
];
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
