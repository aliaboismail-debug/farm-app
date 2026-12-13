/* حماية حقول الأرقام من عجلة الماوس */
document.addEventListener('wheel',()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT'&&a.type==='number')a.blur()},{capture:true,passive:true});
