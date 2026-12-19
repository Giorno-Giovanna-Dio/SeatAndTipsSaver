// node final/report/build.js  -> final/report/Team03_Report.pdf (headless Chromium, no LaTeX needed)
const os=require('os'),fs=require('fs'),path=require('path');
const {chromium}=require(os.homedir()+'/agent-office/node_modules/playwright-core');
(async()=>{const base=os.homedir()+'/Library/Caches/ms-playwright/';
const d=fs.readdirSync(base).filter(x=>/^chromium-\d+$/.test(x)).sort().pop();
const b=await chromium.launch({executablePath:base+d+'/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'});
const p=await b.newPage();await p.goto('file://'+path.join(__dirname,'report.html'),{waitUntil:'networkidle'});
const bad=await p.evaluate(()=>[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src));if(bad.length)console.log('MISSING',bad);
await p.pdf({path:path.join(__dirname,'Team03_Report.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true});await b.close();})();
