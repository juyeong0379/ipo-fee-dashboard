/* IPO Lab: editable, client-side PowerPoint export. No external service or library. */
(function(root){
"use strict";
const EMU=914400,W=13.333333,H=7.5,C={green:"008675",deep:"005E51",mint:"65B5A6",sand:"C2B18B",ink:"243731",muted:"64756E",grid:"DCE6E1",white:"FFFFFF",pale:"EFF6F3"};
const xml=s=>String(s??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',pns="http://schemas.openxmlformats.org/presentationml/2006/main",ans="http://schemas.openxmlformats.org/drawingml/2006/main",rns="http://schemas.openxmlformats.org/officeDocument/2006/relationships",relNS="http://schemas.openxmlformats.org/package/2006/relationships";
const u=v=>Math.round(v*EMU), val=v=>v!==null&&v!==undefined&&Number.isFinite(v), label=(v,unit)=>val(v)?(unit==="건"?Math.round(v).toLocaleString("ko-KR"):v.toFixed(1))+unit:"-";
const xfrm=(x,y,w,h)=>'<a:xfrm><a:off x="'+u(x)+'" y="'+u(y)+'"/><a:ext cx="'+u(Math.max(.00001,w))+'" cy="'+u(Math.max(.00001,h))+'"/></a:xfrm>';
const fill=color=>color?'<a:solidFill><a:srgbClr val="'+color+'"/></a:solidFill>':'<a:noFill/>';
const group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
function canvas(opts={}){
 let id=1,parts=[];
 function shape(x,y,w,h,color){parts.push('<p:sp><p:nvSpPr><p:cNvPr id="'+(++id)+'" name="Chart shape '+id+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+fill(color)+'<a:ln><a:noFill/></a:ln></p:spPr></p:sp>')}
 function text(s,x,y,w,h,size=12,color=C.ink,bold=false,align="l"){
  const fz=opts.fontSize&&size<=12?Math.max(7,Math.min(22,Number(opts.fontSize))):size,face=xml(opts.font||"Malgun Gothic");
  const ps=String(s??"").split("\n").map(t=>'<a:p><a:pPr algn="'+align+'"/><a:r><a:rPr lang="ko-KR" sz="'+Math.round(fz*100)+'" b="'+(bold?1:0)+'">'+fill(color)+'<a:latin typeface="'+face+'"/><a:ea typeface="'+face+'"/></a:rPr><a:t>'+xml(t)+'</a:t></a:r><a:endParaRPr lang="ko-KR" sz="'+Math.round(fz*100)+'"/></a:p>').join("");
  parts.push('<p:sp><p:nvSpPr><p:cNvPr id="'+(++id)+'" name="Text '+id+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(x,y,w,h)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+ps+'</p:txBody></p:sp>');
 }
 function segment(x1,y1,x2,y2,color){const dx=x2-x1,dy=y2-y1,d=Math.sqrt(dx*dx+dy*dy),ang=Math.atan2(dy,dx)*180/Math.PI,t=.035;parts.push('<p:sp><p:nvSpPr><p:cNvPr id="'+(++id)+'" name="Editable line '+id+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm rot="'+Math.round(ang*60000)+'"><a:off x="'+u((x1+x2-d)/2)+'" y="'+u((y1+y2-t)/2)+'"/><a:ext cx="'+u(d)+'" cy="'+u(t)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+fill(color)+'<a:ln><a:noFill/></a:ln></p:spPr></p:sp>')}
 return {shape,text,segment,render:()=>parts.join("")}
}
function slide(model,context,page,total){
 const o=model.options||{},{shape,text,segment,render}=canvas(o),colors=o.color?[o.color,o.color,o.color]:[C.green,C.mint,C.sand],series=model.series,cats=model.labels,unit=model.unit||"%";
 if(!model.nativeChartOnly){shape(0,0,W,H,C.white);shape(.42,.35,.09,.58,C.green)}text("IPO  |  UNDERWRITING FEES",.62,.30,10,.27,10,C.deep,true);
 text(model.title,.62,.67,12.0,.62,26,C.ink,true);
 text(model.subtitle||"",.64,1.30,12,.30,12,C.muted);
 if(!model.nativeChartOnly)shape(.64,1.76,12.05,.018,C.grid);
 const scope=context.scope||"전체";
 text(scope,.64,1.84,12.05,.42,10,C.muted);
 // Native Office chart exporter provides the data marks, axes, legends and labels.
 // Do not draw the legacy shape chart beneath the real editable chart.
 if(!model.nativeChartOnly){
 const endY=6.58;
 const legendY=2.33;
 if(series.length>1)series.forEach((s,i)=>{shape(.83+i*2.52,legendY+.06,.17,.17,colors[i%3]);text(s.name,.83+i*2.52+.25,legendY,2.2,.29,11,C.ink)});
 else{text((model.unit==="건"?"단위: 기업 수(건)":"단위: %")+"  |  "+(series[0]?.name||""),.83,legendY,11.6,.27,10,C.muted)}
 const allValues=(model.scaleValues||series.flatMap(s=>s.values)).filter(val), rawMax=Math.max(0,...allValues);
 let min=o.min===null||o.min===undefined?0:Number(o.min),max=o.max===null||o.max===undefined?(unit==="건"?Math.max(4,Math.ceil(rawMax/4)*4):Math.max(1,Math.ceil(rawMax*1.1))):Number(o.max);if(!(max>min)){min=0;max=Math.max(1,rawMax*1.1)}const portion=v=>Math.max(0,Math.min(1,(v-min)/(max-min)));
 if(model.kind==="horizontal"){
   const x0=3.28,x1=11.38,y0=2.87,y1=6.36,rh=(y1-y0)/Math.max(1,cats.length);
   for(let i=0;i<=4;i++){let x=x0+(x1-x0)*i/4;if(o.grid!==false)shape(x,y0-.09,.009,y1-y0+.1,C.grid);text(label(min+(max-min)*i/4,unit),x-.38,y1+.05,.76,.23,9,C.muted,false,"ctr")}
   cats.forEach((cat,i)=>{
    const y=y0+i*rh;let hasN=model.counts&&model.counts[i]!=null;let l=String(cat)+(hasN?"  (n="+model.counts[i]+")":"");text(l,.83,y+.02,2.38,rh-.04,cats.length>7?10:12,C.ink);
    const sh=Math.min(.22,(rh-.08)/Math.max(1,series.length));
    series.forEach((s,j)=>{const v=s.values[i];let yy=y+(rh-sh*series.length)/2+j*sh;
      if(val(v)&&portion(v)>0)shape(x0,yy+.02,(x1-x0)*portion(v),Math.max(.025,sh-.045),colors[j%3]);
      if(o.labels!==false)text(label(v,unit),x0+(val(v)?(x1-x0)*portion(v):0)+.08,yy-.018,1.05,sh+.03,cats.length>7?9:11,val(v)?C.ink:C.muted,true);
    });
   });
 }else{
   const l=.99,r=12.56,t=2.91,b=6.08,dx=(r-l)/Math.max(1,cats.length),bh=b-t;
   for(let i=0;i<=4;i++){let y=b-bh*i/4;if(o.grid!==false)shape(l,y,r-l,.012,C.grid);text(label(min+(max-min)*i/4,unit),.32,y-.105,.60,.21,9,C.muted,false,"r")}
   cats.forEach((cat,i)=>{
     const cluster=dx*.76,bw=cluster/Math.max(1,series.length);
     series.forEach((s,j)=>{const v=s.values[i],x=l+dx*i+(dx-cluster)/2+j*bw;let h=val(v)?bh*portion(v):0;let color=colors[j%3];if(model.kind==="hist"&&model.threshold!=null&&model.edges&&model.edges[i][1]<=model.threshold)color=C.sand;if(model.kind==="line"){const xx=l+dx*(i+.5);if(i>0&&val(v)&&val(s.values[i-1])){const px=l+dx*(i-.5),py=b-bh*portion(s.values[i-1]);segment(px,py,xx,b-h,color)}if(val(v))shape(xx-.055,b-h-.055,.11,.11,color)}else if(val(v)&&portion(v)>0)shape(x+.025,b-h,Math.max(.025,bw-.05),h,color);
       if(o.labels!==false)text(label(v,unit),x-.08,Math.max(t-.24,b-h-.27),bw+.16,.25,cats.length>12?8:series.length>1?10:12,val(v)?C.ink:C.muted,true,"ctr");
     });
     text(String(cat)+(model.counts&&model.counts[i]!=null?"\nn="+model.counts[i]:""),l+dx*i-.015,b+.08,dx+.03,.53,cats.length>12?8:10,C.muted,false,"ctr");
   });
   if(model.kind==="hist"&&model.threshold!=null&&model.edges?.length){const lo=model.edges[0][0],hi=model.edges.at(-1)[1];if(model.threshold>=lo&&model.threshold<=hi){const x=l+(r-l)*(model.threshold-lo)/(hi-lo);for(let y=t;y<b;y+=.13)shape(x,y,.025,.075,C.deep);text("기준 "+label(model.threshold,"%"),Math.min(r-1.3,Math.max(l,x-.65)),t-.42,1.3,.24,9,C.deep,true,"ctr")}}
 }
 }
 if(!model.nativeChartOnly)shape(.64,6.79,12.05,.014,C.grid);
 text("자료: KIND, DART  |  "+(context.provisional?"코스닥 잠정 수치 포함 · 공시 원문 검토 필요":"요율별 입력값 기준")+"  |  미입력 요율 평균 제외",.64,6.87,11.4,.22,9,C.muted);
 text((context.date?"DB "+context.date+"  |  ":"")+"기업별 단순평균 · 소수점 첫째 자리 표시"+(model.kind==="hist"?" · 구간 하한 이상, 상한 미만":""),.64,7.12,11.4,.21,9,C.muted);
 text(page+" / "+total,11.85,6.97,.8,.28,10,C.deep,true,"r");
 return head+'<p:sld xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'"><p:cSld><p:bg><p:bgPr>'+fill(C.white)+'<a:effectLst/></p:bgPr></p:bg><p:spTree>'+group+render()+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}
function paginate(models){
 const out=[];models.forEach(m=>{
   if(!m.labels?.length||!m.series?.some(s=>s.values.some(val)))return;
   const limit=m.kind==="horizontal"?(m.series.length>1?7:9):m.kind==="hist"?18:7;
   for(let i=0;i<m.labels.length;i+=limit){const j=i+limit;out.push({...m,title:m.title+(m.labels.length>limit?" ("+(Math.floor(i/limit)+1)+"/"+Math.ceil(m.labels.length/limit)+")":""),labels:m.labels.slice(i,j),series:m.series.map(s=>({...s,values:s.values.slice(i,j)})),counts:m.counts?.slice(i,j),edges:m.edges?.slice(i,j),scaleValues:m.series.flatMap(s=>s.values)})}
 });return out;
}
const rels=items=>head+'<Relationships xmlns="'+relNS+'">'+items.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+rns+'/'+type+'" Target="'+target+'"/>').join("")+'</Relationships>';
const clrMap='accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"';
function makeFiles(models,context){
 const slides=paginate(models);if(!slides.length)throw Error("출력할 그래프 데이터가 없습니다.");
 const ns=' xmlns:a="'+ans+'" xmlns:r="'+rns+'" xmlns:p="'+pns+'"', files={};
 files["[Content_Types].xml"]=head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[["/ppt/presentation.xml","presentation.main"],["/ppt/slideMasters/slideMaster1.xml","slideMaster"],["/ppt/slideLayouts/slideLayout1.xml","slideLayout"],...slides.map((_,i)=>["/ppt/slides/slide"+(i+1)+".xml","slide"])].map(([part,type])=>'<Override PartName="'+part+'" ContentType="application/vnd.openxmlformats-officedocument.presentationml.'+type+'+xml"/>').join("")+'<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/></Types>';
 files["_rels/.rels"]=rels([["rId1","officeDocument","ppt/presentation.xml"]]);
 files["ppt/presentation.xml"]=head+'<p:presentation'+ns+'><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slides.map((_,i)=>'<p:sldId id="'+(256+i)+'" r:id="rId'+(i+2)+'"/>').join("")+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle/></p:presentation>';
 files["ppt/_rels/presentation.xml.rels"]=rels([["rId1","slideMaster","slideMasters/slideMaster1.xml"],...slides.map((_,i)=>["rId"+(i+2),"slide","slides/slide"+(i+1)+".xml"])]);
 files["ppt/slideMasters/slideMaster1.xml"]=head+'<p:sldMaster'+ns+'><p:cSld name="IPO Lab"><p:spTree>'+group+'</p:spTree></p:cSld><p:clrMap '+clrMap+'/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>';
 files["ppt/slideMasters/_rels/slideMaster1.xml.rels"]=rels([["rId1","slideLayout","../slideLayouts/slideLayout1.xml"],["rId2","theme","../theme/theme1.xml"]]);
 files["ppt/slideLayouts/slideLayout1.xml"]=head+'<p:sldLayout'+ns+' type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>'+group+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
 files["ppt/slideLayouts/_rels/slideLayout1.xml.rels"]=rels([["rId1","slideMaster","../slideMasters/slideMaster1.xml"]]);
 const themeColors={dk1:C.ink,lt1:C.white,dk2:C.deep,lt2:C.pale,accent1:C.green,accent2:C.mint,accent3:C.sand,accent4:"8A9E96",accent5:"557D73",accent6:"A7B6AF",hlink:C.green,folHlink:C.deep};
 const solid='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>',line='<a:ln w="12700" cap="flat" cmpd="sng" algn="ctr">'+solid+'<a:prstDash val="solid"/></a:ln>';
 files["ppt/theme/theme1.xml"]=head+'<a:theme xmlns:a="'+ans+'" name="IPO Lab"><a:themeElements><a:clrScheme name="IPO Lab">'+Object.entries(themeColors).map(([k,v])=>'<a:'+k+'><a:srgbClr val="'+v+'"/></a:'+k+'>').join("")+'</a:clrScheme><a:fontScheme name="Malgun Gothic">'+["majorFont","minorFont"].map(k=>'<a:'+k+'><a:latin typeface="Malgun Gothic"/><a:ea typeface="Malgun Gothic"/><a:cs typeface="Arial"/></a:'+k+'>').join("")+'</a:fontScheme><a:fmtScheme name="IPO Lab"><a:fillStyleLst>'+solid.repeat(3)+'</a:fillStyleLst><a:lnStyleLst>'+line.repeat(3)+'</a:lnStyleLst><a:effectStyleLst>'+'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)+'</a:effectStyleLst><a:bgFillStyleLst>'+solid.repeat(3)+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
 slides.forEach((m,i)=>{files["ppt/slides/slide"+(i+1)+".xml"]=slide(m,context,i+1,slides.length);files["ppt/slides/_rels/slide"+(i+1)+".xml.rels"]=rels([["rId1","slideLayout","../slideLayouts/slideLayout1.xml"]])});
 return files;
}
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
function crc(b){let c=0xFFFFFFFF;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
 const enc=new TextEncoder(),chunks=[],directory=[];let offset=0,centralSize=0;const dv=(a)=>new DataView(a.buffer),w16=(a,o,v)=>dv(a).setUint16(o,v,true),w32=(a,o,v)=>dv(a).setUint32(o,v,true);
 for(const [path,str] of Object.entries(files)){let name=enc.encode(path),data=enc.encode(str),c=crc(data),local=new Uint8Array(30),central=new Uint8Array(46);
 w32(local,0,0x04034b50);w16(local,4,20);w16(local,6,0x800);w16(local,12,33);w32(local,14,c);w32(local,18,data.length);w32(local,22,data.length);w16(local,26,name.length);
 w32(central,0,0x02014b50);w16(central,4,20);w16(central,6,20);w16(central,8,0x800);w16(central,14,33);w32(central,16,c);w32(central,20,data.length);w32(central,24,data.length);w16(central,28,name.length);w32(central,42,offset);
 chunks.push(local,name,data);directory.push(central,name);offset+=local.length+name.length+data.length;centralSize+=central.length+name.length;
 }
 const end=new Uint8Array(22),count=Object.keys(files).length;w32(end,0,0x06054b50);w16(end,8,count);w16(end,10,count);w32(end,12,centralSize);w32(end,16,offset);return new Blob([...chunks,...directory,end],{type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"});
}
function download(models,context){
 const blob=zip(makeFiles(models,context)),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="IPO_"+(models.length===1?models[0].title:"수수료_그래프_전체").replace(/[\\/:*?"<>|\s]+/g,"_")+".pptx";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
root.IPOPptx={download,makeFiles,zip,paginate};
})(typeof globalThis!=="undefined"?globalThis:window);
