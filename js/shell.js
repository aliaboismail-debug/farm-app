'use strict';
/* ===== واجهة ===== */
const TABS=[['home','home','الرئيسية'],['animals','cow','عجول وبقر'],['weights','scale','الأوزان'],['treatments','flask','العلاجات'],['feed','wheat','العلف']];
let tab='home',query='';
const stack=[];let skipPop=0,popClosing=false;
function nav(t){if(t===tab)return;stack.push(tab);history.pushState({n:1},'');tab=t;query='';render()}
function showDlg(){if(!dlg().open){dlg()['showModal']();history.pushState({d:1},'')}decorate();syncBack()}
function decorate(){const d=dlg(),h=$('.dl h3',d);if(h&&!$('.x',h)&&!d.dataset.first){h.insertAdjacentHTML('beforeend','<button type="button" class="x" aria-label="إغلاق">✕</button>');$('.x',h).onclick=()=>d.close()}
 const a=$('.dl .acts',d);if(a)a.classList.add('stk')}
function syncBack(){$('#btnBack').hidden=!(stack.length||dlg().open)}
function goBack(){if(dlg().open||stack.length)history.back()}
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,i,l])=>`<button data-t="${k}" class="${k===tab?'on':''}"><span class="pill">${ic(i,24)}</span>${l}</button>`).join('');
 $('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){nav(b.dataset.t)}}}
function renderHeader(){$('#btnBack').innerHTML=ic('arrow',22);$('#btnUndo').innerHTML=ic('undo',20)+'<span>تراجع</span>';$('#btnSettings').innerHTML=ic('sliders',22);$('#farmTitle').textContent=S.farmName||'إدارة مزرعة';$('#ownerTitle').textContent=S.ownerName?('المالك: '+S.ownerName):'العجول والأبقار'}
function render(){renderTabs();renderHeader();({home,animals:listView,weights:listView,treatments:listView,feed:listView})[tab](tab);scrollTo(0,0);syncBack()}

const ODL0=()=>overdue();
