(function(){
'use strict';
const engine=window.MAPOAmbulatorioEngine;
const form=document.getElementById('ambulatoryForm');
const counts=document.getElementById('ambulatoryCounts');
const results=document.getElementById('ambulatoryResults');
const error=document.getElementById('ambulatoryError');
for(const key of engine.keys){
  const label=document.createElement('label');
  label.textContent=key+' ';
  const input=document.createElement('input');
  input.type='number';input.name=key;input.min='0';input.step='any';input.required=true;
  label.append(input);counts.append(label);
}
const names={st:'ST — movilizaciones totales',lta:'LTA — totales con ayuda',sp:'SP — movilizaciones parciales',lpa:'LPA — parciales con ayuda',stp:'STP — total de movilizaciones',pLTA:'ATTPERST (%)',pLPA:'ATTPERSP (%)'};
function clear(){results.replaceChildren();error.textContent='';}
form.addEventListener('input',clear);
form.addEventListener('submit',event=>{
  event.preventDefault();clear();
  try{
    const data=Object.fromEntries(new FormData(form));
    const output=engine.calculate(data);
    for(const [key,label] of Object.entries(names)){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;
      dd.textContent=output[key]===null?'No aplicable':new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(output[key]);
      results.append(dt,dd);
    }
  }catch(e){error.textContent=e.message;}
});
})();
