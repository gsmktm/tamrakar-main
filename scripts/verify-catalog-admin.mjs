/** All Supabase requests are mocked; never changes live catalog data. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.MARKETPLACE_BASE_URL || 'http://localhost:8080';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const user={id:id(900),email:'catalog-admin@example.test',role:'authenticated',aud:'authenticated',app_metadata:{provider:'email'},user_metadata:{full_name:'Catalog Admin'},email_confirmed_at:'2026-01-01T00:00:00Z'};
const token=`${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from(JSON.stringify({sub:user.id,exp:Math.floor(Date.now()/1000)+7200,role:'authenticated'})).toString('base64url')}.fixture`;
let role='suadmin',failCount=false,saveMode='reject';
let products=Array.from({length:65},(_,i)=>({id:id(i+1),name:`Catalog Phone ${String(i+1).padStart(3,'0')}`,slug:`catalog-phone-${i+1}`,price:'Rs. 50,000',price_value:50000,category:'Smartphones',brand:'Apple',series:null,image:'/marketplace/hero.webp',images:[],highlights:[],specs:{ram:'8GB'},description:'Catalog fixture description',source_url:null,source_site:null,rating:4,reviews_count:5,in_stock:true,featured:false,store_id:i%2?id(800):null,created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00Z'}));
const writes=[],reads=[],errors=[],uploads=[],imports=[];
let uploadMode='reject', holdUpload=false, releaseUpload, importMode='reject';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.addInitScript(({user,token})=>localStorage.setItem('sb-tvgmnjuexdgtgtqhrjok-auth-token',JSON.stringify({user,access_token:token,refresh_token:'fixture',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+7200})),{user,token});
await context.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.origin===new URL(base).origin)return route.continue();
 if(!url.hostname.endsWith('supabase.co'))return route.abort();
 const table=url.pathname.split('/').at(-1),single=req.headers().accept?.includes('vnd.pgrst.object');
 const reply=(data,status=200,headers={})=>route.fulfill({status,contentType:'application/json',body:req.method()==='HEAD'?'':JSON.stringify(data),headers:{'access-control-allow-origin':'*','access-control-expose-headers':'content-range',...headers}});
 const rows=(data,total=data.length)=>reply(single?(data[0]??null):data,200,{'content-range':`0-${Math.max(0,data.length-1)}/${total}`});
 if(url.pathname.includes('/storage/v1/object/uploads/') && req.method()==='POST') {
  uploads.push(url.pathname);
  if(holdUpload){holdUpload=false;await new Promise(resolve=>{releaseUpload=resolve;});}
  if(uploadMode==='reject' || url.pathname.endsWith('_fail.png'))return reply({message:'Fixture storage rejected',error:'Forbidden',statusCode:'403'},403);
  assert.equal(req.headers()['x-upsert'],'false');
  return reply({Key:url.pathname.split('/object/')[1]});
 }
 if(url.pathname.includes('/functions/v1/import-gadgetbyte-products')) {
  if(req.method()==='OPTIONS')return reply({});
  assert.ok(req.headers().authorization?.startsWith('Bearer '));imports.push(req.postDataJSON());
  if(importMode==='reject')return reply({error:'Fixture import denied'},403);
  if(importMode==='invalid')return reply({error:'Fixture source failed'});
  return reply({mode:'price',synced:2,updatedPrices:2,failed:importMode==='partial'?1:0,skippedNewProducts:0});
 }
 if(url.pathname.includes('/auth/v1/user'))return reply(user);
 if(url.pathname.includes('/auth/v1/token'))return reply({user,access_token:token,refresh_token:'fixture',expires_in:7200,token_type:'bearer'});
 if(table==='user_roles')return rows([{role}]);
 if(table==='staff_permissions' || table==='staffadmin_permissions')return rows([{module_key:'products',can_view:true,can_create:false,can_edit:false,can_delete:false}]);
 if(table==='profiles')return rows([{id:user.id,display_name:'Catalog Admin'}]);
 if(table==='brands')return rows([{id:id(700),name:'Apple'},{id:id(701),name:'Samsung'}]);
 if(table==='stores')return rows([{id:id(800),name:'Fixture Store',status:'active',public_status:'published'}]);
 if(table==='products'){
  if(req.method()==='HEAD'){if(failCount)return reply({message:'Unavailable'},503);return rows([],65);}
  if(req.method()==='GET'){
   reads.push(url.search);
   assert.ok(!url.searchParams.get('select')?.includes('!inner'),'platform products must remain visible');
   let result=[...products];
   for(const key of ['id','brand','store_id','in_stock','featured']){
    const f=url.searchParams.get(key);if(!f)continue;
    if(f==='is.null')result=result.filter(p=>p[key]===null);
    else if(f.startsWith('eq.'))result=result.filter(p=>String(p[key])===f.slice(3));
   }
   const search=url.searchParams.get('name');if(search?.startsWith('ilike.'))result=result.filter(p=>p.name.toLowerCase().includes(search.slice(7,-1).toLowerCase()));
   if(url.searchParams.get('or')?.includes('in_stock.eq.false'))result=result.filter(p=>!p.in_stock);
   const total=result.length,offset=Number(url.searchParams.get('offset')||0),limit=Number(url.searchParams.get('limit')||1000);
   return rows(result.slice(offset,offset+limit),total);
  }
  const body=req.postDataJSON();writes.push({method:req.method(),body,query:url.search});
  if(req.method()==='PATCH'){
   const product=products.find(p=>'eq.'+p.id===url.searchParams.get('id'));
   if(saveMode==='reject')return reply({message:'Fixture write rejected'},403);
   if(saveMode==='conflict'){product.updated_at='2026-02-01T00:00:00Z';return reply({code:'PGRST116',message:'No rows'},406);}
   assert.equal(url.searchParams.get('updated_at'),'eq.'+product.updated_at);
   assert.equal(body.rating,undefined);assert.equal(body.reviews_count,undefined);
   Object.assign(product,body,{updated_at:'2026-03-01T00:00:00Z'});return rows([product]);
  }
  if(req.method()==='POST'){const record={...body,created_at:'2026-04-01T00:00:00Z',updated_at:'2026-04-01T00:00:00Z'};products=[record,...products];return rows([record]);}
 }
 if(req.method()!=='GET' && req.method()!=='HEAD')return reply({message:'Unexpected fixture write'},400);
 return rows([]);
});
const page=await context.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',dialog=>dialog.accept());
await mkdir('.tmp/catalog-validation',{recursive:true});
async function edit(name){await page.getByRole('button',{name:`Actions for ${name}`,exact:true}).click();await page.getByRole('menuitem',{name:'Edit Details',exact:true}).click();await page.getByRole('dialog').getByLabel('Product Name',{exact:true}).waitFor();}
try{
 await page.goto(base+'/suadmin/catalog?tab=products',{waitUntil:'domcontentloaded'});
 await page.getByText('Catalog Phone 001',{exact:true}).waitFor();const menuSearch=page.getByRole('textbox',{name:'Filter super administration navigation'});await menuSearch.pressSequentially('Products');assert.equal(await menuSearch.inputValue(),'Products');assert.ok(await menuSearch.evaluate(el=>el===document.activeElement));await menuSearch.fill('');await page.getByText('Showing 1–30 of 65',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByText('Catalog Phone 031',{exact:true}).waitFor();await page.getByText('Showing 31–60 of 65',{exact:true}).waitFor();
 await page.getByRole('textbox',{name:'Search products',exact:true}).fill('065');await page.getByText('Showing 1–1 of 1',{exact:true}).waitFor();await page.getByText('Catalog Phone 065',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();await page.getByText('Showing 1–30 of 65',{exact:true}).waitFor();
 console.log('PASS platform rows, database search, exact counts and pagination');
 await edit('Catalog Phone 001');
 const uploadDialog=page.getByRole('dialog');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
 const file=name=>({name,mimeType:'image/png',buffer:png});
 await uploadDialog.getByLabel('Upload primary image',{exact:true}).setInputFiles(file('primary.png'));
 await page.getByText('Primary image upload failed',{exact:true}).waitFor();
 assert.equal(await uploadDialog.getByLabel('Primary Image URL',{exact:true}).inputValue(),'/marketplace/hero.webp');
 uploadMode='success';await uploadDialog.getByLabel('Upload primary image',{exact:true}).setInputFiles(file('primary.png'));
 await page.getByText('Primary image uploaded',{exact:true}).waitFor();
 assert.ok((await uploadDialog.getByLabel('Primary Image URL',{exact:true}).inputValue()).includes('/storage/v1/object/public/uploads/products/'));
 holdUpload=true;
 await uploadDialog.getByLabel('Upload gallery images',{exact:true}).setInputFiles([file('gallery.png'),file('fail.png')]);
 await uploadDialog.getByRole('button',{name:'Uploading…',exact:true}).waitFor();
 assert.ok(await uploadDialog.getByRole('button',{name:'Update Product',exact:true}).isDisabled());
 await uploadDialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.ok(await uploadDialog.isVisible());
 // The request can arrive after React paints the uploading state.
 for(let i=0;i<100 && !releaseUpload;i++)await new Promise(resolve=>setTimeout(resolve,50));
 assert.ok(releaseUpload,'upload reached storage');releaseUpload();
 await page.getByText('Image upload failed',{exact:true}).waitFor();
 assert.ok((await uploadDialog.getByLabel('Gallery Image URLs',{exact:true}).inputValue()).endsWith('_gallery.png'));
 assert.equal(uploads.length,4);await uploadDialog.getByRole('button',{name:'Cancel',exact:true}).click();
 console.log('PASS primary upload failure/retry, gallery partial failure and save/close protection');
 await edit('Catalog Phone 001');const dialog=page.getByRole('dialog');for(const width of [1440,375]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`.tmp/catalog-validation/editor-${width}.png`});}await page.setViewportSize({width:1440,height:1000});
 await dialog.getByLabel('Price',{exact:true}).fill('-500');await dialog.getByRole('button',{name:'Update Product',exact:true}).click();await dialog.getByRole('alert').waitFor();assert.equal(writes.length,0);
 await dialog.getByLabel('Price',{exact:true}).fill('Rs. 60,000');await dialog.getByLabel('Product Name',{exact:true}).fill('Edited catalog phone');
 await dialog.getByRole('button',{name:'Update Product',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'Fixture write rejected'}).waitFor();assert.equal(await dialog.getByLabel('Product Name',{exact:true}).inputValue(),'Edited catalog phone');
 saveMode='conflict';await dialog.getByRole('button',{name:'Update Product',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'draft is preserved'}).waitFor();
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click();await edit('Catalog Phone 001');saveMode='success';await dialog.getByLabel('Product Name',{exact:true}).fill('Edited catalog phone');await dialog.getByRole('button',{name:'Update Product',exact:true}).click();await dialog.waitFor({state:'hidden'});await page.getByText('Edited catalog phone',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Add Product',exact:true}).click();assert.equal(await dialog.getByLabel('Product Name',{exact:true}).inputValue(),'');
 await dialog.getByLabel('Product Name',{exact:true}).fill('New fixture tablet');await dialog.getByLabel('Price',{exact:true}).fill('Rs. 75,000');await dialog.getByRole('button',{name:'Add Product',exact:true}).click();await dialog.waitFor({state:'hidden'});await page.getByText('New fixture tablet',{exact:true}).waitFor();assert.equal(writes.at(-1).body.in_stock,false);
 console.log('PASS validation, rejected saves, optimistic concurrency, clean create form and persisted row updates');
 await page.getByText('Import & maintenance',{exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Sync with EvoStore',exact:true}).count(),0);
 await page.getByRole('button',{name:'Sync GadgetByte Prices',exact:true}).click();
 const syncDialog=page.getByRole('dialog');
 await syncDialog.getByRole('button',{name:'Sync Prices',exact:true}).click();await syncDialog.getByRole('alert').waitFor();
 importMode='invalid';await syncDialog.getByRole('button',{name:'Sync Prices',exact:true}).click();await syncDialog.getByRole('alert').filter({hasText:'Fixture source failed'}).waitFor();
 importMode='partial';await syncDialog.getByRole('button',{name:'Sync Prices',exact:true}).click();await syncDialog.getByRole('alert').filter({hasText:'1 pages failed'}).waitFor();assert.ok(await syncDialog.isVisible());
 importMode='success';await syncDialog.getByRole('button',{name:'Sync Prices',exact:true}).click();await syncDialog.waitFor({state:'hidden'});
 assert.equal(imports.length,4,'exactly one authorized invocation per click');assert.ok(imports.every(body=>body.priceOnly===true));
 console.log('PASS import rejection, invalid results, partial failure and confirmed success');
 await page.goto(base+'/suadmin/products',{waitUntil:'domcontentloaded'});await page.getByRole('tab',{name:'Products',exact:true}).waitFor();await page.getByRole('tab',{name:'Overview',exact:true}).click();assert.equal(new URL(page.url()).searchParams.get('tab'),'overview');await page.getByRole('tab',{name:'Products',exact:true}).click();await page.getByText('New fixture tablet',{exact:true}).waitFor();await page.goBack();await page.getByRole('tab',{name:'Overview',exact:true,selected:true}).waitFor();assert.equal(await page.getByRole('tab',{name:'Overview',exact:true}).getAttribute('data-state'),'active');await page.goForward();await page.getByText('New fixture tablet',{exact:true}).waitFor();
 for(const width of [1440,375]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Catalog fits ${width}`);await page.screenshot({path:`.tmp/catalog-validation/catalog-${width}.png`});}
 console.log('PASS legacy/canonical tabs, browser history and responsive catalog');
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/suadmin',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'Management workspaces',exact:true}).waitFor();assert.equal(await page.getByText(/99\.9|All systems operational/).count(),0);
 failCount=true;await page.getByRole('button',{name:'Refresh overview'}).click();await page.getByRole('alert').filter({hasText:'Some counts could not be loaded'}).waitFor();await page.getByText('Unavailable',{exact:true}).first().waitFor();await page.screenshot({path:'.tmp/catalog-validation/dashboard-1440.png'});
 await page.setViewportSize({width:375,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'.tmp/catalog-validation/dashboard-375.png'});
 console.log('PASS actionable dashboard with honest unavailable counts');
 role='staffadmin';await page.goto(base+'/staffadmin/products',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Add Product',exact:true}).waitFor();assert.ok(await page.getByRole('button',{name:'Add Product',exact:true}).isDisabled());await page.getByRole('button',{name:'Actions for New fixture tablet',exact:true}).click();assert.equal(await page.getByRole('menuitem',{name:'Edit Details',exact:true}).getAttribute('data-disabled'),'');
 assert.equal(errors.length,0,errors.join('\n'));console.log('PASS read-only staff product controls; 7 catalog/admin browser journeys passed');
} catch(error) { await page.screenshot({path:'.tmp/catalog-validation/failure.png'}).catch(()=>{}); await writeFile('.tmp/catalog-validation/failure.txt', JSON.stringify({url:page.url(),errors,reads,writes,body:await page.locator('body').innerText().catch(()=> '')},null,2)); throw error; } finally {await browser.close();}
