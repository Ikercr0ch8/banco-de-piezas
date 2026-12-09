const $=s=>document.querySelector(s);
const schemas={CPU:['Socket','Potencia W'],Placa:['Socket','RAM','Formato'],RAM:['RAM','Capacidad GB'],GPU:['Longitud mm','Potencia W'],Fuente:['Capacidad W'],Caja:['Formatos admitidos','Máx. GPU mm'],Disco:['Interfaz','Capacidad GB'],Disipador:['Sockets admitidos'],Monitor:['Resolución','Hz'],Teclado:['Conexión'],Ratón:['Conexión'],Auriculares:['Conexión'],Otro:['Especificación']};
const samples={
 CPU:[['Ryzen 5 7600',180,'AM5',88],['Core i5-12400F',115,'LGA1700',117]],
 Placa:[['B650 de referencia',140,'AM5','DDR5','ATX'],['B660 D4 de referencia',120,'LGA1700','DDR4','mATX']],
 RAM:[['Kit DDR5',85,'DDR5',32],['Kit DDR4',40,'DDR4',16]],
 GPU:[['GPU compacta',280,220,165],['GPU triple ventilador',480,325,260]],
 Fuente:[['ATX 550',65,550],['ATX 750',95,750]],
 Caja:[['Torre ATX',70,'ATX,mATX,ITX',350],['Compacta',55,'mATX,ITX',260]],
 Disco:[['SSD 1 TB',60,'NVMe',1000],['SSD 2 TB',110,'SATA',2000]],
 Disipador:[['Torre de aire',40,'AM5,LGA1700'],['Bajo perfil',32,'AM5']],
 Monitor:[['Monitor QHD',230,'2560×1440',165],['Monitor FHD',120,'1920×1080',100]]
};
let parts=JSON.parse(localStorage.getItem('banco.v1')||'[]');
const option=(select,text,value)=>select.add(new Option(text,value));
for(const type of Object.keys(schemas))option($('#type'),type,type);
function models(){const type=$('#type').value;return [...(samples[type]||[]),...parts.filter(p=>p.type===type).map(p=>p.values)]}
function refresh(){const rows=models();for(const id of ['#model','#compare']){const sel=$(id);sel.replaceChildren();rows.forEach((v,i)=>option(sel,v[0],i));if(id==='#model')option(sel,'Personalizado','new')}
 if(rows.length>1)$('#compare').selectedIndex=1;editor()}
function editor(){const type=$('#type').value,row=models()[$('#model').value]||[],form=$('#part');form.replaceChildren();
 ['Nombre','Precio €',...schemas[type]].forEach((key,i)=>{const label=document.createElement('label'),input=document.createElement('input');label.textContent=key;
 input.required=true;if(i===1||/ W$| mm$| GB$|^Hz$/.test(key)){input.type='number';input.min=i===1?'0':'1';input.step='any'}input.value=row[i]??'';label.append(input);form.append(label)});
 const b=document.createElement('button');b.textContent='Añadir a mi configuración';form.append(b);compare()}
function comparisonCard(values, label, fields){
 const card=document.createElement('article');
 const caption=document.createElement('p');
 const title=document.createElement('h3');
 const price=document.createElement('strong');
 const specs=document.createElement('dl');
 caption.className='model-label';
 caption.textContent=label;
 title.textContent=values[0]||'Modelo sin nombre';
 price.className='price';
 price.textContent=values[1]===''?'Precio pendiente':euro.format(Number(values[1]));
 fields.forEach((field,i)=>{
  const name=document.createElement('dt');
  const value=document.createElement('dd');
  name.textContent=field;
  value.textContent=values[i+2] === '' ? '—' : values[i+2] ?? '—';
  specs.append(name,value);
 });
 card.append(caption,title,price,specs);
 return card;
}
const euro=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
function compare(){
 const fields=schemas[$('#type').value];
 const second=models()[$('#compare').value];
 const first=[...$('#part').querySelectorAll('input')].map(input=>input.value);
 $('#compare').disabled=!second;
 const alternative=second
  ? comparisonCard(second,'Segundo modelo',fields)
  : Object.assign(document.createElement('p'),{className:'empty',textContent:'Añade un modelo de este tipo para poder compararlo.'});
 $('#comparison').replaceChildren(comparisonCard(first,'Modelo en edición',fields),alternative);
}
$('#type').onchange=refresh;$('#model').onchange=editor;$('#compare').onchange=compare;$('#part').oninput=compare;
$('#part').onsubmit=e=>{e.preventDefault();parts.push({type:$('#type').value,values:[...e.target.querySelectorAll('input')].map(i=>i.value.trim())});update();refresh()};
function update(){localStorage.setItem('banco.v1',JSON.stringify(parts));const root=$('#build');root.replaceChildren();
 parts.forEach(({type,values},i)=>{const p=document.createElement('p'),b=document.createElement('button');const name=document.createElement('span');name.textContent=type+' · '+values.join(' / ');b.textContent='Quitar';b.onclick=()=>{parts.splice(i,1);update();refresh()};p.append(name,b);root.append(p)});
 const get=t=>parts.find(p=>p.type===t)?.values;
 const cpu=get('CPU'),mb=get('Placa'),box=get('Caja'),psu=get('Fuente');const issues=[];
 const list=x=>x.toUpperCase().split(',').map(s=>s.trim());
 for(const unique of ['CPU','Placa','Caja','Fuente'])if(parts.filter(p=>p.type===unique).length>1)issues.push('Múltiples unidades de '+unique+' en una configuración de un solo sistema.');
 if(cpu&&mb&&cpu[2].toUpperCase()!==mb[2].toUpperCase())issues.push('Socket de CPU y placa incompatible.');
 if(box&&mb&&!list(box[2]).includes(mb[4].toUpperCase()))issues.push('La placa no cabe en la caja.');
 let watts=60;
 for(const {type,values:v} of parts){if(type==='RAM'&&mb&&v[2].toUpperCase()!==mb[3].toUpperCase())issues.push('Generación de RAM incompatible.');
 if(type==='GPU'&&box&&+v[2]>+box[3])issues.push('La GPU supera el espacio de la caja.');
 if(type==='GPU'||type==='CPU')watts+=Number(v[3]);if(type==='Disipador'&&cpu&&!list(v[2]).includes(cpu[2].toUpperCase()))issues.push('Anclaje de disipador incompatible.')}
 if(psu&&+psu[2]<watts*1.25)issues.push('Fuente por debajo del margen estimado del 25 %.');
 $('#report').textContent='Total '+parts.reduce((s,p)=>s+Number(p.values[1]),0).toFixed(2)+' € · '+(issues.join(' ')||'Sin conflictos detectados en los campos introducidos.')+' BIOS, conectores, carriles y holguras adicionales requieren comprobación del fabricante.'}
$('#print').onclick=()=>window.print();$('#csv').onclick=()=>{const quote=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';const lines=[['Tipo','Modelo','Precio EUR','Especificaciones'],...parts.map(p=>[p.type,...p.values.slice(0,2),schemas[p.type].map((k,i)=>k+'='+p.values[i+2]).join(' / ')])];
 const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='configuracion.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
function performanceEstimate(){const a=Number($('#cpu').value),b=Number($('#gpu').value);$('#fps').textContent=a>0&&b>0?'Límite aproximado: '+(1000/Math.max(a,b)).toFixed(1)+' FPS · '+(a===b?'equilibrado':a>b?'CPU':'GPU'):''}
$('#cpu').oninput=$('#gpu').oninput=performanceEstimate;refresh();update();
