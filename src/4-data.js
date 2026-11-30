/* ============ Catálogo de permisos del Estatuto de los Trabajadores (art. 37) ============ */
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
