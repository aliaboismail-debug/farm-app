/* تعريف الكيانات وحقولها (حيوانات، أوزان، علاجات، علف، أسعار) */
import {today} from './format.js';
const TYPES=['عجل','بكيرة','بقرة','ثور'];
const BREEDS=['هولشتاين','فريزيان','سمنتال','بلدي (عكشي)','شامي','براون سويس','جيرسي','شاروليه','ليموزين','أنجوس','هجين','أخرى'];
export const ENT={
 animals:{title:'عجول وبقر',one:'حيوان',icon:'🐂',fields:[
  {k:'tag',l:'الوسم (مثل E116)',t:'text',req:1},{k:'no',l:'رقم الحيوان بالمزرعة (بيتحسب من الوسم)',t:'number'},{k:'type',l:'النوع',t:'select',o:TYPES},{k:'breed',l:'السلالة',t:'text',list:BREEDS},
  {k:'buyDate',l:'تاريخ الشراء / الولادة',t:'date'},{k:'buyWeight',l:'وزن الشراء (كغ)',t:'number'},
  {k:'seller',l:'البائع',t:'text'},{k:'buyPriceSYP',l:'سعر الشراء (ل.س)',t:'number'},{k:'buyRate',l:'سعر الصرف يوم الشراء (ثابت، ما بيتغير مع سعر اليوم)',t:'number'},
  {k:'saleDate',l:'تاريخ البيع (فاضي = بالمزرعة)',t:'date'},{k:'saleWeight',l:'وزن البيع (كغ)',t:'number'},
  {k:'buyer',l:'المشتري',t:'text'},{k:'salePriceSYP',l:'سعر البيع (ل.س)',t:'number'},{k:'saleRate',l:'سعر الصرف يوم البيع',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 weights:{title:'الأوزان',one:'وزنة',icon:'⚖️',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'tag',l:'رقم الحيوان',t:'tag',req:1},{k:'weight',l:'الوزن (كغ)',t:'number',req:1}]},
 treatments:{title:'العلاجات واللقاحات',one:'علاج',icon:'💉',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة على الحساب'],d:()=>'شراء دين',nb:1},
  {k:'tag',l:'رقم الحيوان (أو الكل)',t:'tag',all:1},{k:'name',l:'اللقاح / الدواء',t:'text'},
  {k:'costUSD',l:'المبلغ ($)',t:'number',req:1},{k:'pharmacy',l:'اسم الصيدلية / صاحبها',t:'text',dyn:'pharmacy'},
  {k:'pharmLoc',l:'مكان الصيدلية (الرحيبة، القطيفة...)',t:'text',dyn:'pharmLoc'},{k:'pharmPhone',l:'رقم صاحب الصيدلية (اختياري)',t:'tel'},{k:'doctor',l:'بيد الدكتور (اسم الدكتور اللي أعطى الدوا / اللقاح)',t:'text',dyn:'doctor'},
  {k:'remindDays',l:'🔔 نبّهني بعد كم يوم؟ (فاضي = بدون تنبيه، مرة وحدة). مثال: 2 للالتهاب، 90 للدمية والطباق',t:'number'},{k:'nextDue',l:'أو حدّد تاريخ التنبيه بنفسك (اختياري)',t:'date'},{k:'withdrawDays',l:'مدة السحب (أيام) — اختياري، بيحذّرك قبل بيع الحيوان',t:'number'},{k:'docFee',l:'أجرة الدكتور ($) اختياري — بتتسجل بسطر مستقل وبتتوزع على كل الحيوانات',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 feed:{title:'العلف والموردين',one:'حركة',icon:'🌾',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'supplier',l:'المورد / التاجر',t:'text',req:1,sup:1},
  {k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة','سلفة'],req:1},{k:'item',l:'المادة (علف / خضير...)',t:'text'},
  {k:'kg',l:'الكمية (كغ)',t:'number'},{k:'totalUSD',l:'المبلغ ($)',t:'number',req:1},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 rates:{title:'أسعار الصرف',one:'سعر',icon:'💱',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'rate',l:'ل.س مقابل 1$',t:'number',req:1}]}
};
