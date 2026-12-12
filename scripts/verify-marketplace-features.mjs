/** All backend traffic is mocked. No live records or payments are written. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true}).catch(()=>chromium.launch({headless:true}));
const context=await browser.newContext({viewport:{width:1440,height:960},reducedMotion:'reduce'});
const page=await context.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const checks=[];const events=[];let empty=false,failed=false;
const plan={id:'00000000-0000-4000-8000-000000000001',bank_name:'Fixture Bank',duration_months:12,interest_rate:0,processing_fee:500,min_price:20000,max_price:200000,down_payment_pct:20,terms_verified:true,status:'active'};
await context.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(['localhost','127.0.0.1'].includes(url.hostname))return route.continue();
 if(!url.hostname.endsWith('supabase.co'))return route.abort();
 const table=url.pathname.split('/').pop();let data=[];let status=200;
 if(req.method()!=='GET'){events.push({table,body:req.postDataJSON()});if(table.startsWith('track_festival'))data={success:true,token_awarded:false};}
 else if(!empty){
 if(table==='products')data=[{id:'fixture-product',name:'Fixture Phone',slug:'fixture-phone',image:'/marketplace/iphone.jpg',category:'Smartphones',brand:'Apple',price:'NPR 120000',price_value:120000,featured:true,in_stock:true}];
 if(table==='phone_models')data=[{id:'fixture-upcoming',name:'Upcoming Fixture',slug:'upcoming-fixture',image:'/marketplace/samsung.jpg',is_upcoming:true,status:'active',launch_date_nepal:null}];
 if(table==='home_offers')data=[{id:'fixture-offer',title:'Fixture store offer',image_url:'/marketplace/exchange.webp',link_url:'/deals',is_active:true}];
 if(table==='articles')data=[{id:'review',title:'Fixture review',slug:'fixture-review',category:'review',image:'/marketplace/guide-phones.jpg',published:true},{id:'comparison',title:'Fixture comparison',slug:'fixture-comparison',category:'comparison',image:'/marketplace/guide-laptop.jpg',published:true}];
 if(table==='festival_offers'){const placement=url.searchParams.get('placement')?.replace('eq.','');data=['homepage_mid','category_top'].includes(placement)?[{id:'festival-fixture',title:'Festival at Tamrakar',subtitle:'Explore published store offers.',image_url:'/marketplace/hero.webp',link_url:'/deals',placement,is_active:true,track_impressions:true,track_clicks:true,starts_at:null,ends_at:'2099-12-31T00:00:00Z',target_audience:'all',button_text:'Explore festival offers'}]:[];}
 if(table==='emi_plans')data=[plan];
 }
 if(failed&&table==='products'){data={message:'Fixture offline'};status=503;}
 return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
});
const visit=path=>page.goto(`http://127.0.0.1:8080${path}`,{waitUntil:'domcontentloaded'});
async function check(name,fn){await fn();checks.push(name);console.log(`PASS ${name}`);}
await mkdir('.tmp/feature-validation',{recursive:true});
try{
 await check('six collections show real source records',async()=>{await visit('/');for(const title of ['Featured Gadgets','New Arrivals','Top Deals','Upcoming Products','Latest Comparisons','Latest Reviews'])await page.getByRole('heading',{name:title,exact:true}).waitFor();await page.getByRole('heading',{name:'Upcoming Fixture',exact:true}).waitFor();assert.match(await page.getByRole('region',{name:'Upcoming Products',exact:true}).getByRole('link',{name:/Upcoming Fixture/}).getAttribute('href'),/model=Upcoming%20Fixture/);});
 await check('festival view tracked once and link stays actionable',async()=>{const banner=page.getByRole('complementary',{name:'Festival offer: Festival at Tamrakar'});await banner.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.market-festival')!==null);await page.waitForTimeout(500);const event=events.find(e=>e.table==='track_festival_offer_impression');assert.ok(event);assert.equal(events.filter(e=>e.table==='track_festival_offer_impression').length,1);assert.equal(await banner.getByRole('link',{name:'Explore festival offers'}).getAttribute('href'),'/deals');});
 for(const width of [375,768,1440])await check(`homepage fits ${width}px`,async()=>{await page.setViewportSize({width,height:960});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`.tmp/feature-validation/home-${width}.png`,fullPage:true});});
 await check('upcoming inquiry keeps selected device',async()=>{await visit('/pre-book?model=Upcoming%20Fixture');await page.locator('input[value="Upcoming Fixture"]').waitFor();assert.equal(await page.locator('input').evaluateAll(inputs=>inputs.find(i=>i.value==='Upcoming Fixture')?.value),'Upcoming Fixture');});
 await check('EMI calculator includes fee and validates minimum deposit',async()=>{await visit('/emi-calculator');await page.getByLabel('Bank & tenure').selectOption(plan.id);await page.getByLabel('Device price (NPR)').fill('120000');await page.getByLabel('Down payment (NPR)').fill('24000');await page.getByText('NPR 120,500',{exact:true}).waitFor();await page.locator('dd').filter({hasText:/^NPR 8,000$/}).waitFor();await page.getByLabel('Down payment (NPR)').fill('100');await page.getByText('This plan requires at least 20% down payment.').waitFor();assert.ok(await page.getByRole('link',{name:'Sign in to send an inquiry'}).isVisible());});
 await check('catalog displays its matching festival placement',async()=>{await visit('/products');await page.getByRole('complementary',{name:'Festival offer: Festival at Tamrakar'}).waitFor();});
 await check('empty collections keep useful routes and no fabricated offers',async()=>{empty=true;await visit('/');await page.getByText('New offers will appear here when stores publish them.').waitFor();assert.equal(await page.locator('.market-festival').count(),0);});
 await check('catalog failures show retry rather than products',async()=>{empty=false;failed=true;await visit('/');await page.getByRole('region',{name:'Featured Gadgets'}).getByRole('button',{name:'Try again'}).waitFor();});
 assert.deepEqual(errors,[]);console.log(`${checks.length} feature checks passed`);
}finally{await browser.close();}
