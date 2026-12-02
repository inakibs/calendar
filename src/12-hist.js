/* ============ Pruebas automáticas del motor ============ */
function nthWd(Y,m,wd,n){let t=Date.UTC(Y,m,1);while(((new Date(t).getUTCDay()+6)%7)!==wd)t+=MSD;return I(t+(n-1)*7*MSD)}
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
    // Escenario ficticio: 2031 con un puente entre dos festivos, un permiso y las horas de un ejercicio
    const escenario=()=>{fresh();window.__TODAY='2031-01-02';const l=nthWd(2031,3,0,2),h1=addD(l,0),h2=addD(l,3);
      S.calendars[2031].holidays=[{d:h1,name:'A',kind:'local'},{d:h2,name:'B',kind:'local'}];bump();return{h1,h2}};
    T('Puente completo: se piden solo los laborables entre dos festivos',()=>{const{h1,h2}=escenario();
      const l=optimize({obj:5,minRest:4,maxDays:5,maxHours:0,from:addD(h1,-1),to:addD(h2,1),futureOnly:false,diverse:false,top:50});
      const r=l.find(x=>x.vs===addD(h1,1)&&x.ve===addD(h1,2));
      return{ok:!!r&&r.full&&r.rest===6&&near(r.hours,15.25)&&l.every(x=>effH(x.vs)>0&&effH(x.ve)>0),detail:r?r.vs+' → '+r.ve+' · '+r.rest+' días · '+fmtH(r.hours):'sin propuesta'}});
    T('Plan óptimo: no excede horas, sin solapes y desde hoy',()=>{escenario();const pl=optimizePlan({obj:1,minRest:4,maxDays:7,maxHours:0,from:'2031-01-01',to:'2031-12-31',futureOnly:true},80);
      return{ok:pl.blocks.length>0&&pl.hours<=80+1e-6&&pl.blocks.every((c,i)=>i===0||pl.blocks[i-1].be<c.bs)&&pl.blocks.every(c=>c.vs>=todayIso()),detail:pl.blocks.length+' tramos · '+fmtH(pl.hours)}});
    T('El plan solo marca días que consumen horas (nunca festivos ni fines de semana)',()=>{const{h1,h2}=escenario();
      const plan={blocks:[{vs:addD(h1,1),ve:addD(h2,4)}],adjust:[]},m=Object.keys(planMarks(plan).mark);
      return{ok:m.length===4&&m.every(d=>effH(d)>0),detail:m.join(', ')}});
    T('Las reducciones de jornada del plan también se marcan, con sus horas',()=>{escenario();const d=nthWd(2031,1,0,2);
      const r=planMarks({blocks:[],adjust:[{d,h:2}]});return{ok:r.mark[d]===1&&r.reduce[d]===2,detail:d}});
    T('Horas por día: 2 h x 5 días laborables = 10 h; no pasan de la jornada',()=>{escenario();const s=nthWd(2031,1,0,2);
      return{ok:near(periodHours({s,e:addD(s,4),hoursMode:'perday',perDayH:2}),10)&&near(periodHours({s,e:s,hoursMode:'perday',perDayH:20}),8.25),detail:s}});
    T('Permiso de 15 días naturales: ambos extremos y 0 h de vacaciones',()=>{escenario();const s=nthWd(2031,6,4,3),e=addD(s,14);S.permits=[{id:'p',status:'plan',segs:[{s,e}]}];bump();
      const st=permitStats(S.permits[0]);return{ok:st.nat===15&&periodHours({s,e,hoursMode:'calc'})===0,detail:st.nat+' días'}});
    T('Extensión de un permiso: el descanso base incluye los fines de semana pegados',()=>{escenario();const s=nthWd(2031,6,0,3),e=addD(s,4);S.permits=[{id:'p',status:'plan',segs:[{s,e}]}];bump();
      const ex=extendPermit(S.permits[0],5);return{ok:ex.baseRest===9&&ex.bs===addD(s,-2)&&ex.be===addD(e,2),detail:ex.baseRest+' días'}});
    T('El optimizador no propone días ya cubiertos por un permiso',()=>{escenario();const s=nthWd(2031,6,0,2),e=addD(s,9);S.permits=[{id:'p',status:'plan',segs:[{s,e}]}];bump();
      const r=optimize({from:'2031-07-01',to:'2031-08-31',obj:1,minRest:3,maxDays:6,maxHours:0,futureOnly:false,diverse:false,top:500});
      const bad=r.filter(x=>(x.vs>=s&&x.vs<=e)||(x.ve>=s&&x.ve<=e));return{ok:r.length>0&&!bad.length,detail:r.length+' propuestas'}});
    T('Saldo del ejercicio: asignadas + arrastre − horas en periodos',()=>{escenario();S.years[2031].c=15;const s=nthWd(2031,1,0,2);S.periods=[per({s,e:addD(s,4)})];bump();const R=compute(2031);
      return{ok:near(R.total,197)&&near(R.sumH,40)&&near(R.final,157),detail:'inicial '+fmtN(R.total)+' · periodos '+fmtN(R.sumH)+' · final '+fmtN(R.final)}});
    T('Solo se guarda lo que cambia',()=>{fresh();S.periods=[per({id:'a'}),per({id:'b'})];const a=clone(S);S.periods=[{...S.periods[0],desc:'x'},per({id:'c'})];
      const c=diffState(a,clone(S));return{ok:Object.keys(c).join()==='periods'&&c.periods.upsert.map(p=>p.id).join()==='a,c'&&c.periods.delete.join()==='b'&&!Object.keys(diffState(a,a)).length,detail:Object.keys(c).join()}});
  }finally{S=sS;window.__TODAY=sT;bump()}
  return res;
}
ACT['run-tests']=()=>{ui.hist.tests=runTests();render()};

/* ============ Exportaciones y copias ============ */
async function getDownloads(){try{if(!window.claude||!claude.use)return null;return await claude.use('downloads')}catch(e){return null}}
async function saveFile(filename,data){
  if(loadState!=='ok'){toast('Tus datos aún no se han cargado');return false}
  const d=await getDownloads();
  if(!d){toast('Las descargas no están disponibles en esta vista');return false}
  try{await d.save({filename,data});toast('Archivo preparado: '+filename);return true}catch(e){toast('No se pudo guardar: '+((e&&e.message)||e));return false}
}
const stamp=()=>todayIso();
ACT['exp-json']=async()=>{closeMenus();if(loadState!=='ok'){toast('Tus datos aún no se han cargado');return}const ok=await saveFile('vacaciones-copia-'+stamp()+'.json',JSON.stringify({app:'gestor-vacaciones',v:1,t:new Date().toISOString(),data:S},null,1));if(!ok){ui.hist.json=JSON.stringify({app:'gestor-vacaciones',v:1,data:S});render()}};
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
/* ---- PDF del calendario: mismos colores y leyendas que la pantalla (tema claro, apto para imprimir) ---- */
const PDFC={h7:[141,198,63],h825:[91,143,240],fest:[192,0,0],we:[217,217,214],oth:[246,227,208]};
const PDFT={h7:[11,11,11],h825:[11,11,11],fest:[255,255,255],we:[107,106,102],oth:[11,11,11]};
const PDFB={bq:[235,104,52],ba:[166,61,15],bd:[11,11,11],bm:[98,80,214]};
function pdfCalendar(doc,Y){
  const M=10,PW=297,GX=6,colW=(PW-2*M-3*GX)/4,cw=colW/7,ch=6.1,top=24,mh=5+4+6*ch+4;
  const used={};
  doc.setTextColor(11,11,11);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Calendario laboral '+Y,M,14);
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(107,106,102);doc.text('Generado el '+fd(todayIso()),PW-M,14,{align:'right'});
  for(let m=0;m<12;m++){
    const x0=M+(m%4)*(colW+GX),y0=top+Math.floor(m/4)*mh,first=`${Y}-${String(m+1).padStart(2,'0')}-01`,n=new Date(Date.UTC(Y,m+1,0)).getUTCDate(),off=wdOf(first);
    doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(11,11,11);doc.text(MESF[m][0].toUpperCase()+MESF[m].slice(1),x0,y0+3.5);
    doc.setFont('helvetica','normal');doc.setFontSize(6.5);doc.setTextColor(107,106,102);
    DS.forEach((d,i)=>doc.text(d,x0+cw*i+cw/2,y0+7.6,{align:'center'}));
    for(let d=1;d<=n;d++){
      const iso=`${Y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,inf=dayInfo(iso),pos=off+d-1,x=x0+(pos%7)*cw,y=y0+9+Math.floor(pos/7)*ch;
      const t=PDFC[inf.type]?inf.type:'oth';used[t]=1;
      doc.setFillColor(...PDFC[t]);doc.rect(x+.2,y+.2,cw-.4,ch-.4,'F');
      doc.setTextColor(...PDFT[t]);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text(String(d),x+cw/2,y+ch/2+1.1,{align:'center'});
      const vc=vacAt(iso),pm=permitAt(iso);
      if(vc||pm){
        const bw=pm&&vc?(cw-.4)/2:cw-.4;let bx=x+.2;
        const bar=(cls,w)=>{
          if(cls==='bp'){for(let k=0;k<w;k+=1.2){doc.setFillColor(...(Math.round(k/1.2)%2?[255,255,255]:[11,11,11]));doc.rect(bx+k,y+ch-1.5,Math.min(1.2,w-k),1.1,'F')}}
          else{doc.setFillColor(...PDFB[cls]);doc.rect(bx,y+ch-1.5,w,1.1,'F')}
          bx+=w;used[cls]=1};
        if(vc)bar(vc.confirmed&&iso<todayIso()?'bd':vc.status==='appr'||vc.status==='done'?'ba':vc.status==='req'?'bq':'bp',bw);
        if(pm)bar('bm',bw);
      }
    }
  }
  /* Leyenda: la misma que en la pantalla del calendario */
  let ly=top+3*mh+4,lx=M;doc.setFontSize(8);
  const sw=(label,fill,bar)=>{
    const wTxt=doc.getTextWidth(label)+9;
    if(lx+wTxt>PW-M){lx=M;ly+=6}
    if(typeof fill==='function')fill(lx,ly);else{doc.setFillColor(...fill);doc.rect(lx,ly-3,bar?5:4,bar?1.6:4,'F')}
    doc.setTextColor(60,60,58);doc.text(label,lx+7,ly);lx+=wTxt+3};
  doc.setFont('helvetica','normal');
  sw('8,25 h',PDFC.h825);sw('7 h',PDFC.h7);sw('Festivo',PDFC.fest);sw('Fin de semana',PDFC.we);
  if(used.oth)sw('Jornada especial',PDFC.oth);
  sw('Vacaciones planificadas',(x,y)=>{for(let k=0;k<5;k+=1.2){doc.setFillColor(...(Math.round(k/1.2)%2?[255,255,255]:[11,11,11]));doc.rect(x+k,y-2.5,Math.min(1.2,5-k),1.6,'F')}});
  sw('Solicitadas',PDFB.bq,1);sw('Aprobadas',PDFB.ba,1);sw('Disfrutadas',PDFB.bd,1);sw('Permiso',PDFB.bm,1);
  /* Segunda página: festivos del año, con su clasificación */
  const hol=[...getCal(Y).holidays].sort((a,b)=>a.d<b.d?-1:1);
  doc.addPage('a4','landscape');
  doc.setTextColor(11,11,11);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('Festivos '+Y,M,16);
  doc.setFontSize(9);let y=26;
  if(!hol.length){doc.setFont('helvetica','normal');doc.text('No hay festivos registrados para este año.',M,y)}
  hol.forEach((h,i)=>{
    if(y>195){doc.addPage('a4','landscape');y=16}
    doc.setFont('helvetica','normal');doc.setTextColor(11,11,11);
    doc.text(fdl(h.d)+' '+h.d.slice(8)+'/'+h.d.slice(5,7),M,y);doc.text(String(h.name),M+38,y);doc.setTextColor(107,106,102);doc.text(KINDS[h.kind]||h.kind,M+130,y);y+=6.2});
}
ACT['exp-cal-pdf']=async()=>{
  const J=window.jspdf&&window.jspdf.jsPDF;if(!J){toast('No se pudo cargar la librería de PDF');return}
  const doc=new J({unit:'mm',format:'a4',orientation:'landscape'});pdfCalendar(doc,ui.year);
  await saveFile('calendario-'+ui.year+'.pdf',doc.output('arraybuffer'));
};
ACT['exp-pdf']=async()=>{
  const J=window.jspdf&&window.jspdf.jsPDF;if(!J){toast('No se pudo cargar la librería de PDF');return}
  const Y=ui.year,R=compute(Y),doc=new J({unit:'mm',format:'a4',orientation:'landscape'});pdfCalendar(doc,Y);doc.addPage('a4','portrait');let y=18;
  const line=(t,sz,b)=>{doc.setFontSize(sz||10);doc.setFont('helvetica',b?'bold':'normal');doc.setTextColor(11,11,11);if(y>280){doc.addPage('a4','portrait');y=18}doc.text(String(t),14,y);y+=(sz||10)*0.5+2.5};
  line('Informe de vacaciones '+Y,16,true);line('Generado el '+fd(todayIso()),9);y+=3;
  [['Horas asignadas',R.cfg.a],['Horas arrastradas',R.cfg.c],['Saldo inicial total',R.total],['Generadas hasta hoy',R.gen],['Disfrutadas',R.consumed],['Planificadas',R.plan],['Solicitadas',R.req],['Aprobadas',R.appr],['Saldo real disponible',R.realAvail],['Saldo proyectado a fin de año',R.final]].forEach(([k,v])=>line(k+': '+fmtH(v),10));
  y+=4;line('Periodos',12,true);
  R.items.forEach(it=>{const p=it.p;line((p.s?fd(p.s)+' - '+fd(p.e):'Sin fecha')+'  '+fmtH(it.tot)+'  '+statusOf(p)[1]+(p.desc?'  '+p.desc:''),9)});
  y+=4;line('Permisos',12,true);
  S.permits.filter(p=>p.status!=='cancel').forEach(p=>line(p.type+'  '+p.segs.map(g=>fd(g.s)+' - '+fd(g.e)).join(', ')+'  0 h de vacaciones',9));
  await saveFile('informe-vacaciones-'+Y+'.pdf',doc.output('arraybuffer'));
};
/* Un archivo de copia viene de fuera: se comprueba antes de tocar nada. Devuelve el problema o ''. */
function checkBackup(d){
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),opt=x=>x===undefined||x===null;
  const list=(x,f)=>Array.isArray(x)&&x.every(i=>obj(i)&&f(i));
  const id=x=>opt(x)||/^[\w .:\-]*$/.test(String(x)),num=x=>opt(x)||x===''||(typeof x!=='object'&&isFinite(+x)),day=x=>opt(x)||x===''||/^\d{4}-\d\d-\d\d$/.test(x);
  const html=x=>typeof x==='string'?/<[a-z!\/?]/i.test(x):!!x&&typeof x==='object'&&Object.entries(x).some(([k,v])=>html(k)||html(v));
  if(!obj(d)||!obj(d.years)||!Array.isArray(d.periods))return'formato';
  if(html(d))return'contiene código HTML';
  if(!Object.entries(d.years).every(([y,v])=>/^\d{4}$/.test(y)&&obj(v)&&num(v.a)&&num(v.c)&&day(v.carryExpiry)))return'ejercicios';
  if(!list(d.periods,p=>!!p.id&&id(p.id)&&day(p.s)&&day(p.e)&&id(p.status)&&id(p.hoursMode)&&id(p.bag)&&day(p.reqDate)&&day(p.apprDate)&&num(p.perDayH)&&num(p.fixedHours)))return'periodos';
  const sin=d.periods.find(p=>!Object.prototype.hasOwnProperty.call(d.years,String(p.year)));
  if(sin)return'hay periodos de un ejercicio ('+sin.year+') que no está en la copia';
  if(!opt(d.permits)&&!list(d.permits,p=>!!p.id&&id(p.id)&&id(p.status)&&id(p.catalogId)&&(opt(p.segs)||list(p.segs,g=>day(g.s)&&day(g.e)))))return'permisos';
  if(!opt(d.calendars)&&!(obj(d.calendars)&&Object.entries(d.calendars).every(([y,c])=>/^\d{4}$/.test(y)&&obj(c)&&list(c.holidays,h=>day(h.d)&&id(h.kind))&&list(c.exceptions,x=>day(x.d)&&num(x.h))&&obj(c.rules)&&Object.values(c.rules).every(v=>typeof v!=='string'||id(v)))))return'calendarios';
  if(!opt(d.catalog)&&!list(d.catalog,c=>!!c.id&&id(c.id)&&id(c.unit)&&num(c.quotaHours)))return'catálogo';
  if(!opt(d.log)&&!list(d.log,l=>typeof l.t==='string'))return'registro';
  if(!opt(d.meta)&&!obj(d.meta))return'metadatos';
  return'';
}
let staged=null;
ACT['restore-pick']=()=>$('#restoreFile').click();
document.addEventListener('change',e=>{
  if(e.target.id!=='restoreFile')return;const f=e.target.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.data||j,mal=checkBackup(d);if(mal)throw new Error(mal);staged=d;ui.hist.msg='Copia leída: '+Object.keys(d.years).length+' ejercicios, '+d.periods.length+' periodos, '+(d.permits||[]).length+' permisos. Pulsa «Restaurar» para sustituir los datos actuales.';ui.hist.staged=true}catch(err){staged=null;ui.hist.staged=false;ui.hist.msg='El archivo no es una copia válida'+(err instanceof SyntaxError?'.':' ('+err.message+').')}render()};r.readAsText(f);
});
const allKeys=d=>{const o=emptyState();Object.keys(d).forEach(k=>{if(d[k]!==undefined&&d[k]!==null)o[k]=d[k]});return o};
ACT['restore-go']=async()=>{
  if(!staged)return;ui.hist.msg='Restaurando…';ui.hist.staged=false;render();
  const err=await replaceState(allKeys(staged),'Copia restaurada','Datos restaurados desde un archivo JSON');
  staged=null;ui.hist.msg=err||'Copia restaurada.';ui.opt.res=null;ui.cfg.hDraft=ui.cfg.yDraft=null;setYear(pickYear());render();
};
ACT['recover']=async()=>{
  let b=memBackup;
  if(!b&&DB){try{b=await DB.lastBackup()}catch(e){toast('No se pudo leer la copia: '+(e.message||e));return}}
  if(!b){toast('No hay copia automática');return}
  if(ui.hist.confirm!=='recover'){ui.hist.confirm='recover';ui.hist.msg='Copia automática del '+b.t.slice(0,16).replace('T',' ')+' (UTC). Pulsa de nuevo para recuperarla.';render();return}
  ui.hist.confirm=null;
  const err=await replaceState(allKeys(JSON.parse(b.json)),'Copia automática recuperada',b.t);
  ui.hist.msg=err||'Copia recuperada.';ui.opt.res=null;ui.cfg.hDraft=ui.cfg.yDraft=null;setYear(pickYear());render();
};
/* ============ Histórico ============ */
VIEWS.historico=()=>{
  const ys=Object.keys(S.years).map(Number).sort(),h=ui.hist,hasXl=ys.some(Y=>S.years[Y].xl);
  const rows=ys.map(Y=>{const R=compute(Y),x=R.cfg.xl;const ok=x?near(R.total,x.total)&&near(R.sumH,x.total-x.end)&&near(R.total-R.sumH,x.end):null;
    return `<tr><td><b>${Y}</b></td><td class="r">${fmtN(R.cfg.a)}</td><td class="r">${fmtN(R.cfg.c)}</td><td class="r">${fmtN(R.total)}</td><td class="r">${fmtN(R.sumH)}</td><td class="r"><b>${fmtN(R.final)}</b></td>${hasXl?`<td>${ok===null?'—':ok?'<span class="okc">✓ coincide</span>':'<span class="badc">≠ revisar</span>'}</td>`:''}<td><button class="btn sm" data-act="year" data-y="${Y}">Abrir</button></td></tr>`}).join('');
  const issues=ys.map(Y=>({Y,l:(S.years[Y].issues||[])})).filter(x=>x.l.length);
  const flagged=S.periods.filter(p=>p.flag);
  const logRows=S.log.slice(0,100).map(l=>`<tr><td style="white-space:nowrap">${esc(l.t.slice(0,16).replace('T',' '))}</td><td><b>${esc(l.a)}</b></td><td>${esc(l.d)}</td></tr>`).join('');
  const tests=h.tests;
  return head('Histórico','Ejercicios, registro y datos')+
  `<section class="panel"><h2>Ejercicios</h2><p class="sub" style="margin-bottom:12px">Resumen de cada ejercicio${hasXl?' y comprobación de que los saldos recalculados coinciden con el Excel original':''}.</p>
   <div class="scroll"><table style="min-width:760px"><thead><tr><th>Ejercicio</th><th class="r">Asignadas</th><th class="r">Arrastre</th><th class="r">Saldo inicial</th><th class="r">En periodos</th><th class="r">Saldo final</th>${hasXl?'<th>Excel</th>':''}<th></th></tr></thead><tbody>${rows||'<tr><td colspan="8">Sin ejercicios.</td></tr>'}</tbody></table></div></section>
   <section class="two"><div class="panel"><h2>Pendiente de validar</h2><p class="sub" style="margin-bottom:12px">Datos importados que no se han podido interpretar con seguridad.</p>
    ${issues.length||flagged.length?`<ul class="issues">${issues.map(x=>x.l.map(t=>`<li><b class="flag" style="cursor:default">!</b><span><b>${x.Y}</b> · ${esc(t)}</span></li>`).join('')).join('')}${flagged.length?`<li><b class="flag" style="cursor:default">!</b><span>${flagged.length} periodo(s) importados con fechas o horas corregidas. Se ven marcados en Vacaciones.</span></li>`:''}</ul>`:'<p class="sub">Nada pendiente.</p>'}</div>
   <div class="panel"><h2>Datos y copias</h2><p class="sub" style="margin-bottom:12px">Los datos se guardan automáticamente en tu cuenta. Haz copias antes de cambios grandes.</p>
    <div class="actions"><button class="btn" data-act="exp-xlsx">Exportar a Excel</button><button class="btn" data-act="exp-pdf">Informe PDF de ${ui.year}</button><button class="btn" data-act="exp-cal-pdf">Calendario PDF de ${ui.year}</button><button class="btn" data-act="exp-json">Copia de seguridad (JSON)</button></div>
    <div class="actions" style="margin-top:10px"><input type="file" id="restoreFile" accept=".json,application/json" hidden><button class="btn2" data-act="restore-pick">Restaurar desde copia…</button>${h.staged?`<button class="btnp" data-act="restore-go">Restaurar y sustituir datos</button>`:''}<button class="btn2" data-act="recover">${h.confirm==='recover'?'Confirmar: sustituye todo':'Recuperar copia automática'}</button></div>
    ${h.msg?`<div class="msg" style="margin-top:12px">${esc(h.msg)}</div>`:''}
    ${h.json?`<label class="f" style="margin-top:12px">Copia en texto (selecciona y copia)<textarea readonly style="min-height:120px">${esc(h.json)}</textarea></label>`:''}
    <p class="note">Antes de sustituir datos se guarda una copia automática. La app no lee archivos .xlsx.</p></div></section>
   <section class="panel"><div class="panel-h"><div><h2>Pruebas de cálculo</h2><p class="sub">Ejecutan el motor único sobre casos conocidos: tipos de jornada, periodos que cruzan meses o ejercicios, permisos, consumos parciales, el optimizador y el guardado.</p></div><button class="btnp sm" data-act="run-tests">Ejecutar pruebas</button></div>
   ${tests?`<div class="msg ${tests.every(t=>t.ok)?'ok':''}" style="margin-bottom:12px"><b>${tests.filter(t=>t.ok).length} de ${tests.length}</b> pruebas correctas.</div><div class="scroll"><table style="min-width:600px"><tbody>${tests.map(t=>`<tr><td style="width:28px">${t.ok?'<span class="okc">✓</span>':'<span class="badc">✕</span>'}</td><td>${esc(t.name)}</td><td style="color:var(--muted)">${esc(t.detail)}</td></tr>`).join('')}</tbody></table></div>`:''}</section>
   <section class="panel"><h2>Registro de modificaciones</h2><p class="sub" style="margin-bottom:12px">Últimos ${Math.min(100,S.log.length)} cambios.</p>
   ${S.log.length?`<div class="scroll"><table style="min-width:640px"><thead><tr><th>Fecha</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>${logRows}</tbody></table></div>`:'<p class="sub">Sin cambios registrados.</p>'}</section>`;
};

/* ============ Arranque ============ */
async function boot(){
  try{
    const v=location.hash.slice(1);if(VIEWS[v])ui.view=v;
    loadState='loading';loadError='';render();
    try{
      if(!DB)DB=await initDB();   /* no se resuelve hasta que hay sesión */
      paintProfile();
      await loadAll();paintProfile();
      loadState='ok';setSave('Guardado');
    }catch(e){loadState='error';loadError=e.message||String(e);setSave('Sin cargar',true);render();return}
    bump();
    if(S.meta.imported){const nc=migrateCatalog(S);if(nc.length){logAct('Importación','Permisos del convenio añadidos al catálogo: '+nc.join(', '));save()}}
    setYear(pickYear());ui.opt.permitId=(S.permits[0]||{}).id||null;
    render();
  }catch(e){const v=document.getElementById('view');if(v)v.innerHTML='<p class="sub"><b>Error al iniciar:</b> '+String(e&&e.message||e).replace(/</g,'&lt;')+'</p>';console.error(e)}
}
ACT['retry-load']=()=>boot();
boot();
