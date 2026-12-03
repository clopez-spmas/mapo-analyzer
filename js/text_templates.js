/* Motor descriptivo independiente del cálculo MAPO. */
(function(){
'use strict';
const known=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
const sum=(a)=>a.length&&a.every(known)?a.reduce((s,v)=>s+Number(v),0):null;
const list=(a,k,n)=>Array.isArray(a)&&a.length&&a.every(x=>known(x[n])&&(Number(x[n])===0||String(x[k]||'').trim()))?a.filter(x=>Number(x[n])>0).map(x=>x[n]+' × '+x[k]).join('; ')||'Ninguno registrado':null;
const labels={sabana:'Sábana deslizante',tabla:'Tabla deslizante',cinturon:'Cinturón ergonómico',rollbord:'ROLLBORD',gruaActiva:'Grúa de bipedestación'};
function values(f,forms=[f]){
const d=f.informeDescriptivo||{},p=f.patientTypes||{},minor=d.ayudasMenores||{};
const minors=[...Object.entries(labels).map(([k,t])=>({tipo:t,numero:minor[k]?.presencia===false?0:minor[k]?.presencia===true?minor[k]?.numero:null})),...(d.ayudasMenoresAdicionales||[]).map(x=>({tipo:x.descripcion,numero:x.presencia===false?0:x.presencia===true?x.numero:null}))];
return {empresa:f.empresa||null,centro:f.centroTrabajo||null,direccion:f.direccion||null,unidades:forms.map(x=>x.unidad).filter(Boolean).join('; ')||null,camas_estudio:sum(forms.map(x=>x.camas)),habitaciones_estudio:sum(forms.map(x=>sum((x.roomTypes||[]).map(y=>y.units)))),camas:known(f.camas)?f.camas:null,habitaciones:sum((f.roomTypes||[]).map(x=>x.units)),tipos_habitaciones:list(f.roomTypes,'description','units'),banos_higiene:list(f.bathTypes,'description','units'),banos_wc:list(f.wcTypes,'description','units'),camas_regulables:list(f.camasRegulablesInforme,'descripcion','numero'),pacientes:sum([p.autonomo,p.colaborador,p.noColaborador,p.encamado]),nc:sum([p.noColaborador,p.encamado]),pc:known(p.colaborador)?p.colaborador:null,na:sum([p.colaborador,p.noColaborador,p.encamado]),listado_ayudas_mayores:list(d.equiposAyudaDetalle,'tipo','numero'),listado_ayudas_menores:list(minors,'tipo','numero'),horas_formacion:known(f.ff_horas_formacion)?f.ff_horas_formacion:null};
}
function resolve(t,v){const pending=[];const text=String(t||'').replace(/\{\{([a-z_]+)\}\}/g,(_,k)=>{if(v[k]==null){pending.push(k);return '[Pendiente: '+k+']';}return String(v[k]);});return {text,pending};}
window.MAPOTextTemplates={values,resolve};
})();