const { chromium } = require('playwright');
const fs = require('fs');
const assert = require('node:assert/strict');
const base = process.env.SITE_URL || 'http://127.0.0.1:8766';
fs.mkdirSync('.test-server', {recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const result={layouts:[],bio:[],playback:[],routes:[],errors:[],badResponses:[]};
 for(const width of [1440,1024,768,390,360,320]){
  const height = width <= 360 ? 640 : width === 390 ? 844 : 900;
  const page=await browser.newPage({viewport:{width,height}}); const videos=[];
  page.on('request',r=>{if(/\.(mp4|webm)(\?|$)/.test(r.url()))videos.push(r.url())});
  page.on('pageerror',e=>result.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)result.badResponses.push([r.status(),r.url()])});
  await page.goto(base+'/',{waitUntil:'networkidle'});
  const primary = page.locator('#primary-game-action');
  const actionBox = await primary.boundingBox();
  const artBox = await page.locator('.hero-art').boundingBox();
  assert(actionBox && actionBox.y >= 0 && actionBox.y + actionBox.height <= height, 'Home action below the fold at '+width);
  if(width <= 390) assert(actionBox.y + actionBox.height < artBox.y, 'Artwork precedes the main action at '+width);
  assert.equal(await page.locator('.batata-hero + section').getAttribute('id'),'gameplay-video');
  assert((await page.locator('#how-to-play .section-lead').textContent()).includes('3 damage'));
  await page.locator('#luckys').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.locator('#development').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const geometry=await page.evaluate(()=>{const image=document.querySelector('.hero-art>img'),a=image.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,heroLoaded:image.complete&&image.naturalWidth>0,heroAspect:a.width/a.height,videoElements:document.querySelectorAll('video').length}});
  for(const section of await page.locator('main>section').all()){await section.scrollIntoViewIfNeeded();} await page.locator('body').evaluate(()=>scrollTo(0,0)); await page.waitForTimeout(200);
  await page.screenshot({path:`.test-server/home-${width}.png`,fullPage:true});
  const missing = await page.locator('img').evaluateAll(images=>images.filter(img=>!img.complete || !img.naturalWidth).map(img=>img.src));
  assert.deepEqual(missing,[]);
  result.layouts.push({width,height,...geometry,firstScreenAction:true,videoRequestsBeforePlay:videos.length});
  await page.locator('.rules-details summary').focus(); await page.keyboard.press('Enter');
  if(!await page.locator('.rules-details').evaluate(d=>d.open)) throw Error('Keyboard details failed');
  await page.locator('.rules-details summary').press('Enter');
  await page.locator('.decision-details summary').focus(); await page.keyboard.press('Space');
  if(!await page.locator('.decision-details').evaluate(d=>d.open)) throw Error('Action details failed');
  await page.locator('.decision-details summary').press('Space');
  if(width===390){await page.locator('#luckys').scrollIntoViewIfNeeded();await page.screenshot({path:'.test-server/luckys-mobile.png'});}
  if(width===1440 || width===360){
   for(let i=0;i<1;i++){
    const player=page.locator('[data-video-player]').nth(i); await player.locator('button').focus(); await page.keyboard.press(i===1?'Space':'Enter');
    await player.locator('video').waitFor(); await page.waitForFunction(i=>document.querySelectorAll('[data-video-player]')[i].querySelector('video').currentTime>0.1,i);
    if(width===1440){await player.locator('video').evaluate(v=>v.requestFullscreen());result.fullscreen=await page.evaluate(()=>!!document.fullscreenElement);await page.evaluate(()=>document.exitFullscreen());} result.playback.push(await player.locator('video').evaluate(v=>({src:v.currentSrc,playing:!v.paused,controls:v.controls,inline:v.playsInline,muted:v.muted,width:v.videoWidth,height:v.videoHeight})));
    await player.locator('video').evaluate(v=>{v.pause();v.currentTime=v.duration-.1;v.play()});
    await player.locator('video').evaluate(v=>new Promise(resolve=>{
     if(v.ended) resolve();
     else v.addEventListener('ended',resolve,{once:true});
    }));
    await player.locator('video').evaluate(v=>{v.currentTime=0;return v.play()});
    await page.waitForFunction(i=>{
     const v=document.querySelectorAll('[data-video-player]')[i].querySelector('video');
     return v.currentTime>0.1 && !v.paused;
    },i);
   }
   await page.locator('#luckys').scrollIntoViewIfNeeded();await page.screenshot({path:'.test-server/luckys-desktop.png'});
  }
  await page.close();
  if([360,390,1440].includes(width)){
   const bio=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   bio.on('pageerror',e=>result.errors.push(e.message));
   bio.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)result.badResponses.push([r.status(),r.url()]);});
   await bio.goto(base+'/links/',{waitUntil:'networkidle'});
   assert(!await bio.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
   assert(await bio.locator('img').evaluateAll(images=>images.every(img=>img.complete && img.naturalWidth)));
   const game=bio.getByRole('link',{name:'Spud Royale for Android'});
   assert.equal(await bio.locator('main a').first().getAttribute('href'),'/');
   const box=await game.boundingBox();
   assert(box && box.y >= 0 && box.y+box.height<=height, 'Bio action below the fold at '+width);
   await bio.keyboard.press('Tab');
   assert.equal(await bio.locator(':focus').textContent(),'Skip to links');
   await bio.keyboard.press('Enter');
   assert.equal(await bio.locator(':focus').getAttribute('id'),'main-content');

   for(const route of ['/links/','/']){
    if(route==='/'){
     await game.click();
     await bio.waitForURL(base+'/');
    }
    const meta=await bio.evaluate(()=>{
     const value=selector=>document.querySelector(selector)?.content;
     return {
      title:document.title,
      description:value('meta[name=description]'),
      canonical:document.querySelector('link[rel=canonical]').href,
      ogTitle:value('meta[property="og:title"]'),
      ogDescription:value('meta[property="og:description"]'),
      ogImage:value('meta[property="og:image"]'),
      ogUrl:value('meta[property="og:url"]'),
      twitterTitle:value('meta[name="twitter:title"]'),
      twitterDescription:value('meta[name="twitter:description"]'),
      twitterCard:value('meta[name="twitter:card"]'),
      twitterImage:value('meta[name="twitter:image"]'),
     };
    });
    assert.match(meta.title,/Spud Royale for Android/);
    assert.match(meta.description,/in development for Android/);
    assert.equal(meta.canonical,'https://ninjapiraterobotalien.com'+route);
    assert.equal(meta.ogUrl,meta.canonical);
    assert.equal(meta.ogTitle,meta.title);
    assert.equal(meta.twitterTitle,meta.title);
    assert.equal(meta.ogDescription,meta.description);
    assert.equal(meta.twitterDescription,meta.description);
    assert.equal(meta.twitterCard,'summary_large_image');
    assert.equal(meta.ogImage,meta.twitterImage);
    const preview=await bio.evaluate(async imageUrl=>{
     const image=new Image();
     image.src=new URL(imageUrl).pathname;
     await image.decode();
     return [image.naturalWidth,image.naturalHeight];
    },meta.ogImage);
    assert.deepEqual(preview,[1280,720]);
   }
   await bio.getByRole('link',{name:'Watch Gameplay'}).click();
   assert.equal(new URL(bio.url()).hash,'#gameplay-video');
   const heading=await bio.getByRole('heading',{name:'Watch Ace vs. Ninja'}).boundingBox();
   const sticky=await bio.locator('#header-placeholder').boundingBox();
   assert(heading && heading.y>=sticky.height && heading.y+heading.height<=height);
   result.bio.push({width,height,firstScreenAction:true,reachesGameplay:true,metadata:true});
   await bio.close();
  }
 }
 const failed=await browser.newPage(); await failed.route('**/*.mp4',r=>r.abort()); await failed.goto(base+'/'); await failed.getByRole('button',{name:'Play gameplay clip'}).click();await failed.waitForTimeout(700);
 result.failure=await failed.locator('[data-video-player]').first().evaluate(p=>({status:p.querySelector('[role=status]').textContent,previewVisible:!p.querySelector('img').hidden,retryVisible:!p.querySelector('button').hidden}));await failed.close();
 const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:640}});
 let nojsRequests=0;
 nojs.on('request',r=>{if(/\.(mp4|webm)$/.test(r.url()))nojsRequests++});
 await nojs.goto(base+'/links/');
 await nojs.getByRole('link',{name:'Spud Royale for Android'}).click();
 await nojs.waitForURL(base+'/');
 await nojs.getByRole('link',{name:'Watch Gameplay'}).click();
 assert.equal(new URL(nojs.url()).hash,'#gameplay-video');
 result.nojs={requests:nojsRequests,nav:await nojs.locator('.main-nav').isVisible(),previews:await nojs.locator('[data-video-player] img').count(),buttons:await nojs.getByRole('button').count()};
 await nojs.screenshot({path:'.test-server/nojs-320.png',fullPage:true});
 await nojs.close();
 const reduced=await browser.newPage({reducedMotion:'reduce'});
 await reduced.goto(base+'/');
 result.reducedMotion=await reduced.evaluate(()=>({matches:matchMedia('(prefers-reduced-motion: reduce)').matches,animations:document.getAnimations().length,videos:document.querySelectorAll('video').length}));
 await reduced.goto(base+'/links/');
 assert.equal(await reduced.locator('.bio-launch').evaluate(link=>getComputedStyle(link).transitionDuration),'0s');
 await reduced.close();
 for (const name of ['ace-lucky.mp4','ace-preview.webp','pampa-lucky.mp4','pampa-preview.webp']) {
   const response=await fetch(base+'/assets/videos/luckys/'+name);
   assert.equal(response.status,404,name+' must not be public');
 }
 const routes={
  '/about/':'/about/',
  '/devlog/':'/devlog/',
  '/devlog/index.html':'/devlog/index.html',
  '/devlogs/posts/001.html':'/devlogs/posts/001.html',
  '/devlogs/posts/002.html':'/devlogs/posts/002.html',
  '/devlogs/index.html':'/devlog/index.html',
  '/sackjack-island/index.html':'/index.html',
  '/sackjack-island/demo.html':'/index.html',
  '/sackjack-island/about.html':'/about/index.html',
  '/sackjack-island/gallery.html':'/sackjack-island/gallery.html',
  '/studio/store.html':'/about/index.html#support',
  '/studio/about.html':'/about/index.html',
  '/studio/contact.html':'/about/index.html#support',
 };
 for(const [route,target] of Object.entries(routes)){
  const p=await browser.newPage();
  p.on('pageerror',e=>result.errors.push(e.message));
  p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)result.badResponses.push([r.status(),r.url()]);});
  const response=await p.goto(base+route,{waitUntil:'domcontentloaded'});
  assert(response.ok(),route);
  await p.waitForURL(base+target);
  assert(await p.locator('main h1').isVisible(),target);
  if(target.endsWith('#support')) assert(await p.locator('#support a[href^="mailto:"]').isVisible());
  result.routes.push({route,target});
  await p.close();
 }
 result.about=[];
 for(const width of [1440,390,320]){
  const p=await browser.newPage({viewport:{width,height:1000}});
  await p.goto(base+'/about/index.html',{waitUntil:'networkidle'});
  const state=await p.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,imagesLoaded:[...document.images].every(i=>i.complete&&i.naturalWidth>0),placeholder:document.body.innerText.includes('Temporary studio banner placeholder')}));
  if(state.overflow||!state.imagesLoaded||state.placeholder) throw Error('About layout or assets failed at '+width);
  result.about.push(state); await p.screenshot({path:`.test-server/about-${width}.png`,fullPage:true}); await p.close();
 }
 fs.writeFileSync('.test-server/qa-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await browser.close();
 for(const layout of result.layouts){assert.equal(layout.overflow,false);assert.equal(layout.videoRequestsBeforePlay,0);assert.equal(layout.videoElements,0);assert(layout.heroLoaded);assert(Math.abs(layout.heroAspect-16/9)<0.02);}
 assert.equal(result.playback.length,2);assert(result.playback.every(v=>v.playing&&v.controls&&v.inline&&v.muted));assert(result.fullscreen);assert(result.failure.previewVisible&&result.failure.retryVisible);assert.match(result.failure.status,/preview and explanation are still available/);assert.equal(result.nojs.requests,0);assert(result.nojs.nav);assert.equal(result.nojs.buttons,0);assert.equal(result.nojs.previews,1);assert.equal(result.reducedMotion.animations,0);assert.equal(result.errors.length,0);assert.equal(result.badResponses.length,0);
})().catch(e=>{console.error(e);process.exit(1)});
