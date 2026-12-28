const {chromium}=require('C:/Users/jamas/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright');
const fs=require('fs');
const crypto=require('crypto');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const report={};
  for(const width of [320,390,767,768,769,1024,1025,1440]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    await page.goto('file:///C:/Personal/UPWORK/Websites/author/index.html');
    await page.evaluate(async()=>{document.querySelectorAll('img').forEach(i=>i.loading='eager');await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
    for(const state of ['page','excerpt1','excerpt2','order1','order2']){
      if(state.startsWith('excerpt')) await page.locator('[data-excerpt]').nth(Number(state.slice(-1))-1).click();
      if(state.startsWith('order')) await page.locator('[data-book]').nth(Number(state.slice(-1))-1).click();
      const image=await page.screenshot({fullPage:true,animations:'disabled'});
      report[width+'-'+state]=crypto.createHash('sha256').update(image).digest('hex');
      if(state!=='page') await page.locator('dialog[open] .dismiss').click();
    }
    console.log(width,'overflow',await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
    await page.close();
  }
  const path='css-review-baseline.json';
  if(process.argv[2]==='baseline') fs.writeFileSync(path,JSON.stringify(report));
  else {
    const before=JSON.parse(fs.readFileSync(path));
    const differences=Object.keys(report).filter(key=>report[key]!==before[key]);
    console.log('Screenshot differences:',differences.length,differences.join(', '));
  }
  await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
