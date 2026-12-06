/* تنسيق الأرقام والتواريخ (دوال صافية، بدون واجهة) */
import {S} from '../state.js';
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())};
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export const num=v=>{const n=parseFloat(v);return isNaN(n)?0:n};
export const usd=v=>'$'+num(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* بدون تقريب: الأرقام الحقيقية لحد خانتين عشريتين (الجمع بيظل دقيق) */
export const syp=v=>num(v).toLocaleString('en-US',{maximumFractionDigits:2})+' ل.س';
export const dayDiff=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
export const MONTHS=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
export const fmtD=d=>{if(!d)return '';const p=String(d).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:d};
export const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2);
export const farmName=()=>S.farmName||'إدارة مزرعة';
export const addDays=(d,n)=>{const t=new Date(d+'T00:00:00');t.setDate(t.getDate()+n);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
