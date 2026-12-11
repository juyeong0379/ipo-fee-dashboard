"use strict";
const fs=require("fs"),vm=require("vm"),path=require("path"),assert=require("assert");
const html=fs.readFileSync(path.join(__dirname,"../docs/design-preview.html"),"utf8");
const start=html.indexOf("const benchmarkKeys="),end=html.indexOf("function performanceDisplay(",start);
assert(start>=0&&end>start,"Benchmark rules missing");
const records=[
 {company_name:"바이오A",stock_code:"A",listing_date:"2026-01-05",market:"코스닥",industry_group:"바이오",listing_track:"일반",offering_amount_100m:150,listing_market_cap_100m:1700,base_fee_pct:3,lead_underwriters:["하나증권"]},
 {company_name:"바이오B",stock_code:"B",listing_date:"2026-02-10",market:"코스닥",industry_group:"바이오",listing_track:"일반",offering_amount_100m:320,listing_market_cap_100m:2300,base_fee_pct:5,lead_underwriters:["한국투자증권"]},
 {company_name:"바이오C",stock_code:"C",listing_date:"2026-03-02",market:"코스닥",industry_group:"비바이오",listing_track:"일반",offering_amount_100m:310,listing_market_cap_100m:2200,base_fee_pct:4,lead_underwriters:["하나증권"]},
 {company_name:"바이오D",stock_code:"D",listing_date:"2026-04-02",market:"코스피",industry_group:"바이오",listing_track:"일반",offering_amount_100m:220,listing_market_cap_100m:4200,base_fee_pct:1,lead_underwriters:["하나증권"]},
 {company_name:"바이오E",stock_code:"E",listing_date:"2026-05-11",market:"코스닥",industry_group:"바이오",listing_track:"일반",offering_amount_100m:330,listing_market_cap_100m:2500,base_fee_pct:null,lead_underwriters:["하나증권"],verification_status:"needs_review"}
];
const fee=records.slice(0,4),pendingKospi=records.slice(4);
const feeForm={market:"코스닥",industry:"바이오",amountMin:"100",amountMax:"350"};
const n=x=>x===null||x===undefined||x===""?null:Number(x);
const rate=(r,k)=>{const v=n(r[k]);return v!==null&&v>=0&&v<=20?v:null};
const rates=(rows,k)=>rows.map(r=>rate(r,k)).filter(v=>v!==null),mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y);return (b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2};
const sandbox={fee,pendingKospi,feeForm,n,rate,rates,mean,median,
 f:(k,d="")=>feeForm[k]??d,track:r=>r.listing_track,allBrokers:r=>r.lead_underwriters||[],
 cap:r=>n(r.listing_market_cap_100m),aff:r=>r.affiliate_group||"",
 fmt:x=>Number(x).toLocaleString("ko-KR"),pct:x=>x===null?"-":x.toFixed(1)+"%",
 esc:s=>String(s),el:()=>({value:"all"}),overviewMarket:"코스닥"};
vm.createContext(sandbox);vm.runInContext(html.slice(start,end),sandbox);
const selected=sandbox.feeRows(1);
assert.equal(selected.length,3,"All three objective matches, including pending-fee company, must be included");
assert.equal(selected.map(x=>x.stock_code).sort().join(","),"A,B,E","Selection must not be handpicked");
assert.equal(mean(rates(selected,"base_fee_pct")),4,"Unknown fee excluded from average but not cohort");
assert.equal(rates(selected,"base_fee_pct").length,2);

feeForm.amountMax="200";
const narrowed=sandbox.feeRows(1);
assert.equal(narrowed.map(x=>x.stock_code).join(","),"A");
assert.equal(mean(rates(narrowed,"base_fee_pct")),3);
feeForm.amountMax="350";
feeForm.capMax="2000";
assert.equal(sandbox.feeRows(1).length,1,"Market-cap maximum applies to all qualifying companies");
feeForm.capMax="3000";
assert.equal(sandbox.feeRows(1).length,3,"Expanding market-cap range restores all matching companies");
feeForm.capMin="2000";
assert.equal(sandbox.feeRows(1).length,2,"Market-cap minimum excludes smaller IPOs by rule");
feeForm.capMin="";
feeForm.amountMin="600";feeForm.amountMax="700";
assert.equal(sandbox.feeRows(1).length,0);
assert.equal(mean(rates(sandbox.feeRows(1),"base_fee_pct")),null,"No invented average for empty cohort");
assert(!html.includes('id="feeAdd"')&&!html.includes('data-exclude="'),"No manual selection controls");
assert(!html.includes('id="benchmarkSave"')&&!html.includes("공모금액 상한 확대에 따른 평균 변화"),"No scenario or sensitivity UI");
assert(html.includes('feeRangePanel("amount"')&&html.includes('feeRangePanel("cap"'));
assert(html.includes('data-range="'+ "'+lowKey+'" +'"')&&html.includes('data-range="'+ "'+highKey+'" +'"'));
const rangeSource=html.slice(html.indexOf("function feeRangePanel("),html.indexOf("function feePage("));
const drawRange=vm.runInNewContext(rangeSource+";feeRangePanel",{n,fmt:x=>Number(x).toLocaleString("ko-KR"),f:(k)=>feeForm[k]??"",inp:(k)=>'<input data-fee="'+k+'">'});
const amountSlider=drawRange("amount","공모금액",5000,50);
const capSlider=drawRange("cap","시가총액",100000,500);
for(const rendered of [amountSlider,capSlider]){
 assert.equal((rendered.match(/class="fee-dual-track"/g)||[]).length,1,"One physical track per metric");
 assert.equal((rendered.match(/type="range"/g)||[]).length,2,"Two thumbs must share the same track");
 assert(rendered.includes('class="fee-dual-min"')&&rendered.includes('class="fee-dual-max"'));
 assert(rendered.includes('fee-range-inputs'),"Exact numeric input controls must stay");
}
assert(amountSlider.includes('data-range="amountMin"')&&amountSlider.includes('data-range="amountMax"'));
assert(capSlider.includes('data-range="capMin"')&&capSlider.includes('data-range="capMax"'));
assert(html.includes('Math.max(v,other):Math.min(v,other)'),"Slider handles must not cross");
assert(html.includes('--low-pct')&&html.includes('--high-pct'),"Selected range should be shown on one track");
const actualTrack=html.slice(html.indexOf("const track=r=>"),html.indexOf("const cap=r=>",html.indexOf("const track=r=>")));
const mapped=vm.runInNewContext(actualTrack+";track({listing_track:'기술특례'})");
assert.equal(mapped,"기술성장");
for(const v of ["기술성장","기술성장특례","기술평가특례","일반"])assert.equal(vm.runInNewContext(actualTrack+";track({listing_track:"+JSON.stringify(v)+"})"),v==="일반"?"일반":"기술성장");
assert(html.includes('opt("track","상장트랙",unique(["일반","기술성장",...fee.map(track)]))'));
assert(!html.includes('unique(["일반","기술특례"'),"No duplicate technology track option");
const tableFn=html.slice(html.indexOf("function simpleFeeList("),html.indexOf("function feeList("));
assert(tableFn.includes('"회사명","상장일","시장","공모금액(억)","시가총액(억)","기본 인수수수료율","성과수수료(한도)","업종","주요제품","트랙","바이오 구분","대표"'),"Requested seven key columns must come first; industry, product, track and bio group retain relative order");
assert(tableFn.includes('r.market,amt(r.offering_amount_100m),amt(r.listing_market_cap_100m),pct(rate(r,"base_fee_pct")),perfLimit(r),r.industry||"미확인",r.main_products||"-",track(r),r.industry_group||"미분류"'),"Row values must follow the requested header order and retain the original fields");
assert(tableFn.includes('class="industry-detail-cell"')&&tableFn.includes('class="industry-group-cell"'),"Both industry columns must be styled separately");
assert(!tableFn.includes('industry-last'),"Bio group must not be at the end of the table");
const db=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/data.json"),"utf8"));
assert.equal(db.records.length,278);
assert.equal(db.records.filter(r=>r.market==="코스닥"&&r.listing_date.startsWith("2023")).length,70,"2023 KOSDAQ cohort must contain 70 Excel-source IPOs");
assert(db.records.some(r=>r.stock_code==="439580"&&r.base_fee_pct===4),"Check 2023 imported fee");
assert(db.records.every(r=>r.industry&&r.industry_group),"All existing detailed industry and bio groups must be retained");
assert.equal(db.records.filter(r=>r.performance_fee_excel_limit_pct!==null).length,78,"76 original performance fee caps and two 2023 caps should be filled");
assert.equal(db.records.find(r=>r.stock_code==="0175C0").performance_fee_excel_limit_pct,1);
assert.equal(db.records.find(r=>r.stock_code==="0015M0").performance_fee_excel_limit_pct,3.2);
assert.equal(db.records.find(r=>r.stock_code==="271160").performance_fee_excel_limit_pct,null);
assert(tableFn.includes('"기본 인수수수료율","성과수수료(한도)"'),"Excel performance cap belongs next to basic fee");
assert(tableFn.includes("performance_fee_excel_limit_pct")&&tableFn.includes('class="performance-limit"'));
const mocks={n:v=>v==null||v===""?null:Number(v),esc:v=>String(v??""),track:r=>r.listing_track,shortRole:()=>"-",disclosureCell:()=>'<a>DART</a>',rate:r=>r.base_fee_pct,pct:v=>v==null?"-":Number(v).toFixed(1)+"%"};
const renderTable=vm.runInNewContext(tableFn+";simpleFeeList",mocks);
const company=db.records.find(r=>r.stock_code==="0175C0");
const rendered=renderTable([company],1);
assert(rendered.includes("통신 및 방송 장비 제조업"),"Restored detailed industry must be visible");
assert(rendered.includes("비바이오"),"Bio/non-bio must be separate beside track");
assert(rendered.includes("최대 1.0%"),"Performance limit must use Excel, not old DART value");
assert.equal((rendered.match(/<th(?=[ >])/g)||[]).length,15,"15 header columns expected");
assert.equal((rendered.match(/<td/g)||[]).length,15,"15 data columns expected");
const renderedHeaders=[...rendered.matchAll(/<th(?:\s[^>]*)?>([^<]*)<\/th>/g)].map(m=>m[1]);
assert.deepStrictEqual(renderedHeaders.slice(0,7),["회사명","상장일","시장","공모금액(억)","시가총액(억)","기본 인수수수료율","성과수수료(한도)"],"Rendered first seven columns must match requested order");
const renderedCells=[...rendered.matchAll(/<td(?:\s[^>]*)?>([^<]*)<\/td>/g)].map(m=>m[1]);
assert.deepStrictEqual(renderedCells.slice(0,7),[company.company_name,company.listing_date,company.market,Number(company.offering_amount_100m).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1}),Number(company.listing_market_cap_100m).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1}),mocks.pct(company.base_fee_pct),"최대 1.0%"],"Rendered values must match first seven headers");

const dateFnSource=html.slice(html.indexOf("function listingDateBounds("),html.indexOf("const benchmarkKeys=",html.indexOf("function listingDateBounds(")));
assert(dateFnSource.includes("function constrainFeeDates()"),"Calendar bounds must be based on actual IPO data");
const dates={feeForm:{market:"코스닥",from:"0002-01-01",to:"2026-10-31"},benchmarkPool:()=>db.records.filter(r=>r.listing_date>="2023-01-01"),esc:v=>String(v)};
dates.f=(k,d="")=>dates.feeForm[k]??d;
vm.createContext(dates);vm.runInContext(dateFnSource,dates);
assert.equal(dates.listingDateBounds("코스닥").min,"2023-01-19");
assert.equal(dates.listingDateBounds("코스닥").max,"2026-11-30");
assert.equal(dates.listingDateBounds("코스피").min,"2023-08-21");
assert.equal(dates.listingDateBounds("코스피").max,"2026-03-05");
dates.constrainFeeDates();
assert.equal(dates.feeForm.from,undefined,"The year 0002 must never survive as a filter");
assert.equal(dates.feeForm.to,"2026-10-31");
const dateHTML=dates.inp("from","상장일 시작","date");
assert(dateHTML.includes('min="2023-01-19"')&&dateHTML.includes('max="2026-11-30"')&&dateHTML.includes('value=""'));
dates.feeForm.market="코스피";
dates.feeForm.from="2023-08-21";
dates.feeForm.to="2026-11-30";
dates.constrainFeeDates();
assert.equal(dates.feeForm.from,"2023-08-21");
assert.equal(dates.feeForm.to,undefined,"Date after the KOSPI dataset end must be cleared");
dates.feeForm.market="코스닥";dates.constrainFeeDates();
assert.equal(dates.feeForm.from,"2023-08-21","A date valid for both markets must remain after changing market");
assert(html.includes("상장일 선택 가능 기간"));
console.log("PASS: original simple Custom Analysis, amount/market-cap sliders, criterion-matched companies and no manual selection");
