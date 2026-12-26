// Shared collider and interaction plan. Dimensions are full extents in local world units.
import {gardenBorderBoxes} from './HomeGardenDetailsPlan.js';
export const fixedBoxes=[
 ...gardenBorderBoxes,
 ['Cottage walls',-10,-6,2.1,6.3,4.2,4.7],
 ['Cottage porch',-10,-3.55,.9,1.6,1.8,.65],
 ['Workshop floor',-10,4,.1,6.2,.2,4.2],
 ['Workshop back',-12.9,4,1.45,.22,2.9,4],
 ['Workshop north wall',-10,2.1,1.45,6,2.9,.22],
 ['Workshop rear south wall',-11.55,5.9,1.45,2.9,2.9,.22],
 ['Studio middle south post',-10.05,5.76,1.53,.24,2.66,.24],
 ['Studio computer desk',-8.95,2.92,.63,1.55,1.1,.74],
 ['Workshop front post north',-7.14,2.35,1.4,.28,2.8,.28],
 ['Workshop front post south',-7.14,5.65,1.4,.28,2.8,.28],
 ['Workbench',-11.05,4,.72,.94,1.44,2.35],
 ['Arcade cabinet',-8.05,4.85,1.08,1.16,1.94,1],
 ['Home landmark',5,3,.94,5.2,1.88,1],
 ['Map kiosk',8,-1,1.0,1.5,2,.5],
 ['West garden wall',-16,-4.5,.30,.4,.6,11],
 ['North garden wall',-10.5,-10,.30,11,.6,.4],
 ['South garden wall',-14.5,1,.30,3,.6,.4],
 ['Writing bench',-8.6,-1.68,.55,1.8,1.1,.55],
 ['Writing table',-7.25,-1.65,.39,.64,.78,.65],
 ...[[-5.7,1.4],[-5.7,6.7],[-12.8,-2.4],[-7.1,-2.65]].map(([x,z])=>['Planter',x,z,.22,.7,.44,.56]),
 ...[[18,-5],[9,-17],[3.5,16],[-17,13]].map(([x,z])=>['Waymarker',x,z,.78,.18,1.56,.18])
];
export const homePoints=[
 {id:'games',x:-4.75,z:4,label:'Play games',modal:'jack-home-games'},
 {id:'writing',x:-3.5,z:-3,label:'Read & write',modal:'jack-home-writing'},
 {id:'map',x:8,z:.5,label:'World map',modal:'map'},
 {id:'about',x:4.4,z:4.7,label:'About Jack',modal:'jack-home-about'}
];
export const crateSpawns=[[10.0,1,.33],[10.72,1,.33],[10.36,1,.96]];

export const lanternSpawns=[[4.1,6.7],[-3.4,-6.3],[10,-4],[-10.5,6.8]];
export const futureLandmarks=[{name:'Industry',x:36,z:-18,w:11,d:7,h:5},{name:'Observatory',x:22.5,z:-33,w:12,d:8,h:6.4}];
