/* تقدير وزن الحيوان بالمعادلة: (محيط الصدر² × طول الحيوان) ÷ 10838 — بالسنتيمتر، النتيجة كغ (±2 كغ) */
import {num} from './format.js';
export const FORMULA_DIV=10838,FORMULA_TOL=2;
export function estWeight(chest,len){const c=num(chest),l=num(len);if(!(c>0)||!(l>0))return 0;return Math.round(c*c*l/FORMULA_DIV*10)/10}
