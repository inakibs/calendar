/* ============ Pruebas automáticas del motor ============ */
function nthWd(Y,m,wd,n){let t=Date.UTC(Y,m,1);while(((new Date(t).getUTCDay()+6)%7)!==wd)t+=MSD;return I(t+(n-1)*7*MSD)}
const IMGCOL={"2022": "WWGGGRGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBGRRWWRBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGRROWWOOOOGWWGGGGGWWRGGGGWWGGGGGWWGGGGGWWRGGGGWWGGGGGWWGGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBGRBGWWBBBBGWWBBBBGWWGRBBGWWBBBBGWWBBBBGWWBBBBGWWGRGGGWWGRGRGWWBBBBGWWBBBBGWWRGGGGW", "2023": "WGGGGRWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBGRRWWRBBBGWWBBBBGWWBBBBGWWRBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGGGGWWGGGRRWWGGGGGWWGGGGGWWGRGGGWWGGGGGWWGGGGGWWGRGGGWWGGGGGWWGGGGGWWGGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBRGWWBBBBGWWBBBBGWWBBRBGWWBBBBGWWBBBBGWWBBBBGWWBBRBGWWRGRGRWWBBBBGWWBBBBGWWRGGGGWW", "2024": "RGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGGRRWWRBBBGWWBBBBGWWBBBBGWWBBBBGWWGGRGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWGGGRGWWGGGGGWWGGGGGWWGGGRGWWGGGGGWWGGGGGWWGGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBGRWWBBBBGWWBBBBGWWBBBBGWWBBBGRWWGRGGRWWBBBBGWWBBBBGWWGRRGGWWGR", "2025": "RGGWWRBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBGRRWWRBBBGWWBBGRGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGGGGWWGGGGGWWRGGGGWWGGGGGWWGGGGRWWGGGGGWWGGGGGWWGGGGRWWGGGGGWWGGGGGWWGGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGRGGWWRBBBGWWBBBBGWWBGRRGWWGGR", "2026": "RGWWGRBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBGRGWWBBBBGWWBBGRRWWRBBBGWWBBBBGWWBBBBGWWBBBGRWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWGGGGGWWRRGGGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWGGGGGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWBBBBGWWRBBBGWWBBBBGWWBBBBGWWRBBBGWWBBBBGWWBBBBGWWBBBBGWWRBBRGWWGRBBGWWBBBBGWWBBBRRWWBBBR"};
function runTests(){
  const sS=S,sT=window.__TODAY,res=[];
  const T=(name,fn)=>{try{const r=fn();res.push({name,ok:r===true||(r&&r.ok===true),detail:r&&r.detail||''})}catch(e){res.push({name,ok:false,detail:String(e&&e.stack||e)})}};
  const fresh=()=>{S={years:{2031:{a:182,c:0,start:'2031-01-01',end:'2031-12-31',genMethod:'prop',consume:'oldest',carryExpiry:null}},periods:[],permits:[],calendars:{},catalog:[],log:[],meta:{}};
    const hol=nthWd(2031,9,3,1);S.calendars[2031]={...defaultCal(2031),configured:true,holidays:[{d:hol,name:'Festivo de prueba',kind:'nacional'}]};
    S.calendars[2032]={...defaultCal(2032),configured:true,holidays:[{d:'2032-01-01',name:'Año Nuevo',kind:'nacional'}]};bump();return hol};
  const per=o=>({id:uid(),year:2031,desc:'',status:'plan',confirmed:false,hoursMode:'calc',fixedHours:0,tentative:false,bag:'auto',...o});
  try{
    const hol=fresh();
    T('Lunes normal = 8,25 h',()=>{const d=nthWd(2031,1,0,2);return{ok:near(effH(d),8.25),detail:d+' → '+effH(d)}});
    T('Viernes = 7 h',()=>{const d=nthWd(2031,1,4,2);return{ok:near(effH(d),7),detail:d+' → '+effH(d)}});
    T('Víspera de festivo = 7 h',()=>{const d=addD(hol,-1);return{ok:near(effH(d),7)&&dayInfo(d).rule==='eve',detail:d+' → '+effH(d)+' ('+dayInfo(d).label+')'}});
    T('Periodo de verano = 7 h',()=>{const d=nthWd(2031,6,1,2);return{ok:near(effH(d),7)&&dayInfo(d).rule==='summer',detail:d+' → '+effH(d)}});
    T('Festivo = 0 h',()=>({ok:effH(hol)===0&&dayInfo(hol).rule==='holiday',detail:hol}));
    T('Sábado y domingo = 0 h',()=>{const s=nthWd(2031,1,5,2);return{ok:effH(s)===0&&effH(addD(s,1))===0,detail:s}});
    T('Periodo que atraviesa dos meses (dos semanas normales = 80 h)',()=>{const s=nthWd(2031,1,0,4),e=addD(s,11);const h=periodHours(per({s,e}));return{ok:near(h,80)&&s.slice(5,7)!==e.slice(5,7),detail:s+' a '+e+' → '+h+' h'}});
    T('Periodo que atraviesa dos ejercicios usa el calendario de cada año',()=>{const h=periodHours(per({s:'2031-12-29',e:'2032-01-02'}));return{ok:near(h,30.5),detail:'8,25+8,25+7(víspera)+0(festivo)+7 = 30,5 → '+h}});
    T('Permiso en fin de semana: cuenta días naturales y no consume',()=>{const f=nthWd(2031,1,4,2),m=addD(f,3);const pm={id:'p',status:'plan',segs:[{s:f,e:m}]};const st=permitStats(pm);return{ok:st.nat===4&&st.lab===2,detail:st.nat+' naturales, '+st.lab+' laborables'}});
    T('Vacaciones dentro de un permiso consumen 0 h',()=>{const f=nthWd(2031,1,4,2),m=addD(f,3);S.permits=[{id:'p',status:'plan',segs:[{s:f,e:m}]}];bump();const h=periodHours(per({s:f,e:m}));S.permits=[];bump();return{ok:h===0,detail:h+' h'}});
    T('Vacaciones que coinciden en parte con un permiso',()=>{const s=nthWd(2031,1,0,1),e=addD(s,4);S.permits=[{id:'p',status:'plan',segs:[{s:addD(s,2),e:addD(s,3)}]}];bump();const h=periodHours(per({s,e}));const v=validatePeriod({...per({s,e})});S.permits=[];bump();return{ok:near(h,8.25+8.25+7)&&v.warnings.some(w=>w.includes('permiso')),detail:h+' h'}});
    T('Consumo parcial de un periodo en curso',()=>{const s=nthWd(2031,1,0,2),e=addD(s,4);S.periods=[per({s,e,confirmed:true,status:'appr'})];window.__TODAY=addD(s,2);bump();const R=compute(2031);window.__TODAY=undefined;return{ok:near(R.consumed,16.5)&&near(R.reserved,23.5),detail:'consumido '+R.consumed+' · reservado '+R.reserved}});
    T('Las vacaciones futuras no se descuentan',()=>{const s=nthWd(2031,6,0,2),e=addD(s,4);S.periods=[per({s,e})];window.__TODAY='2031-03-01';bump();const R=compute(2031);window.__TODAY=undefined;return{ok:R.consumed===0&&near(R.reserved,35)&&near(R.final,182-35),detail:'consumido '+R.consumed+' · reservado '+R.reserved}});
    T('Cancelar un periodo libera sus horas',()=>{const s=nthWd(2031,6,0,2),e=addD(s,4);const p=per({s,e});S.periods=[p];window.__TODAY='2031-03-01';bump();const a=compute(2031).final;p.status='cancel';bump();const b=compute(2031).final;window.__TODAY=undefined;return{ok:near(a,147)&&near(b,182),detail:a+' → '+b}});
    T('Periodo pasado sin confirmar no se consume en firme',()=>{const s=nthWd(2031,1,0,2),e=addD(s,4);S.periods=[per({s,e,confirmed:false})];window.__TODAY='2031-06-01';bump();const R=compute(2031);window.__TODAY=undefined;return{ok:R.consumed===0&&near(R.toConf,40),detail:'consumido '+R.consumed+' · por confirmar '+R.toConf}});
    T('Detecta periodos duplicados y solapes',()=>{const s=nthWd(2031,1,0,2),e=addD(s,4);S.periods=[per({s,e})];bump();const dup=validatePeriod(per({s,e}));const ov=validatePeriod(per({s:addD(s,2),e:addD(s,8)}));return{ok:dup.errors.length>0&&ov.warnings.some(w=>w.includes('solapa')),detail:'dup '+dup.errors.length+' · solape '+ov.warnings.length}});
    T('Advierte saldo negativo',()=>{const s=nthWd(2031,1,0,2),e=addD(s,90);const R=withPeriod(per({s,e,id:'big'}),()=>compute(2031));return{ok:R.final<0,detail:'saldo final '+fmtN(R.final)}});
    T('Prioridad de reglas configurable',()=>{S.calendars[2031].rules.priority=['weekday','friday','holiday','weekend','eve','summer','exception'];bump();const h1=dayInfo(hol).h;S.calendars[2031].rules.priority=[...PRIORITY];bump();return{ok:near(h1,8.25)&&dayInfo(hol).h===0,detail:'festivo con weekday primero → '+h1}});
    T('Excepción puntual de jornada',()=>{const d=nthWd(2031,1,0,3);S.calendars[2031].exceptions=[{d,h:5,note:'x'}];bump();const ok=near(effH(d),5)&&dayInfo(d).rule==='exception';S.calendars[2031].exceptions=[];bump();return{ok,detail:d}});
    T('Generación mensual proporcional y lineal',()=>{const c=S.years[2031];const p=genAt(c,'2031-07-02');c.genMethod='linear';const l=genAt(c,'2031-07-02');c.genMethod='prop';return{ok:near(p,182*182/365)&&near(l,182/12*6),detail:'prop '+fmtN(p)+' · lineal '+fmtN(l)}});
    // Excel
    S=buildImport();bump();window.__TODAY='2026-11-24';
    T('Calendario de Navarra 2027 coincide con la imagen (salvo 18-19/03, ajustados por el BON)',()=>{
      const G={1:[4,5,8,15,22,29],2:[5,12,19,26],3:[5,12,19,24],4:[2,9,16,23,30],5:[7,14,21,28],6:[4,11,18,25,28,29,30],7:'all',8:'all',9:[1,2,3,10,17,24],10:[1,8,11,15,22,29],11:[5,12,19,26],12:[2,7,10,17,23,30]};
      const Rd={1:[1,6],3:[25,26,29],7:[6,7],10:[12],11:[1,29],12:[3,6,8,24,31]};const bad=[];
      listDays('2027-01-01','2027-12-31').forEach(d=>{if(d==='2027-03-18'||d==='2027-03-19')return;const m=+d.slice(5,7),dd=+d.slice(8),wd=wdOf(d);let e;
        if((Rd[m]||[]).includes(dd))e=0;else if(wd>=5)e=0;else if(G[m]==='all'||(G[m]||[]).includes(dd))e=7;else e=8.25;
        if(!near(dayInfo(d).h,e))bad.push(d)});
      return{ok:bad.length===0,detail:bad.length?bad.join(', '):'365 días'}});
    T('19 de marzo de 2027 es festivo (BON)',()=>({ok:effH('2027-03-19')===0&&!!holidayOn('2027-03-19'),detail:dayInfo('2027-03-19').label}));
    T('Plan óptimo: no excede horas, sin solapes y desde hoy',()=>{const R=compute(2027),b=Math.max(0,R.final),pl=optimizePlan({obj:1,minRest:4,maxDays:7,maxHours:0,from:'2027-01-01',to:'2027-12-31',futureOnly:true},b);return pl.hours<=b+1e-6&&pl.blocks.every((c,i)=>i===0||pl.blocks[i-1].be<c.bs)&&pl.blocks.every(c=>c.vs>=todayIso())&&pl.blocks.length>0});
    T('Optimizador (puentes completos): Semana Santa 2027 propone lunes a miércoles 22-24/03',()=>{const r=optimize({obj:5,minRest:4,maxDays:7,maxHours:0,from:'2027-03-01',to:'2027-04-30',futureOnly:false,diverse:true,top:1})[0];return{ok:!!r&&r.vs==='2027-03-22'&&r.ve==='2027-03-24'&&r.rest===11,detail:r?r.vs+' → '+r.ve+' · '+r.rest+' días':'sin propuesta'}});
    T('Horas por día: 2 h x 5 días laborables = 10 h; no pasan de la jornada',()=>({ok:near(periodHours({s:'2027-02-01',e:'2027-02-05',hoursMode:'perday',perDayH:2}),10)&&near(periodHours({s:'2027-02-01',e:'2027-02-01',hoursMode:'perday',perDayH:20}),effH('2027-02-01')),detail:''}));
    T('San Saturnino y San Francisco Javier son festivos',()=>({ok:effH('2027-11-29')===0&&effH('2027-12-03')===0,detail:''}));
    T('Permiso de matrimonio 2027 = 15 días naturales (ambos extremos)',()=>{const pm=S.permits[0],st=permitStats(pm);return{ok:st.nat===15&&periodHours({s:pm.segs[0].s,e:pm.segs[0].e,year:2027,hoursMode:'calc'})===0,detail:st.nat+' días · 0 h de vacaciones'}});
    T('Extensión del permiso: descanso base de 17 días (23/07 a 08/08)',()=>{const ex=extendPermit(S.permits[0],5);return{ok:ex.baseRest===17&&ex.bs==='2027-07-23'&&ex.be==='2027-08-08',detail:ex.baseRest+' días'}});
    T('Optimizador no propone días ya cubiertos por el permiso',()=>{const r=optimize({from:'2027-07-01',to:'2027-08-31',obj:1,minRest:3,maxDays:6,maxHours:0,futureOnly:false,diverse:false,top:500});const bad=r.filter(x=>x.vs>='2027-07-23'&&x.vs<='2027-08-06'||x.ve>='2027-07-23'&&x.ve<='2027-08-06');return{ok:r.length>0&&bad.length===0,detail:r.length+' propuestas'}});
    T('Calendarios 2022-2026 coinciden con las imágenes (1.826 días)',()=>{
      const map={h7:'G',h825:'B',fest:'R',we:'W'},bad=[];let n=0;
      Object.keys(IMGCOL).forEach(Y=>{const s=IMGCOL[Y];listDays(Y+'-01-01',Y+'-12-31').forEach((d,i)=>{n++;const inf=dayInfo(d);let k=map[inf.type]||'?';const im=s[i]==='O'?'G':s[i];if(k!==im)bad.push(d+' '+k+'≠'+s[i])})});
      return{ok:!bad.length,detail:bad.length?bad.slice(0,6).join(', '):n+' días iguales'}});
    T('Cada festivo importado tiene clasificación y fuente',()=>{const miss=[];[2022,2023,2024,2025,2026,2027].forEach(Y=>S.calendars[Y].holidays.forEach(h=>{if(!h.kind||!(h.src&&h.src.length))miss.push(h.d)}));return{ok:!miss.length,detail:miss.join(', ')}});
    T('Migración de calendarios no pisa un ejercicio configurado',()=>{const keep=S.calendars[2025];keep.rules.weekdayH=9;const a=migrateHist(S);const ok=!a.includes(2025)&&S.calendars[2025].rules.weekdayH===9;keep.rules.weekdayH=8.25;return{ok,detail:'añadidos: '+a.join(',')}});
    const xl=[2021,2022,2023,2024,2025,2026,2027];
    xl.forEach(Y=>T('Excel '+Y+': saldo inicial, horas en periodos y saldo final',()=>{const R=compute(Y),x=S.years[Y].xl;return{ok:near(R.total,x.total)&&near(R.sumH,x.total-x.end)&&near(R.total-R.sumH,x.end),detail:'inicial '+fmtN(R.total)+' · periodos '+fmtN(R.sumH)+' · final '+fmtN(R.total-R.sumH)}}));
    T('Excel 2026: generadas hoy, saldo tras reservas y disfrutadas',()=>{const R=compute(2026),x=S.years[2026].xl.snap;return{ok:near(R.gen,x.gen)&&near(R.libre,x.libre)&&near(R.consumed,149)&&near(R.final,14),detail:'gen '+fmtN(R.gen)+' · libre '+fmtN(R.libre)+' · disfrutadas '+fmtN(R.consumed)+' · final '+fmtN(R.final)}});
    T('El 21/12/2026 es un periodo (7 h, por decidir), no un festivo',()=>{const p=S.periods.find(x=>x.s==='2026-12-21');return{ok:!!p&&p.tentative&&near(periodHours(p),7)&&!holidayOn('2026-12-21'),detail:''}});
  }finally{S=sS;window.__TODAY=sT;bump()}
  return res;
}
ACT['run-tests']=()=>{ui.hist.tests=runTests();render()};

/* ============ Exportaciones y copias ============ */
async function getDownloads(){try{if(!window.claude||!claude.use)return null;return await claude.use('downloads')}catch(e){return null}}
async function saveFile(filename,data){
  const d=await getDownloads();
  if(!d){toast('Las descargas no están disponibles en esta vista');return false}
  try{await d.save({filename,data});toast('Archivo preparado: '+filename);return true}catch(e){toast('No se pudo guardar: '+((e&&e.message)||e));return false}
}
const stamp=()=>todayIso();
ACT['exp-json']=async()=>{const ok=await saveFile('vacaciones-copia-'+stamp()+'.json',JSON.stringify({app:'gestor-vacaciones',v:1,t:new Date().toISOString(),data:S},null,1));if(!ok){ui.hist.json=JSON.stringify({app:'gestor-vacaciones',v:1,data:S});render()}};
ACT['exp-xlsx']=async()=>{
  if(!window.XLSX){toast('No se pudo cargar la librería de Excel');return}
  const wb=XLSX.utils.book_new();
  const rowsY=Object.keys(S.years).map(Number).sort().map(Y=>{const R=compute(Y);return{Ejercicio:Y,'Horas asignadas':R.cfg.a,'Arrastre':R.cfg.c,'Saldo inicial':R.total,'Generadas (hoy)':+R.gen.toFixed(2),'Disfrutadas':+R.consumed.toFixed(2),'Reservadas':+R.reserved.toFixed(2),'Saldo real':+R.realAvail.toFixed(2),'Saldo proyectado':+R.final.toFixed(2)}});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rowsY),'Ejercicios');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(S.periods.map(p=>({Bolsa:p.year,Inicio:p.s||'',Fin:p.e||'',Descripción:p.desc,Horas:periodHours(p),Estado:statusOf(p)[1],'Por decidir':p.tentative?'sí':'','Fecha solicitud':p.reqDate||'','Fecha aprobación':p.apprDate||'','Disfrute confirmado':p.confirmed?'sí':'',Referencia:p.ref||'',Observaciones:p.notes||''}))),'Periodos');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(S.permits.map(p=>({Tipo:p.type,Tramos:p.segs.map(g=>g.s+' a '+g.e).join(' | '),Duración:permDur(p),'Duración legal':p.legal,'Duración reconocida':p.agreed,Estado:PSTATUS[p.status],Documentación:p.docs,Observaciones:p.notes}))),'Permisos');
  const hol=[];Object.keys(S.calendars).forEach(Y=>S.calendars[Y].holidays.forEach(h=>hol.push({Ejercicio:Y,Fecha:h.d,Festivo:h.name,Clasificación:KINDS[h.kind]||h.kind,Nota:h.note||'',Fuente:(h.src||[]).map(k=>SRCREF[k]?SRCREF[k].t:'').join(' | ')})));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(hol),'Festivos');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(S.log.map(l=>({Fecha:l.t,Acción:l.a,Detalle:l.d}))),'Registro');
  const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  await saveFile('vacaciones-'+stamp()+'.xlsx',buf);
};
ACT['exp-pdf']=async()=>{
  const J=window.jspdf&&window.jspdf.jsPDF;if(!J){toast('No se pudo cargar la librería de PDF');return}
  const Y=ui.year,R=compute(Y),doc=new J({unit:'mm',format:'a4'});let y=18;
  const line=(t,sz,b)=>{doc.setFontSize(sz||10);doc.setFont('helvetica',b?'bold':'normal');if(y>280){doc.addPage();y=18}doc.text(String(t),14,y);y+=(sz||10)*0.5+2.5};
  line('Informe de vacaciones '+Y,16,true);line('Generado el '+fd(todayIso()),9);y+=3;
  [['Horas asignadas',R.cfg.a],['Horas arrastradas',R.cfg.c],['Saldo inicial total',R.total],['Generadas hasta hoy',R.gen],['Disfrutadas',R.consumed],['Planificadas',R.plan],['Solicitadas',R.req],['Aprobadas',R.appr],['Saldo real disponible',R.realAvail],['Saldo proyectado a fin de año',R.final]].forEach(([k,v])=>line(k+': '+fmtH(v),10));
  y+=4;line('Periodos',12,true);
  R.items.forEach(it=>{const p=it.p;line((p.s?fd(p.s)+' - '+fd(p.e):'Sin fecha')+'  '+fmtH(it.tot)+'  '+statusOf(p)[1]+(p.desc?'  '+p.desc:''),9)});
  y+=4;line('Permisos',12,true);
  S.permits.filter(p=>p.status!=='cancel').forEach(p=>line(p.type+'  '+p.segs.map(g=>fd(g.s)+' - '+fd(g.e)).join(', ')+'  0 h de vacaciones',9));
  await saveFile('informe-vacaciones-'+Y+'.pdf',doc.output('arraybuffer'));
};
let staged=null;
ACT['restore-pick']=()=>$('#restoreFile').click();
document.addEventListener('change',e=>{
  if(e.target.id!=='restoreFile')return;const f=e.target.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.data||j;if(!d.years||!d.periods)throw new Error('formato');staged=d;ui.hist.msg='Copia leída: '+Object.keys(d.years).length+' ejercicios, '+d.periods.length+' periodos, '+(d.permits||[]).length+' permisos. Pulsa «Restaurar» para sustituir los datos actuales.';ui.hist.staged=true}catch(err){staged=null;ui.hist.staged=false;ui.hist.msg='El archivo no es una copia válida.'}render()};r.readAsText(f);
});
ACT['restore-go']=async()=>{
  if(!staged)return;await autoBackup();
  S={years:{},periods:[],permits:[],calendars:{},catalog:[],log:[],meta:{imported:true},...staged};bump();logAct('Copia restaurada','Datos restaurados desde un archivo JSON');
  save('years','periods','permits','calendars','catalog','log','meta');staged=null;ui.hist.staged=false;ui.hist.msg='Copia restaurada.';setYear(pickYear());render();
};
ACT['reimport']=async()=>{if(ui.hist.confirm!=='reimport'){ui.hist.confirm='reimport';render();return}ui.hist.confirm=null;await autoBackup();ACT.import()};
ACT['recover']=async()=>{
  let b=memBackup;
  if(!b&&DB){try{const s=await DB.doc('app/backup').get();if(s.exists)b=s.data()}catch(e){}}
  if(!b){toast('No hay copia automática');return}
  if(ui.hist.confirm!=='recover'){ui.hist.confirm='recover';ui.hist.msg='Copia automática del '+b.t.slice(0,16).replace('T',' ')+'. Pulsa de nuevo para recuperarla.';render();return}
  ui.hist.confirm=null;S={...S,...JSON.parse(b.json)};bump();logAct('Copia automática recuperada',b.t);save('years','periods','permits','calendars','catalog','log','meta');setYear(pickYear());ui.hist.msg='Copia recuperada.';render();
};
/* ============ Histórico ============ */
VIEWS.historico=()=>{
  const ys=Object.keys(S.years).map(Number).sort(),h=ui.hist;
  const rows=ys.map(Y=>{const R=compute(Y),x=R.cfg.xl;const ok=x?near(R.total,x.total)&&near(R.sumH,x.total-x.end)&&near(R.total-R.sumH,x.end):null;
    return `<tr><td><b>${Y}</b></td><td class="r">${fmtN(R.cfg.a)}</td><td class="r">${fmtN(R.cfg.c)}</td><td class="r">${fmtN(R.total)}</td><td class="r">${fmtN(R.sumH)}</td><td class="r"><b>${fmtN(R.final)}</b></td><td>${ok===null?'—':ok?'<span class="okc">✓ coincide</span>':'<span class="badc">≠ revisar</span>'}</td><td><button class="btn sm" data-act="year" data-y="${Y}">Abrir</button></td></tr>`}).join('');
  const issues=ys.map(Y=>({Y,l:(S.years[Y].issues||[])})).filter(x=>x.l.length);
  const flagged=S.periods.filter(p=>p.flag);
  const logRows=S.log.slice(0,100).map(l=>`<tr><td style="white-space:nowrap">${esc(l.t.slice(0,16).replace('T',' '))}</td><td><b>${esc(l.a)}</b></td><td>${esc(l.d)}</td></tr>`).join('');
  const tests=h.tests;
  return head('Histórico','Ejercicios, registro y datos')+
  (empty()&&!ys.length?'':'')+
  `<section class="panel"><h2>Ejercicios</h2><p class="sub" style="margin-bottom:12px">Resumen de cada ejercicio y comprobación de que los saldos recalculados coinciden con el Excel original.</p>
   <div class="scroll"><table style="min-width:760px"><thead><tr><th>Ejercicio</th><th class="r">Asignadas</th><th class="r">Arrastre</th><th class="r">Saldo inicial</th><th class="r">En periodos</th><th class="r">Saldo final</th><th>Excel</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="8">Sin ejercicios. Importa tus datos.</td></tr>'}</tbody></table></div></section>
   <section class="two"><div class="panel"><h2>Pendiente de validar</h2><p class="sub" style="margin-bottom:12px">Datos del Excel que no he podido interpretar con seguridad.</p>
    ${issues.length||flagged.length?`<ul class="issues">${issues.map(x=>x.l.map(t=>`<li><b class="flag" style="cursor:default">!</b><span><b>${x.Y}</b> · ${esc(t)}</span></li>`).join('')).join('')}${flagged.length?`<li><b class="flag" style="cursor:default">!</b><span>${flagged.length} periodo(s) importados con fechas o horas corregidas. Se ven marcados en Vacaciones.</span></li>`:''}</ul>`:'<p class="sub">Nada pendiente.</p>'}</div>
   <div class="panel"><h2>Datos y copias</h2><p class="sub" style="margin-bottom:12px">${DB?'Los datos se guardan automáticamente.':'Sin almacenamiento persistente en esta vista.'} Haz copias antes de cambios grandes.</p>
    <div class="actions"><button class="btn" data-act="exp-xlsx">Exportar a Excel</button><button class="btn" data-act="exp-pdf">Informe PDF de ${ui.year}</button><button class="btn" data-act="exp-json">Copia de seguridad (JSON)</button></div>
    <div class="actions" style="margin-top:10px"><input type="file" id="restoreFile" accept=".json,application/json" hidden><button class="btn2" data-act="restore-pick">Restaurar desde copia…</button>${h.staged?`<button class="btnp" data-act="restore-go">Restaurar y sustituir datos</button>`:''}<button class="btn2" data-act="recover">Recuperar copia automática</button><button class="btn2 bad" data-act="reimport">${h.confirm==='reimport'?'Confirmar: sustituye todo':'Reimportar datos del Excel'}</button></div>
    ${h.msg?`<div class="msg" style="margin-top:12px">${esc(h.msg)}</div>`:''}
    ${h.json?`<label class="f" style="margin-top:12px">Copia en texto (selecciona y copia)<textarea readonly style="min-height:120px">${esc(h.json)}</textarea></label>`:''}
    <p class="note">La importación usa los datos extraídos de Vacaciones.xlsx. Antes de sustituir datos se guarda una copia automática. La app no lee archivos .xlsx directamente.</p></div></section>
   <section class="panel"><div class="panel-h"><div><h2>Pruebas de cálculo</h2><p class="sub">Ejecutan el motor único sobre casos conocidos: tipos de jornada, periodos que cruzan meses o ejercicios, permisos, consumos parciales, el calendario 2027 completo y los saldos del Excel.</p></div><button class="btnp sm" data-act="run-tests">Ejecutar pruebas</button></div>
   ${tests?`<div class="msg ${tests.every(t=>t.ok)?'ok':''}" style="margin-bottom:12px"><b>${tests.filter(t=>t.ok).length} de ${tests.length}</b> pruebas correctas.</div><div class="scroll"><table style="min-width:600px"><tbody>${tests.map(t=>`<tr><td style="width:28px">${t.ok?'<span class="okc">✓</span>':'<span class="badc">✕</span>'}</td><td>${esc(t.name)}</td><td style="color:var(--muted)">${esc(t.detail)}</td></tr>`).join('')}</tbody></table></div>`:''}</section>
   <section class="panel"><h2>Registro de modificaciones</h2><p class="sub" style="margin-bottom:12px">Últimos ${Math.min(100,S.log.length)} cambios.</p>
   ${S.log.length?`<div class="scroll"><table style="min-width:640px"><thead><tr><th>Fecha</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>${logRows}</tbody></table></div>`:'<p class="sub">Sin cambios registrados.</p>'}</section>`;
};

/* ============ Arranque ============ */
(async function boot(){try{
  const v=location.hash.slice(1);if(VIEWS[v])ui.view=v;
  $('#view').innerHTML='<p class="sub">Cargando…</p>';
  DB=await initDB();
  let loaded=false;
  if(DB){try{loaded=await loadAll();setSave('Guardado')}catch(e){setSave('No se pudo cargar: '+(e.message||e),true)}}
  else setSave('Sin persistencia: los cambios se pierden al cerrar',true);
  /* los datos de la base pueden venir congelados: se copian para poder migrarlos */
  if(loaded)S=JSON.parse(JSON.stringify(S));
  if(loaded&&S.meta&&S.meta.imported){
    const nc=migrateCatalog(S);if(nc.length){S.log.unshift({t:new Date().toISOString(),a:'Importación',d:'Permisos del convenio añadidos al catálogo: '+nc.join(', ')});save('catalog','log')}
    const added=migrateHist(S);
    if(added.length){S.log.unshift({t:new Date().toISOString(),a:'Importación',d:'Calendarios laborales de '+added.join(', ')+' (imágenes del Excel) con clasificación y fuentes BOE/BON'});save('calendars','log')}
    else{let ch=false;(S.calendars[2027]||{holidays:[]}).holidays.forEach(h=>{if(!h.src&&SRC2027[h.d])ch=true});if(ch){migrateHist(S);save('calendars')}}
  }
  bump();setYear(pickYear());ui.opt.permitId=(S.permits[0]||{}).id||null;
  render();
}catch(e){const v=document.getElementById('view');if(v)v.innerHTML='<p class="sub"><b>Error al iniciar:</b> '+String(e&&e.message||e).replace(/</g,'&lt;')+'</p>';console.error(e)}
})();
