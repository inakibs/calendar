/* ============ Catálogo de permisos: una entrada por concepto ============ */
/* El Estatuto (art. 37) es la base; lo que diga el convenio de cada concepto está en CONV_PERMITS (9b-norm.js). */
const BOE_RDL42='https://www.boe.es/boe/dias/2026/11/25/pdfs/BOE-A-2026-24700.pdf';
const RDL42_FROM='2026-11-26'; /* entrada en vigor del RDL 42/2026, pendiente de convalidación */
const RDL42_AVISO='Real Decreto-ley 42/2026, en vigor desde el 26/11/2026 y pendiente de convalidación';
const CAT_REV='2026-11-30'; /* súbela cuando cambie el catálogo oficial y haya que actualizar cuentas */
const CATALOG0=()=>{const url='https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',v='2026-11-24';
 const c=(id,name,legal,dur,unit,crit,extra)=>Object.assign({id,name,legal,dur,unit,crit,url,verified:v,notes:'',quotaHours:null},extra||{});
 return[
  c('matrimonio','Matrimonio o pareja de hecho','Art. 37.3.a ET','15 días naturales','natural','Días naturales, contando ambos extremos'),
  c('grave','Accidente o enfermedad grave, hospitalización o cirugía sin ingreso','Art. 37.3.b ET','5 días','natural','El artículo no fija si son naturales o laborables ni el día inicial: confirmar con el convenio',{notes:'Cónyuge, pareja de hecho, parientes hasta segundo grado y convivientes que requieran cuidado.'}),
  c('fallecimiento','Duelo por fallecimiento','Art. 37.3.b bis ET','10 días laborables (cónyuge, pareja, padres o hijos); 3, o 5 con desplazamiento (resto hasta segundo grado)','laborable','Días laborables; puede empezar en las 4 semanas siguientes al fallecimiento',{url:BOE_RDL42,verified:CAT_REV,norma:RDL42_FROM,notes:RDL42_AVISO+'.'}),
  c('ayuda-morir','Acompañamiento en la prestación de ayuda para morir','Art. 37.3.i ET','1 día, el de la prestación','natural','El día en que se realiza; solo la persona designada por quien la recibe',{url:BOE_RDL42,verified:CAT_REV,norma:RDL42_FROM,notes:RDL42_AVISO+'.'}),
  c('traslado','Traslado de domicilio habitual','Art. 37.3.c ET','1 día','natural','Un día'),
  c('deber','Deber inexcusable de carácter público y personal','Art. 37.3.d ET','Tiempo indispensable','horas','Horas realmente necesarias'),
  c('sindical','Funciones sindicales o de representación','Art. 37.3.e ET','Según ley o convenio','horas','Términos legales o convencionales'),
  c('prenatal','Exámenes prenatales y preparación al parto','Art. 37.3.f ET','Tiempo indispensable','horas','Dentro de la jornada de trabajo'),
  c('movilidad','Imposibilidad de acceso al centro (restricciones de movilidad o riesgo grave)','Art. 37.3.g ET','Hasta 4 días','natural','Después, mientras duren las circunstancias'),
  c('donacion','Actos preparatorios de donación de órganos o tejidos','Art. 37.3 ET','Tiempo indispensable','horas','Si deben hacerse dentro de la jornada'),
  c('lactancia','Lactancia','Art. 37.4 ET','1 hora diaria hasta los 9 meses','horas','Divisible en dos fracciones; sustituible por reducción o acumulación en jornadas completas'),
  c('fuerza','Fuerza mayor familiar urgente','Art. 37.9 ET','Horas equivalentes a 4 días al año','horas','Según convenio o acuerdo; con acreditación del motivo',{quotaHours:null,notes:'Indica el cupo anual en horas cuando lo conozcas.'}),
  c('otro','Otro permiso o derecho (personalizado)','','Según convenio o acuerdo de empresa','natural','Definir criterio')];};

/* ============ Duelo: la regla depende del parentesco y de la fecha del fallecimiento ============ */
const KIN={cercano:'Cónyuge, pareja de hecho, padres o hijos',resto:'Resto hasta segundo grado: suegros, yernos, nueras, hijastros, hermanos, abuelos, nietos, cuñados'};
function dueloRule(fecha,kin,viaje){
  if(!KIN[kin])return null;
  const dias=n=>n+' días laborables';
  if(fecha>=RDL42_FROM){const n=kin==='cercano'?10:viaje?5:3;
    return{nueva:true,n,unit:'laborable',legal:dias(n),agreed:dias(n),crit:'Días laborables; puede empezar en las 4 semanas siguientes al fallecimiento',
      note:kin==='cercano'?'El convenio da 4 días: se aplica el Estatuto.':'El convenio da 2 días (4 con más de 200 km en cada viaje): se aplica el Estatuto.'}}
  if(kin==='cercano')return{nueva:false,n:4,unit:'laborable',legal:viaje?'4 días':'2 días (4 con desplazamiento)',agreed:dias(4),crit:'Días laborables, desplazamientos incluidos',
    note:'Regla anterior al 26/11/2026: el convenio (art. 24.1.c) mejora el Estatuto.'};
  const n=viaje?4:2;
  return{nueva:false,n,unit:'laborable',legal:n+' días',agreed:dias(n),crit:'Confirmar el tipo de días',
    note:viaje?'Regla anterior al 26/11/2026: el Estatuto daba 4 días con desplazamiento sin fijar el tipo; el convenio los da laborables solo con más de 200 km en cada viaje.':'Regla anterior al 26/11/2026: 2 días, laborables según el convenio.'};
}

/* ============ Actualización del catálogo de una cuenta ============ */
/* Textos anteriores: una entrada solo se sustituye si sigue igual que cuando la puso la app. */
const CAT_ANTERIOR={
  fallecimiento:{name:'Fallecimiento de cónyuge, pareja o parientes hasta segundo grado',legal:'Art. 37.3.b bis ET',dur:'2 días (4 si hay desplazamiento)',unit:'natural',crit:'No se fija el tipo de días: confirmar con el convenio'},
  'fallecimiento-nuclear':{name:'Fallecimiento de cónyuge, progenitores o hijos (convenio)',legal:'Art. 24.1.c XX Convenio',dur:'4 días laborables',unit:'laborable',crit:'Días laborables'}
};
const sinEditar=c=>['name','legal','dur','unit','crit','notes','quotaHours'].every(k=>String(c[k]??'')===String(CAT_ANTERIOR[c.id][k]??''));
/* Deja una sola entrada de duelo y reasigna los permisos registrados (sin cambiar lo que se apuntó en ellos) */
function unifyDuelo(st){
  const nueva=CATALOG0().find(c=>c.id==='fallecimiento'),cat=st.catalog.filter(c=>c.id!=='fallecimiento-nuclear');
  const i=cat.findIndex(c=>c.id==='fallecimiento'),otro=cat.findIndex(c=>c.id==='otro');
  if(i>=0)cat[i]=nueva;else cat.splice(otro<0?cat.length:otro,0,nueva);
  st.catalog=cat;
  st.permits=st.permits.map(p=>p.catalogId==='fallecimiento-nuclear'?{...p,catalogId:'fallecimiento',kin:'cercano'}:p);
  if(st.meta&&st.meta.rev){delete st.meta.rev.fallecimiento;delete st.meta.rev['fallecimiento-nuclear']}
}
/* Entradas de duelo con cambios propios: no se tocan sin permiso */
const dueloPendiente=st=>st.catalog.some(c=>c.id==='fallecimiento-nuclear'||(c.id==='fallecimiento'&&!c.norma));
const needsCatalogUpgrade=st=>!!(st.catalog||[]).length&&!((st.meta||{}).catRev>=CAT_REV);
/* Se ejecuta una vez por cuenta y versión. Devuelve lo que ha cambiado. */
function upgradeCatalog(st){
  if(!needsCatalogUpgrade(st))return[];
  const out=[];st.meta={...(st.meta||{})};if(st.meta.rev)st.meta.rev={...st.meta.rev};st.permits=st.permits||[];
  if(st.meta.imported){const nc=addConvenio(st);if(nc.length)out.push('Permisos del convenio añadidos: '+nc.join(', '))}
  const duelo=st.catalog.filter(c=>c.id==='fallecimiento'||c.id==='fallecimiento-nuclear');
  if(duelo.some(c=>c.id==='fallecimiento-nuclear'||!c.norma)){
    if(duelo.every(c=>c.norma||sinEditar(c))){unifyDuelo(st);out.push('Duelo por fallecimiento: una sola entrada con las reglas del RDL 42/2026')}
    else out.push('Duelo por fallecimiento: hay cambios tuyos y no se ha modificado');
  }
  if(!st.catalog.some(c=>c.id==='ayuda-morir')){
    const cat=[...st.catalog],i=cat.findIndex(c=>c.id==='fallecimiento'),o=cat.findIndex(c=>c.id==='otro');
    cat.splice(i>=0?i+1:o<0?cat.length:o,0,CATALOG0().find(c=>c.id==='ayuda-morir'));st.catalog=cat;out.push('Añadido el permiso de ayuda para morir');
  }
  st.meta.catRev=CAT_REV;
  return out;
}
