import{u as s}from"./vendor-query-D5-5tUFy.js";import{i}from"./index-CRveLNtR.js";function u(e){const r=e?.code??"",a=(e?.message??"").toLowerCase();return r==="PGRST200"||r==="PGRST202"||r==="PGRST205"||a.includes("schema cache")||a.includes("could not find the table")||a.includes("could not find a relationship")}function _(e){return s({queryKey:["unlock-catalog",e],queryFn:async()=>{let r=i.from("unlock_catalog").select("*");const{data:a,error:t}=await r.order("model");if(t)throw t;return(a??[]).map(o=>({...o,supported_features:o.supported_features??[]}))}})}function y(e){return s({queryKey:["unlock-requests",e],enabled:!!e,queryFn:async()=>{if(!e)return[];const{data:r,error:a}=await i.from("unlock_requests").select("*").eq("user_id",e).order("created_at",{ascending:!1});if(a)throw a;return r??[]}})}function g(){return s({queryKey:["repair-devices"],queryFn:async()=>{const{data:e,error:r}=await i.from("repair_devices").select("*").order("name");if(r){if(u(r))return[];throw r}return e??[]}})}function m(e){return s({queryKey:["repair-device",e],queryFn:async()=>{const{data:r,error:a}=await i.from("repair_devices").select(`
          *,
          repair_categories (*)
        `).eq("slug",e).single();if(a){if(u(a))return null;throw a}return r},enabled:!!e})}function q(e){return s({queryKey:["repair-guides",e],queryFn:async()=>{let r=i.from("repair_guides").select("*");e&&(r=r.eq("device_id",e));const{data:a,error:t}=await r.order("title");if(t){if(u(t))return[];throw t}return a??[]},enabled:!!e})}function w(e){return s({queryKey:["repair-guide",e],queryFn:async()=>{const{data:r,error:a}=await i.from("repair_guides").select(`
          *,
          repair_devices (
            *,
            repair_categories (*)
          ),
          repair_steps (*),
          repair_guide_tools (repair_tools (*)),
          repair_guide_parts (repair_parts (*))
        `).eq("slug",e).single();if(a){if(u(a))return null;throw a}if(!r)return null;const t=r,o=(Array.isArray(t.repair_steps)?t.repair_steps:[]).slice().sort((n,l)=>(n.step_number??0)-(l.step_number??0)),c=(Array.isArray(t.repair_guide_tools)?t.repair_guide_tools:[]).map(n=>n?.repair_tools).filter(Boolean),p=(Array.isArray(t.repair_guide_parts)?t.repair_guide_parts:[]).map(n=>n?.repair_parts).filter(Boolean);return{...t,steps:o,tools:c,parts:p}},enabled:!!e})}export{_ as a,m as b,q as c,w as d,g as e,y as u};
