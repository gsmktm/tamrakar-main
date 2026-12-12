/** All external traffic is intercepted. No identifiers or payments reach providers. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const base=process.env.MARKETPLACE_BASE_URL||'http://localhost:8080';
const browser=await chromium.launch({channel:'chrome',headless:true});
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const user={id:id(1),email:'fixture@example.test',role:'authenticated',aud:'authenticated',app_metadata:{provider:'email'},user_metadata:{full_name:'Fixture Customer'},created_at:'2026-10-01T00:00:00Z'};
const token=`${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from(JSON.stringify({sub:user.id,exp:Math.floor(Date.now()/1000)+7200,role:'authenticated'})).toString('base64url')}.test`;
let available=false,role='user',failFirst=true,settings={id:true,enabled:false,service_id:1,service_label:'Device information',daily_limit:25,terms_confirmed:false,updated_at:'2026-10-30T00:00:00Z'};
const records=[],attempts=[],errors=[],settingsWrites=[];
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.addInitScript(({user,token})=>localStorage.setItem('sb-tvgmnjuexdgtgtqhrjok-auth-token',JSON.stringify({access_token:token,refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+7200,token_type:'bearer',user})),{user,token});
await context.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.origin===new URL(base).origin)return route.continue();
 if(!url.hostname.endsWith('supabase.co'))return route.abort();
 const name=url.pathname.split('/').at(-1);
 const reply=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data),headers:{'access-control-allow-origin':'*'}});
 const rows=data=>reply(req.headers().accept?.includes('vnd.pgrst.object')?(data[0]??null):data);
 if(url.pathname.includes('/auth/v1/user'))return reply(user);
 if(url.pathname.includes('/auth/v1/token'))return reply({user,access_token:token,refresh_token:'fixture',expires_in:7200,token_type:'bearer'});
 if(name==='user_roles')return rows([{role}]);
 if(name==='staffadmin_permissions')return rows([{module_key:'unlocking_requests',can_view:true,can_edit:true,can_assign:true}]);
 if(name==='profiles')return rows([{id:user.id,display_name:'Fixture Customer'}]);
 if(name==='imei-check'){
  const data=req.postDataJSON();
  if(data.action==='capabilities')return reply({available,provider:'IMEICheck.net',serviceLabel:'Device information'});
  attempts.push(data);if(failFirst){failFirst=false;return reply({error:'Fixture connection interrupted'},503);}
  const record={id:id(100),last_four:'7518',service_label:'Device information',status:'completed',created_at:'2026-10-30T00:00:00Z',updated_at:'2026-10-30T00:00:00Z',report:{deviceName:'Fixture cellular device',modelDescription:'Fixture model',warranty:null,simLocked:false,findMyEnabled:null,lostMode:null,usBlacklist:null}};
  records.push(record);return reply({record});
 }
 if(name==='imei_check_settings')return rows([settings]);
 if(name==='imei_check_reports'){if(role==='user')assert.equal(url.searchParams.get('user_id'),`eq.${user.id}`);assert.ok(!url.searchParams.get('select').includes('fingerprint'));return rows(records);}
 if(name==='configure_imei_checks'){const data=req.postDataJSON();settingsWrites.push(data);settings={...settings,enabled:data.p_enabled,service_id:data.p_service_id,service_label:data.p_service_label,daily_limit:data.p_daily_limit,terms_confirmed:data.p_terms_confirmed,updated_at:'2026-10-30T01:00:00Z'};available=settings.enabled;return reply(settings);}
 return rows([]);
});
const page=await context.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(90000);page.on('pageerror',e=>errors.push(e.message));
await mkdir('.tmp/imei-validation',{recursive:true});
try {
 await page.goto(base+'/unlocking',{waitUntil:'domcontentloaded'});
 const section=page.getByRole('region',{name:'Start with an IMEI check.'});
 await section.getByLabel('15-digit IMEI').fill('490154203237519');await section.getByRole('button',{name:'Check number',exact:true}).click();
 await section.getByRole('alert').filter({hasText:'valid check digit'}).waitFor();assert.equal(attempts.length,0);
 await section.getByLabel('15-digit IMEI').fill('490154203237518');await section.getByRole('button',{name:'Check number',exact:true}).click();
 await section.getByText('Number format and checksum pass',{exact:true}).waitFor();await section.getByText(/Device reports are not available here yet/).waitFor();
 assert.equal(attempts.length,0);assert.equal(await section.getByRole('link',{name:/Open NTA MDMS/}).getAttribute('href'),'https://mdms.nta.gov.np/public');
 console.log('PASS local checksum validation, unavailable-provider state and official MDMS link');
 available=true;await section.getByRole('button',{name:'Refresh availability',exact:true}).click();
 await section.getByRole('button',{name:'Request device report',exact:true}).waitFor();assert.ok(await section.getByRole('button',{name:'Request device report',exact:true}).isDisabled());
 await section.getByRole('checkbox',{name:/I have permission/}).check();
 for(const width of [1440,375,320]){await page.setViewportSize({width,height:1000});await page.evaluate(()=>window.scrollTo(0,0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`IMEI page fits ${width}`);await page.screenshot({path:`.tmp/imei-validation/unlocking-${width}.png`});}
 await page.setViewportSize({width:1440,height:1000});await section.getByRole('button',{name:'Request device report',exact:true}).click();
 await section.getByRole('alert').filter({hasText:'Fixture connection interrupted'}).waitFor();assert.ok(await section.getByLabel('15-digit IMEI').isDisabled());
 await section.getByRole('button',{name:'Retry same check',exact:true}).click();
 await section.getByRole('heading',{name:'Fixture cellular device',exact:true}).first().waitFor();assert.equal(attempts.length,2);assert.deepEqual(attempts[0],attempts[1]);
 assert.ok(!JSON.stringify(attempts[0]).includes('serviceId'));assert.ok(await section.getByText('Not returned by provider',{exact:true}).count()>=4);
 await section.getByRole('button',{name:'Use this device name',exact:true}).first().click();assert.equal(await page.getByRole('textbox',{name:'Model',exact:true}).inputValue(),'Fixture cellular device');
 console.log('PASS provider consent, immutable retries, private results and model transfer');
 role='staffadmin';await page.goto(base+'/staffadmin/unlocking',{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'IMEI report service',exact:true}).waitFor();await page.getByText('Only a super admin can change provider settings.',{exact:true}).waitFor();assert.ok(await page.getByLabel('Provider service ID',{exact:true}).isDisabled());
 role='suadmin';await page.goto(base+'/staffadmin/unlocking',{waitUntil:'domcontentloaded'});await page.getByLabel('Provider service ID',{exact:true}).fill('7');await page.getByLabel('Maximum calls per 24 hours',{exact:true}).fill('20');
 await page.getByRole('checkbox',{name:/I verified the IMEICheck.net/}).check();await page.getByRole('checkbox',{name:'Enable device reports',exact:true}).check();
 await page.getByRole('button',{name:'Save report settings',exact:true}).click();await page.waitForFunction(()=>document.querySelector('input[name="serviceId"]')?.value==='7');
 await page.getByRole('button',{name:'Save report settings',exact:true}).waitFor();assert.equal(settingsWrites.length,1);assert.equal(settingsWrites[0].p_daily_limit,20);
 console.log('PASS read-only staff settings and super-admin provider configuration');
 assert.deepEqual(errors,[]);console.log('3 IMEI browser journeys passed');
} catch(error){console.error({error:String(error),errors,body:(await page.locator('body').innerText()).slice(-3000)});await page.screenshot({path:'.tmp/imei-validation/failure.png'}).catch(()=>{});throw error;}finally{await browser.close();}
