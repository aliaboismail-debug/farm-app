/* تخزين ترتيب الأقسام محلياً (localStorage فقط، بدون لمس قاعدة بيانات المزرعة) */
import {DEFAULT_NAV,normalize} from '../domain/navcfg.js';
const K='farm-nav-v1';
export const loadNav=()=>{try{const j=JSON.parse(localStorage.getItem(K)||'null');return normalize(j||DEFAULT_NAV)}catch{return normalize(DEFAULT_NAV)}};
export const saveNav=n=>{try{localStorage.setItem(K,JSON.stringify(n))}catch{}};
export const clearNav=()=>{try{localStorage.removeItem(K)}catch{}};
