const px=(s,e,h,d,f,x)=>Object.assign({s,e,h,d:d||'',f:f||''},x||{});
const DATA={
 2021:{a:161,c:0,xl:{total:161,end:-2},periods:[
  px('2021-07-06','2021-07-14',25,'San Fermín: 5 días × 5 h'),
  px('2021-08-28','2021-09-12',75,'4 días × 8,25 h + 6 días × 7 h'),
  px('2021-10-09','2021-10-12',7),px('2021-10-29','2021-11-01',7),px('2021-11-26','2021-11-29',7),
  px('2021-12-02','2021-12-12',28),
  px('2022-01-06','2022-01-09',7,'Descontado en la hoja 2021'),px('2022-01-14','2022-01-16',7,'Descontado en la hoja 2021')],
  issues:['Dos periodos de enero de 2022 se descuentan en la hoja 2021, que cierra en −2 h.']},
 2022:{a:175,c:0,xl:{total:175,end:15.5},periods:[
  px('2022-01-28','2022-01-28',7),px('2022-04-29','2022-04-29',7),
  px('2022-06-16','2022-06-20',19.5,'2,5 días'),px('2022-07-26','2022-07-27',14),px('2022-08-16','2022-08-22',35),
  px('2022-10-28','2022-11-01',14),px('2022-11-18','2022-11-18',7),
  px('2022-12-26','2023-01-08',56,'Cruza de ejercicio; se descuenta aquí')],
  issues:['La celda F2 anota «+1 (29/11/2022)»: un día extra que no está en las 175 h.',
          'Bloque «PDTES 2021»: 5 h − 7 h = −2 h, sin aplicar al saldo de 2022.']},
 2023:{a:176.47,c:15.47,xl:{total:191.94,end:20.69},periods:[
  px('2023-02-09','2023-02-12',11,'1,5714 días','Horas con decimales (1,5714286 días × 7 h)'),
  px('2023-04-25','2023-04-25',4),px('2023-05-15','2023-05-21',11),px('2023-07-01','2023-07-09',21),
  px('2023-07-22','2023-07-30',28),px('2023-08-11','2023-08-15',14),px('2023-10-17','2023-10-17',4),
  px('2023-11-03','2023-11-03',7),px('2023-12-01','2023-12-10',21),px('2023-12-23','2024-01-01',28),
  px('2024-01-05','2024-01-05',7,'Descontado en la hoja 2023'),
  px(null,null,7,'Consumo del arrastre sin fecha','Sin fecha en el Excel',{src:'carry'}),
  px(null,null,8.25,'Consumo del arrastre sin fecha','Sin fecha en el Excel',{src:'carry'})],
  issues:['Arrastre de 2022 = 2,21 días × 7 h = 15,47 h, con dos consumos sin fecha (7 h y 8,25 h). Quedan 0,22 h que el Excel no suma al saldo final (20,47 h).']},
 2024:{a:182,c:21,xl:{total:203,end:20},periods:[
  px('2024-01-05','2024-01-05',7),px('2024-02-14','2024-02-14',4),px('2024-03-27','2024-03-27',7),
  px('2024-04-25','2024-04-25',4,'','Fin escrito como 25/04/2025; se toma el mismo día'),
  px('2024-07-15','2024-07-15',7),
  px('2024-07-26','2024-07-26',7,'','Año escrito como 2014; se interpreta 2024'),
  px('2024-08-14','2024-08-19',21,'3 días','Año de inicio escrito como 2023; se interpreta 2024'),
  px('2024-09-02','2024-09-03',35,'5 días','Cinco días pero fechas del 2 al 3 de septiembre'),
  px('2024-09-20','2024-09-20',7),px('2024-10-31','2024-10-31',7),px('2024-11-28','2024-12-08',28),
  px('2024-12-21','2025-01-06',42,'Cruza de ejercicio; se descuenta aquí'),
  px('2025-01-10','2025-01-10',7,'Descontado en la hoja 2024')],
  issues:['Arrastre de 2023: el Excel usa 21 h (3 días) aunque la hoja 2023 cerraba en 20,47 h.']},
 2025:{a:182,c:28,xl:{total:210,end:21.75},periods:[
  px('2025-01-10','2025-01-10',7,'','Año escrito como 2024; se interpreta 2025. Puede duplicar el 10/01/2025 de la hoja 2024'),
  px('2025-01-17','2025-01-17',7,'','Año escrito como 2024; se interpreta 2025'),
  px('2025-04-25','2025-04-28',15.25,'Galicia (etiqueta del Excel)'),px('2025-06-23','2025-06-23',7),
  px('2025-07-10','2025-07-18',49,'Gran Canaria (etiqueta del Excel)'),
  px('2025-08-11','2025-08-11',7),px('2025-08-14','2025-08-14',7),
  px('2025-11-21','2025-12-02',61,'4 días × 7 h + 4 días × 8,25 h'),
  px('2025-12-24','2026-01-04',28,'Cruza de ejercicio; se descuenta aquí','Fin escrito como 04/01/2025; se interpreta 2026')],
  issues:['Cierra en 21,75 h; la hoja 2026 arranca con 23 h de arrastre (1,25 h de diferencia).']},
 2026:{a:168,c:23,xl:{total:191,end:14,snap:{date:'2026-11-24',gen:150.5095890410959,libre:-3.490410958904107,used:177}},periods:[
  px('2026-01-27','2026-01-30',7,'Fraccionado 2 h / 2 h / 2 h / 1 h','Fin escrito como 30/01/2025; se interpreta 2026'),
  px('2026-03-09','2026-03-09',8.25),px('2026-03-16','2026-03-16',8.25,'Galicia (etiqueta del Excel)'),
  px('2026-04-01','2026-04-01',7,'','Año escrito como 2025; se interpreta 2026 (1/4/2026 es víspera de Jueves Santo)'),
  px('2026-04-09','2026-04-09',4,'Medio día','Año escrito como 2025; se interpreta 2026'),
  px('2026-04-10','2026-04-10',7,'','Año escrito como 2025; se interpreta 2026'),
  px('2026-07-24','2026-07-27',14,'2 días'),px('2026-08-13','2026-08-18',28,'4 días'),
  px('2026-08-31','2026-09-04',35,'5 días'),
  px('2026-10-09','2026-10-14',23.5,'7 h + 8,25 h + 8,25 h','Horas escritas a mano; el Excel cuenta «1 día»'),
  px('2026-10-30','2026-10-30',7),px('2026-11-27','2026-11-27',7),
  px('2026-12-04','2026-12-08',14,'2 días'),px('2026-12-21','2026-12-21',7)],
  issues:['Arrastre de 23 h frente a 21,75 h con las que cerraba 2025.',
          'La hoja 2027 usa 21 h de arrastre, pero esta hoja cierra en 14 h.',
          'El Excel suma como «disfrutadas» los periodos de diciembre, aún no transcurridos.']},
 2027:{a:182,c:21,xl:{total:203,end:203},periods:[],
  issues:['Arrastre de 21 h del Excel: no coincide con el cierre previsto de 2026 (14 h).',
          'El 19 de marzo de 2027 (San José) figura en el BON y se ha marcado como festivo, aunque la imagen del Excel no lo muestra en rojo.']}
};

/* ============ Datos importados de Vacaciones.xlsx ============ */
const EXCEL_REF=DATA;
const CAL2027={
  configured:true,
  rules:{weekdayH:8.25,fridayH:7,eveH:7,summerH:7,weekendH:0,holidayH:0,summerStart:'2027-06-28',summerEnd:'2027-09-03',priority:[...PRIORITY]},
  holidays:[
    {d:'2027-01-01',name:'Año Nuevo',kind:'nacional'},
    {d:'2027-01-06',name:'Epifanía del Señor',kind:'nacional'},
    {d:'2027-03-19',name:'San José',kind:'autonomico',note:'Recogido en el calendario foral del BON; la imagen del Excel no lo marcaba en rojo. Festivo según tu indicación.'},
    {d:'2027-03-25',name:'Jueves Santo',kind:'nacional'},
    {d:'2027-03-26',name:'Viernes Santo',kind:'nacional'},
    {d:'2027-03-29',name:'Lunes de Pascua',kind:'autonomico'},
    {d:'2027-07-06',name:'San Fermín',kind:'local'},
    {d:'2027-07-07',name:'San Fermín',kind:'local'},
    {d:'2027-10-12',name:'Fiesta Nacional de España',kind:'nacional',note:'Rojo en la imagen y recogido en el calendario foral publicado en el BON (aunque no figuraba en tu lista de fechas).'},
    {d:'2027-11-01',name:'Todos los Santos',kind:'nacional'},
    {d:'2027-11-29',name:'San Saturnino',kind:'local'},
    {d:'2027-12-03',name:'San Francisco Javier',kind:'autonomico',note:'Día de Navarra'},
    {d:'2027-12-06',name:'Día de la Constitución',kind:'nacional'},
    {d:'2027-12-08',name:'Inmaculada Concepción',kind:'nacional'},
    {d:'2027-12-24',name:'Nochebuena',kind:'empresa',note:'Rojo en la imagen'},
    {d:'2027-12-31',name:'Nochevieja',kind:'empresa',note:'Rojo en la imagen'}],
  exceptions:[{d:'2027-01-04',h:7,note:'Verde en la imagen; no responde a ninguna regla base'}]};
const CATALOG0=()=>{const url='https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',v='2026-11-24';
 const c=(id,name,legal,dur,unit,crit,extra)=>Object.assign({id,name,legal,dur,unit,crit,url,verified:v,notes:'',quotaHours:null},extra||{});
 return[
  c('matrimonio','Matrimonio o pareja de hecho','Art. 37.3.a ET','15 días naturales','natural','Días naturales, contando ambos extremos'),
  c('grave','Accidente o enfermedad grave, hospitalización o cirugía sin ingreso','Art. 37.3.b ET','5 días','natural','El artículo no fija si son naturales o laborables ni el día inicial: confirmar con el convenio',{notes:'Cónyuge, pareja de hecho, parientes hasta segundo grado y convivientes que requieran cuidado.'}),
  c('fallecimiento','Fallecimiento de cónyuge, pareja o parientes hasta segundo grado','Art. 37.3.b bis ET','2 días (4 si hay desplazamiento)','natural','No se fija el tipo de días: confirmar con el convenio'),
  c('traslado','Traslado de domicilio habitual','Art. 37.3.c ET','1 día','natural','Un día'),
  c('deber','Deber inexcusable de carácter público y personal','Art. 37.3.d ET','Tiempo indispensable','horas','Horas realmente necesarias'),
  c('sindical','Funciones sindicales o de representación','Art. 37.3.e ET','Según ley o convenio','horas','Términos legales o convencionales'),
  c('prenatal','Exámenes prenatales y preparación al parto','Art. 37.3.f ET','Tiempo indispensable','horas','Dentro de la jornada de trabajo'),
  c('movilidad','Imposibilidad de acceso al centro (restricciones de movilidad o riesgo grave)','Art. 37.3.g ET','Hasta 4 días','natural','Después, mientras duren las circunstancias'),
  c('donacion','Actos preparatorios de donación de órganos o tejidos','Art. 37.3 ET','Tiempo indispensable','horas','Si deben hacerse dentro de la jornada'),
  c('lactancia','Lactancia','Art. 37.4 ET','1 hora diaria hasta los 9 meses','horas','Divisible en dos fracciones; sustituible por reducción o acumulación en jornadas completas'),
  c('fuerza','Fuerza mayor familiar urgente','Art. 37.9 ET','Horas equivalentes a 4 días al año','horas','Según convenio o acuerdo; con acreditación del motivo',{quotaHours:null,notes:'Indica el cupo anual en horas cuando lo conozcas.'}),
  c('otro','Otro permiso o derecho (personalizado)','','Según convenio o acuerdo de empresa','natural','Definir criterio')];};
function buildImport(){
  const today=todayIso(), st={years:{},periods:[],permits:[],calendars:{2027:JSON.parse(JSON.stringify(CAL2027))},catalog:CATALOG0(),log:[],meta:{imported:true,importedAt:new Date().toISOString()}};
  migrateHist(st);migrateCatalog(st);
  Object.keys(DATA).map(Number).forEach(Y=>{
    const D=DATA[Y];
    st.years[Y]={a:D.a,c:D.c,start:Y+'-01-01',end:Y+'-12-31',genMethod:'prop',consume:'oldest',carryExpiry:null,xl:{...D.xl},issues:[...D.issues]};
    D.periods.forEach((q,i)=>{
      const past=q.s?q.e<today:Y<yOf(today);
      st.periods.push({id:'x'+Y+'-'+i,year:Y,s:q.s,e:q.e,desc:q.d||'',status:past?'done':'plan',confirmed:past,hoursMode:'fixed',fixedHours:q.h,
        reqDate:'',apprDate:'',notes:q.f?'Importado del Excel. '+q.f:'Importado del Excel.',ref:'',tentative:q.s==='2026-12-21',bag:q.src==='carry'?'carry':'auto',src:q.src||'',flag:q.f||''});
    });
  });
  st.permits.push({id:'matrimonio-2027',catalogId:'matrimonio',type:'Matrimonio o pareja de hecho',legal:'15 días naturales',agreed:'15 días naturales',agreedN:15,
    segs:[{s:'2027-07-23',e:'2027-08-06'}],unit:'natural',crit:'Días naturales, contando ambos extremos',continuous:true,status:'plan',docs:'',docsOk:false,hours:0,notes:'Registro inicial según el proyecto.'});
  st.log.push({t:new Date().toISOString(),a:'Importación',d:'Datos del Excel (2021-2027), calendario de Navarra 2027 y permiso de matrimonio'});
  return st;
}
