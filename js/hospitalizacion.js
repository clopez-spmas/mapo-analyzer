/* Modelo guiado MAPO — preguntas de hospitalización. El cálculo pertenece exclusivamente a mapo_calculation_engine.js. */
window.HOSPITALIZACION_QUESTIONS = window.HOSPITALIZACION_QUESTIONS || {
  fs: [
    { id:'fs_elevadores', label:'¿Hay al menos 1 elevador utilizable por cada 8 pacientes no colaboradores (NC)?', help:'Cuente únicamente los elevadores utilizables para la elevación total. Compare su número con NC/8.', type:'yesno' },
    { id:'fs_camillas', label:'¿Hay al menos 1 camilla regulable por cada 8 pacientes NC y, cuando se utiliza para la transferencia cama-camilla, se acompaña de tabla, sábana deslizante, rollboard o equivalente?', help:'Contestar Sí/No únicamente en caso de valorar salas en hospitales. En el resto de situaciones, contestar No aplica', type:'yesno', allowNA:true },
    { id:'fs_camas3', label:'¿Las camas regulables en altura con 3 nodos están disponibles para el 100% de los pacientes de la unidad?', help:'La suficiencia se cumple si esta condición es cierta para toda la unidad.', type:'yesno' },
    { id:'fs_lta_total', label:'Número de levantamientos totales realizados con equipamiento de ayuda', help:'Incluya las tareas de levantamiento total realizadas con equipamiento de ayuda.', type:'number' },
    { id:'fs_st_total', label:'Número total de levantamientos totales evaluados', help:'Incluya todas las tareas de levantamiento total de pacientes consideradas en la evaluación.', type:'number' }
  ],
  fa: [
    { id:'fa_sabana', label:'¿Hay sábana o tabla deslizante disponible?', help:'La documentación exige la presencia de sábana o tabla deslizante como base de la suficiencia.', type:'yesno' },
    { id:'fa_dos', label:'¿Hay además al menos dos de las otras ayudas menores indicadas en la ficha?', help:'Considere, entre otras, rollbord, cinturón ergonómico, roller u otras ayudas indicadas en la ficha. La grúa de bipedestación/elevador de banda torácica se considera equivalente al cinturón ergonómico.', type:'yesno' },
    { id:'fa_camas3', label:'¿Todas las camas de la unidad son regulables en altura y tienen 3 nodos de articulación?', help:'Es la segunda vía de suficiencia: sábana/tabla deslizante + camas regulables en altura con 3 nodos para el 100% de los pacientes.', type:'yesno' },
    { id:'fa_lpa_total', label:'Número de levantamientos parciales realizados con equipamiento de ayuda', help:'Cuente los levantamientos parciales realizados con ayudas menores.', type:'number' },
    { id:'fa_sp_total', label:'Número total de levantamientos parciales evaluados', help:'Incluya todas las tareas de levantamiento parcial consideradas en la evaluación.', type:'number' }
  ],
  fc: [
    { id:'fc_sillas', label:'Número total de sillas de ruedas disponibles y utilizables', help:'Cuente las sillas disponibles para los pacientes de la unidad que pueden utilizarse para las movilizaciones.', type:'number' },
    { id:'fc_na', label:'Número de pacientes no autónomos (NA)', help:'NA corresponde a los pacientes no autónomos considerados por el método. En el cálculo hospitalario, NC + PC.', type:'number' },
    { id:'fc_pmsr', label:'Puntuación media de inadecuación de las sillas (PMSR)', help:'El programa calculará PMSR a partir de los tipos de silla y sus características puntuables. Esta casilla se mantiene solo como dato provisional y será sustituida por la ficha detallada de sillas.', type:'number' }
  ],
  famb: [
    { id:'famb_pmb', label:'Puntuación media de baños para la higiene del paciente (PMB)', help:'El programa calculará PMB a partir de los tipos de baño, unidades y características de inadecuación de la ficha.', type:'number' },
    { id:'famb_pmwc', label:'Puntuación media de baños con WC (PMWC)', help:'El programa calculará PMWC a partir de los tipos de baño, unidades y características de inadecuación de la ficha.', type:'number' },
    { id:'famb_pmh', label:'Puntuación media de habitaciones (PMH)', help:'El programa calculará PMH a partir de los tipos de habitación, unidades y características de inadecuación de la ficha.', type:'number' }
  ],
  ff: [
    { id:'ff_curso', label:'¿La formación fue un curso teórico-práctico de al menos 6 horas, organizado por el propio centro y con práctica específica en el uso de equipos de ayuda?', help:'La documentación define estas características como curso adecuado.', type:'yesno' },
    { id:'ff_cobertura', label:'¿Qué porcentaje de las personas trabajadoras que realizan manipulación de pacientes recibió el curso adecuado?', help:'Introduzca el porcentaje de plantilla cubierta por el curso adecuado.', type:'number' },
    { id:'ff_antiguedad', label:'¿La formación se realizó hace menos de 2 años respecto a esta evaluación?', help:'Si fue hace más de dos años, la documentación contempla la posibilidad de valorar la verificación de su eficacia.', type:'yesno' },
    { id:'ff_eficacia', label:'Si la formación tiene más de 2 años, ¿se ha verificado su eficacia?', help:'Solo se utiliza esta respuesta cuando la formación tiene más de dos años.', type:'yesno' },
    { id:'ff_informacion', label:'Si no existe curso adecuado, ¿se realizó al menos información/adiestramiento en el uso de equipos o se distribuyó material informativo al 90% de la plantilla y se verificó su eficacia?', help:'Esta es una condición específica que la documentación puntúa con FF=1.', type:'yesno' }
  ]
};

/* Formación: las respuestas de la ficha alimentan los criterios ya existentes del motor FF. */
(function(){
  'use strict';
  const qs=()=>HOSPITALIZACION_QUESTIONS.ff;
  const courseHelp='La formación debe ser teórico-práctica, con una duración mínima de 6 horas: 3 horas teóricas y 3 horas prácticas, dedicadas al uso de equipos de ayuda.';
  const isBool=v=>v===true||v===false;
  const number=v=>v==null||v===''||!Number.isFinite(Number(v))||Number(v)<0?null:Number(v);
  const count=v=>{const n=number(v);return Number.isSafeInteger(n)?n:null;};
  const total=f=>{
    const a=count(f.auxEnfermeria),b=count(f.auxGeriatria),c=count(f.otrosTrabajadoresMMP==null||f.otrosTrabajadoresMMP===''?0:f.otrosTrabajadoresMMP);
    return a===null||b===null||c===null?null:a+b+c;
  };
  const trainingFields=['ff_meses_formacion','ff_horas_formacion','ff_personas_formadas','ff_curso_caracteristicas'];
  function visible(id,f){
    if(trainingFields.includes(id))return f.ff_formacion_especifica===true;
    if(id==='ff_personas_informadas')return f.ff_material_informativo===true;
    if(id==='ff_personas_informadas_entrenadas')return f.ff_entrenamiento_equipos===true;
    if(id==='ff_evaluacion_eficacia')return f.ff_formacion_especifica===true||f.ff_entrenamiento_equipos===true||f.ff_material_informativo===true;
    return true;
  }
  function view(f){
    if(f.ff_formulario_v2===true)return f;
    const v={...f};
    // Un curso adecuado anterior sí demuestra que hubo formación; un curso no adecuado no demuestra su ausencia.
    if(f.ff_curso===true||['ff_personas_formadas','ff_horas_formacion','ff_meses_formacion'].some(k=>Number(f[k])>0))v.ff_formacion_especifica=true;
    if(f.ff_curso===true)v.ff_curso_caracteristicas=true;
    if(isBool(f.ff_eficacia))v.ff_evaluacion_eficacia=f.ff_eficacia;
    return v;
  }
  function getCriteria(f){
    const staff=total(f);
    if(!(staff>0))throw Error('Complete el total de personas que realizan MMP en Horarios de personal antes de calcular el factor formación.');
    for(const q of qs()){
      if(!visible(q.id,f))continue;
      if(q.type==='yesno'&&!isBool(f[q.id]))throw Error('Debe responder: '+q.label);
      if(q.type==='number'){
        const v=q.step==='1'?count(f[q.id]):number(f[q.id]);
        if(v===null)throw Error('Introduzca un número válido: '+q.label);
        if(['ff_personas_formadas','ff_personas_informadas','ff_personas_informadas_entrenadas'].includes(q.id)&&v>staff)throw Error('El número de personas no puede superar el total de personas que realizan MMP ('+staff+').');
      }
    }
    const trained=f.ff_formacion_especifica===true?Number(f.ff_personas_formadas):0;
    const material=f.ff_material_informativo===true?Number(f.ff_personas_informadas):0;
    const informed=f.ff_entrenamiento_equipos===true?Number(f.ff_personas_informadas_entrenadas):material;
    if(informed<material)throw Error('El total de personas informadas o entrenadas no puede ser menor que las que recibieron material informativo.');
    const coverage=100*trained/staff,infoCoverage=100*informed/staff;
    const efficacy=visible('ff_evaluacion_eficacia',f)&&f.ff_evaluacion_eficacia===true;
    return {staff,trained,informed,ff_curso:f.ff_formacion_especifica===true&&f.ff_curso_caracteristicas===true&&Number(f.ff_horas_formacion)>=6,ff_cobertura:coverage,ff_antiguedad:f.ff_formacion_especifica===true&&Number(f.ff_meses_formacion)<24,ff_eficacia:efficacy,ff_informacion:infoCoverage>=90&&efficacy,ff_cobertura_informacion:infoCoverage};
  }
  function sync(f,strict=false){
    if(f.ff_formulario_v2!==true)return true; // Estudios antiguos intactos hasta que el técnico revise la ficha.
    try{
      const {staff,trained,informed,...criteria}=getCriteria(f);
      Object.assign(f,criteria);
      return true;
    }catch(e){
      for(const k of ['ff_curso','ff_cobertura','ff_antiguedad','ff_eficacia','ff_informacion','ff_cobertura_informacion'])delete f[k];
      if(strict)throw e;
      return false;
    }
  }
  function render(f,renderQuestion){
    const v=view(f),items=qs().map(q=>'<div data-ff-question="'+q.id+'"'+(visible(q.id,v)?'':' hidden')+'>'+renderQuestion({...q,value:v[q.id],help:q.id==='ff_curso_caracteristicas'?courseHelp:q.help})+'</div>');
    return '<div id="ffQuestions"><h4>Formación</h4><div class="question-list">'+items.slice(0,5).join('')+'</div><h4>Información y entrenamiento</h4><div class="question-list">'+items.slice(5).join('')+'</div><p id="ffValidation" role="status" hidden></p></div>';
  }
  function read(host){
    const v={};
    for(const q of qs()){
      if(q.type==='yesno'){
        const el=host.querySelector('input[name="'+q.id+'"]:checked');
        if(el)v[q.id]=el.value==='yes';
      }else{
        const el=host.querySelector('#field_'+q.id);
        if(el&&el.value.trim()!=='')v[q.id]=Number(el.value);
      }
    }
    return v;
  }
  function capture(host,f,strict=false){
    if(!host?.querySelector('#ffQuestions'))return sync(f,strict);
    if(f.ff_formulario_v2!==true&&!strict)return true;
    const v=read(host);
    f.ff_formulario_v2=true;
    for(const q of qs()){
      if(visible(q.id,v)&&Object.hasOwn(v,q.id))f[q.id]=v[q.id];
      else delete f[q.id];
    }
    return sync(f,strict);
  }
  function bind(host,f){
    const box=host.querySelector('#ffQuestions');if(!box)return;
    const help=box.querySelector('[data-question-help="ff_curso_caracteristicas"]');
    if(help){help.setAttribute('aria-label','Ayuda sobre los requisitos de la formación');help.setAttribute('aria-haspopup','dialog');help.onclick=()=>window.MAPODialog.alert(courseHelp,'6 horas');}
    const update=(edited=false)=>{
      const v=read(host);
      for(const el of box.querySelectorAll('[data-ff-question]'))el.hidden=!visible(el.dataset.ffQuestion,v);
      const status=box.querySelector('#ffValidation');
      if(edited){f.ff_formulario_v2=true;capture(host,f,false);}
      let message='';
      if(!(total(f)>0))message='Complete el total de personas que realizan MMP en Horarios de personal.';
      else if(edited){try{getCriteria(f);}catch(e){message=e.message;}}
      status.textContent=message;status.hidden=!message;
    };
    box.querySelectorAll('input').forEach(el=>el.addEventListener(el.type==='radio'?'change':'input',()=>update(true)));
    update();
  }
  // La fuente de las preguntas es la ficha de hospitalización; no se modifican los criterios del motor.
  window.HOSPITALIZACION_QUESTIONS.ff=qs();
  window.MAPOFormation={total,getCriteria,sync,render,bind,capture,visible,view};
})();
