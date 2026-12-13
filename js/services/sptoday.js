/* جلب سعر الدولار من SPToday */
import {num} from '../domain/format.js';
const SP_URL='https://api-v2.sp-today.com/api/v1/currency/usd?city=damascus';
const spNorm=v=>{v=num(v);return v>1000?v/100:v};
export async function spFetch(key){
 let r;try{r=await fetch(SP_URL,{headers:{'X-API-Key':key}})}catch(e){throw new Error('تعذّر الاتصال. تأكد من النت، أو إن الموقع ما سمح للتطبيق بالطلب.')}
 let j=null;try{j=await r.json()}catch(e){}
 if(!r.ok||!j||!j.ok){const c=j&&j.error&&j.error.code;throw new Error(c==='INVALID_API_KEY'||c==='MISSING_API_KEY'?'المفتاح غير صحيح أو ملغي.':c==='QUOTA_EXCEEDED'?'خلصت طلبات هالشهر. دخّل السعر يدوي.':'رد غير متوقع من الموقع ('+r.status+').')}
 const cur=j.data&&j.data.currency,c=cur&&cur.cities&&cur.cities.damascus;if(!c)throw new Error('ما لقيت سعر دمشق بالرد.');
 return{buy:spNorm(c.buy),sell:spNorm(c.sell),at:c.updated_at||cur.updated_at||'',left:r.headers.get('X-RateLimit-Remaining'),ts:Date.now()}}
