/* الحالة المشتركة: بيانات الذاكرة (D)، الإعدادات (S)، وحالة العرض (V). لا يوجد هنا أي منطق. */
export const STORES=['animals','weights','treatments','rates','feed','inseminations','calvings','milk','mixes','rations','workers','wlog','stock','sales','incomes','pens','expenses','equip','eqlog','doctors'];
export const D={animals:[],weights:[],treatments:[],rates:[],feed:[],inseminations:[],calvings:[],milk:[],mixes:[],rations:[],workers:[],wlog:[],stock:[],sales:[],incomes:[],pens:[],expenses:[],equip:[],eqlog:[],doctors:[]};
export const S={farmName:'',ownerName:'',ownerPhone:'',rate:154.75};
export const stack=[];
export const sel=new Set();
export const V={tab:'home',query:'',skipPop:0,popClosing:false,lbPop:false,selMode:false,selTab:'',negOnly:false,aFilter:'in',tFilter:'all',longTap:0,fFilter:'all'};
