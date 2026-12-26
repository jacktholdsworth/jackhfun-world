// Continuous dusk/night blend. No new shadow-casting lights.
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function homeNightStrength(progress){
 const p=((progress%1)+1)%1
 return ramp(.18,.34,p)*(1-ramp(.63,.84,p))
}
