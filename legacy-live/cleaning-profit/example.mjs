import {freshState} from './core.mjs';
export const FUEL_REFERENCE={price:80.80,fuel:'АИ-95',region:'Россия, средняя цена',asOf:'28.09.2026',checkedAt:'07.10.2026',url:'https://www.rosstat.gov.ru/storage/mediabank/153_30-09-2026.html'};
export function exampleState(){
 const s=freshState();
 Object.assign(s.settings,{fuelPrice:String(FUEL_REFERENCE.price),consumption:'8',congestionConsumption:'12',wearRate:'3',target:'3000',percent:'0'});
 s.jobs.forEach((j,i)=>Object.assign(j,{title:i?'Другой город · пример':'Рядом · пример',price:'5000',distance:i?'180':'20',congestionKm:i?'20':'4',chemMode:'detail',reviewed:true,
 chemicals:[{id:'main',name:'Основное средство',unit:'ml',packPrice:'2000',packSize:'5000',usageMode:'direct',used:'150',waterLiters:'',dose:''},{id:'spot',name:'Пятновыводитель',unit:'ml',packPrice:'1000',packSize:'500',usageMode:'direct',used:'20',waterLiters:'',dose:''}],
 expenses:[{id:'supplies',name:'Расходники',amount:'150'},{id:'equipment',name:'Износ оборудования',amount:'150'},{id:'advertising',name:'Реклама',amount:'300'}]}));
 return s;
}
// An example never reads or overwrites a master's own calculations.
export function storageKey(example){return example?'cleaning-profit-example-v2':'cleaning-profit-v1';}
