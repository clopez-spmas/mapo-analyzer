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
const wc=f.wheelchairs,types=[...(window.WHEELCHAIR_PREDEFINED||[]),...(window.WHEELCHAIR_COMMON||[]),...(wc?.custom||[])];const chairs=wc?.entries?Object.entries(wc.entries).map(([id,e])=>({tipo:types.find(t=>t.id===id)?.name||types.find(t=>t.id===id)?.label||id,numero:e.count})):null;
const entries=f.mobilizations?.entries;const routines=entries?['Mañana','Tarde','Noche'].map((label,i)=>label+': '+[['LTA','aidedTotal'],['LTM','manualTotal'],['LPA','aidedPartial'],['LPM','manualPartial']].map(([l,k])=>l+' '+Object.values(entries).reduce((a,e)=>a+Number(e[k]?.[i]||0),0)).join(', ')).join('\n'):null;
const schedule=f.workerSchedule, shifts=['morning','afternoon','night'], shiftNames=['Mañana','Tarde','Noche'];
const horarios=schedule?.shifts&&shifts.every(k=>schedule.shifts[k]?.start&&schedule.shifts[k]?.end)?shifts.map((k,i)=>shiftNames[i]+': '+schedule.shifts[k].start+'–'+schedule.shifts[k].end).join('; '):null;
const presence=f.presenceByShift;
const dotacion=presence&&shifts.every(k=>known(presence[k]))?shifts.map((k,i)=>shiftNames[i]+': '+presence[k]).join('; '):null;
return {horarios_turnos:horarios,dotacion_turnos:dotacion,op:known(f.op)?f.op:null,listado_sillas_ruedas:list(chairs,'tipo','numero'),movilizaciones_turnos:routines,empresa:f.empresa||null,centro:f.centroTrabajo||null,direccion:f.direccion||null,unidades:forms.map(x=>x.unidad).filter(Boolean).join('; ')||null,camas_estudio:sum(forms.map(x=>x.camas)),habitaciones_estudio:sum(forms.map(x=>sum((x.roomTypes||[]).map(y=>y.units)))),camas:known(f.camas)?f.camas:null,habitaciones:sum((f.roomTypes||[]).map(x=>x.units)),tipos_habitaciones:list(f.roomTypes,'description','units'),banos_higiene:list(f.bathTypes,'description','units'),banos_wc:list(f.wcTypes,'description','units'),camas_regulables:list(f.camasRegulablesInforme,'descripcion','numero'),pacientes:sum([p.autonomo,p.colaborador,p.noColaborador,p.encamado]),nc:sum([p.noColaborador,p.encamado]),pc:known(p.colaborador)?p.colaborador:null,na:sum([p.colaborador,p.noColaborador,p.encamado]),listado_ayudas_mayores:list(d.equiposAyudaDetalle,'tipo','numero'),listado_ayudas_menores:list(minors,'tipo','numero'),horas_formacion:known(f.ff_horas_formacion)?f.ff_horas_formacion:null};
}
function resolve(t,v){const pending=[];const text=String(t||'').replace(/\{\{([a-z_]+)\}\}/g,(_,k)=>{if(v[k]==null){pending.push(k);return '[Pendiente: '+k+']';}return String(v[k]);});return {text,pending};}
const cache=new Map();
async function load(key,kind){const path='plantillas_texto/'+key+'/'+kind+'.txt';if(!cache.has(path)){const response=await fetch(path,{cache:'no-cache'});if(!response.ok)throw Error('No se pudo cargar '+path);cache.set(path,await response.text());}return cache.get(path);}
function richEditor(area,onSave,variables){
 const wrapper=document.createElement('div'),bar=document.createElement('div'),edit=document.createElement('div');
 bar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
 edit.contentEditable='true';edit.setAttribute('role','textbox');edit.setAttribute('aria-multiline','true');edit.style.cssText='min-height:180px;border:1px solid #aab8c5;border-radius:6px;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere';
 function clean(html){const doc=new DOMParser().parseFromString(html,'text/html');const allowed=new Set(['B','STRONG','I','EM','P','DIV','BR','UL','OL','LI']);for(const e of [...doc.body.querySelectorAll('*')]){if(!allowed.has(e.tagName)){e.replaceWith(document.createTextNode(e.textContent||''));continue;}for(const a of [...e.attributes])e.removeAttribute(a.name);}return doc.body.innerHTML;}
 function sync(){area.value=edit.innerText;area.dataset.richHtml=clean(edit.innerHTML);onSave();}
 function setText(text,html){if(html)edit.innerHTML=clean(html);else edit.textContent=text||'';}
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='secondary';b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=fn;bar.append(b);}
 for(const [label,cmd] of [['Negrita','bold'],['Cursiva','italic'],['Viñetas','insertUnorderedList'],['Numeración','insertOrderedList'],['Deshacer','undo'],['Rehacer','redo']])button(label,()=>{edit.focus();document.execCommand(cmd,false,null);sync();});
 button('Ampliar',()=>{edit.style.minHeight=edit.style.minHeight==='420px'?'180px':'420px';});
 if(variables){const select=document.createElement('select');select.setAttribute('aria-label','Variable automática');select.append(new Option('Seleccionar variable',''));for(const k of Object.keys(variables))select.append(new Option(k,k));bar.append(select);button('Insertar variable',()=>{if(!select.value)return;edit.focus();document.execCommand('insertText',false,'{{'+select.value+'}}');sync();});}
 edit.addEventListener('input',sync);edit.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));sync();});
 area.hidden=true;wrapper.append(bar,edit);return {wrapper,setText};
}
function mount(host,key,f,legacyKey){
 const d=f.informeDescriptivo||(f.informeDescriptivo={}), records=d.textosModelo||(d.textosModelo={});
 const record=records[key]||(records[key]={texto:legacyKey?String(d[legacyKey]||''):'',revisado:false});
 const section=document.createElement('section');section.dataset.textTemplate=key;section.className='registry-card';section.style.marginTop='16px';
 const title=document.createElement('h3');title.textContent=key==='centro'?'Descripción general del centro':'Descripción complementaria';
 const mandatory=document.createElement('div');mandatory.style.cssText='white-space:pre-wrap;background:#f1f5fa;padding:12px;border-radius:6px;margin-bottom:12px';mandatory.textContent='Cargando datos protegidos…';
 const area=document.createElement('textarea');area.rows=10;area.style.width='100%';area.value=record.texto;
 const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Cargar texto modelo';
 const status=document.createElement('p');status.setAttribute('role','status');
 const check=document.createElement('input');check.type='checkbox';check.checked=!!record.revisado;
 const label=document.createElement('label');label.append(check,document.createTextNode(' Marcar texto como revisado'));
 function save(){record.texto=area.value;record.html=area.dataset.richHtml||'';record.revisado=false;check.checked=false;if(legacyKey)d[legacyKey]=area.value;}
 const rich=richEditor(area,save,values(f));rich.setText(record.texto,record.html);area.addEventListener('input',save);check.addEventListener('change',()=>record.revisado=check.checked);
 button.onclick=async()=>{try{const model=await load(key,'modelo');if(area.value.trim()){status.textContent='El campo contiene texto. Para conservarlo, el modelo se añadirá al final.';area.value+='\n\n'+model.trim();}else area.value=model.trim();rich.setText(area.value);area.dataset.richHtml='';save();}catch(e){status.textContent=e.message;}};
 section.append(title,mandatory,button,area,rich.wrapper,label,status);host.append(section);
 let mandatoryTemplate=null;function refresh(){if(mandatoryTemplate===null)return;const t=mandatoryTemplate;const forms=(window.MAPOMultiRoom?.state?.rooms||[]).map((r,i)=>i===window.MAPOMultiRoom.state.active?f:r.formData||{});const result=resolve(t,values(f,forms.length?forms:[f]));mandatory.textContent=result.text||'Sin contenido mínimo configurado.';mandatory.style.background=result.pending.length?'#fff3d6':'#f1f5fa';const signature=JSON.stringify(result);if(record.firma!==signature){record.revisado=false;check.checked=false;}record.firma=signature;}
 load(key,'obligatorio').then(t=>{mandatoryTemplate=t;refresh();}).catch(e=>{mandatory.textContent=e.message;});
 section.addEventListener('change',refresh);section.addEventListener('input',refresh);
 return section;
}
window.MAPOTextTemplates={values,resolve,load,mount,richEditor};
})();