// Garden entrance and walkway, shared by geometry and collision checks.
export const gardenBorders=[
 {a:[-12.1,.65],b:[-9.85,.65],height:.34,width:.32},
 {a:[-7.65,.65],b:[-6.65,.65],height:.34,width:.32},
 {a:[-5.05,-9.15],b:[-5.05,-5.5],height:.34,width:.32}
];
export const gardenFlags=[
 [-8.8,-.36,.72,.51],[-8.8,.23,.76,.51],[-8.8,.82,.74,.51],
 [-8.27,1.30,.63,.44],[-7.62,1.48,.57,.44],[-6.98,1.50,.57,.44],[-6.4,2.04,.55,.46]
];
export const gardenBorderBoxes=gardenBorders.map(({a,b,height,width},i)=>[
 'Garden stone boundary '+(i+1),(a[0]+b[0])/2,(a[1]+b[1])/2,height/2,
 Math.max(Math.abs(a[0]-b[0]),width),height,Math.max(Math.abs(a[1]-b[1]),width)
]);
