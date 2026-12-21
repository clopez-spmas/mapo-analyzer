const {test,expect}=require('@playwright/test');
for(const units of [1,2]){
 test('Descripciones con '+units+' unidades',async({page},info)=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('https://clopez-spmas.github.io/mapo-analyzer/',{waitUntil:'load'});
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
  const show=center.getByRole('button',{name:'Mostrar texto modelo',exact:true});
  await expect(show).toBeVisible();
  await expect(center.getByText('Planta tercera',{exact:false})).toBeHidden();
  const help=center.getByRole('button',{name:'Ayuda sobre el texto modelo'});
  const message=center.getByText('Seleccione y copie cualquier fragmento, o añada el ejemplo completo. Adapte el texto de ejemplo a la empresa evaluada.',{exact:true});
  await expect(message).toBeHidden();
  await help.click();await expect(message).toBeVisible();
  await help.click();await expect(message).toBeHidden();
  await show.click();
  await expect(center.getByText('Planta tercera',{exact:false})).toBeVisible();
  await expect(center.getByText('Planta tercera',{exact:false})).toHaveText(/^Se trata de un edificio/);
  await expect(help).toHaveClass('help-trigger');
  await expect(message).toHaveClass('help-popover');
  await expect(help.locator('..')).toHaveClass('step-title-row');
  await expect(center.getByRole('button',{name:'Copiar texto modelo'})).toBeVisible();
  await expect(host.locator('[data-text-template="instalaciones"]').getByText('Consultar texto automático del informe (datos del estudio)',{exact:true})).toHaveCount(0);
  await page.screenshot({path:info.outputPath('descripciones.png'),fullPage:true});
  expect(errors).toEqual([]);
 });
}
test.use({screenshot:'only-on-failure',trace:'retain-on-failure'});

for(const units of [1,2]){
 test('Recorrido real con '+units+' unidades',async({page},info)=>{
  await page.goto('https://clopez-spmas.github.io/mapo-analyzer/');
  await page.locator('[data-study="hospitalizacion"]').click();
  await page.locator('#roomCount').fill(String(units));
  for(let i=0;i<units;i++)await page.locator('[data-room-name="'+i+'"]').fill('Planta '+(i+1));
  await page.locator('#roomSetupNext').click();
  await page.locator('.dashboard-card').filter({hasText:units===1?'Descripción del centro':'Descripción del centro y de la unidad'}).click();
  const center=page.locator('#formContainer [data-text-template="'+(units===1?'centro_unico':'centro')+'"]');
  await expect(center).toBeVisible();
  await expect(page.locator('#formContainer [data-text-template="unidad"]')).toHaveCount(units===1?0:1);
  const help=center.getByRole('button',{name:'Ayuda sobre el texto modelo'});
  const message=center.getByText('Seleccione y copie cualquier fragmento, o añada el ejemplo completo. Adapte el texto de ejemplo a la empresa evaluada.',{exact:true});
  await expect(message).toBeHidden();
  await help.click();await expect(message).toBeVisible();
  await page.screenshot({path:info.outputPath('ayuda-real.png'),fullPage:true});
  await help.click();await expect(message).toBeHidden();
  await center.getByRole('button',{name:'Mostrar texto modelo',exact:true}).click();
  await expect(center.getByText('Planta tercera',{exact:false})).toHaveText(/^Se trata de un edificio/);
  await page.screenshot({path:info.outputPath('modelo-real.png'),fullPage:true});
 });
}
