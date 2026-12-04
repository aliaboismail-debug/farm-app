/* تصدير Excel */
import {exportSheets} from '../domain/export.js';
import {today} from '../domain/format.js';
import {downloadBlob} from '../services/share.js';
import {XLSX} from '../services/xlsx.js';
import {toast} from '../ui/dom.js';
export function exportXlsx(){const blob=XLSX.build(exportSheets());downloadBlob(blob,'farm-export-'+today()+'.xlsx');toast('تم تصدير ملف Excel ✔')}
