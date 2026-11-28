/* ============ Calendarios de años anteriores (imágenes del Excel) + fuentes BOE/BON ============ */
/* Fuentes: solo se enlazan las que se han podido abrir; el resto se cita sin enlace. */
const SRCREF={
 boe22:{t:'BOE 21/10/2021 · Resolución de la Dirección General de Trabajo (fiestas laborales 2022)',u:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2021-17113'},
 boe23:{t:'BOE núm. 247, 14/10/2022 · Resolución de 7/10/2022 (fiestas laborales 2023)',u:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-16755'},
 boe24:{t:'BOE 27/10/2023 · Resolución de la Dirección General de Trabajo (fiestas laborales 2024)',u:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2023-22014'},
 boe25:{t:'BOE núm. 252, 18/10/2024 · Resolución de 15/10/2024 (fiestas laborales 2025)',u:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-21316'},
 boe26:{t:'BOE 28/10/2025 · Resolución de 17/10/2025 (fiestas laborales 2026)'},
 bon24:{t:'BON 23/06/2023 · Resolución 250/2023, de 5 de junio (calendario foral 2024)'},
 bon24l:{t:'BON núm. 265, 26/12/2023 · Resolución 168/2023, de 28 de noviembre (fiestas locales 2024: Pamplona, 29 de noviembre)'},
 bon23:{t:'Resolución 323/2022, de 3 de junio (calendario foral 2023). Texto no leído; la lista procede de prensa y de la imagen'},
 bon23l:{t:'Resolución 789/2022, de 22 de noviembre (fiestas locales 2023). Texto no leído'},
 bon22:{t:'Calendario foral 2022 (Orden Foral 154/2021) y fiestas locales (Res. 648/2021, modificada por Res. 19/2022). Textos no leídos'},
 bon25l:{t:'Resolución 901/2024, de 11 de diciembre (fiestas locales 2025). Texto no leído'},
 bon26:{t:'BON núm. 129, 30/06/2025 · Resolución 390/2025, de 5 de junio (calendario foral 2026)'},
 bon26l:{t:'BON núm. 241, 02/12/2025 · Resolución 682/2025, de 17 de noviembre (fiestas locales 2026: Pamplona, 30 de noviembre)'},
 bon27:{t:'BON núm. 103, 28/05/2026 · Resolución 232/2026, de 13 de mayo (calendario foral 2027)',u:'https://bon.navarra.es/es/anuncio/-/texto/2026/103/23'},
 sec:{t:'Fuente secundaria (prensa); no localizado el texto oficial'},
 conv:{t:'XX Convenio colectivo estatal de ingeniería y oficinas de estudios técnicos (BOE núm. 59, 10/03/2023), art. 22.5: el 24 y el 31 de diciembre «no serán laborables ni recuperables»',u:'https://www.boe.es/buscar/act.php?id=BOE-A-2023-6346'},
 none:{t:'No consta en los BOE/BON consultados: pendiente de validar con el convenio o la empresa'}
};
const SAFE_SRC=k=>SRCREF[k]||null;
/* h(fecha, nombre, tipo, [fuentes], nota) */
const HOLI=(d,name,kind,src,note)=>({d,name,kind,src:src||[],...(note?{note}:{})});
const DIA_NAV='Día de Navarra';
const HISTCAL={
2022:{summerStart:'2022-07-01',summerEnd:'2022-09-02',
 hol:[HOLI('2022-01-06','Epifanía del Señor','nacional',['boe22']),
  HOLI('2022-04-14','Jueves Santo','autonomico',['boe22','bon22']),
  HOLI('2022-04-15','Viernes Santo','nacional',['boe22']),
  HOLI('2022-04-18','Lunes de Pascua','autonomico',['bon22','sec']),
  HOLI('2022-07-06','San Fermín (6 de julio)','empresa',['none'],'Rojo en la imagen del Excel; no aparece en BOE/BON'),
  HOLI('2022-07-07','San Fermín','local',['bon22','sec'],'Fiesta local de Pamplona según prensa; el BON no se ha podido contrastar'),
  HOLI('2022-07-25','Santiago Apóstol','autonomico',['bon22','sec'],'Rojo en la imagen; el BOE lo marca como sustituible: Navarra lo mantiene'),
  HOLI('2022-08-15','Asunción de la Virgen','nacional',['boe22']),
  HOLI('2022-10-12','Fiesta Nacional de España','nacional',['boe22']),
  HOLI('2022-11-01','Todos los Santos','nacional',['boe22']),
  HOLI('2022-11-29','San Saturnino','local',['bon22'],'Fiesta local de Pamplona'),
  HOLI('2022-12-06','Día de la Constitución','nacional',['boe22']),
  HOLI('2022-12-08','Inmaculada Concepción','nacional',['boe22']),
  HOLI('2022-12-26','Traslado de la Natividad del Señor','nacional',['boe22','sec'],'El 25 cae en domingo y pasa al lunes 26')],
 ex:[['2022-01-03',7],['2022-01-04',7],['2022-11-30',7],['2022-12-01',7],['2022-12-27',7],['2022-12-28',7],['2022-12-29',7],
  ['2022-07-08',7,'Naranja en la imagen: color no definido en la leyenda. Se mantienen 7 h; confirmar'],
  ['2022-07-11',7,'Naranja en la imagen: color no definido en la leyenda. Se mantienen 7 h; confirmar'],
  ['2022-07-12',7,'Naranja en la imagen: color no definido en la leyenda. Se mantienen 7 h; confirmar'],
  ['2022-07-13',7,'Naranja en la imagen: color no definido en la leyenda. Se mantienen 7 h; confirmar'],
  ['2022-07-14',7,'Naranja en la imagen: color no definido en la leyenda. Se mantienen 7 h; confirmar']]},
2023:{summerStart:'2023-06-26',summerEnd:'2023-09-08',
 hol:[HOLI('2023-01-06','Epifanía del Señor','nacional',['boe23']),
  HOLI('2023-04-06','Jueves Santo','autonomico',['boe23','sec']),
  HOLI('2023-04-07','Viernes Santo','nacional',['boe23']),
  HOLI('2023-04-10','Lunes de Pascua','autonomico',['boe23','sec']),
  HOLI('2023-05-01','Fiesta del Trabajo','nacional',['boe23']),
  HOLI('2023-07-06','San Fermín (6 de julio)','empresa',['none'],'Rojo en la imagen del Excel; no aparece en BOE/BON'),
  HOLI('2023-07-07','San Fermín','local',['bon23l','sec'],'Fiesta local de Pamplona según prensa; el BON no se ha podido contrastar'),
  HOLI('2023-07-25','Santiago Apóstol','autonomico',['boe23','sec']),
  HOLI('2023-08-15','Asunción de la Virgen','nacional',['boe23']),
  HOLI('2023-10-12','Fiesta Nacional de España','nacional',['boe23']),
  HOLI('2023-11-01','Todos los Santos','nacional',['boe23']),
  HOLI('2023-11-29','San Saturnino','local',['bon23l','sec'],'Fiesta local de Pamplona'),
  HOLI('2023-12-04','Traslado de San Francisco Javier','autonomico',['bon23','sec'],DIA_NAV+': el 3 cae en domingo y pasa al lunes 4'),
  HOLI('2023-12-06','Día de la Constitución','nacional',['boe23']),
  HOLI('2023-12-08','Inmaculada Concepción','nacional',['boe23']),
  HOLI('2023-12-25','Natividad del Señor','nacional',['boe23'])],
 ex:[['2023-01-02',7],['2023-01-03',7],['2023-01-04',7],['2023-12-26',7],['2023-12-27',7],['2023-12-28',7],
  ['2023-10-11',8.25,'Víspera sin reducción en la imagen'],['2023-10-31',8.25,'Víspera sin reducción en la imagen'],['2023-11-28',8.25,'Víspera sin reducción en la imagen']]},
2024:{summerStart:'2024-06-24',summerEnd:'2024-09-06',
 hol:[HOLI('2024-01-01','Año Nuevo','nacional',['bon24']),
  HOLI('2024-03-28','Jueves Santo','autonomico',['bon24']),
  HOLI('2024-03-29','Viernes Santo','nacional',['bon24','boe24']),
  HOLI('2024-04-01','Lunes de Pascua','autonomico',['bon24']),
  HOLI('2024-05-01','Fiesta del Trabajo','nacional',['bon24']),
  HOLI('2024-07-25','Santiago Apóstol','autonomico',['bon24']),
  HOLI('2024-08-15','Asunción de la Virgen','nacional',['bon24']),
  HOLI('2024-11-01','Todos los Santos','nacional',['bon24']),
  HOLI('2024-11-29','San Saturnino','local',['bon24l'],'Fiesta local de Pamplona'),
  HOLI('2024-12-03','San Francisco Javier','autonomico',['bon24'],DIA_NAV),
  HOLI('2024-12-06','Día de la Constitución','nacional',['bon24']),
  HOLI('2024-12-24','Nochebuena','empresa',['conv'],'Convenio: día no laborable ni recuperable'),
  HOLI('2024-12-25','Natividad del Señor','nacional',['bon24']),
  HOLI('2024-12-31','Nochevieja','empresa',['conv'],'Convenio: día no laborable ni recuperable')],
 ex:[['2024-01-02',7],['2024-01-03',7],['2024-01-04',7],['2024-03-25',7],['2024-03-26',7],['2024-04-29',7],['2024-05-02',7],['2024-12-04',7],['2024-12-26',7]]},
2025:{summerStart:'2025-06-23',summerEnd:'2025-09-05',
 hol:[HOLI('2025-01-01','Año Nuevo','nacional',['boe25']),
  HOLI('2025-01-06','Epifanía del Señor','nacional',['boe25']),
  HOLI('2025-04-17','Jueves Santo','autonomico',['sec']),
  HOLI('2025-04-18','Viernes Santo','nacional',['boe25']),
  HOLI('2025-04-21','Lunes de Pascua','autonomico',['sec']),
  HOLI('2025-05-01','Fiesta del Trabajo','nacional',['boe25']),
  HOLI('2025-07-07','San Fermín','local',['bon25l','sec'],'Fiesta local de Pamplona según prensa; el BON no se ha podido contrastar'),
  HOLI('2025-07-25','Santiago Apóstol','autonomico',['sec']),
  HOLI('2025-08-15','Asunción de la Virgen','nacional',['boe25']),
  HOLI('2025-12-03','San Francisco Javier','autonomico',['sec'],DIA_NAV),
  HOLI('2025-12-08','Inmaculada Concepción','nacional',['boe25']),
  HOLI('2025-12-24','Nochebuena','empresa',['conv'],'Convenio: día no laborable ni recuperable'),
  HOLI('2025-12-25','Natividad del Señor','nacional',['boe25']),
  HOLI('2025-12-31','Nochevieja','empresa',['conv'],'Convenio: día no laborable ni recuperable')],
 ex:[['2025-01-02',7],['2025-12-01',7],['2025-12-04',7],['2025-12-29',7]]},
2026:{summerStart:'2026-06-29',summerEnd:'2026-09-04',
 hol:[HOLI('2026-01-01','Año Nuevo','nacional',['bon26','boe26']),
  HOLI('2026-01-06','Epifanía del Señor','nacional',['bon26','boe26']),
  HOLI('2026-03-19','San José','autonomico',['bon26','boe26'],'El BOE lo deja como sustituible; Navarra lo mantiene'),
  HOLI('2026-04-02','Jueves Santo','autonomico',['bon26','boe26']),
  HOLI('2026-04-03','Viernes Santo','nacional',['bon26','boe26']),
  HOLI('2026-04-06','Lunes de Pascua','autonomico',['bon26','boe26']),
  HOLI('2026-05-01','Fiesta del Trabajo','nacional',['bon26','boe26']),
  HOLI('2026-07-06','San Fermín (6 de julio)','empresa',['none'],'Rojo en la imagen del Excel; no aparece en BOE/BON'),
  HOLI('2026-07-07','San Fermín','local',['bon26l','sec'],'Rojo en la imagen. No figura en la lista de festivos de 2026 de Pamplona consultada (que recoge solo el 30 de noviembre): confirmar'),
  HOLI('2026-10-12','Fiesta Nacional de España','nacional',['bon26','boe26']),
  HOLI('2026-11-02','Día siguiente a Todos los Santos','autonomico',['bon26','boe26'],'Traslado: el 1 de noviembre cae en domingo'),
  HOLI('2026-11-30','Traslado de San Saturnino','local',['bon26l'],'Fiesta local de Pamplona: el 29 cae en domingo'),
  HOLI('2026-12-03','San Francisco Javier','autonomico',['bon26'],DIA_NAV),
  HOLI('2026-12-08','Inmaculada Concepción','nacional',['bon26','boe26']),
  HOLI('2026-12-24','Nochebuena','empresa',['conv'],'Convenio: día no laborable ni recuperable'),
  HOLI('2026-12-25','Natividad del Señor','nacional',['bon26','boe26']),
  HOLI('2026-12-31','Nochevieja','empresa',['conv'],'Convenio: día no laborable ni recuperable')],
 ex:[['2026-12-02',8.25,'Víspera sin reducción en la imagen'],['2026-12-23',8.25,'Víspera sin reducción en la imagen'],['2026-12-30',8.25,'Víspera sin reducción en la imagen']]}
};
/* Referencias para 2027 (calendario ya importado) */
const SRC2027={'2027-01-01':['bon27'],'2027-01-06':['bon27'],'2027-03-25':['bon27'],'2027-03-26':['bon27'],'2027-03-29':['bon27'],'2027-10-12':['bon27'],'2027-11-01':['bon27'],'2027-12-03':['bon27'],'2027-12-06':['bon27'],'2027-12-08':['bon27'],'2027-07-06':['none'],'2027-07-07':['sec'],'2027-11-29':['sec'],'2027-12-24':['conv'],'2027-12-31':['conv'],'2027-03-19':['bon27']};
function histCal(Y){
  const D=HISTCAL[Y];if(!D)return null;
  return{configured:true,rules:{weekdayH:8.25,fridayH:7,eveH:7,summerH:7,weekendH:0,holidayH:0,summerStart:D.summerStart,summerEnd:D.summerEnd,priority:[...PRIORITY]},
   holidays:D.hol.map(h=>({...h,src:[...h.src]})),exceptions:D.ex.map(([d,h,note])=>({d,h,note:note||'Según la imagen del calendario del Excel'})),fromImage:true};
}
/* Añade a un estado ya importado los calendarios que falten y completa las fuentes de 2027. No toca ejercicios ya configurados. */
function migrateHist(st){
  const added=[];
  Object.keys(HISTCAL).forEach(Y=>{const c=st.calendars[Y];if(!c||!c.configured){st.calendars[Y]=histCal(+Y);added.push(+Y)}});
  const c27=st.calendars[2027];
  if(c27){c27.holidays.forEach(h=>{if(!h.src&&SRC2027[h.d])h.src=[...SRC2027[h.d]];
    if(h.d==='2027-10-12'&&/no figura en tu lista/.test(h.note||''))h.note='Rojo en la imagen y recogido en el calendario foral publicado en el BON (aunque no figuraba en tu lista de fechas).'});
    const sj=c27.holidays.find(h=>h.d==='2027-03-19');if(sj&&sj.kind==='nacional'&&!sj.src){sj.kind='autonomico';sj.note=sj.note||'San José: festivo autonómico de Navarra (calendario foral del BON), no nacional.'}}
  return added;
}
