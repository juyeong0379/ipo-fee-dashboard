"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm"),assert=require("assert");
const root=path.resolve(__dirname,"../docs");
require(path.join(root,"ppt-export.js"));
require(path.join(root,"ppt-native-chart.js"));
const api=globalThis.IPOPptx;
const html=fs.readFileSync(path.join(root,"design-preview.html"),"utf8");
assert(html.includes('src="./ppt-export.js?v=2"'));
assert(html.includes("installPptButtons(p)"));
const source=html.slice(html.indexOf("function pptModels(p){"),html.indexOf("function installPptButtons(p){"));
const fixture=[
 {company_name:"가기업",listing_date:"2026-01-01",market:"코스닥",industry_group:"바이오",offering_amount_100m:150,listing_market_cap_100m:2500,effective_fee_pct:4.05,base_fee_pct:3,performance_fee_reflected_pct:1,verification_status:"review_provisional"},
 {company_name:"나기업",listing_date:"2026-02-01",market:"코스닥",industry_group:"SW",offering_amount_100m:250,listing_market_cap_100m:3500,effective_fee_pct:3.1,base_fee_pct:3,performance_fee_reflected_pct:null,verification_status:"review_provisional"},
 {company_name:"다기업",listing_date:"2026-03-01",market:"코스닥",industry_group:"SW",offering_amount_100m:350,listing_market_cap_100m:4500,effective_fee_pct:null,base_fee_pct:null,performance_fee_reflected_pct:null,verification_status:"needs_review"}
];
const rate=(r,k)=>r[k]??null,rates=(rr,k)=>rr.map(r=>rate(r,k)).filter(v=>v!==null),mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null,pct=v=>v===null?"-":v.toFixed(1)+"%";
const sandbox={feeRows:p=>p===0?fixture:fixture.slice(0,2),overviewMarket:"코스닥",feeDate:"2026-12-02",el:()=>({value:"2026"}),feeAdded:new Set(),feeExcluded:new Set(),rate,rates,mean,pct,median:a=>mean(a),n:v=>v===null||v===""?null:Number(v),f:(k,d="")=>({rate:"effective_fee_pct",width:"1",threshold:"4",group:"industry",market:"코스닥"}[k]??d),fields:{industry:"업종",amount:"공모금액"},groupsFor:(rows,k)=>{const m=new Map;for(const r of rows){let label=k==="amount"?"100~300억":r.industry_group;if(!m.has(label))m.set(label,[]);m.get(label).push(r)}return [...m]}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
(async()=>{
 const overview=sandbox.pptModels(0),comparison=sandbox.pptModels(1);
 assert.equal(overview.models.length,5);assert.equal(comparison.models.length,3);
 assert.deepEqual(overview.models.slice(0,4).map(m=>m.title),["공모금액별 평균 수수료율","시가총액별 평균 수수료율","연도별 평균 수수료율","기본수수료율 분포"]);
 assert(!html.includes("시가총액 상위 IPO 사례"));
 assert(!html.includes("기본수수료율 상위 5개사"));
 assert(!html.includes('<input type="color"'));
 assert.equal((html.match(/<input type="radio" name="ppt-color"/g)||[]).length,3);
 assert(html.includes('value="009178"')&&html.includes('value="DC231E"')&&html.includes('value="004E42"'));
 assert.equal(overview.models.find(m=>m.title==="연도별 평균 수수료율").series[0].values[0],3);
 assert.equal(overview.models[0].series.length,1);
 assert.equal(overview.models.find(m=>m.title==="연도별 평균 수수료율").counts[0],2);
 assert(overview.context.provisional);assert(comparison.context.scope.includes("코스닥"));
 const files=api.makeFiles(overview.models,overview.context);
 assert(files["ppt/presentation.xml"].includes('type="screen16x9"'));
 assert(files["ppt/slides/slide1.xml"].includes("공모금액별 평균 수수료율"));
 assert(files["ppt/slides/slide1.xml"].includes("Excel-editable IPO chart 1"));
 assert(files["ppt/slides/_rels/slide1.xml.rels"].includes("../charts/chart1.xml"));
 assert(files["ppt/charts/chart1.xml"].includes("<c:barChart>"));
 assert(files["ppt/charts/chart1.xml"].includes('<c:externalData r:id="rId1">'));
 assert(files["ppt/charts/_rels/chart1.xml.rels"].includes("IPO_ChartData_1.xlsx"));
 assert(files["ppt/embeddings/IPO_ChartData_1.xlsx"] instanceof Uint8Array);
 assert(files["ppt/embeddings/IPO_ChartData_1.xlsx"].length>900);
 assert(files["ppt/slides/slide1.xml"].includes("3.0%"));
 assert(!files["ppt/slides/slide1.xml"].includes("실효요율"));
 assert(files["ppt/slides/slide1.xml"].includes("코스닥 잠정 수치 포함"));
 const customized=api.makeFiles([{...overview.models[0],kind:"line",options:{min:0,max:8,grid:false,labels:false,color:"DC231E",font:"Arial",fontSize:13}}],overview.context);
 assert(customized["ppt/slides/slide1.xml"].includes("Arial"));
 assert(customized["ppt/slides/slide1.xml"].includes("DC231E"));
 assert(customized["ppt/charts/chart1.xml"].includes("<c:lineChart>"));
 assert(customized["ppt/charts/chart1.xml"].includes('<c:max val="8"/>'));
 assert(customized["ppt/charts/chart1.xml"].includes('<c:min val="0"/>'));
 assert(customized["ppt/charts/chart1.xml"].includes('<c:showVal val="0"/>'));
 assert(!customized["ppt/charts/chart1.xml"].includes("<c:majorGridlines>"));
 assert(customized["ppt/charts/chart1.xml"].includes("DC231E"));
 assert(customized["ppt/charts/chart1.xml"].includes("Arial"));
 const blob=api.zip(files),buf=Buffer.from(await blob.arrayBuffer());
 assert.equal(buf.readUInt32LE(0),0x04034b50);assert.equal(buf.readUInt32LE(buf.length-22),0x06054b50);
 let off=0,seen=[];
 while(buf.readUInt32LE(off)===0x04034b50){const size=buf.readUInt32LE(off+18),len=buf.readUInt16LE(off+26),extra=buf.readUInt16LE(off+28),name=buf.toString("utf8",off+30,off+30+len),start=off+30+len+extra;if(files[name] instanceof Uint8Array)assert(buf.subarray(start,start+size).equals(Buffer.from(files[name])));else assert.equal(buf.toString("utf8",start,start+size),files[name]);seen.push(name);off=start+size}
 assert.equal(seen.length,Object.keys(files).length);
 assert.equal(buf.readUInt32LE(off),0x02014b50);
 const sample=api.zip(api.makeFiles(comparison.models,comparison.context));
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(await sample.arrayBuffer()));
 console.log("PASS: live filter scope, missing-value exclusion, chart values, editable OOXML and PPTX ZIP structure");
})().catch(e=>{console.error(e);process.exitCode=1});
