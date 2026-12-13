/* تصدير Excel */
import {exportSheets} from '../domain/export.js';
import {stamp,today} from '../domain/format.js';
import {downloadBlob} from '../services/share.js';
import {XLSX} from '../services/xlsx.js';
import {toast} from '../ui/dom.js';
export function exportXlsx(){const blob=XLSX.build(exportSheets());const n='farm-export-'+today()+'-'+stamp()+'.xlsx';downloadBlob(blob,n);toast('انحفظ الملف «'+n+'» بمجلد التنزيلات')}
