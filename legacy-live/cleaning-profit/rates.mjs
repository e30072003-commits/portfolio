import {num} from './core.mjs';
export function wearRate(km,maintenance,depreciation){const k=num(km),m=num(maintenance),d=num(depreciation);if(k===null||k===0||m===null||d===null)return null;const rate=(m+d)/k;return rate<=1e9?Math.round(rate*1000)/1000:null;}
