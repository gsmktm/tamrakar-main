/** Public catalog integrity: all backend traffic is mocked; no live writes. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.env.MARKETPLACE_BASE_URL || 'http://127.0.0.1:8080';
const browser = await chromium.launch({channel:'chrome', headless:true}).catch(()=>chromium.launch({headless:true}));
const context = await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.setDefaultNavigationTimeout(90000);
const errors=[];
const catalogRequests=[];
page.on('pageerror', error=>errors.push(error.message));
let mode='empty';
const store={id:'00000000-0000-4000-8000-000000000101',name:'Fixture Mobile Store',slug:'fixture-mobile-store',location:'New Road, Kathmandu',status:'active',public_status:'published',package_slug:'diamond',subscription_status:'active',subscription_end_date:'2099-01-01',is_verified:false,is_featured:true,services:['Phone repairs'],services_json:['Phone repairs'],phone:'9812345678',theme_slug:'premium'};
const newerReviews=Array.from({length:40},(_,i)=>({id:`review-${i}`,title:`New review ${i}`,slug:`review-${i}`,category:'review',image:'/marketplace/guide-phones.jpg'}));
const comparison={id:'older-comparison',title:'Older published comparison',slug:'older-comparison',category:'comparison',image:'/marketplace/guide-laptop.jpg'};
const catalogTables=['store_products','store_accessories','store_repair_services'];
await context.route('**/*',async route=>{
 const request=route.request(),url=new URL(request.url());
 if(url.origin===new URL(base).origin)return route.continue();
 if(!url.hostname.endsWith('supabase.co'))return route.abort();
 const table=url.pathname.split('/').at(-1);
 if(catalogTables.includes(table))catalogRequests.push({table,mode});
 let data=[];let status=200;
 if(table==='stores')data=[store];
 if(table==='store_reviews')data=[{id:'review',customer_name:'Fixture Customer',rating:4,review_text:'A published customer experience.',status:'active',created_at:'2026-10-01'}];
 if(catalogTables.includes(table)&&mode==='failed'){data={message:'Fixture offline'};status=503;}
 if(table==='store_products'&&mode==='published')data=[{id:'00000000-0000-4000-8000-000000000201',store_id:store.id,title:'Published store device',brand:'Apple',product_type:'new_phone',price:40000,stock_quantity:2,status:'active',images:['/marketplace/iphone.jpg']}];
 if(table==='articles'){
  const category=url.searchParams.get('category');
  data=category==='eq.comparison'?[comparison]:category==='eq.review'?newerReviews.slice(0,4):newerReviews;
 }
 if(Array.isArray(data)&&request.headers().accept?.includes('vnd.pgrst.object'))data=data[0]??null;
 return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
});
async function visitStore(){await page.goto(`${base}/stores/${store.slug}`,{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:store.name,exact:true,level:1}).waitFor();}
await mkdir('.tmp/storefront-integrity',{recursive:true});
try {
 await visitStore();
 await page.waitForTimeout(500);
 assert.equal(await page.getByRole('heading',{name:'Devices available to order',exact:true}).count(),0);
 assert.equal(await page.getByText('20W USB-C Fast Charger',{exact:true}).count(),0);
 assert.equal(await page.getByRole('heading',{name:'Device diagnostic assessment',exact:true}).count(),0);
 assert.equal(await page.getByText(/Verified Partner|verified customer reviews|Verified store/i).count(),0);
 console.log('PASS empty catalogs do not invent stock, accessories, service prices or verification');
 mode='failed';await visitStore();
 await page.getByRole('button',{name:'Reload store catalog'}).waitFor();
 assert.equal(await page.getByRole('heading',{name:'Devices available to order',exact:true}).count(),0);
 mode='published';
 // The shared REST client opens a 60-second circuit after a server outage.
 await page.clock.setFixedTime(new Date(Date.now()+61000));
 await page.getByRole('button',{name:'Reload store catalog'}).click();
 await page.getByText('Published store device',{exact:true}).first().waitFor();
 assert.ok(await page.getByText('Published store device',{exact:true}).count()>0);
 await page.getByRole('button',{name:'Reload store catalog'}).waitFor({state:'hidden'});
 console.log('PASS failed catalogs show retry and recover with published inventory');
 for(const width of [1440,375]){
  await page.setViewportSize({width,height:960});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`store fits ${width}px`);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:`.tmp/storefront-integrity/store-${width}.png`});
 }
 console.log('PASS store layout fits desktop and mobile');
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByRole('region',{name:'Latest Comparisons',exact:true}).getByRole('heading',{name:comparison.title,exact:true}).waitFor();
 assert.equal(await page.getByRole('region',{name:'Latest Reviews',exact:true}).locator('h3').count(),4);
 console.log('PASS forty newer reviews cannot hide older comparisons');
 assert.deepEqual(errors,[]);
 console.log('4 storefront integrity checks passed');
} catch (error) {
 console.error({errors,catalogRequests,body:(await page.locator("body").innerText()).slice(-1500)});
 await page.screenshot({path:'.tmp/storefront-integrity/failure.png'}).catch(()=>{});
 throw error;
} finally {await browser.close();}
