const {test,expect}=require('@playwright/test');
for(const units of [1,2]){
 test('Descripciones con '+units+' unidades',async({page},info)=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/'),{waitUntil:'load'});
  await page.waitForFunction(()=>window.MAPOTextTemplates && window.MAPOMultiRoom);
  await page.evaluate(n=>{
   const state=window.MAPOMultiRoom.state;
   state.rooms=Array.from({length:n},()=>({formData:{}}));state.active=0;
   const host=document.createElement('div');host.id='playwright-description';document.body.replaceChildren(host);
   const f={};const engine=window.MAPOTextTemplates;
   engine.mount(host,'centro',f);engine.mount(host,'unidad',f);
   engine.mount(host,'instalaciones',f);
  },units);
  const host=page.locator('#playwright-description');
  const center=host.locator('[data-text-template="'+(units===1?'centro_unico':'centro')+'"]');
  await expect(center).toHaveCount(1);
  await expect(host.locator('[data-text-template="unidad"]')).toHaveCount(units===1?0:1);
  const editor=center.locator('[contenteditable="true"]');
  await expect(editor).toBeEditable();
  await expect(editor).toContainText('Planta tercera');
  await expect(center.getByRole('button',{name:'Mostrar texto modelo',exact:true})).toHaveCount(0);
  await expect(center.getByText('Consultar texto automático del informe (datos del estudio). Este texto se incorporará al informe de forma automática',{exact:true})).toBeVisible();
  const help=center.getByRole('button',{name:'Ayuda sobre el texto modelo'});
  const message=center.getByText('Adapte el texto de ejemplo a la empresa evaluada.',{exact:true});
  await expect(message).toBeHidden();
  await help.click();await expect(message).toBeVisible();
  await help.click();await expect(message).toBeHidden();
  await expect(editor).toHaveText(/^Se trata de un edificio/);
  await expect(help).toHaveClass('help-trigger');
  await expect(message).toHaveClass('help-popover');
  await expect(help.locator('..')).toHaveClass('step-title-row');
  await expect(center.getByRole('button',{name:'Copiar texto modelo'})).toHaveCount(0);
  await expect(center.getByRole('button',{name:'Añadir texto modelo completo'})).toHaveCount(0);
  await expect(host.locator('[data-text-template="instalaciones"]').getByText('Consultar texto automático del informe (datos del estudio)',{exact:false})).toHaveCount(0);
  await page.screenshot({path:info.outputPath('descripciones.png'),fullPage:true});
  expect(errors).toEqual([]);
 });
}
test.use({screenshot:'only-on-failure',trace:'retain-on-failure'});

for(const units of [1,2]){
 test('Recorrido real con '+units+' unidades',async({page},info)=>{
  await page.goto((process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/'));
  await page.locator('[data-study="hospitalizacion"]').click();
  await page.locator('#roomCount').fill(String(units));
  for(let i=0;i<units;i++)await page.locator('[data-room-name="'+i+'"]').fill('Planta '+(i+1));
  await page.locator('#roomSetupNext').click();
 await expect(page.locator('.dashboard-card[data-dashboard-step]').nth(1)).toContainText('Descripción del centro');
 await expect(page.locator('.dashboard-card[data-dashboard-step]').nth(2)).toContainText('Instalaciones');
  await page.locator('.dashboard-card').filter({hasText:units===1?'Descripción del centro':'Descripción del centro y de la unidad'}).click();
  const center=page.locator('#formContainer [data-text-template="'+(units===1?'centro_unico':'centro')+'"]');
  await expect(center).toBeVisible();
  await expect(page.locator('#formContainer [data-text-template="unidad"]')).toHaveCount(units===1?0:1);
  if(units===2){await expect(center.getByRole('heading',{name:'Descripción general del centro'})).toBeVisible();await expect(page.locator('[data-text-template="unidad"]').getByRole('heading',{name:/Descripción específica de la unidad/})).toBeVisible();}
  const help=center.getByRole('button',{name:'Ayuda sobre el texto modelo'});
  const message=center.getByText('Adapte el texto de ejemplo a la empresa evaluada.',{exact:true});
  await expect(message).toBeHidden();
  await help.click();await expect(message).toBeVisible();
  await page.screenshot({path:info.outputPath('ayuda-real.png'),fullPage:true});
  await help.click();await expect(message).toBeHidden();
  const editor=center.locator('[contenteditable="true"]');
  await expect(editor).toHaveText(/^Se trata de un edificio/);
  await editor.fill('Descripción adaptada por el técnico');
  await page.locator('#directAccess').click();
  await page.locator('.dashboard-card').filter({hasText:units===1?'Descripción del centro':'Descripción del centro y de la unidad'}).click();
  await expect(editor).toHaveText('Descripción adaptada por el técnico');
  await page.screenshot({path:info.outputPath('modelo-real.png'),fullPage:true});
 });
}

for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]){
 test('Navegacion y aspecto '+viewport.width,async({page},info)=>{
  test.setTimeout(120000);
  await page.setViewportSize(viewport);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/'));
  await page.locator('[data-study="hospitalizacion"]').click();
  await page.locator('#roomCount').fill('1');
  await page.locator('[data-room-name="0"]').fill('Centro de prueba');
  await page.locator('#roomSetupNext').click();
  const cards=page.locator('.dashboard-card[data-dashboard-step]');
  await expect(cards.first()).toBeVisible();
  const count=await cards.count();
  for(let i=0;i<count;i++){
   await cards.nth(i).click();
   await expect(page.locator('#formContainer')).toBeVisible();
   await expect(page.locator('#formContainer .dashboard-grid')).toHaveCount(0);
   await expect(page.locator('#formContainer [data-partial-factor], #formContainer #bathPartialFamb')).toHaveCount(0);
   if(i===0){await expect(page.locator('#formContainer [data-text-template]')).toHaveCount(0);await expect(page.getByRole('button',{name:'Mostrar texto modelo',exact:true})).toHaveCount(0);}

   if(await page.locator('[data-patient-help="colaborador"]').count()){
    const expected={"colaborador":["Paciente que en las operaciones de movilización se levanta o se mueve sólo parcialmente.","Es aquel que conserva cierta capacidad motora que le permite participar activamente en su movilización, aunque requiere ayuda física del personal asistencial.","Paciente capaz de apoyar los pies y soportar parte de su peso durante una transferencia.","Paciente capaz de incorporarse parcialmente, pero que necesita ayuda para levantarse de la cama.","Paciente que puede utilizar sus extremidades superiores para ayudarse durante una transferencia."],"noColaborador":["Paciente que en las operaciones de movilización debe ser levantado completamente.","Es aquel que no puede proporcionar una ayuda física efectiva durante su movilización, por lo que requiere un levantamiento total por parte del personal asistencial o mediante equipos de ayuda.","Paciente encamado sin capacidad para sostener su propio peso.","Paciente con parálisis que impide colaborar físicamente en las transferencias.","Paciente que, debido a su deterioro cognitivo, no es capaz de colaborar de forma efectiva en la movilización."]};
    const grid=page.locator('.patient-five-grid');
    const cardLayout=()=>grid.locator(':scope > .patient-card').evaluateAll(cards=>cards.map(e=>[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight]));
    const original=await cardLayout();
    for(const [id,copy] of Object.entries(expected)){
     const trigger=page.locator('[data-patient-help="'+id+'"]');
     const box=page.locator('#patientHelp_'+id);
     await expect(box).toBeHidden();
     await trigger.click();
     await expect(box).toBeVisible();
     expect(await box.evaluate(e=>e.matches(':modal'))).toBeTruthy();
     expect(await cardLayout()).toEqual(original);
     const bounds=await box.boundingBox();
     expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.y).toBeGreaterThanOrEqual(0);
     expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width+1);expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height+1);
     await expect(box.locator('p')).toHaveText(copy.slice(0,2));
     await expect(box.locator('strong')).toHaveText('Ejemplos:');
     await expect(box.locator('li')).toHaveText(copy.slice(2));
     await page.screenshot({path:info.outputPath('pacientes-ayuda-'+id+'.png'),fullPage:true});
     if(id==='colaborador')await box.getByRole('button',{name:'Cerrar ayuda'}).click();else await page.keyboard.press('Escape');
     await expect(box).toBeHidden();expect(await cardLayout()).toEqual(original);
    }
    for(const [triggerId,boxId] of [['[data-patient-general]','patientGeneralHelp'],['[data-patient-help="autonomo"]','patientHelp_autonomo']]){
     const box=page.locator('#'+boxId);
     await page.locator(triggerId).click();await expect(box).toBeVisible();
     expect(await cardLayout()).toEqual(original);
     await box.getByRole('button',{name:'Cerrar ayuda'}).click();await expect(box).toBeHidden();
    }
   }
   const descriptive=page.locator('#formContainer [data-text-template]');
   for(const section of await descriptive.all()){
    const key=await section.getAttribute('data-text-template');
    await expect(section.locator(':scope > h3')).toHaveCount(0);
    if(key==='centro_unico'||key==='frecuencia'){
     const details=section.locator('details').filter({hasText:'Consultar texto automático del informe'});
     await expect(details).toBeVisible();
     await expect(details).not.toHaveAttribute('open','');
    }else{
     await expect(section.getByRole('heading',{name:'Complete este apartado. El texto introducido se incorporará automáticamente al informe Word.'})).toBeVisible();
     await expect(section.locator('details').filter({hasText:'Consultar texto automático del informe'})).toHaveCount(0);
    }
   }
   const helps=page.getByRole('button',{name:'Ayuda sobre el texto modelo',exact:true});
   for(let j=0;j<await helps.count();j++){
    const h=helps.nth(j);if(!await h.isVisible())continue;
    const message=h.locator('..').getByText('Adapte el texto de ejemplo a la empresa evaluada.',{exact:true});
    await expect(message).toBeHidden();
    await h.click();await expect(message).toBeVisible();
    await page.screenshot({path:info.outputPath('ayuda-modulo-'+i+'-'+j+'.png'),fullPage:true});
    await h.click();await expect(message).toBeHidden();
   }
   await page.screenshot({path:info.outputPath('modulo-'+i+'.png'),fullPage:true});
   await page.locator('#directAccess').click();
   await expect(cards.first()).toBeVisible();
  }
  await cards.filter({hasText:'Descripción del centro'}).click();
  const center=page.locator('[data-text-template="centro_unico"]');
  const help=center.getByRole('button',{name:'Ayuda sobre el texto modelo'});
  await help.click();
  const model=center.locator('.help-popover').filter({hasText:'Adapte el texto de ejemplo a la empresa evaluada.'});
  const standard=page.locator('#reportHelpBox');
  await expect(model).toBeVisible();
  const properties=['backgroundColor','color','fontFamily','fontSize','borderRadius','padding','boxShadow','position'];
  const styles=async loc=>loc.evaluate((el,props)=>Object.fromEntries(props.map(p=>[p,getComputedStyle(el)[p]])),properties);
  expect(await styles(model)).toEqual(await styles(standard));
  const box=await model.boundingBox();
  expect(box.width).toBeGreaterThan(0);
  expect(box.x).toBeGreaterThanOrEqual(-1);
  expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
  await page.screenshot({path:info.outputPath('ayuda-visual.png'),fullPage:true});
  await help.click();
  await expect(center.locator('[contenteditable="true"]')).toContainText('Planta tercera');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  expect(errors).toEqual([]);
 });
}

test('Instalaciones: fotografia y pie en columnas',async({page},info)=>{
 await page.goto((process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/'));
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro de prueba');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card').filter({hasText:'Instalaciones'}).click();
 const section=page.locator('[data-text-template="instalaciones"]');
 const empty=section.locator('[data-photo-empty]');
 await expect(empty).toBeVisible();
 await expect(empty.getByRole('button',{name:'Seleccionar o arrastrar imagen'})).toBeVisible();
 await expect(empty.getByRole('textbox')).toHaveAttribute('placeholder','+ Introducir texto explicativo de la foto');
 const left=await empty.locator('[data-photo-image]').boundingBox(),right=await empty.locator('[data-photo-caption]').boundingBox();
 expect(left.x+left.width).toBeLessThanOrEqual(right.x+1);
 const field=empty.getByRole('textbox');
 await expect.poll(async()=>{const a=await empty.locator('[data-photo-image]').boundingBox(),b=await field.boundingBox();return Math.abs(a.height-b.height)<3&&Math.abs(a.width-b.width)<3;}).toBeTruthy();
 const initial=(await field.boundingBox()).height;
 await field.fill(Array(30).fill('Descripción de las instalaciones y espacio disponible.').join('\n'));
 await expect.poll(async()=>(await field.boundingBox()).height).toBeGreaterThan(initial);
 await expect.poll(()=>field.evaluate(e=>e.scrollHeight<=e.clientHeight+1)).toBeTruthy();
 await field.fill('Pie antes de cargar');
 await page.screenshot({path:info.outputPath('instalaciones-sin-fotos.png'),fullPage:true});
 let dialogs=0;page.on('filechooser',()=>dialogs++);
 await section.getByRole('button',{name:'+ Añadir fotografía',exact:true}).click();
 const row=section.locator('[data-photo-row]').first();
 await expect(row).toBeVisible();
 await expect(row.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Pie antes de cargar');
 await expect(row.locator('img')).toHaveCount(0);
 expect(dialogs).toBe(0);
 const chooser=page.waitForEvent('filechooser');
 await row.getByRole('button',{name:'Seleccionar o arrastrar imagen'}).click();
 await (await chooser).setFiles({name:'prueba.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')});
 await expect(row.locator('img')).toBeVisible();
 await expect(row.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Pie antes de cargar');
 await row.getByRole('textbox',{name:'Pie de foto'}).fill('Fotografía de prueba');
 const a=await row.locator('[data-photo-image]').boundingBox(),b=await row.locator('[data-photo-caption]').boundingBox();
 expect(a.x+a.width).toBeLessThanOrEqual(b.x+1);
 expect(Math.abs(a.y-b.y)).toBeLessThan(2);
 const aligned=async()=>{const a=await row.locator('.mapo-photo-image-actions').boundingBox(),b=await row.getByRole('button',{name:'Eliminar fila'}).boundingBox();return Math.abs(a.y-b.y)<2&&Math.abs(a.width-b.width)<2;};
 await expect.poll(aligned).toBeTruthy();
 const caption=row.getByRole('textbox',{name:'Pie de foto'});
 const h=(await caption.boundingBox()).height;
 await caption.fill(Array(40).fill('Descripción extensa de las instalaciones.').join('\n'));
 await expect.poll(async()=>(await caption.boundingBox()).height).toBeGreaterThan(h);
 await expect.poll(aligned).toBeTruthy();
 await page.screenshot({path:info.outputPath('instalaciones-fotos.png'),fullPage:true});
 await section.getByRole('button',{name:'+ Añadir fotografía',exact:true}).click();
 const allRows=section.locator('[data-photo-row]'),second=allRows.nth(1);
 await expect(allRows).toHaveCount(2);
 await expect(second.getByRole('button',{name:'Seleccionar o arrastrar imagen'})).toBeVisible();
 expect(dialogs).toBe(1);
 await second.getByRole('textbox',{name:'Pie de foto'}).fill('Segunda fila pendiente');
 await page.locator('#directAccess').click();
 await page.locator('.dashboard-card').filter({hasText:'Instalaciones'}).click();
 await expect(allRows).toHaveCount(2);
 await expect(second.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Segunda fila pendiente');
 const saved=await caption.inputValue();
 await row.getByRole('button',{name:'Quitar imagen'}).click();
 await expect(row.locator('img')).toHaveCount(0);
 await expect(caption).toHaveValue(saved);
 await second.getByRole('button',{name:'Eliminar fila'}).click();
 await page.getByRole('dialog',{name:'Confirmación'}).getByRole('button',{name:'Aceptar'}).click();
 await expect(allRows).toHaveCount(1);
 await expect(caption).toHaveValue(saved);
});

test('Otras personas MMP: blanco inicial y cero explícito',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card').filter({hasText:'Personas trabajadoras que realizan MMP'}).click();
 const f=page.locator('#field_otrosTrabajadoresMMP');
 await expect(f).toHaveValue('');
 await f.fill('0'); await f.blur(); await expect(f).toHaveValue('0');
 await f.fill(''); await f.blur(); await expect(f).toHaveValue('');
 await page.locator('[data-page="partial"]').click(); await expect(f).toHaveValue('');
});

test('Perfiles de pacientes: selección múltiple y persistencia',async({page},info)=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro');
 await page.locator('#roomSetupNext').click();
 const patients=page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:/^Pacientes$/})});
 await patients.click();
 const profile=page.getByRole('group',{name:'Perfil de los pacientes'});
 await expect(profile.getByRole('checkbox')).toHaveCount(10);
 await expect(profile.locator('input:checked')).toHaveCount(0);
 await expect(profile.getByRole('textbox')).toBeVisible();
 await expect(profile.getByRole('textbox')).toBeEditable();
 await expect(profile.getByRole('textbox')).toHaveValue('');
 const otherLabel=profile.getByRole('checkbox',{name:'Otros (especificar).'});
 const otherField=profile.getByRole('textbox');
 const otherBox=await otherLabel.boundingBox(),textBox=await otherField.boundingBox();
 expect(textBox.x).toBeGreaterThan(otherBox.x);expect(Math.abs((textBox.y+textBox.height/2)-(otherBox.y+otherBox.height/2))).toBeLessThan(3);
 const nc=page.locator('.patient-card').filter({has:page.getByRole('heading',{name:'No colaborador',exact:true})});
 await expect(page.locator('[data-patient="encamado"]')).toHaveCount(0);
 const a=await nc.boundingBox(),b=await profile.boundingBox();
 expect(Math.abs(a.y-b.y)).toBeLessThan(2);expect(b.x).toBeGreaterThan(a.x);
 await page.locator('[data-patient="noColaborador"]').fill('5');
 await page.locator('[data-patient="colaborador"]').fill('4');
 await profile.getByRole('checkbox',{name:'Residente con hemiplejia.'}).check();
 await profile.getByRole('checkbox',{name:'Residente con obesidad.'}).check();
 await profile.getByRole('textbox').fill('Otros perfiles de prueba');
 await expect(otherLabel).toBeChecked();
 await expect(profile.locator('input:checked')).toHaveCount(3);
 expect(await page.evaluate(()=>[window.formData.nc,window.formData.pc,window.formData.na])).toEqual([5,4,9]);
 await page.screenshot({path:info.outputPath('perfil-pacientes.png'),fullPage:true});
 await page.locator('#directAccess').click();
 await patients.click();
 await expect(profile.getByRole('checkbox',{name:'Residente con hemiplejia.'})).toBeChecked();
 await expect(profile.getByRole('checkbox',{name:'Residente con obesidad.'})).toBeChecked();
 await expect(profile.getByRole('textbox')).toHaveValue('Otros perfiles de prueba');
 await profile.getByRole('checkbox',{name:'Otros (especificar).'}).uncheck();
 await expect(profile.getByRole('textbox')).toBeVisible();
 await expect(profile.getByRole('textbox')).toHaveValue('Otros perfiles de prueba');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});

test('Versión publicada: recupera HTML antiguo automáticamente',async({page})=>{
 const base=process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/';
 const response=await page.request.get(new URL('version.json',base).href);
 expect(response.ok()).toBeTruthy();
 const {version}=await response.json();
 expect(version).toMatch(/^[a-f0-9]{40}$/);
 let simulated=false;
 await page.route('**/*',async route=>{
  const request=route.request();
  if(!simulated&&request.isNavigationRequest()&&request.url()===base){
   simulated=true;
   const response=await route.fetch();
   const body=(await response.text()).replace('name="mapo-version" content="'+version+'"','name="mapo-version" content="'+'0'.repeat(40)+'"');
   await route.fulfill({response,body});
  }else await route.continue();
 });
 await page.goto(base);
 await expect.poll(()=>new URL(page.url()).searchParams.get('mapo_v')).toBe(version);
 await expect(page.locator('[data-study="hospitalizacion"]')).toBeVisible();
 expect(simulated).toBeTruthy();
 await expect(page.locator('meta[name="mapo-version"]')).toHaveAttribute('content',version);
 const assets=await page.locator('script[src^="js/"],link[href^="css/"]').evaluateAll(els=>els.map(e=>new URL(e.src||e.href).searchParams.get('v')));
 expect(assets.length).toBeGreaterThan(30);
 expect(assets.every(v=>v===version)).toBeTruthy();
 await page.locator('[data-study="hospitalizacion"]').click();
 await expect(page.locator('#roomCount')).toBeVisible();
});

test('Descripción automática: omitir exclusivamente ceros y conservar datos pendientes y positivos',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.waitForFunction(()=>window.MAPOTextTemplates);
 const result=await page.evaluate(async()=>{
  const engine=window.MAPOTextTemplates;
  const f={empresa:'Prueba',centroTrabajo:'Residencia',direccion:'Dirección',unidad:'Unidad A',camas:10,roomTypes:[{units:0}],auxEnfermeria:14,auxGeriatria:0,otrosTrabajadoresMMP:0,patientTypes:{autonomo:7,colaborador:3,noColaborador:0,encamado:0},workerSchedule:{shifts:{morning:{start:'07:00',end:'15:00'},afternoon:{start:'15:00',end:'23:00'},night:{start:'23:00',end:'07:00'}},full:[{start:'07:00',end:'15:00',people:14}],partial:[]}};
  const resolve=async(key,form,forms=[form])=>engine.resolve(engine.splitTemplate(await engine.load(key,'obligatorio')).before,engine.values(form,forms));
  const unknown={...f,workerSchedule:{...f.workerSchedule,partial:undefined}};
  const positive={...f,roomTypes:[{units:5}],patientTypes:{autonomo:7,colaborador:0,noColaborador:3,encamado:0},workerSchedule:{...f.workerSchedule,partial:[{people:2}]}};
  const empty={...f,auxEnfermeria:0,camas:0,patientTypes:{autonomo:0,colaborador:0,noColaborador:0,encamado:0},workerSchedule:{...f.workerSchedule,full:[]}};
  return {single:await resolve('centro_unico',f),unit:await resolve('unidad',f,[f,positive]),center:await resolve('centro',f,[f,positive]),unknown:await resolve('centro_unico',unknown),positive:await resolve('centro_unico',positive),empty:await resolve('centro_unico',empty),manual:engine.resolve('Hay {{personal_jornada_parcial}} personas a jornada parcial.',engine.values(f)).text};
 });
 for(const key of ['single','unit']){
  expect(result[key].text).toContain('14 personas trabajadoras a jornada completa.');
  expect(result[key].text).not.toContain('personas trabajadoras a jornada parcial.');
  expect(result[key].text).toContain('Se registran 3 residentes parcialmente colaboradores (PC).');
  expect(result[key].text).not.toContain('residentes no colaboradores (NC).');
  expect(result[key].text).not.toContain('[[OMITIR_SI_CERO');
  expect(result[key].pending).not.toContain('personal_jornada_parcial');
 }
 expect(result.single.text).toContain('El centro cuenta con 10 camas.');
 expect(result.single.text).not.toContain('0 habitaciones.');
 expect(result.single.text).not.toContain('El conjunto de las unidades evaluadas dispone');
 expect(result.center.text).toContain('5 habitaciones.');
 expect(result.center.text).toContain('20 camas.');
 expect(result.center.text).toContain('28 personas trabajadoras');
 expect(result.unknown.text).toContain('[Pendiente: personal_jornada_parcial]');
 expect(result.unknown.pending).toContain('personal_jornada_parcial');
 expect(result.positive.text).toContain('2 personas trabajadoras a jornada parcial.');
 expect(result.positive.text).toContain('Se registran 3 residentes no colaboradores (NC).');
 expect(result.positive.text).not.toContain('residentes parcialmente colaboradores (PC).');
 for(const phrase of ['personas trabajadoras en diferentes turnos.','personas trabajadoras a jornada completa.','personas trabajadoras a jornada parcial.','personas, a fecha de la toma de datos.','son no autónomos (NA).','residentes no colaboradores (NC).','residentes parcialmente colaboradores (PC).',' habitaciones.',' camas.'])expect(result.empty.text).not.toContain(phrase);
 expect(result.manual).toBe('Hay 0 personas a jornada parcial.');
});

test('Descripción del centro: ignorar filas de habitaciones totalmente vacías, nunca datos pendientes',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.waitForFunction(()=>window.MAPOTextTemplates);
 const result=await page.evaluate(async()=>{
  const e=window.MAPOTextTemplates;
  const blank={description:'',units:'',observations:'',bedHeight:'',sideRails:'',doorWidth:'',noWheels:''};
  const counts=[11,22,3,1,4,2,1,4,2,2,1,1,6,2];
  const rooms=counts.map((units,i)=>({description:'Tipo '+(i+1),units,between:false,foot:false,bedSection:false,underbed:false,chairHeight:false}));
  const f={roomTypes:[...rooms,blank]};
  const a=e.values(f);
  const c=e.values(f,[f,{roomTypes:[{description:'Individual',units:3},{}]}]);
  const pending=e.values({...f,roomTypes:[...rooms,{description:'Habitación pendiente',units:''}]});
  const pendingCriterion=e.values({...f,roomTypes:[...rooms,{...blank,between:false}]});
  const missing=e.values({roomTypes:[blank,{}]});
  const zero=e.values({roomTypes:[{units:0},blank]});
  const template=await e.load('centro','obligatorio');
  const resolved=e.resolve(template,a);
  const validation=await e.validate([f]);
  return {count:a.habitaciones,total:a.habitaciones_estudio,types:a.tipos_habitaciones,deficiencies:a.deficiencias_habitaciones,multi:c.habitaciones_estudio,pending:pending.habitaciones_estudio,pendingCriterion:pendingCriterion.habitaciones_estudio,missing:missing.habitaciones_estudio,zero:zero.habitaciones_estudio,resolved,errors:validation.errors};
 });
 expect(result.count).toBe(62);
 expect(result.total).toBe(62);
 expect(result.types).toContain('11 × Tipo 1');
 expect(result.deficiencies).toContain('Tipo 14 (2)');
 expect(result.multi).toBe(65);
 expect(result.pending).toBeNull();
 expect(result.pendingCriterion).toBeNull();
 expect(result.missing).toBeNull();
 expect(result.zero).toBe(0);
 expect(result.resolved.text).toContain('62 habitaciones.');
 expect(result.resolved.pending).not.toContain('habitaciones_estudio');
 expect(result.errors.some(x=>x.variable==='habitaciones_estudio')).toBe(false);
});

test('Informe Word: patologías seleccionadas y aislamiento por unidad',async({page})=>{
 test.setTimeout(120000);
 await page.route('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',route=>route.fulfill({path:require.resolve('jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.waitForFunction(()=>window.MAPOWordGenerator&&window.JSZip);
 const result=await page.evaluate(async()=>{
  const tpl=await (await fetch('plantillas/MAPO_Hospitalizacion.docx')).arrayBuffer();
  const base={empresa:'Prueba',centroTrabajo:'Residencia de prueba',direccion:'Dirección de prueba',camas:10,nc:2,pc:3,na:5,op:4,patientTypes:{autonomo:5,colaborador:3,noColaborador:2,encamado:0}};
  const a={...base,unidad:'Unidad A',auxEnfermeria:14,auxGeriatria:0,workerSchedule:{full:[{start:'07:00',end:'15:00',people:14}],partial:[]},patientProfiles:{selected:['hemiplejia','demencia','otros'],other:'Parkinson & otras condiciones <prueba>'}};
  const b={...base,unidad:'Unidad B',workerSchedule:{full:[],partial:[{start:'09:00',end:'13:00',people:2}]},patientProfiles:{selected:['fracturas'],other:'No debe aparecer'}};
  const kinds=['manualTotal','manualPartial','aidedTotal','aidedPartial'];
  const values=n=>Object.fromEntries(kinds.map((k,j)=>[k,[n+j,n+j+1,n+j+2]]));
  a.mobilizations={entries:Object.fromEntries(window.HOSPITALIZATION_MOBILIZATIONS.map((x,i)=>[x.id,values(i+1)])),custom:[{id:'custom_legacy',name:'Transferencia adicional',category:'aidedTotal'},{id:'custom_same',name:'TRANSFERENCIA ADICIONAL',category:'manualPartial'}]};
  Object.assign(a.mobilizations.entries,{custom_legacy:values(16),custom_same:values(17),move_up_bed:values(18)});
  b.mobilizations={entries:{reposition_chair:values(2)},custom:[]};
  const canvas=document.createElement('canvas');canvas.width=2;canvas.height=2;
  const image=canvas.toDataURL('image/jpeg');
  a.informeDescriptivo={textosModelo:{
   instalaciones:{fotos:[{imagen:image,pie:'Foto válida instalaciones'},{imagen:'',pie:'Pie pendiente sin imagen'}]},
   menores:{fotos:[{imagen:'',pie:''}]},
   sillas:{fotos:[{imagen:'',pie:'Borrador sillas'}]}
  }};
  const r={mapo:1,fs:1,fa:1,fc:1,famb:1,ff:1,nivel:'Irrelevante',details:{pmb:0,pmwc:0,pmh:0,pmamb:0}};
  async function paragraphs(form,forms){
   const blob=await window.MAPOWordGenerator.generate(tpl,{form,result:r},false,forms);
   const zip=await JSZip.loadAsync(blob);
   const xml=await zip.file('word/document.xml').async('string');
   const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
   const doc=new DOMParser().parseFromString(xml,'application/xml');
   if(doc.querySelector('parsererror'))throw Error('XML de Word no válido');
   if(form.mobilizations){
    const direct=(node,name)=>Array.from(node?.children||[]).filter(e=>e.localName===name&&e.namespaceURI===ns);
    const text=node=>Array.from(node.getElementsByTagNameNS(ns,'t')).map(e=>e.textContent).join('');
    const tables=Array.from(doc.getElementsByTagNameNS(ns,'tbl')).map(table=>direct(table,'tr').map(row=>direct(row,'tc').map(text)));
    const sums=kinds.map(k=>[0,1,2].map(shift=>Object.values(form.mobilizations.entries).reduce((n,e)=>n+Number(e[k]?.[shift]||0),0)));
    const totals=sums.map(v=>v.reduce((n,x)=>n+x,0));
    const engine=window.MAPOCalculationEngine.taskTotalsFrom(form);
    const equal=(actual,expected,label)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(label+': '+JSON.stringify(actual)+' != '+JSON.stringify(expected));};
    equal(totals,[engine.st-engine.lta,engine.sp-engine.lpa,engine.lta,engine.lpa],'Motor MAPO');
    for(const [label,i,start] of [['Total de LTM y LPM',0,4],['Total de LTA y LPA',2,3]]){
     const rows=tables.find(table=>table.some(row=>row[0]===label));
     if(!rows)throw Error('Falta tabla '+label);
     const end=rows.findIndex(row=>row[0]==='Total por turno');
     const expected=[...sums[i],...sums[i+1]];
     equal(rows[end].slice(1).map(Number),expected,label+' por turno');
     equal(Array.from({length:6},(_,j)=>rows.slice(start,end).reduce((n,row)=>n+Number(row[j+1]),0)),expected,label+' suma de filas');
     const total=rows.find(row=>row[0]===label),parse=v=>Number(v.replace(/\./g,'').replace(',','.'));
     equal([parse(total[2]),parse(total[4])],[totals[i],totals[i+1]],label+' total');
     for(const id of ['bed_shower','shower_bed','wheelchair_armchair','armchair_wheelchair','reposition_chair','sit_edge']){
      if(!form.mobilizations.entries[id])continue;
      const name=window.HOSPITALIZATION_MOBILIZATIONS.find(x=>x.id===id).name;
      equal(rows.filter(row=>row[0]===name).length,1,name+' '+label);
     }
    }
   }
   return Array.from(doc.getElementsByTagNameNS(ns,'p')).map(p=>Array.from(p.getElementsByTagNameNS(ns,'t')).map(e=>e.textContent).join(''));
  }
  return {single:await paragraphs(a,[a]),a:await paragraphs(a,[a,b]),b:await paragraphs(b,[a,b]),empty:await paragraphs({...base,unidad:'Unidad C'},[{...base}])};
 });
 const singleIntro='En la residencia se atiende a personas con diversas patologías:',unitIntro='En la unidad se atiende a personas con diversas patologías:';
 const selected=['• Residentes con hemiplejia.','• Residentes con demencia o deterioro cognitivo.','• Otros: Parkinson & otras condiciones <prueba>'];
 for(const [doc,intro] of [[result.single,singleIntro],[result.a,unitIntro]]){
  const pos=doc.indexOf(intro);expect(pos).toBeGreaterThan(-1);
  expect(doc.slice(pos+1,pos+4)).toEqual(selected);
  expect(doc).not.toContain('• Residentes con fracturas.');
  expect(doc.filter(t=>t===intro)).toHaveLength(1);
 }
 const pos=result.b.indexOf(unitIntro);expect(pos).toBeGreaterThan(-1);
 expect(result.b[pos+1]).toBe('• Residentes con fracturas.');
 expect(result.b).not.toContain(selected[0]);expect(result.b.join(' ')).not.toContain('No debe aparecer');
 expect(result.empty).not.toContain(singleIntro);
 expect(result.single.join(' ')).toContain('14 personas trabajadoras a jornada completa.');
 expect(result.single.join(' ')).not.toContain('personas trabajadoras a jornada parcial.');
 expect(result.a.join(' ')).not.toContain('personas trabajadoras a jornada parcial.');
 expect(result.b.join(' ')).toContain('2 personas trabajadoras a jornada parcial.');
 for(const doc of [result.single,result.a]){
  expect(doc).toContain('Foto válida instalaciones');
  expect(doc.join(' ')).not.toContain('Pie pendiente sin imagen');
  expect(doc.join(' ')).not.toContain('Borrador sillas');
  expect(doc.join(' ')).not.toContain('MAPOPHOTO_');
 }
 expect(result.b).not.toContain('Foto válida instalaciones');
});

test('Word: todas las galerías con la misma tabla Descripción y Fotografía',async({page})=>{
 test.setTimeout(120000);
 await page.route('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',route=>route.fulfill({path:require.resolve('jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.waitForFunction(()=>window.MAPOWordGenerator&&window.JSZip);
 const result=await page.evaluate(async()=>{
  const tpl=await (await fetch('plantillas/MAPO_Hospitalizacion.docx')).arrayBuffer();
  const image=(width,height)=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const c=canvas.getContext('2d');c.fillStyle='#135f92';c.fillRect(0,0,width,height);return canvas.toDataURL('image/jpeg');};
  const portrait=image(60,80),landscape=image(80,40);
  const a={empresa:'Prueba',centroTrabajo:'Residencia de prueba',direccion:'Dirección de prueba',unidad:'Unidad A',camas:10,nc:2,pc:3,na:5,op:4,patientTypes:{autonomo:5,colaborador:3,noColaborador:2,encamado:0},informeDescriptivo:{
   equipos:[{modelo:'Grúa modelo A',imagen:portrait},{modelo:'Equipo pendiente de foto',imagen:''}],
   textosModelo:{
    instalaciones:{fotos:[{imagen:portrait,pie:'Pasillo & puerta\nDetalle'},{imagen:landscape,pie:'Baño panorámico'},{imagen:'',pie:'Pie pendiente sin imagen'}]},
    equipos:{fotos:[{imagen:landscape,pie:'Foto complementaria de equipo'}]},
    menores:{fotos:[{imagen:portrait,pie:'Sábana deslizante'}]},
    sillas:{fotos:[{imagen:landscape,pie:'Silla de ruedas'}]}
   }
  }};
  const b={...a,unidad:'Unidad B',informeDescriptivo:{textosModelo:{instalaciones:{fotos:[{imagen:'',pie:'Sin imagen en B'}]}}}};
  const r={mapo:1,fs:1,fa:1,fc:1,famb:1,ff:1,nivel:'Irrelevante',details:{pmb:0,pmwc:0,pmh:0,pmamb:0}};
  const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',drawing='http://schemas.openxmlformats.org/drawingml/2006/main',relationship='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  async function inspect(form,forms){
   const blob=await window.MAPOWordGenerator.generate(tpl,{form,result:r},forms.length>1,forms);
   const zip=await JSZip.loadAsync(blob),parser=new DOMParser();
   const doc=parser.parseFromString(await zip.file('word/document.xml').async('string'),'application/xml');
   const rels=parser.parseFromString(await zip.file('word/_rels/document.xml.rels').async('string'),'application/xml');
   if(doc.querySelector('parsererror')||rels.querySelector('parsererror'))throw Error('XML inválido');
   const relMap=new Map(Array.from(rels.getElementsByTagNameNS('*','Relationship')).map(e=>[e.getAttribute('Id'),e.getAttribute('Target')]));
   const direct=(node,name)=>Array.from(node?.children||[]).filter(e=>e.localName===name&&e.namespaceURI===ns);
   const all=(node,name)=>Array.from(node.getElementsByTagNameNS(ns,name));
   const text=node=>all(node,'t').map(e=>e.textContent).join('\n');
   const tables=all(doc,'tbl').flatMap(table=>{
    const rows=direct(table,'tr'),header=direct(rows[0],'tc');
    if(header.map(text).join('|')!=='Descripción|Fotografía')return [];
    return [{
     headers:header.map(text),
     colors:header.map(c=>[all(c,'shd')[0]?.getAttributeNS(ns,'fill'),all(c,'color')[0]?.getAttributeNS(ns,'val')]),
     widths:all(table,'gridCol').map(el=>el.getAttributeNS(ns,'w')),
     fixed:all(table,'tblLayout')[0]?.getAttributeNS(ns,'type'),
     repeat:all(rows[0],'tblHeader').length===1,
     rows:rows.slice(1).map(row=>{
      const cells=direct(row,'tc'),left=cells[0],right=cells[1];
      const extent=right.getElementsByTagNameNS(wp,'extent')[0],blip=right.getElementsByTagNameNS(drawing,'blip')[0];
      const target=relMap.get(blip?.getAttributeNS(relationship,'embed'));
      return {columns:cells.length,description:text(left),rightText:text(right),leftDrawings:all(left,'drawing').length,rightDrawings:all(right,'drawing').length,noSplit:all(row,'cantSplit').length===1,
       align:cells.map(c=>all(c,'vAlign')[0]?.getAttributeNS(ns,'val')),
       width:extent?Number(extent.getAttribute('cx')):null,height:extent?Number(extent.getAttribute('cy')):null,media:target?!!zip.file('word/'+target):false};
     })
    }];
   });
   return {tables,documentText:text(doc)};
  }
  return {single:await inspect(a,[a]),multiA:await inspect(a,[a,b]),multiB:await inspect(b,[a,b])};
 });
 const expected=['Pasillo & puerta\nDetalle','Baño panorámico','Grúa modelo A','Equipo pendiente de foto','Foto complementaria de equipo','Sábana deslizante','Silla de ruedas'];
 for(const rendered of [result.single,result.multiA]){
  expect(rendered.tables).toHaveLength(5);
  for(const table of rendered.tables){
   expect(table.headers).toEqual(['Descripción','Fotografía']);
   expect(table.colors).toEqual([['194986','FFFFFF'],['194986','FFFFFF']]);
   expect(table.widths).toEqual(['4400','4400']);
   expect(table.fixed).toBe('fixed');expect(table.repeat).toBe(true);
  }
  const rows=rendered.tables.flatMap(t=>t.rows);
  expect(rows.map(r=>r.description).sort()).toEqual([...expected].sort());
  expect(rows.filter(r=>r.rightDrawings===1)).toHaveLength(6);
  for(const row of rows){
   expect(row.columns).toBe(2);expect(row.leftDrawings).toBe(0);
   expect(row.align).toEqual(['top','top']);expect(row.noSplit).toBe(true);
   if(row.description==='Equipo pendiente de foto'){expect(row.rightText).toBe('Sin fotografía');continue;}
   expect(row.rightDrawings).toBe(1);expect(row.media).toBe(true);
   expect(row.width).toBeGreaterThan(0);expect(row.height).toBeGreaterThan(0);
   expect(row.width).toBeLessThanOrEqual(2400000);expect(row.height).toBeLessThanOrEqual(3200000);
   expect(row.width/row.height).toBeCloseTo(['Pasillo & puerta\nDetalle','Grúa modelo A','Sábana deslizante'].includes(row.description)?0.75:2,4);
  }
  expect(rendered.documentText).not.toContain('Pie pendiente sin imagen');
  expect(rendered.documentText).not.toContain('MAPOPHOTO_');
 }
 expect(result.multiB.tables).toHaveLength(0);
 expect(result.multiB.documentText).not.toContain('Sin imagen en B');
});

test('Word: no abrir el selector ni descargar al fallar, guardar solo el DOCX completo',async({page})=>{
 test.setTimeout(120000);
 await page.route('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',route=>route.fulfill({path:require.resolve('jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.waitForFunction(()=>window.MAPOTextTemplates&&window.MAPOWordGenerator&&window.JSZip);
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('[data-room-name="0"]').fill('Centro de prueba');
 await page.locator('#roomSetupNext').click();
 const downloads=[];page.on('download',d=>downloads.push(d.suggestedFilename()));
 await page.evaluate(()=>{
  Object.assign(formData,{empresa:'Prueba',centroTrabajo:'Residencia de prueba',direccion:'Dirección de prueba',camas:10,nc:2,pc:3,na:5,op:4,patientTypes:{autonomo:5,colaborador:3,noColaborador:2,encamado:0}});
  lastResult={mapo:1.25,nivel:'Irrelevante',fs:1,fa:1,fc:1,famb:1,ff:1,details:{pmb:0,pmwc:0,pmh:0,pmamb:0}};
  const room=window.MAPOMultiRoom.state.rooms[0];Object.assign(room.formData,formData);room.lastResult=lastResult;
  window.wordSaveTest={pickers:0,writes:0,closes:0,valid:false,cancel:false};
  window.showSaveFilePicker=async options=>{
   const calls=window.wordSaveTest;calls.pickers++;calls.name=options.suggestedName;
   if(calls.cancel){calls.cancel=false;throw new DOMException('Cancelado','AbortError');}
   return {createWritable:async()=>({write:async blob=>{
    calls.writes++;calls.bytes=blob.size;
    const zip=await JSZip.loadAsync(blob);
    const xml=await zip.file('word/document.xml').async('string');
    calls.valid=xml.includes('Residencia de prueba')&&xml.includes('<w:');
   },close:async()=>{calls.closes++;},abort:async()=>{}})};
  };
 });
 await page.locator('[data-result-screen="word"]').click();
 const button=page.locator('#mapoDownloadWord'),feedback=page.locator('#mapoWordFeedback');
 const calls=()=>page.evaluate(()=>window.wordSaveTest);
 await button.click();
 await expect(feedback).toContainText('Corrija los datos pendientes');
 await expect(page.getByRole('heading',{name:'Datos pendientes que impiden generar el informe'})).toBeVisible();
 expect((await calls()).pickers).toBe(0);
 expect(downloads).toEqual([]);
 await expect(button).toHaveText('Generar Word');
 // Rechazar avisos revisables tampoco debe abrir el selector ni descargar.
 await page.evaluate(()=>{window.MAPOTextTemplates.validate=async()=>({errors:[],warnings:[{unit:0,key:'centro_unico',message:'Texto sin revisar'}]});});
 await button.click();
 await page.getByRole('dialog',{name:'Confirmación'}).getByRole('button',{name:'Cancelar'}).click();
 await expect(feedback).toContainText('Generación cancelada');
 expect((await calls()).pickers).toBe(0);
 expect(downloads).toEqual([]);
 // Fallo posterior a la validación (plantilla inaccesible).
 await page.evaluate(()=>{window.MAPOTextTemplates.validate=async()=>({errors:[],warnings:[]});});
 const template='**/plantillas/MAPO_Hospitalizacion.docx';
 await page.route(template,route=>route.fulfill({status:503,body:'No disponible'}));
 await button.click();
 await expect(feedback).toContainText('No se pudo generar el informe');
 expect((await calls()).pickers).toBe(0);
 expect(downloads).toEqual([]);
 await page.unroute(template);
 // Validación y generación correctas: la preparación no crea archivos.
 await button.click();
 await expect(feedback).toContainText('Informe Word preparado',{timeout:30000});
 await expect(button).toHaveText('Elegir ubicación y guardar Word');
 expect((await calls()).pickers).toBe(0);
 expect(downloads).toEqual([]);
 await page.evaluate(()=>{window.wordSaveTest.cancel=true;});
 await button.click();
 await expect(feedback).toContainText('Guardado cancelado');
 expect((await calls()).writes).toBe(0);
 await expect(button).toHaveText('Elegir ubicación y guardar Word');
 await page.locator('#mapoWordFilename').fill('Informe de prueba.docx');
 await button.click();
 await expect(feedback).toContainText('Informe Word guardado');
 expect(await calls()).toMatchObject({pickers:2,writes:1,closes:1,valid:true,name:'Informe de prueba.docx'});
 expect((await calls()).bytes).toBeGreaterThan(0);
 // En navegadores sin selector nativo, los errores no provocan descargas y el éxito sí.
 await page.evaluate(()=>{window.showSaveFilePicker=undefined;window.MAPOTextTemplates.validate=async()=>({errors:[{unit:0,key:'centro_unico',message:'Dato pendiente'}],warnings:[]});});
 await button.click();
 await expect(feedback).toContainText('Corrija los datos pendientes');
 expect(downloads).toEqual([]);
 await page.evaluate(()=>{window.MAPOTextTemplates.validate=async()=>({errors:[],warnings:[]});});
 const download=page.waitForEvent('download');
 await button.click();
 expect((await download).suggestedFilename()).toBe('Informe de prueba.docx');
 await expect(feedback).toContainText('Documento descargado');
});
 
test('Movilizaciones: cuatro categorías simultáneas por turno y cálculo intacto',async({page},info)=>{
 test.setTimeout(120000);
 page.setDefaultTimeout(7000);
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('Error de página: '+e.message);});
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('2');
 await page.locator('[data-room-name="0"]').fill('Unidad A');await page.locator('[data-room-name="1"]').fill('Unidad B');
 await page.locator('#roomSetupNext').click();
 const module=page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:/^Tareas de movilización$/})});
 await module.click();
 console.log('Movilizaciones: módulo abierto');
 const row=page.locator('[data-mob-id="bed_wheelchair"]');
 await expect(row).toHaveCount(0);
 // Simula un estudio antiguo con una personalizada que pertenecía a una sola categoría.
 await page.evaluate(()=>{window.formData.mobilizations={entries:{custom_legacy:{manualTotal:[0,0,0],manualPartial:[0,0,0],aidedTotal:[3,0,0],aidedPartial:[0,0,0]}},custom:[{id:'custom_legacy',name:'Personalizada anterior',scope:'aidedTotal_0',category:'aidedTotal',turn:0}]};});
 const keys=['aidedTotal','manualTotal','aidedPartial','manualPartial'];
 for(let turn=0;turn<3;turn++){
  console.log('Movilizaciones: turno '+turn);
  await page.locator('[data-mob-turn="'+turn+'"]').click();
  await expect(row.locator('.mob-count')).toHaveCount(4);
  for(const label of ['LTA','LTM','LPA','LPM'])await expect(page.locator('.mob-turn-table thead th').filter({hasText:label})).toHaveCount(1);
  await expect(page.locator('[data-mob-id]:not([data-custom="true"])')).toHaveCount(15);
  for(const id of ['bed_turning','sit_to_stand']){
   const task=page.locator('[data-mob-id="'+id+'"]');
   await expect(task.locator('[data-mob-key="manualTotal"]')).toHaveCount(0);
   await expect(task.locator('[data-mob-column="Totales sin ayuda"]')).toHaveText('No aplica');
   await expect(task.locator('[data-mob-key="aidedTotal"]')).toHaveCount(0);
   await expect(task.locator('[data-mob-column="Totales con ayuda"]')).toHaveText('No aplica');
   await expect(task.locator('.mob-count')).toHaveCount(2);
  }
  for(const id of ['head_bed','reposition_chair']){
   const task=page.locator('[data-mob-id="'+id+'"]');
   await expect(task.locator('[data-mob-key="manualTotal"]')).toBeEditable();
   await expect(task.locator('[data-mob-key="aidedTotal"]')).toBeEditable();
  }
  await expect(page.locator('[data-mob-id="move_up_bed"]')).toHaveCount(0);
  await expect(page.locator('[data-mob-id="sit_edge"] .mob-task-name')).toHaveText('De acostado a sentado en el borde de la cama');
  await expect(page.locator('[data-mob-id="roll_bed"],[data-mob-id="floor_recovery"],[data-mob-id="bed_exam"],[data-mob-id="exam_bed"]')).toHaveCount(0);

  for(let i=0;i<keys.length;i++)await row.locator('[data-mob-key="'+keys[i]+'"]').fill(String(1+turn*4+i));
  if(turn===0){
   const legacy=page.locator('[data-mob-id="custom_legacy"]');
   await expect(legacy.locator('[data-mob-key="aidedTotal"]')).toHaveValue('3');
   await expect(legacy.locator('.mob-count')).toHaveCount(4);
   console.log('Movilizaciones: añadir personalizada');
   await page.locator('#addCustomMob').click();
   const custom=page.locator('[data-custom="true"]').last();
   await custom.locator('.mob-custom-name').fill('Transferencia personalizada');
   const descriptionBounds=await custom.locator('.mob-custom-name').boundingBox();
   for(const count of await custom.locator('.mob-count').all()){
    const b=await count.boundingBox();
    expect(Math.abs(b.y-descriptionBounds.y)).toBeLessThan(2);
    expect(Math.abs(b.height-descriptionBounds.height)).toBeLessThan(2);
    const key=await count.getAttribute('data-mob-key');
    const above=await row.locator('[data-mob-key="'+key+'"]').boundingBox();
    expect(Math.abs(b.x-above.x)).toBeLessThan(2);
    expect(Math.abs(b.width-above.width)).toBeLessThan(2);
   }
   expect((await custom.getByRole('button',{name:'Eliminar'}).boundingBox()).y).toBeGreaterThan(descriptionBounds.y+descriptionBounds.height);
   for(const key of keys)await custom.locator('[data-mob-key="'+key+'"]').fill('2');
  }
  else await expect(page.locator('[data-custom="true"]')).toHaveCount(0);
 }
 console.log('Movilizaciones: comprobar totales');
 const totals=await page.evaluate(()=>window.MAPOCalculationEngine.taskTotalsFrom(window.formData));
 expect(totals).toMatchObject({st:40,lta:20,sp:49,lpa:23,stp:89});
 await page.locator('[data-mob-turn="0"]').click();
 for(let i=0;i<keys.length;i++)await expect(row.locator('[data-mob-key="'+keys[i]+'"]')).toHaveValue(String(i+1));
 await expect(page.locator('[data-custom="true"]').last().locator('.mob-custom-name')).toHaveValue('Transferencia personalizada');
 const arr=await page.evaluate(()=>window.formData.mobilizations.entries.bed_wheelchair);
 expect(arr).toEqual({aidedTotal:[1,5,9],manualTotal:[2,6,10],aidedPartial:[3,7,11],manualPartial:[4,8,12]});
 await page.screenshot({path:info.outputPath('movilizaciones-turno.png'),fullPage:true});
 // Tras guardar/cambiar de unidad, los valores y personalizadas siguen separados.
 await page.locator('#directAccess').click();
 console.log('Movilizaciones: cambio a unidad B');
 await page.locator('#roomSelector').selectOption('1');
 await module.click();await page.locator('[data-mob-turn="0"]').click();
 for(const key of keys)await expect(row.locator('[data-mob-key="'+key+'"]')).toHaveValue('0');
 console.log('Movilizaciones: regreso a unidad A');
 await page.locator('#roomSelector').selectOption('0');
 await module.click();await page.locator('[data-mob-turn="0"]').click();
 for(let i=0;i<keys.length;i++)await expect(row.locator('[data-mob-key="'+keys[i]+'"]')).toHaveValue(String(i+1));
 expect(await page.evaluate(()=>window.MAPOCalculationEngine.taskTotalsFrom(window.formData))).toEqual(totals);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await page.screenshot({path:info.outputPath('movilizaciones-movil.png'),fullPage:true});
 expect(errors).toEqual([]);
});

test('Movilizaciones retiradas: datos históricos visibles como personalizadas sin alterar el cálculo',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('[data-room-name="0"]').fill('Centro');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:/^Tareas de movilización$/})}).click();
 const before=await page.evaluate(()=>{
  const entries={roll_bed:{manualTotal:[2,0,1],manualPartial:[1,0,0],aidedTotal:[3,0,0],aidedPartial:[0,0,2]},floor_recovery:{manualTotal:[0,0,0],manualPartial:[0,0,0],aidedTotal:[0,0,0],aidedPartial:[0,0,0]}};
  window.formData.mobilizations={entries,custom:[]};
  return window.MAPOCalculationEngine.taskTotalsFrom(window.formData);
 });
 await page.locator('[data-mob-turn="0"]').click();
 const row=page.locator('[data-mob-id="roll_bed"][data-custom="true"]');
 await expect(row.locator('.mob-custom-name')).toHaveValue('Giro / rodamiento de un lado a otro en la cama');
 await expect(row.locator('[data-mob-key="manualTotal"]')).toHaveValue('2');
 await expect(page.locator('[data-mob-id="floor_recovery"]')).toHaveCount(0);
 await page.locator('[data-mob-turn="2"]').click();
 await expect(row.locator('[data-mob-key="manualTotal"]')).toHaveValue('1');
 expect(await page.evaluate(()=>window.formData.mobilizations.custom.length)).toBe(1);
 expect(await page.evaluate(()=>window.MAPOCalculationEngine.taskTotalsFrom(window.formData))).toEqual(before);
});

test('Fotografías: registro único en equipos mayores y aspecto común en menores y sillas',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro');
 await page.locator('#roomSetupNext').click();
 const sample={name:'prueba.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')};
 const major=page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:'Equipos de ayuda mayores'})});
 await major.click();
 await expect(page.getByRole('heading',{name:'Equipos de ayuda mayores',exact:true})).toBeVisible();
 const camillas=page.locator('input[name="fs_camillas"][value="No aplica"]');
 await page.locator('[data-question-help="fs_camillas"]').click();
 await expect(page.locator('#qhelp_fs_camillas')).toHaveText('Contestar Sí/No únicamente en caso de valorar salas en hospitales. En el resto de situaciones, contestar No aplica');
 await page.locator('[data-question-help="fs_camillas"]').click();
 await camillas.check();
 expect(await page.evaluate(()=>window.formData.fs_camillas)).toBe('No aplica');
 const eq=page.locator('[data-photo-kind="equipos-registro"]');
 await expect(eq.locator('.mapo-photo-head')).toHaveText('ImagenMarca / modelo');
 await expect(page.locator('[data-photo-kind="equipos"]')).toHaveCount(0);
 await expect(page.locator('.mapo-photo-grid')).toHaveCount(1);
 let dialogs=0;page.on('filechooser',()=>dialogs++);
 await eq.getByRole('button',{name:'+ Añadir equipo',exact:true}).click();
 await expect(eq.locator('[data-photo-row]')).toHaveCount(1);
 expect(dialogs).toBe(0);
 await eq.getByRole('textbox',{name:'Marca / modelo'}).fill('Grúa modelo A');
 const file=page.waitForEvent('filechooser');await eq.getByRole('button',{name:'Seleccionar o arrastrar imagen'}).click();await (await file).setFiles(sample);
 await expect(eq.locator('img')).toBeVisible();
 await expect(eq.getByRole('textbox',{name:'Marca / modelo'})).toHaveValue('Grúa modelo A');
 // Simular un estudio anterior que tiene una foto y un texto en la galería inferior.
 await page.evaluate(()=>{
  const d=window.formData.informeDescriptivo,r=d.textosModelo.equipos;
  r.fotos=[{imagen:d.equipos[0].imagen,pie:'Foto complementaria guardada'}];
  r.piePendiente='Descripción pendiente guardada';
 });
 await page.locator('#directAccess').click();await major.click();
 await expect(camillas).toBeChecked();
 await expect(page.locator('.mapo-photo-grid')).toHaveCount(1);
 await expect(eq.getByRole('textbox',{name:'Marca / modelo'})).toHaveCount(3);
 for(const [i,value] of ['Grúa modelo A','Foto complementaria guardada','Descripción pendiente guardada'].entries())await expect(eq.getByRole('textbox',{name:'Marca / modelo'}).nth(i)).toHaveValue(value);
 await expect(eq.locator('img')).toHaveCount(2);
 expect(await page.evaluate(()=>window.formData.informeDescriptivo.textosModelo.equipos.fotos)).toEqual([]);
 await page.screenshot({path:info.outputPath('fotos-equipos.png'),fullPage:true});
 await page.locator('#directAccess').click();
 for(const [module,key] of [['Equipos de ayuda menores','menores'],['Sillas de ruedas (FC)','sillas']]){
  await page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:module})}).click();
  const grid=page.locator('[data-photo-kind="'+key+'"]'),empty=grid.locator('[data-photo-empty]');
  await expect(grid).toBeVisible();
  await expect(grid.locator('.mapo-photo-head')).toHaveText('ImagenTexto explicativo de la foto');
  if(key==='menores'){
   const ficha=page.locator('[data-minor-inspection]'),description=page.locator('[data-text-template="menores"]');
   await expect(ficha.getByRole('heading',{name:'Ficha de inspección de ayudas menores'})).toBeVisible();
   expect(await page.locator('#formContainer').evaluate(host=>Array.from(host.children).filter(el=>el.matches('[data-photo-kind="menores"],[data-minor-inspection],[data-text-template="menores"]')).map(el=>el.hasAttribute('data-photo-kind')?'fotos':el.hasAttribute('data-minor-inspection')?'ficha':'texto'))).toEqual(['fotos','ficha','texto']);
   const [a,b,c]=await Promise.all([grid.boundingBox(),ficha.boundingBox(),description.boundingBox()]);
   expect(a.y+a.height).toBeLessThanOrEqual(b.y+1);expect(b.y+b.height).toBeLessThanOrEqual(c.y+1);
   await expect(grid).toHaveCount(1);
  }
  const select=empty.getByRole('button',{name:'Seleccionar o arrastrar imagen'});
  const field=empty.getByRole('textbox');
  await expect(select).toBeVisible();
  await expect(field).toBeEditable();
  const left=await select.boundingBox(),right=await field.boundingBox();
  expect(Math.abs(left.y-right.y)).toBeLessThan(2);expect(Math.abs(left.width-right.width)).toBeLessThan(3);
  await field.fill('Descripción '+key);
  const before=dialogs;
  await grid.getByRole('button',{name:'+ Añadir fotografía',exact:true}).click();
  const row=grid.locator('[data-photo-row]').first();
  await expect(grid.locator('[data-photo-row]')).toHaveCount(1);
  await expect(row.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Descripción '+key);
  await expect(row.locator('img')).toHaveCount(0);
  expect(dialogs).toBe(before);
  const chooser=page.waitForEvent('filechooser');await row.getByRole('button',{name:'Seleccionar o arrastrar imagen'}).click();await (await chooser).setFiles(sample);
  await expect(row.locator('img')).toBeVisible();
  await expect(row.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Descripción '+key);
  if(key==='menores'){
   const text=page.locator('[data-text-template="menores"] [contenteditable="true"]');
   const count=page.locator('[data-minor-count="sabana"]');
   await text.fill('Texto descriptivo conservado');
   await count.fill('2');
   await page.locator('#addMinorAid').click();
   await expect(text).toHaveText('Texto descriptivo conservado');
   await expect(count).toHaveValue('2');
   await expect(row.locator('img')).toBeVisible();
   await expect(row.getByRole('textbox',{name:'Pie de foto'})).toHaveValue('Descripción menores');
   await expect(page.locator('[data-photo-kind="menores"]')).toHaveCount(1);
   expect(await page.evaluate(()=>window.formData.informeDescriptivo.textosModelo.menores.fotos.length)).toBe(1);
  }
  await page.screenshot({path:info.outputPath('fotos-'+key+'.png'),fullPage:true});
  await page.locator('#directAccess').click();
 }
 await major.click();
 for(const [i,value] of ['Grúa modelo A','Foto complementaria guardada','Descripción pendiente guardada'].entries())await expect(eq.getByRole('textbox',{name:'Marca / modelo'}).nth(i)).toHaveValue(value);
 await expect(page.locator('.mapo-photo-grid')).toHaveCount(1);
});


// Recorre todas las entradas reales del panel, incluido el acceso único a baños.
for(const units of [1,2]){
 test('Auditoría de títulos y texto automático: '+units+' unidades',async({page})=>{
  test.setTimeout(120000);
  await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
  await page.locator('[data-study="hospitalizacion"]').click();
  await page.locator('#roomCount').fill(String(units));
  for(let i=0;i<units;i++)await page.locator('[data-room-name="'+i+'"]').fill('Planta '+(i+1));
  await page.locator('#roomSetupNext').click();
  const host=page.locator('#formContainer'),cards=page.locator('.dashboard-card[data-dashboard-step]');
  const summary='Consultar texto automático del informe';
  const expectedKeys=new Set(units===1?['centro_unico','frecuencia']:['centro','unidad','frecuencia']);
  for(let unit=0;unit<units;unit++){
   if(unit)await page.locator('#roomSelector').selectOption(String(unit));
   await expect(cards).toHaveCount(14);
   expect(await cards.locator('.dashboard-number').allTextContents()).toEqual(Array.from({length:14},(_,i)=>String(i+1)));
   const seen=new Set(),sectionsSeen=new Set();
   for(let i=0;i<14;i++){
    const name=await cards.nth(i).locator('strong').innerText();
    seen.add(name);
    await cards.nth(i).click();
    await expect(host).toBeVisible();
    await expect(host.locator('.dashboard-grid')).toHaveCount(0);
    // Esperar incluso las plantillas sin texto automático antes de verificar su ausencia.
    const sections=await host.locator('[data-text-template]').all();
    for(const section of sections){
     const key=await section.getAttribute('data-text-template');
     sectionsSeen.add(key);
     await expect(section).toHaveAttribute('data-automatic-text-ready','true');
     const reviewed=section.getByRole('checkbox',{name:'Marcar texto como revisado',exact:true});
     const reviewText=section.locator('.mapo-text-reviewed > span');
     await expect(reviewed).toBeVisible();
     await expect(reviewText).toBeVisible();
     const [box,textBox]=await Promise.all([reviewed.boundingBox(),reviewText.boundingBox()]);
     expect(box.width,key).toBeGreaterThanOrEqual(20);
     expect(box.height,key).toBeGreaterThanOrEqual(20);
     expect(Math.abs((box.y+box.height/2)-(textBox.y+textBox.height/2)),key).toBeLessThan(2);
     expect(textBox.x-(box.x+box.width),key).toBeGreaterThanOrEqual(4);
     expect(textBox.x-(box.x+box.width),key).toBeLessThanOrEqual(10);
     await reviewText.click();
     await expect(reviewed).toBeChecked();
     await reviewText.click();
     await expect(reviewed).not.toBeChecked();
     const details=section.locator('details').filter({hasText:summary});
     if(expectedKeys.has(key)){
      await expect(details).toHaveCount(1);
      await expect(details.locator('summary')).toBeVisible();
      await details.locator('summary').click();
      const generated=await details.locator(':scope > div').evaluateAll(nodes=>nodes.filter(e=>!e.hidden).map(e=>e.textContent.trim()).filter(Boolean));
      expect(generated.length,key).toBeGreaterThan(0);
      await details.locator('summary').click();
     }else await expect(details).toHaveCount(0);
    }
    await expect(host.locator('details').filter({hasText:summary})).toHaveCount(sections.length?await host.locator('[data-text-template]').evaluateAll((els,keys)=>els.filter(e=>keys.includes(e.dataset.textTemplate)).length,[...expectedKeys]):0);
    // No repetir el título superior en otro encabezado de la misma pantalla.
    const headings=await host.locator('h2:visible,h3:visible,h4:visible').allTextContents();
    const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
    for(const title of headings.filter(s=>!/^Redacción |^Fotografías$/i.test(s.trim()))){
     expect(headings.filter(s=>normalize(s)===normalize(title)).length,name+' / '+title).toBe(1);
    }
    if(await host.locator('.bath-screen-header').count()){
     await expect(host.locator('.bath-registry-context')).toHaveCount(0);
     await expect(host.locator('.bath-screen-header h3')).toHaveCount(1);
     await expect(host.locator('[data-bath-sub]')).toHaveCount(2);
     await expect(page.locator('#studyDescription')).toContainText('Paso 11 de 14');
     await host.locator('[data-bath-sub="1"]').click();
     await expect(host.locator('.bath-registry-context')).toHaveCount(0);
     await expect(page.locator('#studyDescription')).toContainText('Paso 11 de 14');
    }
    if(name.includes('Descripción del centro')){
     await expect(host.locator(':scope > .step-title-row > h3')).toHaveCount(1);
     if(units===2){
      await expect(host.getByRole('heading',{name:'Descripción general del centro',exact:true})).toHaveCount(1);
      await expect(host.getByRole('heading',{name:/Descripción específica de la unidad/})).toHaveCount(1);
     }
    }
    await page.locator('#directAccess').click();
    await expect(cards.first()).toBeVisible();
   }
   expect(seen.size).toBe(14);
   expect([...sectionsSeen].sort()).toEqual((units===1?['centro_unico','frecuencia','instalaciones','equipos','menores','sillas','formacion']:['centro','unidad','frecuencia','instalaciones','equipos','menores','sillas','formacion']).sort());
  }
 });
}

test('Planificación: medidas estandarizadas solo cuando se reducen FS, FA y FF, editables y sin duplicados',async({page})=>{
 test.setTimeout(60000);
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('2');
 await page.locator('[data-room-name="0"]').fill('Unidad A');await page.locator('[data-room-name="1"]').fill('Unidad B');
 await page.locator('#roomSetupNext').click();
 await page.evaluate(()=>{
  const f={op:4,nc:2,pc:3,fs_elevadores:false,fs_camillas:false,fs_camas3:false,fa_sabana:false,fa_dos:false,fa_camas3:false,ff_curso:false,ff_cobertura:0,ff_antiguedad:false,ff_eficacia:false,ff_informacion:false,mobilizations:{entries:{head_bed:{manualTotal:[10,0,0],manualPartial:[10,0,0],aidedTotal:[0,0,0],aidedPartial:[0,0,0]}},custom:[]},bathTypes:[{units:1}],wcTypes:[{units:1}],roomTypes:[{units:1}]};
  const r=window.MAPOCalculationEngine.calculateHospitalizacionFactors(f);
  r.mapo=(f.nc/f.op*r.fs+f.pc/f.op*r.fa)*r.fc*r.famb*r.ff;r.nivel='Medio';
  const rooms=window.MAPOMultiRoom.state.rooms;
  for(const room of rooms){Object.assign(room.formData,JSON.parse(JSON.stringify(f)));room.lastResult=JSON.parse(JSON.stringify(r));}
  window.MAPOResultScreens.openRoomSimulation(0);
 });
 const yes=label=>page.getByRole('group',{name:label,exact:true}).getByText('Sí',{exact:true}).click();
 const plan=page.locator('#planningPanel'),items=plan.locator('.plan-measure-item');
 // Cambiar una respuesta sin reducir FF no crea ninguna medida.
 await yes('Si tiene más de 2 años, se ha verificado su eficacia');
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(0);
 await page.locator('#planPrevious').click();
 await yes('Existe curso teórico-práctico adecuado de al menos 6 horas');
 await page.locator('[data-sim-key="ff_cobertura"]').fill('100');
 await yes('Hay suficientes elevadores utilizables');
 await page.locator('#recalcMapoSimulation').click();
 await expect.poll(()=>page.evaluate(()=>window.MAPOSimulation.getImprovedFactors().sort())).toEqual(['ff','fs']);
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(2);
 const expected={"fs":"Mejorar la suficiencia numérica de los equipos de ayuda mayores (grúas pasivas o de transferencia), incrementando su dotación hasta garantizar una ratio mínima de una grúa por cada ocho residentes no colaboradores.\n\nEl porcentaje de las movilizaciones totales con equipamiento de ayuda será mayor o igual al 90%.","ff":"Programar una formación específica teórico-práctica, de una duración mínima de 6 horas (al menos 3 horas prácticas), dirigida a todo el personal expuesto a la movilización de personas, conforme a los criterios establecidos en la metodología MAPO.\n\nLa formación deberá centrarse en la correcta selección y utilización de los equipos de ayuda mayores y menores, en función del grado de colaboración del residente y del tipo de movilización o transferencia a realizar, con el objetivo de evitar los levantamientos manuales y minimizar la sobrecarga biomecánica del personal.\n\nAsimismo, se deberá verificar periódicamente la eficacia de la formación mediante la observación directa de los procedimientos de trabajo y del uso efectivo y correcto de los equipos de ayuda durante las movilizaciones."};
 const getMeasures=()=>page.evaluate(()=>window.formData.planificacionPreventiva.medidas.map(m=>({factor:m.factorSimulado,text:m.medida})));
 expect(await getMeasures()).toEqual([{factor:'fs',text:expected.fs},{factor:'ff',text:expected.ff}]);
 await expect(plan.locator('[data-plan-sim]')).toHaveCount(0);
 await expect(items.nth(1).getByRole('textbox')).toHaveCount(1);
 await items.nth(1).getByRole('textbox').fill('Formación adaptada por el técnico.');
 await page.locator('#planPrevious').click();
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(2);
 expect((await getMeasures())[1].text).toBe('Formación adaptada por el técnico.');
 expect(await page.evaluate(()=>({ff:window.formData.ff_curso,fs:window.formData.fs_elevadores,baseFF:lastResult.ff,baseFS:lastResult.fs}))).toEqual({ff:false,fs:false,baseFF:2,baseFS:4});
 await items.nth(0).getByRole('button',{name:'Eliminar medida'}).click();
 await page.locator('#planPrevious').click();
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(1);
 expect((await getMeasures())[0].text).toBe('Formación adaptada por el técnico.');
 // Una sala distinta no hereda la simulación ni las medidas de A.
 await page.evaluate(()=>{window.MAPOMultiRoom.syncCurrentRoom();window.MAPOResultScreens.openRoomSimulation(1);});
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(0);
 // Mejorar la dotación sin alcanzar la adecuación no reduce FA.
 await page.locator('#planPrevious').click();
 await yes('Hay sábana o tabla deslizante');
 await yes('Hay al menos dos ayudas menores adicionales');
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(0);
 await page.locator('#planPrevious').click();
 await page.locator('[data-sim-mob="0"][data-sim-mob-kind="partial"][data-sim-mob-role="aided"]').fill('90');
 await page.locator('#recalcMapoSimulation').click();
 await expect.poll(()=>page.evaluate(()=>window.MAPOSimulation.getImprovedFactors())).toEqual(['fa']);
 await page.locator('#simToPlan').click();
 await expect(items).toHaveCount(1);
 expect(await getMeasures()).toEqual([{factor:'fa',text:"Dotar a cada pareja de personas trabajadoras de los equipos de ayuda menores necesarios (sábanas y/o tablas deslizantes, rollbord, grúas de bipedestación, cinturones ergonómicos, etc.), con el objetivo de facilitar las movilizaciones auxiliadas de residentes parcialmente colaboradores y reducir la sobrecarga biomecánica del personal."}]);
 await expect(plan.locator('[data-plan-sim]')).toHaveCount(0);
});

test('Pantallas de resultados, simulación, planificación e informe: encabezados únicos',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('[data-room-name="0"]').fill('Centro de prueba');
 await page.locator('#roomSetupNext').click();
 await page.evaluate(()=>{
  // Datos de prueba para acceder a las pantallas posteriores, no una evaluación real.
  Object.assign(formData,{op:4,nc:2,pc:3});
  lastResult={mapo:1.25,nivel:'Irrelevante',fs:1,fa:1,fc:1,famb:1,ff:1,taskTotals:{}};
  const room=window.MAPOMultiRoom.state.rooms[0];
  Object.assign(room.formData,formData);room.lastResult=lastResult;
 });
 for(const [kind,id] of [['result','result'],['simulation','mapoSimulation'],['planning','planningPanel'],['word','wordReportPanel']]){
  await page.locator('[data-result-screen="'+kind+'"]').click();
  const panel=page.locator('#'+id);
  await expect(panel).toBeVisible();
  const headings=(await panel.locator('h2:visible,h3:visible,h4:visible').allTextContents()).map(s=>s.trim().replace(/\s+/g,' ').toLowerCase());
  expect(headings.length,kind).toBeGreaterThan(0);
  expect(new Set(headings).size,kind).toBe(headings.length);
  if(kind==='planning'){
   await panel.getByRole('button',{name:'Ayuda sobre planificación preventiva'}).click();
   const dialog=page.getByRole('dialog');
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('Las medidas propuestas irán encaminadas a reducir los factores multiplicadores del índice MAPO que más han penalizado. La/s medida/s propuesta/s deben reducir el riesgo a aceptable (comprobarlo recalculando el índice con las mejoras propuestas).');
   await expect(dialog).toContainText('También se pueden proponer recomendaciones sobre otros aspectos observados en la evaluación.');
   await expect(dialog.locator('strong')).toHaveText('más han penalizado');
   await dialog.getByRole('button',{name:'Aceptar'}).click();
   await expect(dialog).toHaveCount(0);
  }
  await expect(panel.locator('details').filter({hasText:'Consultar texto automático del informe'})).toHaveCount(0);
  await page.evaluate(()=>window.MAPOResultScreens.backToAccess());
 }
});

for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]){
 test('Ayudas para higiene: columnas alineadas en '+viewport.width,async({page},info)=>{
  await page.setViewportSize(viewport);
  await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
  await page.locator('[data-study="hospitalizacion"]').click();
  await page.locator('[data-room-name="0"]').fill('Centro');
  await page.locator('#roomSetupNext').click();
  const bath=page.locator('[data-dashboard-bath="bath"]');
  await bath.click();
  const table=page.locator('.hygiene-aid-table');
  const rows=table.locator('tbody tr');
  await expect(rows).toHaveCount(4);
  await expect(table.locator('.mapo-binary')).toHaveCount(4);
  await page.locator('#addHygieneAid').click();
  await expect(rows).toHaveCount(5);
  await expect(table.locator('.mapo-binary')).toHaveCount(5);
  await rows.last().getByRole('textbox').fill('Ayuda adicional de prueba');
  await rows.last().locator('.mapo-binary label').filter({hasText:'Sí'}).click();
  await rows.last().locator('[data-hygiene-count]').fill('2');
  const layout=await table.evaluate(el=>{
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}};
   const headers=[...el.querySelectorAll('th')].map(rect);
   return [...el.querySelectorAll('tbody tr')].map(row=>{
    const group=row.querySelector('.mapo-binary'),number=row.querySelector('[data-hygiene-count]');
    const labels=[...group.querySelectorAll('label')].map(label=>({direction:getComputedStyle(label).flexDirection,input:rect(label.querySelector('input')),box:rect(label)}));
    return {presence:rect(group),number:rect(number),headers,labels};
   });
  });
  for(const row of layout){
   expect(Math.abs(row.presence.x-row.headers[1].x)).toBeLessThan(2);
   expect(Math.abs(row.number.x-row.headers[2].x)).toBeLessThan(2);
   expect(Math.abs(row.presence.y-row.number.y)).toBeLessThan(2);
   expect(Math.abs(row.labels[0].input.y-row.labels[1].input.y)).toBeLessThan(2);
   for(const label of row.labels)expect(label.direction).toBe('row');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await table.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('ayudas-higiene.png'),fullPage:true});
  await page.locator('#directAccess').click();await bath.click();
  await expect(rows.last().getByRole('textbox')).toHaveValue('Ayuda adicional de prueba');
  await expect(rows.last().locator('[data-hygiene-count]')).toHaveValue('2');
  await expect(rows.last().locator('.mapo-binary label').filter({hasText:'Sí'}).locator('input')).toBeChecked();
 });
}

test('FA: ayuda de la segunda pregunta',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('[data-room-name="0"]').fill('Centro');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card').filter({has:page.locator('strong',{hasText:'Equipos de ayuda menores'})}).click();
 const trigger=page.locator('[data-question-help="fa_dos"]'),box=page.locator('#qhelp_fa_dos');
 await expect(box).toBeHidden();
 await trigger.click();
 await expect(box).toBeVisible();
 await expect(box).toHaveText("Considere las ayudas menores como rollboard, disco giratorio, cinturón ergonómico, etc. La grúa de bipedestación/elevador de banda torácica se considera equivalente al cinturón ergonómico. Debe haber al menos un kit de ayudas menores por pareja de personas trabajadoras");
 await expect(page.locator('#qhelp_fa_sabana')).toHaveText('La presencia de sábana o tabla deslizante es una condición de suficiencia.');
 await expect(page.locator('#qhelp_fa_camas3')).toHaveText('Es la segunda vía de suficiencia junto con la sábana/tabla deslizante.');
 await trigger.click();
 await expect(box).toBeHidden();
});


test('Baños: ayuda emergente de espacio de giro en PMB y PMWC',async({page},info)=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro de prueba');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card[data-dashboard-bath="bath"]').click();
 for(const kind of ['bath','wc']){
  if(kind==='wc')await page.locator('[data-bath-sub="1"]').click();
  await page.locator('[data-radd-local="'+kind+'"]').click();
  const help=page.locator('[data-bath-space-help]').first();
  await expect(help).toBeVisible();
  const field=help.locator('../..');
  const geometry=el=>{const r=el.getBoundingClientRect();return {x:r.x+window.scrollX,y:r.y+window.scrollY,width:r.width,height:r.height};};
  await help.scrollIntoViewIfNeeded();
  const before=await field.evaluate(geometry);
  await help.click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Se considera insuficiente el espacio para el uso y giro de ayudas cuando no se dispone de un espacio libre de 1,5 m de diámetro.');
  await page.screenshot({path:info.outputPath('ayuda-'+kind+'.png')});
  await dialog.getByRole('button',{name:'Aceptar'}).click();
  await expect(dialog).toHaveCount(0);
  expect(await field.evaluate(geometry)).toEqual(before);
  if(kind==='wc'){
   const height=page.locator('[data-bath-height-help]').first();
   await expect(height).toBeVisible();
   await height.scrollIntoViewIfNeeded();
   const heightField=height.locator('../..'),heightBefore=await heightField.evaluate(geometry);
   await height.click();
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('Las alzas en WC para conseguir una altura de 45–50 cm se consideran adecuadas.');
   await expect(dialog).toContainText('la configuración del puesto dificulte objetivamente la transferencia.');
   await page.screenshot({path:info.outputPath('ayuda-altura-wc.png')});
   await dialog.getByRole('button',{name:'Aceptar'}).click();
   await expect(dialog).toHaveCount(0);
   expect(await heightField.evaluate(geometry)).toEqual(heightBefore);
   const bar=page.locator('[data-bath-bar-help]').first();
   await expect(bar).toBeVisible();
   await bar.scrollIntoViewIfNeeded();
   const barField=bar.locator('../..'),barBefore=await barField.evaluate(geometry);
   await bar.click();
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('La inadecuación de la barra de apoyo puede deberse a su ausencia, a que sea fija (no abatible o extraíble) o a que su altura o distancia al WC dificulten la movilización del paciente.');
   await dialog.getByRole('button',{name:'Aceptar'}).click();
   await expect(dialog).toHaveCount(0);
   expect(await barField.evaluate(geometry)).toEqual(barBefore);
   const lateral=page.locator('[data-bath-lateral-help]').first();
   await expect(lateral).toBeVisible();
   await lateral.scrollIntoViewIfNeeded();
   const lateralField=lateral.locator('../..'),lateralBefore=await lateralField.evaluate(geometry);
   await lateral.click();
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('Es suficiente disponer de un espacio lateral libre de al menos 80 cm (≥ 80 cm) en uno de los lados del inodoro para permitir el acercamiento de una silla de ruedas o realizar una transferencia lateral.');
   await dialog.getByRole('button',{name:'Aceptar'}).click();
   await expect(dialog).toHaveCount(0);
   expect(await lateralField.evaluate(geometry)).toEqual(lateralBefore);
  }else await expect(page.locator('[data-bath-height-help]')).toHaveCount(0);
 }
});


test('Habitaciones: únicamente ayuda de espacio entre camas',async({page})=>{
 await page.goto(process.env.MAPO_BASE_URL || 'https://clopez-spmas.github.io/mapo-analyzer/');
 await page.locator('[data-study="hospitalizacion"]').click();
 await page.locator('#roomCount').fill('1');
 await page.locator('[data-room-name="0"]').fill('Centro de prueba');
 await page.locator('#roomSetupNext').click();
 await page.locator('.dashboard-card').filter({hasText:'Habitaciones (PMH)'}).click();
 await page.locator('[data-radd="room"]').click();
 const card=page.locator('.registry-card').filter({has:page.locator('[data-rtype^="room_"]')}).last();
 await expect(page.locator('[data-rgeneral="room"]')).toHaveCount(0);
 await expect(card.locator('.help-trigger')).toHaveCount(2);
 await card.locator('[data-rtype^="room_"]').click();
 await expect(page.getByRole('dialog')).toContainText('Solo agrupe aquí unidades que sean exactamente iguales respecto de las condiciones evaluadas.');
 await page.getByRole('dialog').getByRole('button',{name:'Aceptar'}).click();
 await expect(card.locator('[data-rhelp]')).toHaveCount(1);
 const help=card.locator('[data-rhelp="room_between"]');
 await help.click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toContainText('Debe haber espacio a ambos lados de la cama. Se entiende que una ayuda técnica (por ejemplo, grúa) puede acceder por un lado, pero las condiciones ergonómicas de su manejo no son aceptables en la mayoría de las situaciones. Para colocar arnés, ajustar cinchas, centrar o girar al paciente y recolocarlo hay que acceder desde ambos lados de la cama. Desde un solo lado, se asume mayor carga biomecánica.');
 await dialog.getByRole('button',{name:'Aceptar'}).click();
 await expect(dialog).toHaveCount(0);
});
