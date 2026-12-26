/* بوابة الذكاء الاصطناعي السحابي (المرحلة 2). لسا ما في سيرفر، فهي بس بتفحص الباقة والرصيد وبتجهّز الرسالة.
   عند ربط Firebase: askCloud بتستدعي Cloud Function وسيطة (مفتاح الـ API ما بيكون بالتطبيق أبداً)، والرصيد بينخصم من السيرفر مو من الجوال. */
import {S} from '../state.js';
export const plan=()=>S.plan==='pro'?'pro':'free';
export const quota=()=>Math.max(0,Number(S.aiQuota)||0);
export function gate(){
 if(plan()!=='pro'&&quota()<=0)return{ok:false,code:'quota',title:'انتهى رصيدك المجاني',msg:'الرصيد المجاني للتحليل الذكي خلص. انتظر لحد ما يتجدد، أو رقّي لباقة Pro لتكمل بدون حدود. المساعد المحلي (أسئلة بياناتك) بيضل مجاني وبدون إنترنت.'};
 if(!navigator.onLine)return{ok:false,code:'offline',title:'ما في إنترنت',msg:'التحليل الذكي بيحتاج إنترنت. المساعد المحلي بيضل شغال بدونو.'};
 return{ok:false,code:'nobackend',title:'الخدمة قيد التجهيز',msg:'التحليل الذكي السحابي لسا ما انربط (بنربطو مع Firebase بالمرحلة الجاية). لهلأ استعمل المساعد المحلي.'}}
export async function askCloud(){return gate()}
