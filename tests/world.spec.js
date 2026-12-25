import { test, expect } from '@playwright/test';
async function capture(page,name){
 const b64=(await page.screenshot({type:'jpeg',quality:76})).toString('base64');
 for(let i=0;i<b64.length;i+=6000)console.log('WORLD_IMAGE_'+name+' '+String(i/6000).padStart(3,'0')+' '+b64.slice(i,i+6000));
}
const webglArgs=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
test.use({launchOptions:{args:webglArgs}});
test('desktop world starts, offers destinations and controls, direct shelf works',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:4173/');
 await expect(page.locator('#loading')).toBeHidden({timeout:20000});
 await expect(page.locator('#stage')).toBeVisible();
 await expect(page.locator('#world')).toBeVisible();
 await expect(page.locator('.pin')).toHaveCount(5);
 await page.waitForTimeout(600);await capture(page,'DESKTOP');
 const before=await page.locator('#map-player').getAttribute('cy');
 await page.keyboard.down('w');await page.waitForTimeout(1000);await page.keyboard.up('w');
 await expect.poll(()=>page.locator('#map-player').getAttribute('cy')).not.toBe(before);
 await page.getByRole('button',{name:'Games & writing'}).click();
 await expect(page.getByRole('link',{name:/Few-Shot/})).toHaveAttribute('href','https://jackh.fun/games/few-shot');
 await expect(page.getByRole('link',{name:/Same Same/})).toHaveAttribute('href','https://jackh.fun/games/same-same');
 await expect(page.getByRole('link',{name:/Flock Off/})).toHaveAttribute('href','https://jackh.fun/games/flock-off');
 await expect(page.getByRole('link',{name:/All writing/})).toHaveAttribute('href','https://jackh.fun/blog');
 await page.getByRole('button',{name:'Explore',exact:true}).click();
 await expect(page.locator('#stage')).toBeVisible();
 await page.locator('#challenge-action').click();
 await expect(page.locator('#map-mail circle')).toHaveCount(5);
 await page.keyboard.down('w');await page.waitForTimeout(600);await page.keyboard.up('w');
 await expect(page.locator('#score')).toContainText('/5');
 await page.locator('#challenge-action').click();
 await expect(page.locator('#map-mail circle')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('phone touch controls, shelf and fallback are usable',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await context.newPage();await page.goto('http://127.0.0.1:4173/');
 await expect(page.locator('#loading')).toBeHidden({timeout:20000});
 await expect(page.locator('#stage')).toBeVisible();
 await expect(page.getByRole('button',{name:'Forward',exact:true})).toBeVisible();
 await page.waitForTimeout(500);await capture(page,'PHONE');
 await expect(page.getByRole('button',{name:'Games & writing'})).toBeVisible();
 await page.getByRole('button',{name:'Games & writing'}).tap();
 await expect(page.locator('#shelf')).toBeVisible();
 await expect(page.getByRole('link',{name:/Flock Off/})).toBeVisible();
 await context.close();
});
test('without WebGL, every game remains accessible',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){if(t==='webgl'||t==='webgl2'||t==='experimental-webgl')return null;return original.call(this,t,...a)}});
 await page.goto('http://127.0.0.1:4173/');
 await expect(page.locator('#shelf')).toBeVisible();
 await expect(page.getByRole('link',{name:/Few-Shot/})).toBeVisible();
 await expect(page.getByRole('button',{name:'Explore',exact:true})).toBeDisabled();
});

test('complete the daily courier run through map navigation, persist best and reload',async({page})=>{
 test.setTimeout(180000);
 await page.goto('http://127.0.0.1:4173/');
 await expect(page.locator('#stage')).toBeVisible();
 await expect(page.locator('#loading')).toBeHidden({timeout:20000});
 await page.locator('#challenge-action').click();
 await expect(page.locator('#map-mail circle')).toHaveCount(5);
 for(let i=0;i<5;i++){
  if(await page.locator('#map-mail circle').count()===0)break;
  const marker=page.locator('#map-mail circle').first();
  const target=[await marker.getAttribute('cx'),await marker.getAttribute('cy')];
  await marker.click();
  try{
   await expect(page.locator('#map-route')).not.toHaveAttribute('points','',{timeout:3000});
   await expect(page.locator('#map-mail circle[cx="'+target[0]+'"][cy="'+target[1]+'"]').toHaveCount(0,{timeout:35000});
  }catch(e){console.log('WORLD_NAV_FAILURE',JSON.stringify({target,player:[await page.locator('#map-player').getAttribute('cx'),await page.locator('#map-player').getAttribute('cy')],route:await page.locator('#map-route').getAttribute('points'),score:await page.locator('#score').textContent(),message:await page.locator('#announcement').textContent()}));await capture(page,'FAILURE');throw e}
 }
 await expect(page.locator('#map-mail circle')).toHaveCount(0);
 await page.locator('#map-postbox').click();
 await expect(page.locator('#mission')).toContainText('Delivered!',{timeout:35000});
 await expect(page.locator('#best')).toContainText('Your best:');
 const best=await page.locator('#best').textContent();
 await page.reload();await expect(page.locator('#best')).toHaveText(best,{timeout:20000});
});

test('no JavaScript still exposes the complete game shelf',async({browser})=>{const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto('http://127.0.0.1:4173/');await expect(page.getByRole('link',{name:/Flock Off/})).toBeVisible();await expect(page.getByRole('link',{name:/Few-Shot/})).toBeVisible();await expect(page.getByRole('link',{name:/Same Same/})).toBeVisible();await context.close()});

test('post run can be closed before or during play and reopened without losing best',async({page})=>{
 await page.addInitScript(()=>{const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());localStorage.setItem('jack-world-post-'+day,'12.3')});
 await page.goto('http://127.0.0.1:4173/');
 await expect(page.locator('#loading')).toBeHidden({timeout:20000});
 const close=page.getByRole('button',{name:'Close village post run'});
 const reopen=page.getByRole('button',{name:'Post run',exact:true});
 await close.click();await expect(page.locator('#challenge')).toBeHidden();await expect(reopen).toBeVisible();
 await reopen.click();await expect(page.locator('#best')).toContainText('0:12.3');
 await page.locator('#challenge-action').click();await expect(page.locator('#map-mail circle')).toHaveCount(5);
 await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
 await close.click();await expect(page.locator('#challenge')).toBeHidden();await expect(page.locator('#map-mail circle')).toHaveCount(0);
 await reopen.click();await expect(page.locator('#challenge-action')).toHaveText('Start run');await expect(page.locator('#best')).toContainText('0:12.3');
});
