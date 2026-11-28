
(function(){
  var FE={"2027-01-01":1,"2027-01-06":1,"2027-03-19":1,"2027-03-25":1,"2027-03-26":1,"2027-12-03":1,"2027-12-06":1,"2027-12-08":1,"2027-12-24":1,"2027-12-31":1};
  var RQ={"2027-01-04":1,"2027-01-05":1,"2027-03-18":1},AP={"2027-03-24":1,"2027-03-30":1,"2027-03-31":1};var MK={"2027-03-22":1,"2027-03-23":1,"2027-03-24":1};
  var N=["Enero","Marzo","Diciembre"],M=[0,2,11],out="";
  function iso(y,m,d){return y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0")}
  M.slice(0,2).concat([]).forEach(function(){});
  [[0,"Enero"],[2,"Marzo"]].forEach(function(x){
    var m=x[0],n=new Date(Date.UTC(2027,m+1,0)).getUTCDate(),off=(new Date(Date.UTC(2027,m,1)).getUTCDay()+6)%7,h="";
    for(var i=0;i<off;i++)h+='<span class="d e"></span>';
    for(var d=1;d<=n;d++){var k=iso(2027,m,d),wd=(new Date(Date.UTC(2027,m,d)).getUTCDay()+6)%7,c=FE[k]?"fe":wd>4?"we":(wd===4||k==="2027-03-24"||k==="2027-01-05"||k==="2027-03-18")?"h7":"h825";
      h+='<span class="d '+c+(MK[k]?" mk":"")+(AP[k]?" ap":RQ[k]?" rq":"")+'">'+d+'</span>'}
    out+='<div class="mini"><h4>'+x[1]+' 2027</h4><div class="mg">'+h+'</div></div>'});
  document.getElementById("mo").innerHTML=out;
})();
