/* Native Office charts with an embedded, editable Excel workbook per chart.
   The workbook is INSIDE the PPTX (Edit Data in PowerPoint); it is not a live
   connection to the separately uploaded source spreadsheet. No CDN needed. */
(function(root){
"use strict";
const api=root.IPOPptx;if(!api||api.__nativeChartsReady)return;
const baseMakeFiles=api.makeFiles.bind(api);
const A="http://schemas.openxmlformats.org/drawingml/2006/main",
 C="http://schemas.openxmlformats.org/drawingml/2006/chart",
 R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",
 PKG="http://schemas.openxmlformats.org/package/2006/relationships",
 SS="http://schemas.openxmlformats.org/spreadsheetml/2006/main",
 TYPES="http://schemas.openxmlformats.org/package/2006/content-types";
const xml=v=>String(v??"").replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const enc=new TextEncoder(),isNum=v=>v!==null&&v!==undefined&&Number.isFinite(Number(v))&&String(v).trim()!=="";
const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function column(n){let s="";for(let x=n;x>0;x=Math.floor((x-1)/26))s=String.fromCharCode(65+(x-1)%26)+s;return s}
function rels(items){return head+'<Relationships xmlns="'+PKG+'">'+items.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+R+'/'+type+'" Target="'+target+'"/>').join("")+'</Relationships>'}
function pack(files){
 const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
 const crc=data=>{let c=0xFFFFFFFF;for(const v of data)c=crcTable[(c^v)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
 const chunks=[],central=[],view=x=>new DataView(x.buffer,x.byteOffset,x.byteLength),w16=(x,o,v)=>view(x).setUint16(o,v,true),w32=(x,o,v)=>view(x).setUint32(o,v,true);
 let offset=0,centralSize=0,count=0;
 for(const [file,value]of Object.entries(files)){
  const name=enc.encode(file),data=value instanceof Uint8Array?value:enc.encode(String(value)),sum=crc(data),loc=new Uint8Array(30),cent=new Uint8Array(46);
  w32(loc,0,0x04034b50);w16(loc,4,20);w16(loc,6,0x0800);w16(loc,12,33);w32(loc,14,sum);w32(loc,18,data.length);w32(loc,22,data.length);w16(loc,26,name.length);
  w32(cent,0,0x02014b50);w16(cent,4,20);w16(cent,6,20);w16(cent,8,0x0800);w16(cent,14,33);w32(cent,16,sum);w32(cent,20,data.length);w32(cent,24,data.length);w16(cent,28,name.length);w32(cent,42,offset);
  chunks.push(loc,name,data);central.push(cent,name);offset+=loc.length+name.length+data.length;centralSize+=cent.length+name.length;count++;
 }
 const tail=new Uint8Array(22);w32(tail,0,0x06054b50);w16(tail,8,count);w16(tail,10,count);w32(tail,12,centralSize);w32(tail,16,offset);
 const all=new Uint8Array(offset+centralSize+tail.length);let at=0;for(const arr of [...chunks,...central,tail]){all.set(arr,at);at+=arr.length}
 return all;
}
function workbook(model){
 const rows=model.labels||[],series=model.series||[],n=rows.length;
 function cell(ref,value){
  if(value===null||value===undefined||!Number.isFinite(Number(value)))return "";
  return '<c r="'+ref+'"><v>'+Number(value)+'</v></c>';
 }
 function str(ref,value){return '<c r="'+ref+'" t="inlineStr"><is><t>'+xml(value)+'</t></is></c>'}
 let sheet='<row r="1">'+str("A1","구분")+series.map((s,j)=>str(column(j+2)+"1",s.name||"시리즈 "+(j+1))).join("")+'</row>';
 rows.forEach((label,i)=>{const row=i+2;sheet+='<row r="'+row+'">'+str("A"+row,label)+series.map((s,j)=>cell(column(j+2)+row,s.values[i])).join("")+'</row>'});
 const wb={};
 wb["[Content_Types].xml"]=head+'<Types xmlns="'+TYPES+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
 wb["_rels/.rels"]=rels([["rId1","officeDocument","xl/workbook.xml"]]);
 wb["xl/workbook.xml"]=head+'<workbook xmlns="'+SS+'" xmlns:r="'+R+'"><bookViews><workbookView/></bookViews><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>';
 wb["xl/_rels/workbook.xml.rels"]=rels([["rId1","worksheet","worksheets/sheet1.xml"],["rId2","styles","styles.xml"]]);
 wb["xl/worksheets/sheet1.xml"]=head+'<worksheet xmlns="'+SS+'"><dimension ref="A1:'+column(series.length+1)+(n+1)+'"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="16"/><sheetData>'+sheet+'</sheetData></worksheet>';
 wb["xl/styles.xml"]=head+'<styleSheet xmlns="'+SS+'"><fonts count="1"><font><sz val="11"/><name val="Malgun Gothic"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 return pack(wb);
}
function chart(model,index){
 const opts=model.options||{},series=model.series||[],labels=model.labels||[],n=labels.length;
 const direction=model.kind==="horizontal"?"bar":"col",line=model.kind==="line",isCount=model.unit==="건";
 const color=/^[0-9a-f]{6}$/i.test(opts.color||"")?opts.color.toUpperCase():"009178";
 const fs=Number.isFinite(Number(opts.fontSize))?Math.max(7,Math.min(22,Number(opts.fontSize))):10;
 const font=xml(opts.font||"Malgun Gothic"),yAxis=100000+index*10+2,xAxis=yAxis-1;
 const numFormat=isCount?'0':'0.0"%"',axes=(a,b)=>'<c:axId val="'+a+'"/><c:axId val="'+b+'"/>';
 const categoryCache='<c:ptCount val="'+n+'"/>'+labels.map((s,i)=>'<c:pt idx="'+i+'"><c:v>'+xml(s)+'</c:v></c:pt>').join("");
 const seriesXml=series.map((s,j)=>{
  const col=column(j+2),v=s.values||[],colorToUse=color;
  const vals=v.map((x,i)=>isNum(x)?'<c:pt idx="'+i+'"><c:v>'+Number(x)+'</c:v></c:pt>':"").join("");
  const tx='<c:tx><c:strRef><c:f>Sheet1!$'+col+'$1</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>'+xml(s.name||"시리즈 "+(j+1))+'</c:v></c:pt></c:strCache></c:strRef></c:tx>';
  const cat='<c:cat><c:strRef><c:f>Sheet1!$A$2:$A$'+(n+1)+'</c:f><c:strCache>'+categoryCache+'</c:strCache></c:strRef></c:cat>';
  const value='<c:val><c:numRef><c:f>Sheet1!$'+col+'$2:$'+col+'$'+(n+1)+'</c:f><c:numCache><c:formatCode>'+xml(numFormat)+'</c:formatCode><c:ptCount val="'+n+'"/>'+vals+'</c:numCache></c:numRef></c:val>';
  const brush='<c:spPr><a:solidFill><a:srgbClr val="'+colorToUse+'"/></a:solidFill><a:ln w="19050"><a:solidFill><a:srgbClr val="'+colorToUse+'"/></a:solidFill></a:ln></c:spPr>';
  return '<c:ser><c:idx val="'+j+'"/><c:order val="'+j+'"/>'+tx+brush+(line?'<c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>':"")+cat+value+(line?'<c:smooth val="0"/>':"")+'</c:ser>';
 }).join("");
 const dlabels='<c:dLbls><c:numFmt formatCode="'+xml(numFormat)+'" sourceLinked="0"/><c:showLegendKey val="0"/><c:showVal val="'+(opts.labels===false?0:1)+'"/><c:showCatName val="0"/><c:showSerName val="0"/></c:dLbls>';
 const graph=line?'<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>'+seriesXml+dlabels+axes(xAxis,yAxis)+'</c:lineChart>':
 '<c:barChart><c:barDir val="'+direction+'"/><c:grouping val="clustered"/><c:varyColors val="0"/>'+seriesXml+dlabels+'<c:gapWidth val="55"/>'+axes(xAxis,yAxis)+'</c:barChart>';
 const scale='<c:scaling><c:orientation val="minMax"/>'+(isNum(opts.max)?'<c:max val="'+Number(opts.max)+'"/>':"")+(isNum(opts.min)?'<c:min val="'+Number(opts.min)+'"/>':"")+'</c:scaling>';
 const catPos=direction==="bar"?"l":"b",valPos=direction==="bar"?"b":"l";
 const labelFonts='<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="'+Math.round(fs*100)+'"><a:latin typeface="'+font+'"/><a:ea typeface="'+font+'"/></a:defRPr></a:pPr><a:endParaRPr lang="ko-KR"/></a:p></c:txPr>';
 const catAxis='<c:catAx><c:axId val="'+xAxis+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="'+catPos+'"/><c:tickLblPos val="nextTo"/>'+labelFonts+'<c:crossAx val="'+yAxis+'"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>';
 const grid=opts.grid===false?'<c:majorGridlines><c:spPr><a:ln><a:noFill/></a:ln></c:spPr></c:majorGridlines>':'<c:majorGridlines><c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="DCE6E1"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
 const valAxis='<c:valAx><c:axId val="'+yAxis+'"/>'+scale+'<c:delete val="0"/><c:axPos val="'+valPos+'"/>'+grid+'<c:numFmt formatCode="'+xml(numFormat)+'" sourceLinked="0"/><c:majorTickMark val="none"/><c:tickLblPos val="nextTo"/>'+labelFonts+'<c:crossAx val="'+xAxis+'"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>';
 const legend=series.length>1?'<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>':"";
 return head+'<c:chartSpace xmlns:c="'+C+'" xmlns:a="'+A+'" xmlns:r="'+R+'"><c:lang val="ko-KR"/><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/>'+graph+catAxis+valAxis+'</c:plotArea>'+legend+'<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>'+labelFonts+'<c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>';
}
function frame(index){
 const emu=n=>Math.round(n*914400),n=2000+index;
 return '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="'+n+'" name="Excel-editable IPO chart '+index+'"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="'+emu(.74)+'" y="'+emu(2.54)+'"/><a:ext cx="'+emu(11.90)+'" cy="'+emu(4.06)+'"/></p:xfrm><a:graphic><a:graphicData uri="'+C+'"><c:chart xmlns:c="'+C+'" xmlns:r="'+R+'" r:id="rId2"/></a:graphicData></a:graphic></p:graphicFrame>';
}
function makeFiles(models,context){
 const slides=api.paginate(models),files=baseMakeFiles(models.map(m=>({...m,nativeChartOnly:true})),context);
 let extra="";
 slides.forEach((model,i)=>{
  const n=i+1,slide="ppt/slides/slide"+n+".xml",rel="ppt/slides/_rels/slide"+n+".xml.rels",wb="ppt/embeddings/IPO_ChartData_"+n+".xlsx";
  if(!files[slide]||!files[rel])throw Error("PowerPoint slide relationship missing: "+n);
  files[slide]=files[slide].replace("</p:spTree>",frame(n)+"</p:spTree>");
  files[rel]=files[rel].replace("</Relationships>",'<Relationship Id="rId2" Type="'+R+'/chart" Target="../charts/chart'+n+'.xml"/></Relationships>');
  files["ppt/charts/chart"+n+".xml"]=chart(model,n);
  files["ppt/charts/_rels/chart"+n+".xml.rels"]=rels([["rId1","package","../embeddings/IPO_ChartData_"+n+".xlsx"]]);
  files[wb]=workbook(model);
  extra+='<Override PartName="/ppt/charts/chart'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/><Override PartName="/'+wb+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>';
 });
 files["[Content_Types].xml"]=files["[Content_Types].xml"].replace("</Types>",extra+"</Types>");
 return files;
}
function zip(files){return new Blob([pack(files)],{type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"})}
function download(models,context){
 const blob=zip(makeFiles(models,context)),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="IPO_"+(models.length===1?models[0].title:"수수료_그래프_전체").replace(/[\\/:*?"<>|\s]+/g,"_")+".pptx";
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
api.makeFiles=makeFiles;api.zip=zip;api.download=download;api.__nativeChartsReady=true;
})(typeof globalThis!=="undefined"?globalThis:window);
