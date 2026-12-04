/* عرض صور الحيوانات */
import {D} from '../state.js';
import {openImage} from '../ui/dialog.js';
export function openPhoto(a){if(!a||!a.photo)return;openImage(a.photo,'📷 '+a.tag)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.th');if(!t)return;e.stopPropagation();e.preventDefault();openPhoto(D.animals.find(a=>a.tag===t.dataset.tag))},true);
