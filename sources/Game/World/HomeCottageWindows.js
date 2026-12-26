// Hand-selected window islands on the reviewed Mint cottage's 1024x1024
// diffuse atlas, measured in top-left pixel coordinates. Pin the asset hash
// in the regression test: do not reuse this mask with a different UV atlas.
export const cottageAtlasHash='c26cc580709ac89a2971923d6389b2b79d22179cd75472b7a6cc7ceeefc51c7e'
export const cottageWindowIslands=[
 [70,8,117,67],[124,243,178,305],[480,327,531,391],
 [551,317,603,378],[780,776,830,837]
]
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function cottagePaneStrength(x,y,r,g,b){
 if(!cottageWindowIslands.some(([a,c,d,e])=>x>=a&&x<d&&y>=c&&y<e))return 0
 // Only light, cool-toned glass pixels. Preserve the dark wooden frames and
 // the atlas's roof, masonry, ivy and texture padding without painting over them.
 const light=ramp(109,151,Math.min(r,g,b))
 const cool=ramp(-13,2,b-r)*ramp(-15,0,g-r)
 return light*cool
}
export function makeCottageWindowMask(pixels,width,height){
 if(pixels.length!==width*height*4||width!==1024||height!==1024)throw Error('Unexpected cottage atlas dimensions')
 const data=new Uint8Array(pixels.length);let count=0
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4
  const v=Math.round(255*cottagePaneStrength(x,y,pixels[i],pixels[i+1],pixels[i+2]))
  data[i]=data[i+1]=data[i+2]=v;data[i+3]=255
  if(v>127)count++
 }
 if(count<1500||count>16000)throw Error('Cottage pane mask does not match approved atlas: '+count)
 return {data,count}
}
