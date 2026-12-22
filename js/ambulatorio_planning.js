(function(){
'use strict';
const form=document.getElementById('ambulatoryForm');
const panel=document.getElementById('preventivePlan');
const output=document.getElementById('planRows');
const error=document.getElementById('planError');
const measures={fst:'Revisar disponibilidad y utilización de ayudas para levantamientos totales.',fsp:'Revisar ayudas y procedimientos para levantamientos parciales.',fb:'Revisar características y adecuación de camillas y sillas de ruedas.',fa:'Revisar espacios y condiciones ambientales de movilización.'};
const labels={fst:'FST',fsp:'FSP',fb:'FB',fa:'FA'};
function invalidate(){panel.dataset.stale='true';document.getElementById('planStatus').textContent='Datos modificados: revisar el plan antes de utilizarlo.';}
function add(key,level,measure){
 const row=document.createElement('tr');
 for(const value of [labels[key]||key,level])row.insertCell().textContent=value;
 for(const [name,value,type] of [['measure',measure,'textarea'],['owner','','text'],['deadline','','date'],['status','Pendiente','text']]){
  const el=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')el.type=type;
  el.value=value;el.dataset.field=name;el.setAttribute('aria-label',name+' '+key);row.insertCell().append(el);
 }
 const btn=document.createElement('button');btn.type='button';btn.textContent='Eliminar';btn.addEventListener('click',()=>row.remove());row.insertCell().append(btn);output.append(row);
}
document.getElementById('generatePlan').addEventListener('click',()=>{
 error.textContent='';
 try{
 if(!form.reportValidity())return;
 const result=window.MAPOAmbulatorioFactors.evaluate(Object.fromEntries(new FormData(form)));
 if(output.children.length&&!window.confirm('¿Sustituir el plan actual?'))return;
 output.replaceChildren();
 for(const key of Object.keys(measures))if(['Alta','Media'].includes(result[key]))add(key,result[key],measures[key]);
 document.getElementById('planStatus').textContent='Exposición provisional: '+(result.exposure??'No determinada')+'; STP: '+result.stp+'; F: '+(result.frequency??'No determinada')+'. Prioridad y plazos a validar por el técnico. Factores sin datos no evaluados.';
 panel.dataset.stale='false';
 }catch(e){error.textContent=e.message;}
});
document.getElementById('addPlanMeasure').addEventListener('click',()=>add('Adicional','Por valorar',''));
form.addEventListener('input',invalidate);form.addEventListener('reset',invalidate);
document.getElementById('loadAmbulatory').addEventListener('change',invalidate);
})();
