/* تعريف الكيانات وحقولها (حيوانات، أوزان، علاجات، علف، أسعار) */
import {today} from './format.js';
const TYPES=['عجل','بكيرة','بقرة','ثور'];
const BREEDS=['هولشتاين','فريزيان','سمنتال','بلدي (عكشي)','شامي','براون سويس','جيرسي','شاروليه','ليموزين','أنجوس','هجين','أخرى'];
export const ENT={
 animals:{title:'عجول وبقر',one:'حيوان',fields:[
  {k:'tag',l:'الوسم (مثل E116)',t:'text',req:1},{k:'no',l:'رقم الحيوان بالمزرعة (بيتحسب من الوسم)',t:'number'},{k:'type',l:'النوع',t:'select',o:TYPES},{k:'breed',l:'السلالة',t:'breed',list:BREEDS},{k:'fatStart',l:'تاريخ بدء التسمين (للي بتسمّنو، فاضي = مو مسمَّن)',t:'date'},{k:'fatWeight',l:'وزن بدء التسمين (كغ) (فاضي = وزن الشراء)',t:'number'},
  {k:'buyDate',l:'تاريخ الشراء / الولادة',t:'date'},{k:'buyWeight',l:'وزن الشراء (كغ)',t:'number'},
  {k:'seller',l:'البائع',t:'text'},{k:'buyPriceSYP',l:'سعر الشراء (ل.س)',t:'number'},{k:'buyRate',l:'سعر الصرف يوم الشراء (ثابت، ما بيتغير مع سعر اليوم)',t:'number'},
  {k:'saleDate',l:'تاريخ البيع (فاضي = بالمزرعة)',t:'date'},{k:'saleWeight',l:'وزن البيع (كغ)',t:'number'},
  {k:'buyer',l:'المشتري',t:'text'},{k:'salePriceSYP',l:'سعر البيع (ل.س)',t:'number'},{k:'saleRate',l:'سعر الصرف يوم البيع',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 weights:{title:'الأوزان',one:'وزنة',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'tag',l:'رقم الحيوان',t:'tag',req:1},{k:'weight',l:'الوزن بالميزان (كغ) — اتركو فاضي إذا بدك المعادلة',t:'number'},
  {k:'chest',l:'محيط الصدر (سم) — للمعادلة',t:'number'},{k:'len',l:'طول الحيوان (سم) — للمعادلة',t:'number'}]},
 treatments:{title:'العلاجات واللقاحات',one:'علاج',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة على الحساب'],d:()=>'شراء دين',nb:1},
  {k:'tag',l:'رقم الحيوان (أو الكل)',t:'tag',all:1},{k:'name',l:'اللقاح / الدواء',t:'text'},
  {k:'costUSD',l:'المبلغ ($)',t:'number',req:1},{k:'pharmacy',l:'اسم الصيدلية / صاحبها',t:'text',dyn:'pharmacy'},
  {k:'pharmLoc',l:'مكان الصيدلية (الرحيبة، القطيفة...)',t:'text',dyn:'pharmLoc'},{k:'pharmPhone',l:'رقم صاحب الصيدلية (اختياري)',t:'tel'},{k:'doctor',l:'بيد الدكتور (اسم الدكتور اللي أعطى الدوا / اللقاح)',t:'text',dyn:'doctor'},
  {k:'remindDays',l:'نبّهني بعد كم يوم؟ (فاضي = بدون تنبيه، مرة وحدة). مثال: 2 للالتهاب، 90 للدمية والطباق',t:'number'},{k:'nextDue',l:'أو حدّد تاريخ التنبيه بنفسك (اختياري)',t:'date'},{k:'withdrawDays',l:'مدة السحب (أيام) — اختياري، بيحذّرك قبل بيع الحيوان',t:'number'},{k:'docFee',l:'أجرة الدكتور ($) اختياري — بتتسجل بسطر مستقل وبتتوزع على كل الحيوانات',t:'number'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 feed:{title:'العلف والموردين',one:'حركة',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'supplier',l:'المورد / التاجر',t:'text',req:1,sup:1},
  {k:'kind',l:'نوع الحركة',t:'select',o:['شراء نقدي','شراء دين','دفعة','سلفة'],req:1},{k:'item',l:'المادة / الخلطة (مثل: خلطة مهند، حليب، شعير)',t:'text',itm:1},
  {k:'kg',l:'الكمية (كغ)',t:'number'},{k:'totalUSD',l:'المبلغ ($)',t:'number',req:1},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 stock:{title:'مخزون الأدوية',one:'حركة مخزون',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'kind',l:'نوع الحركة',t:'select',o:['وارد','صرف','تلف / منتهي','جرد (تسوية)'],req:1,d:()=>'وارد'},
  {k:'item',l:'الدواء / اللقاح',t:'text',req:1,stk:1},{k:'qty',l:'الكمية (للجرد: الكمية الفعلية الموجودة)',t:'number',req:1},
  {k:'unit',l:'الوحدة (عبوة، قارورة، جرعة، مل...)',t:'text',unit:1},{k:'costUSD',l:'إجمالي المبلغ ($) — للوارد',t:'number'},
  {k:'expiry',l:'تاريخ الانتهاء (للوارد — اختياري)',t:'date'},{k:'tag',l:'للحيوان (للصرف — أو الكل)',t:'tag',all:1},
  {k:'min',l:'حد أدنى للتنبيه (اختياري) — بينبهك لما الرصيد ينزل عنو',t:'number'},{k:'supplier',l:'الصيدلية / المورد',t:'text',dyn:'pharmacy'},
  {k:'notes',l:'ملاحظات',t:'textarea'}]},
 inseminations:{title:'التلقيح',one:'تلقيح',fields:[
  {k:'date',l:'تاريخ التلقيح',t:'date',req:1,d:today},{k:'tag',l:'رقم البقرة / البكيرة',t:'tag',req:1},
  {k:'method',l:'الطريقة',t:'select',o:['تلقيح صناعي','فحل (طبيعي)'],d:()=>'تلقيح صناعي'},{k:'semen',l:'اسم الفحل / نوع الحقنة',t:'text'},
  {k:'inseminator',l:'اللي لقّح (الدكتور)',t:'text'},{k:'costUSD',l:'التكلفة ($)',t:'number'},
  {k:'checkDays',l:'فحص الحمل بعد كم يوم؟ (فاضي = بدون تنبيه)',t:'number',d:()=>60},
  {k:'result',l:'نتيجة الفحص',t:'select',o:['بانتظار الفحص','حامل','فاضية'],d:()=>'بانتظار الفحص'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 calvings:{title:'الولادات',one:'ولادة',fields:[
  {k:'date',l:'تاريخ الولادة',t:'date',req:1,d:today},{k:'tag',l:'رقم الأم',t:'tag',req:1},
  {k:'sex',l:'جنس المولود',t:'select',o:['ذكر','أنثى']},{k:'calfTag',l:'وسم المولود (إذا كتبتو بينضاف كحيوان جديد)',t:'text'},
  {k:'calfWeight',l:'وزن المولود (كغ)',t:'number'},{k:'status',l:'حالة المولود',t:'select',o:['حي','نافق'],d:()=>'حي'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 milk:{title:'الحليب',one:'تسجيل حليب',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'tag',l:'رقم البقرة (أو الكل)',t:'tag',all:1},
  {k:'kg',l:'الكمية (كغ)',t:'number',req:1},{k:'priceSYP',l:'سعر الكغ (ل.س)',t:'number',req:1},
  {k:'buyer',l:'المشتري / المعمل',t:'text'},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 mixes:{title:'الخلطات',one:'خلطة',fields:[{k:'name',l:'اسم الخلطة',t:'text',req:1},{k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'notes',l:'ملاحظات',t:'textarea'}]},
 rations:{title:'توزيع العلف',one:'توزيع',fields:[
  {k:'date',l:'من تاريخ',t:'date',req:1,d:today},{k:'tag',l:'الحيوان (أو الكل)',t:'tag',all:1,req:1},
  {k:'mix',l:'العلف (من خلطات العلف المسجلة)',t:'mix',req:1},{k:'kgPerDay',l:'كغ باليوم للرأس (0 = توقف)',t:'number',req:1},
  {k:'price',l:'سعر الكغ ($) يدوي — اختياري (فاضي = من آخر تسجيل للمادة)',t:'number'}]},
 workers:{title:'العمال',one:'عامل',fields:[
  {k:'name',l:'اسم العامل',t:'text',req:1},{k:'age',l:'العمر / الفئة (مثلاً 10-15 أو 20-30)',t:'text'},
  {k:'offMode',l:'نوع الدوام (مع عطلة: الجمعة عطلة · بدون عطلة: كل الأيام دوام)',t:'select',o:['مع عطلة','بدون عطلة','مياومة'],d:()=>'مع عطلة'},
  {k:'salary',l:'الراتب الشهري (ل.س) — أو أجر اليوم إذا مياومة',t:'number',req:1},{k:'startDate',l:'تاريخ البدء',t:'date',req:1,d:today},
  {k:'notes',l:'ملاحظات',t:'textarea'}]},
 wlog:{title:'سجل العمال',one:'سجل',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'worker',l:'العامل (أو الكل للعطلة)',t:'worker',req:1},
  {k:'kind',l:'نوع السجل',t:'select',o:['حالة: حاضر','حالة: إجازة','حالة: مرضي','حالة: انتهت الخدمة','يوم جزئي','تأخير','مكافأة','خصم','سلفة','خصم سلفة','دفعة','تعديل الراتب','عطلة'],d:()=>'يوم جزئي'},
  {k:'frac',l:'الجزء اللي اشتغلو من اليوم (0 = غياب · 1 = دوام كامل يوم جمعة/عيد)',t:'select',o:['0','0.25','0.5','0.75','1'],d:()=>'0.5'},
  {k:'amount',l:'المبلغ (ل.س)',t:'number'},{k:'notes',l:'ملاحظات / السبب',t:'text'}]},
 rates:{title:'أسعار الصرف',one:'سعر',fields:[
  {k:'date',l:'التاريخ',t:'date',req:1,d:today},{k:'rate',l:'ل.س مقابل 1$',t:'number',req:1}]}
};
