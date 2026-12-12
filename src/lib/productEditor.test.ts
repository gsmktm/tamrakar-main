import {describe, expect, it} from 'vitest';
import {buildProductPayload, assertAffectedProducts, productSortColumn, escapeProductSearch} from './productEditor';
import {parseNprPrice} from './productCatalogNormalization';
const form = {name:' Test phone ',slug:'test-phone',price:'NPR 1,39,999',category:'Smartphones',brand:'Apple',series:'',image:'/marketplace/hero.webp',images:'',highlights:'Long battery\nFast charging',specs:'{"ram":"8GB"}',description:'A real device description',source_url:'',source_site:'',featured:false,in_stock:true,store_id:'',video_url:''};
describe('product editing contract', () => {
  it('normalizes saved data without inventing ratings or stock changes', () => {
    const payload=buildProductPayload(form);
    expect(payload).toMatchObject({name:'Test phone',store_id:null,price_value:139999,in_stock:true,specs:{ram:'8GB'}});
    expect(payload).not.toHaveProperty('rating'); expect(payload).not.toHaveProperty('reviews_count');
    expect(payload).not.toHaveProperty('video_url');
  });
  it.each(['-500','Rs. -1,000','1e3','free123','Infinity','1.2.3','0','1000000001'])('rejects invalid money %s',value=>expect(()=>parseNprPrice(value)).toThrow());
  it.each(['[]','null','42','"ram"','invalid'])('rejects nonobject specifications %s',specs=>expect(()=>buildProductPayload({...form,specs})).toThrow());
  it('rejects publishing missing details rather than silently changing stock',()=> {
    expect(()=>buildProductPayload({...form,description:''})).toThrow(/In Stock off/);
    expect(buildProductPayload({...form,description:'',image:'',in_stock:false}).in_stock).toBe(false);
  });
  it.each(['javascript:alert(1)','//bad.example/image','https://user:secret@example.test/image'])('rejects unsafe media %s',image=>expect(()=>buildProductPayload({...form,image})).toThrow());
  it('checks exact affected records for single and bulk saves',()=>{
    expect(()=>assertAffectedProducts([],['a'])).toThrow();
    expect(()=>assertAffectedProducts([{id:'b'}],['a'])).toThrow();
    expect(()=>assertAffectedProducts([{id:'a'}],['a','b'])).toThrow();
    expect(()=>assertAffectedProducts([{id:'b'},{id:'a'}],['a','b'])).not.toThrow();
  });
  it('sorts prices numerically and escapes literal search wildcards',()=>{
    expect(productSortColumn('price')).toBe('price_value');
    expect(productSortColumn('sn')).toBe('created_at');
    expect(escapeProductSearch(' 100%_phone ')).toBe('100\\%\\_phone');
  });
});
