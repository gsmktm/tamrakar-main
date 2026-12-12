/** Repair and unlock journeys use intercepted fixtures only; no live writes. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.env.MARKETPLACE_BASE_URL || 'http://localhost:8080';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const user = { id:id(1), email:'fixture@example.test', role:'authenticated', aud:'authenticated', app_metadata:{provider:'email'}, user_metadata:{full_name:'Fixture Customer'}, created_at:'2026-10-01T00:00:00Z' };
const token = `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from(JSON.stringify({sub:user.id,exp:Math.floor(Date.now()/1000)+7200,role:'authenticated'})).toString('base64url')}.test`;
const products = [
 {id:id(10), name:'Apple iPad Air',brand:'Apple',category:'Smartphones',image:'/marketplace/ipad.jpg'},
 {id:id(11), name:'Apple MacBook Air M3',brand:'Apple',category:'Laptops',image:'/marketplace/macbook-air-m3.jpg'},
 ...Array.from({length:15},(_,i)=>({id:id(20+i), name:`Phone model ${i+1}`,brand:'Samsung',category:'Smartphones',image:'/marketplace/samsung.jpg'})),
];
const records = [], unlockAttempts=[], repairAttempts=[], queries=[], errors=[];
let failUnlockOnce = true, catalogFails = false, role = "user";
const adminWrites = [];
const context = await browser.newContext({ viewport:{width:1440,height:1000}, reducedMotion:'reduce' });
await context.addInitScript(({user,token})=>localStorage.setItem('sb-tvgmnjuexdgtgtqhrjok-auth-token',JSON.stringify({access_token:token,refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+7200,token_type:'bearer',user})),{user,token});
await context.route('**/*', async route => {
 const req=route.request(), url=new URL(req.url());
 if(url.origin===new URL(base).origin)return route.continue();
 if(!url.hostname.endsWith('supabase.co'))return route.abort();
 const table=url.pathname.split('/').at(-1);
 const reply=(data,status=200,total)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data),headers:{'access-control-allow-origin':'*',...(total!==undefined?{'content-range':`0-${Math.max(0,total-1)}/${total}`,'access-control-expose-headers':'content-range'}:{})}});
 const rows=data=>reply(req.headers().accept?.includes('vnd.pgrst.object')?(data[0]??null):data);
 if(url.pathname.includes('/auth/v1/user'))return reply(user);
 if(url.pathname.includes('/auth/v1/token'))return reply({user,access_token:token,refresh_token:'fixture-refresh',expires_in:7200,token_type:'bearer'});
 if(table==='user_roles')return rows([{role}]);
 if(table==='staffadmin_permissions')return rows([{module_key:'unlocking_requests',can_view:true,can_edit:true,can_assign:true}]);
 if(table==='profiles')return rows([{id:user.id,user_id:user.id,display_name:'Fixture Customer'}]);
 if(table==='products') {
  queries.push(url);
  if(catalogFails)return reply({message:'Fixture catalog unavailable'},400);
  let matches=products;
  if(url.searchParams.has('id'))return rows(products.filter(p=>`eq.${p.id}`===url.searchParams.get('id')));
  const filter=url.searchParams.get('or')||'';
  if(filter.includes('category.ilike.*tablet*'))matches=matches.filter(p=>p.name.includes('iPad'));
  else if(filter.includes('category.ilike.*laptop*'))matches=matches.filter(p=>p.name.includes('MacBook'));
  const term=filter.match(/name\.ilike\.\*([^*]+)\*/)?.[1];
  if(term&&!['macbook','ipad'].includes(term))matches=matches.filter(p=>(p.name+' '+p.brand).toLowerCase().includes(term.toLowerCase()));
  const offset=Number(url.searchParams.get('offset')||0),limit=Number(url.searchParams.get('limit')||12);
  return reply(matches.slice(offset,offset+limit),200,matches.length);
 }
 if(table==='get_eligible_repair_stores')return reply([{id:id(80),name:'Fixture Repair Store',package_slug:'gold'}]);
 if(table==='submit_repair_request'){
  const data=req.postDataJSON();repairAttempts.push(data);
  return reply({id:id(90),tracking_id:'TC-REPAIR-FIXTURE',public_tracking_token:'private-repair-reference',status:'new',...data});
 }
 if(table==='get_repair_tracking')return reply([{tracking_id:'TC-REPAIR-FIXTURE',status:'inspection',device_model:'Apple MacBook Air M3',device_brand:'Apple',issue_type:'battery',estimated_cost:null,final_cost:null,warranty_days:null,created_at:'2026-10-29T00:00:00Z',assigned_store:{name:'Fixture Repair Store',location:'New Road',shop_no:'1'},repair_device:null}]);
 if(table==='submit_unlock_inquiry'){
  const data=req.postDataJSON();unlockAttempts.push(data);
  if(failUnlockOnce){failUnlockOnce=false;return reply({message:'Fixture response lost'},503);}
  const record={id:id(100),user_id:user.id,brand:data.p_brand,model:data.p_model,service_type:data.p_service_type,status:'pending',customer_name:data.p_customer_name,customer_phone:data.p_customer_phone,created_at:'2026-10-29T00:00:00Z'};
  records.push(record);return reply(record);
 }
 if(table==='unlock_requests'){if(role==='user')assert.equal(url.searchParams.get('user_id'),`eq.${user.id}`);return rows(records);}
 if(table==='assign_unlock_inquiry'){const data=req.postDataJSON();adminWrites.push({table,data});records[0].assigned_store_id=data.p_store_id;return reply(records[0]);}
 if(table==='update_unlock_request_status'){const data=req.postDataJSON();adminWrites.push({table,data});records[0].status=data.p_status;if(data.p_notes)records[0].operator_notes=data.p_notes;return reply(null);} 
 return rows([]);
});
const page=await context.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);
page.on('pageerror',e=>errors.push(e.message));
const visit=path=>page.goto(base+path,{waitUntil:'domcontentloaded'});
const fit=async name=>{for(const width of [1440,375,320]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} fits ${width}`);await page.screenshot({path:`.tmp/repair-validation/${name}-${width}.png`});}await page.setViewportSize({width:1440,height:1000});};
await mkdir('.tmp/repair-validation',{recursive:true});
try {
 if(!process.env.REPAIR_ADMIN_ONLY) {
 await visit('/repair');await page.getByText('17 devices in the catalog',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByText('Page 2 of 2',{exact:true}).waitFor();
 assert.ok(queries.some(q=>q.searchParams.get('offset')==='12'));
 await page.getByRole('button',{name:'Mac & Laptops',exact:true}).click();
 await page.getByRole('heading',{name:'Apple MacBook Air M3',exact:true}).waitFor();
 assert.ok(queries.some(q=>q.searchParams.get('or')?.includes('category.ilike.*laptop*')));
 assert.equal(await page.locator('.repair-product-card').count(),1);
 await page.getByRole('button',{name:'iPad & Tablets',exact:true}).click();
 await page.getByRole('heading',{name:'Apple iPad Air',exact:true}).waitFor();
 assert.equal(await page.locator('.repair-product-card').count(),1);
 await page.getByRole('button',{name:'All devices',exact:true}).click();
 await page.getByLabel('Device model or brand').fill('MacBook');await page.getByRole('search').getByRole('button',{name:'Search',exact:true}).click();
 await page.getByRole('heading',{name:'Apple MacBook Air M3',exact:true}).waitFor();
 await page.getByRole('button',{name:'Battery & power',exact:true}).click();
 await fit('repair');
 await page.getByRole('link',{name:'Request repair for Apple MacBook Air M3',exact:true}).click();
 await page.getByLabel('Device model',{exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('input[name="device_model"]')?.value==='Apple MacBook Air M3');
 assert.ok(new URL(page.url()).searchParams.get('issue').includes('Battery'));
 await page.getByLabel('What happened?').fill('Battery drains quickly after a full charge.');
 await page.getByLabel('Full name',{exact:true}).fill('Fixture Customer');
 await page.getByLabel('Nepal mobile number',{exact:true}).fill('9800000000');
 await page.getByRole('checkbox',{name:/I agree to share my contact/}).check();
 await fit('repair-booking');
 await page.getByRole('button',{name:'Send repair request',exact:true}).click();
 await page.getByRole('heading',{name:'Repair request received',exact:true}).waitFor();
 assert.equal(repairAttempts.length,1);assert.equal(repairAttempts[0].p_device_model,'Apple MacBook Air M3');assert.ok(repairAttempts[0].p_description.includes(id(11)));
 await page.getByRole('link',{name:'Track repair request',exact:true}).click();
 await page.getByText('Tracking ID: TC-REPAIR-FIXTURE',{exact:true}).first().waitFor();
 console.log('PASS server pagination, Mac/iPad categories, issue/model prefill, repair receipt and private tracking');
 await visit('/repair');catalogFails=true;await page.getByLabel('Device model or brand').fill('unavailable');await page.getByRole('search').getByRole('button',{name:'Search',exact:true}).click();
 await page.getByRole('heading',{name:'We couldn’t load the device catalog.',exact:true}).waitFor();
 assert.ok(await page.getByRole('link',{name:'Enter device manually',exact:true}).count());catalogFails=false;
 await page.getByRole('button',{name:'Try again',exact:true}).click();await page.getByRole('heading',{name:'No matching devices',exact:true}).waitFor();
 console.log('PASS catalog errors recover without inventing models');
 await visit(`/unlocking?product=${id(10)}`);
 await page.waitForFunction(()=>document.querySelector('input[name="model"]')?.value==='Apple iPad Air');
 await page.getByLabel('Account recovery',{exact:false}).check();
 await page.getByLabel('Your name',{exact:true}).fill('Fixture Customer');
 await page.getByLabel('Nepal mobile number',{exact:true}).fill('9800000000');
 await page.getByRole('checkbox').nth(0).check();await page.getByRole('checkbox').nth(1).check();
 await fit('unlocking');
 await page.getByRole('button',{name:'Request an eligibility check',exact:true}).click();await page.getByRole('alert').filter({hasText:'Fixture response lost'}).waitFor();
 assert.ok(await page.getByRole('textbox',{name:'Model',exact:true}).isDisabled());
 await page.clock.setFixedTime(new Date(Date.now()+61000));
 await page.getByRole('button',{name:'Retry enquiry',exact:true}).click();
 await page.getByRole('heading',{name:'Enquiry received',exact:true}).waitFor();
 assert.equal(unlockAttempts.length,2);assert.deepEqual(unlockAttempts[0],unlockAttempts[1]);assert.equal(unlockAttempts[0].p_product_id,id(10));assert.equal(unlockAttempts[0].p_service_type,'account_recovery');
 assert.ok(!Object.keys(unlockAttempts[0]).some(key=>/price|payment|user_id/.test(key)));
 await page.getByText(`Reference: ${id(100)}`,{exact:true}).waitFor();
 console.log('PASS unlock consent, authoritative receipt, immutable retry and own-request history');
 } else records.push({id:id(100),user_id:user.id,brand:'Apple',model:'Apple iPad Air',service_type:'account_recovery',status:'pending',customer_name:'Fixture Customer',customer_phone:'9800000000',created_at:'2026-10-29T00:00:00Z'});
 role='staffadmin';await visit('/staffadmin/unlocking');
 await page.getByRole('heading',{name:'Unlocking inquiries',exact:true}).waitFor();
 await page.getByRole('button',{name:'Review',exact:true}).click();
 const dialog=page.getByRole('dialog');await dialog.getByLabel('Assigned service store').selectOption(id(80));
 await dialog.getByRole('button',{name:'Assign store',exact:true}).click();
 await page.waitForFunction(()=>document.body.innerText.includes('Service store assigned'));
 await dialog.getByLabel('Status',{exact:true}).selectOption('processing');
 await dialog.getByLabel('Service note (visible to customer)',{exact:true}).fill('Bring proof of purchase for assessment.');
 await dialog.getByRole('button',{name:'Save update',exact:true}).click();await dialog.waitFor({state:'hidden'});
 await page.getByRole('cell',{name:'processing',exact:true}).waitFor();
 await page.getByRole('button',{name:'Review',exact:true}).click();
 await dialog.getByLabel('Status',{exact:true}).selectOption('completed');
 await dialog.getByRole('button',{name:'Save update',exact:true}).click();await dialog.waitFor({state:'hidden'});
 await page.getByRole('cell',{name:'completed',exact:true}).waitFor();
 await page.getByRole('button',{name:'Review',exact:true}).click();
 assert.equal(await dialog.getByRole('button',{name:'Save update',exact:true}).count(),0);
 assert.equal(await dialog.getByRole('button',{name:'Assign store',exact:true}).count(),0);
 assert.equal(adminWrites.length,3);assert.equal(adminWrites[0].data.p_store_id,id(80));
 await dialog.getByText('Bring proof of purchase for assessment.',{exact:true}).waitFor();
 role='user';await visit('/unlocking');await page.getByText('Service update:',{exact:true}).waitFor();
 console.log('PASS admin assignment, status updates, saved notes and immutable closed requests');
 assert.deepEqual(errors,[]);
 console.log(process.env.REPAIR_ADMIN_ONLY ? '1 admin journey passed' : '4 repair/unlocking journeys passed, with 9 responsive screenshots');
} catch(error) { console.error({error:String(error),errors,body:(await page.locator('main').innerText()).slice(-2600)});await page.screenshot({path:'.tmp/repair-validation/failure.png'}).catch(()=>{});throw error; }
finally { await browser.close(); }
