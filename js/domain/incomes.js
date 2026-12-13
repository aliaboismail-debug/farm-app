/* إيرادات أخرى (روث وغيره) — بدون واجهة. المبلغ بالليرة = الكمية × سعر الوحدة، والدولار بسعر صرف تاريخ الإيراد */
import {num} from './format.js';
export const INCOME_TYPES=['روث','أخرى'];
export const UNITS={'روث':['سيارة','متر مربع'],'أخرى':['دفعة','وحدة']};
export const incSYP=i=>num(i.qty)*num(i.price);
export const incUSD=i=>num(i.rate)>0?incSYP(i)/num(i.rate):0;
export const incNo=i=>'د-'+String(i.date||'').replace(/-/g,'')+'-'+i.id;
