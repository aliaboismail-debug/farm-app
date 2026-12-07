/* بكاكير التسمين (مقابل ورقة «بكاكير تسمين» بالشيت): الحيوان اللي إلو «تاريخ بدء التسمين». التكلفة المنقولة = سعر الشراء + علاجات الرأس */
import {D} from '../state.js';
import {buyUSD,isSold,lastW,saleUSD,treatUSDa} from './animals.js';
import {feedBetween} from './mixes.js';
import {dayDiff,num,today} from './format.js';
export const isFat=a=>!!a.fatStart;
export function fatRow(a){const end=a.saleDate&&a.saleDate<=today()?a.saleDate:today(),sold=isSold(a),
 w0=a.fatWeight!==undefined&&a.fatWeight!==''&&a.fatWeight!==null?num(a.fatWeight):num(a.buyWeight),lw=lastW(a),w1=sold&&num(a.saleWeight)?num(a.saleWeight):(lw?lw.w:null),
 days=Math.max(0,dayDiff(a.fatStart,end)),adg=w0>0&&w1!=null&&days>0?(w1-w0)/days:null,buy=buyUSD(a),tr=treatUSDa(a),carried=buy+tr,sale=sold?saleUSD(a):null,
 f=feedBetween(a,a.fatStart,end),feed=f.usd>0?f.usd:null;
 return{a,tag:a.tag,breed:a.breed||'',start:a.fatStart,w0:w0>0?w0:null,w1,days,adg,buy,tr,carried,sold,sale,profitBF:sold&&sale?sale-carried:null,feed,profit:sold&&sale&&feed!=null?sale-carried-feed:null,lastDate:lw?lw.date:''}}
export const fatRows=()=>D.animals.filter(isFat).map(fatRow).sort((x,y)=>(x.sold-y.sold)||x.tag.localeCompare(y.tag));
