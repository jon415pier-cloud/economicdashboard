import { useState, useMemo, useCallback } from "react";

const DISCOUNT = 0.045;
const fmt = (v,c)=>{if(c&&Math.abs(v)>=1e6)return`$${(v/1e6).toFixed(1)}M`;if(c&&Math.abs(v)>=1e3)return`$${(v/1e3).toFixed(0)}K`;return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(v);};

const LEVERS=[
  {id:"digital_intake",group:"process",label:"Digital Single-Point Intake",description:"One online portal routes to all departments simultaneously. El Segundo's EZ Permit Hub model.",enabled:false,impacts:{permitTimeReduction:.20,staffCostSavings:45000,businessAttractionBoost:.03},implementationCost:85000,implementationMonths:6,difficulty:"Medium"},
  {id:"parallel_review",group:"process",label:"Parallel Department Reviews",description:"All departments review simultaneously with a single consolidated correction letter.",enabled:false,impacts:{permitTimeReduction:.25,staffCostSavings:30000,businessAttractionBoost:.02},implementationCost:25000,implementationMonths:3,difficulty:"Low"},
  {id:"oneday_license",group:"process",label:"Same-Day Business Licensing",description:"Issue business licenses same-day for conforming uses. El Segundo does this routinely.",enabled:false,impacts:{permitTimeReduction:.05,vacancyReductionDays:25,staffCostSavings:15000,businessAttractionBoost:.04},implementationCost:15000,implementationMonths:2,difficulty:"Low"},
  {id:"expedited_plancheck",group:"process",label:"Expedited Plan Check Option",description:"Paid fast-track review at half the standard timeline. Manhattan Beach offers this through contract reviewers.",enabled:false,impacts:{permitTimeReduction:.10,businessAttractionBoost:.02,revenueFromFees:40000},implementationCost:20000,implementationMonths:3,difficulty:"Low"},
  {id:"ai_plancheck",group:"ai",label:"AI-Powered Plan Check (CivCheck/Labrynth)",description:"AI pre-screens applications, flags missing docs and code violations before staff review. San Jose/Honolulu/Denver/Lancaster are live. CivCheck is FREE to cities — applicants pay a small fee. Reduces resubmissions by 80%+. 90% of ADU apps in San Jose were returned for missing info; AI eliminates this.",enabled:false,impacts:{permitTimeReduction:.25,staffCostSavings:120000,businessAttractionBoost:.05,vacancyReductionDays:40,resubmissionReduction:0.80},implementationCost:0,implementationMonths:2,difficulty:"Low",aiROI:{cityCost:0,applicantFee:150,annualApps:450,staffHoursSaved:1800,hourlyRate:85,resubmitReduction:.80,timelineSavingsDays:45}},
  {id:"activity_categories",group:"zoning",label:"Activity-Based Use Categories (Newport Beach Model)",description:"Replace narrow use lists with 20 broad activity categories. Staff determines which category a use fits — no CUP needed. Newport Beach did this to 'simplify the process wherever possible and avoid creating nonconforming uses.' Eliminates the problem of a yoga studio needing a CUP because 'fitness' wasn't listed.",enabled:false,impacts:{permitTimeReduction:.15,vacancyReductionDays:50,businessAttractionBoost:.06,staffCostSavings:35000,cupsEliminated:15},implementationCost:65000,implementationMonths:10,difficulty:"Medium"},
  {id:"by_right_common",group:"zoning",label:"By-Right Permitting for Common Uses",description:"Allow retail, restaurant, personal services, office by-right in commercial zones without CUP.",enabled:false,impacts:{permitTimeReduction:.15,vacancyReductionDays:60,businessAttractionBoost:.05},implementationCost:40000,implementationMonths:8,difficulty:"Medium"},
  {id:"mixed_use",group:"zoning",label:"Expand Mixed-Use (Live Above Shop)",description:"Allow residential above commercial. Adds housing units AND foot traffic.",enabled:false,impacts:{newUnitsPerYear:8,avgUnitValue:850000,salesTaxBoostAnnual:9600,businessAttractionBoost:.02},implementationCost:60000,implementationMonths:12,difficulty:"High"},
  {id:"outdoor_dining",group:"zoning",label:"Permanent Streamlined Outdoor Dining",description:"COVID-era outdoor dining made permanent with simple annual renewal.",enabled:false,impacts:{salesTaxBoostAnnual:180000,permitTimeReduction:.02,businessAttractionBoost:.01},implementationCost:10000,implementationMonths:3,difficulty:"Low"},
  {id:"design_district",group:"zoning",label:"Design District / Special Overlay",description:"Solana Beach Cedros model: special overlay zone with flexible uses and curated identity.",enabled:false,impacts:{salesTaxBoostAnnual:220000,businessAttractionBoost:.06,vacancyReductionDays:35},implementationCost:75000,implementationMonths:10,difficulty:"High"},
  {id:"preapproved_ti",group:"construction",label:"Pre-Approved Tenant Improvement Plans",description:"Standardized plan sets for common commercial TIs.",enabled:false,impacts:{permitTimeReduction:.10,vacancyReductionDays:30,staffCostSavings:25000,businessAttractionBoost:.03},implementationCost:55000,implementationMonths:6,difficulty:"Medium"},
  {id:"shot_clock",group:"construction",label:"Internal Shot-Clock Guarantees",description:"15-business-day plan check for simple TIs, 25 for complex. Public dashboard.",enabled:false,impacts:{permitTimeReduction:.15,businessAttractionBoost:.04,additionalStaffCost:95000},implementationCost:95000,implementationMonths:4,difficulty:"Medium"},
  {id:"third_party",group:"construction",label:"Third-Party Plan Check Option",description:"Accredited third-party reviewers. Manhattan Beach uses contract firms for most reviews.",enabled:false,impacts:{permitTimeReduction:.15,staffCostSavings:60000,businessAttractionBoost:.02},implementationCost:20000,implementationMonths:4,difficulty:"Low"},
  {id:"econ_dev_council",group:"institutional",label:"Economic Development Advisory Council",description:"El Segundo EDAC model: monthly meetings with business leaders and city officials.",enabled:false,impacts:{businessAttractionBoost:.06,salesTaxBoostAnnual:120000},implementationCost:15000,implementationMonths:3,difficulty:"Low"},
  {id:"sales_tax_credit",group:"institutional",label:"Sales Tax Credit for New Businesses",description:"40% credit on generated sales tax applied against business license tax.",enabled:false,impacts:{businessAttractionBoost:.05,salesTaxBoostAnnual:95000,licenseTaxReduction:38000},implementationCost:5000,implementationMonths:2,difficulty:"Low"},
  {id:"vacancy_registry",group:"institutional",label:"Vacancy Registry & Proactive Outreach",description:"Track and proactively market all vacant commercial spaces.",enabled:false,impacts:{vacancyReductionDays:20,businessAttractionBoost:.03,salesTaxBoostAnnual:75000},implementationCost:20000,implementationMonths:3,difficulty:"Low"},
  {id:"corridor_investment",group:"institutional",label:"Streetscape & Infrastructure Investment",description:"Targeted infrastructure investment. Solana Beach's $7M Cedros Avenue model.",enabled:false,impacts:{salesTaxBoostAnnual:150000,businessAttractionBoost:.04},implementationCost:250000,implementationMonths:18,difficulty:"High"},
  {id:"artisan_identity",group:"institutional",label:"Curated District Identity & Marketing",description:"Carmel bans chains; Solana Beach cultivates design identity. Distinctive brand draws visitors.",enabled:false,impacts:{salesTaxBoostAnnual:100000,businessAttractionBoost:.03},implementationCost:35000,implementationMonths:6,difficulty:"Medium"},
  {id:"str_coastal",group:"str",label:"Regulate STRs in Coastal Zone (Permit + TOT)",description:"Courts ruled ban unenforceable. Regulate with $1,500 permits + 14% TOT. ~346 active listings at $60K avg = $2.9M/yr potential TOT revenue.",enabled:false,impacts:{totRevenue:2520000,permitRevenue:450000,legalSavings:150000},implementationCost:45000,implementationMonths:6,difficulty:"Medium"},
  {id:"str_hosted",group:"str",label:"Allow Hosted STRs Citywide (60 days/yr)",description:"Homeowner-present rentals up to 60 days/year citywide. Low impact, meaningful revenue.",enabled:false,impacts:{totRevenue:680000,permitRevenue:120000,businessAttractionBoost:.01},implementationCost:25000,implementationMonths:4,difficulty:"Medium"},
];

const CITY_PRESETS=[
  {id:"hermosa",label:"Hermosa Beach",sub:"Status Quo",emoji:"🏖️",color:"#64748b",pop:"19,600",sqmi:"1.43",medianHome:"$2.83M",budget:"$54.7M",description:"Current: sequential review, CUPs for common uses, STR ban ruled unenforceable, two failed sales tax measures. IN-THE-ZONE zoning update underway.",levers:[]},
  {id:"manhattan",label:"Manhattan Beach",sub:"Neighbor North",emoji:"🌊",color:"#3b82f6",pop:"35,200",sqmi:"3.89",medianHome:"$3.5M",budget:"$95M",description:"Contract third-party plan checkers, expedited plan check, electronic permitting. STRs allowed in Coastal Zone after losing court case. Considering FIFA World Cup STR expansion.",levers:["digital_intake","parallel_review","expedited_plancheck","third_party","outdoor_dining","vacancy_registry"]},
  {id:"redondo",label:"Redondo Beach",sub:"Neighbor South",emoji:"⛵",color:"#ef4444",pop:"71,500",sqmi:"6.20",medianHome:"$1.4M",budget:"$185M",description:"New iWorQ permit portal (March 2025). Dedicated Waterfront & Economic Development dept. Waterfront redevelopment = $1-2M/yr new sales tax. STR ban still in place.",levers:["digital_intake","parallel_review","outdoor_dining","vacancy_registry","corridor_investment"]},
  {id:"elsegundo",label:"El Segundo",sub:"Business Leader",emoji:"✈️",color:"#10b981",pop:"16,900",sqmi:"5.46",medianHome:"$1.6M",budget:"$130M",description:"3x 'Most Business Friendly City' in LA County. EZ Permit Hub, one-day licensing, 40% sales tax credit, EDAC, $1B+ active development.",levers:["digital_intake","parallel_review","oneday_license","expedited_plancheck","by_right_common","outdoor_dining","preapproved_ti","shot_clock","third_party","econ_dev_council","sales_tax_credit","vacancy_registry","str_coastal","str_hosted"]},
  {id:"solana",label:"Solana Beach",sub:"Design District",emoji:"🎨",color:"#8b5cf6",pop:"13,300",sqmi:"3.55",medianHome:"$2.1M",budget:"$32M",description:"Transformed Quonset huts into 85-shop Cedros Design District. Special overlay zoning, $7M streetscape, transit-oriented development, curated artisan identity.",levers:["digital_intake","parallel_review","by_right_common","outdoor_dining","design_district","preapproved_ti","vacancy_registry","corridor_investment","artisan_identity","str_coastal"]},
  {id:"carmel",label:"Carmel-by-the-Sea",sub:"Village Model",emoji:"🏡",color:"#f59e0b",pop:"3,100",sqmi:"1.06",medianHome:"$2.4M",budget:"$28M",description:"Bans chain stores, gallery/artisan identity. Strict design but streamlined for conforming uses. Tourism = 80%+ of sales tax. STRs regulated with high TOT.",levers:["parallel_review","outdoor_dining","design_district","vacancy_registry","artisan_identity","corridor_investment","str_coastal"]},
  {id:"newport",label:"Newport Beach",sub:"Activity Categories",emoji:"⚓",color:"#06b6d4",pop:"85,300",sqmi:"53.0",medianHome:"$3.8M",budget:"$350M",description:"Comprehensive zoning update grouped uses into 20 broad activity categories with staff-level classification. Eliminated narrow use lists to 'simplify the process and avoid nonconforming uses.' Minor Use Permit (Zoning Administrator) replaced Planning Commission for most reviews.",levers:["digital_intake","parallel_review","expedited_plancheck","activity_categories","by_right_common","outdoor_dining","third_party","vacancy_registry","str_coastal"]},
  {id:"sanjose",label:"San José",sub:"AI Permitting",emoji:"🤖",color:"#ec4899",pop:"1,013,000",sqmi:"181",medianHome:"$1.4M",budget:"$6.5B",description:"Piloting CivCheck AI plan review (free to city). 90% of ADU apps returned for missing info — AI eliminates this. Also: digital tracking, GovAI Coalition founder, by-right approvals for affordable housing.",levers:["digital_intake","parallel_review","ai_plancheck","by_right_common","mixed_use","outdoor_dining","preapproved_ti","shot_clock","vacancy_registry","str_coastal","str_hosted"]},
];

const STR_DATA=[
  {city:"Hermosa Beach",listings:346,avgRev:60000,tot:14,current:"~$0",potential:"$2.9M",color:"#64748b",status:"Ban ruled unenforceable in Coastal Zone (2024-2026). Only 9 of 212 eligible licensed."},
  {city:"Manhattan Beach",listings:270,avgRev:72000,tot:14,current:"$325K",potential:"$2.7M",color:"#3b82f6",status:"Allowed in Coastal Zone after losing Keen case. FIFA World Cup expansion considered."},
  {city:"Redondo Beach",listings:249,avgRev:54000,tot:14,current:"~$0",potential:"$1.9M",color:"#ef4444",status:"Banned. 249 active listings despite ban. Same legal vulnerability."},
  {city:"Newport Beach",listings:450,avgRev:68000,tot:10,current:"Collected",potential:"$3.1M",color:"#06b6d4",status:"Regulated in Coastal Zone. Permits required."},
  {city:"El Segundo",listings:45,avgRev:38000,tot:14,current:"Collected",potential:"$240K",color:"#10b981",status:"Permitted with compliance. No litigation risk."},
  {city:"San José",listings:4200,avgRev:42000,tot:12,current:"$21M+",potential:"$21M+",color:"#ec4899",status:"Fully regulated. Hosted rentals allowed citywide."},
];

function compute(levers,horizon,useNPV){
  const a=levers.filter(l=>l.enabled);
  const newPM=6*(1-Math.min(.80,a.reduce((s,l)=>s+(l.impacts.permitTimeReduction||0),0)));
  const vdR=Math.min(140,a.reduce((s,l)=>s+(l.impacts.vacancyReductionDays||0),0));
  const newVD=150-vdR;
  const bB=a.reduce((s,l)=>s+(l.impacts.businessAttractionBoost||0),0);
  const newBiz=Math.round(950*bB);
  const bizST=newBiz*4000;
  const dS=a.reduce((s,l)=>s+(l.impacts.salesTaxBoostAnnual||0),0);
  const vR=35*2100*Math.min(vdR/30,4);
  const nPT=Math.round(180*bB*.5)*12500;
  const mu=a.find(l=>l.id==="mixed_use");
  const muPT=mu?mu.impacts.newUnitsPerYear*mu.impacts.avgUnitValue*.01061:0;
  const sS=a.reduce((s,l)=>s+(l.impacts.staffCostSavings||0),0);
  const aS=a.reduce((s,l)=>s+(l.impacts.additionalStaffCost||0),0);
  const fR=a.reduce((s,l)=>s+(l.impacts.revenueFromFees||0),0);
  const lR=a.reduce((s,l)=>s+(l.impacts.licenseTaxReduction||0),0);
  const tot=a.reduce((s,l)=>s+(l.impacts.totRevenue||0),0);
  const pR=a.reduce((s,l)=>s+(l.impacts.permitRevenue||0),0);
  const lgS=a.reduce((s,l)=>s+(l.impacts.legalSavings||0),0);
  const tI=a.reduce((s,l)=>s+l.implementationCost,0);
  const mIM=a.length>0?Math.max(...a.map(l=>l.implementationMonths)):0;
  const nonSTR=bizST+dS+vR+nPT+muPT+Math.max(0,sS-aS)+fR-lR;
  const strR=tot+pR+lgS;
  const aG=nonSTR+strR;
  const yd=[];let cum=0;
  for(let y=1;y<=horizon;y++){const r=Math.min(1,y/2.5);const ic=y===1?tI:0;const n=aG*r-ic;const adj=useNPV?n/Math.pow(1+DISCOUNT,y):n;cum+=adj;yd.push({year:y,adjusted:adj});}
  const aiLever=a.find(l=>l.id==="ai_plancheck");
  return{newPM,newVD,newBiz,bizST,dS,vR,nPT,muPT,sS,aS,fR,lR,tot,pR,lgS,nonSTR,strR,aG,tI,mIM,yd,cum,ac:a.length,tc:levers.length,aiLever};
}

function WR({l,v,mx,c,i}){const w=Math.min(100,(Math.abs(v)/mx)*100);return(<div style={{display:"flex",alignItems:"center",gap:5,padding:"2px 0"}}><span style={{fontSize:10,color:"#94a3b8",width:135,flexShrink:0}}>{i} {l}</span><div style={{flex:1,height:10,background:"#0f172a",borderRadius:3,overflow:"hidden"}}><div style={{height:"100%",width:`${w}%`,background:c,borderRadius:3,transition:"width 0.4s"}}/></div><span style={{fontSize:10,fontWeight:600,color:c,fontFamily:"'JetBrains Mono',monospace",width:58,textAlign:"right",flexShrink:0}}>{v>=0?"+":""}{fmt(v,true)}</span></div>);}

function LC({lever:l,onToggle:t}){const dc={Low:"#10b981",Medium:"#f59e0b",High:"#ef4444"};const gc={process:"⚙️",ai:"🤖",zoning:"📐",construction:"🔨",institutional:"🏛️",str:"🏠"};
return(<div onClick={()=>t(l.id)} style={{background:l.enabled?"linear-gradient(135deg,#10b98108,#1e293b)":"#0f172a",border:l.enabled?"1px solid #10b98130":"1px solid #1e293b",borderRadius:7,padding:"8px 10px",cursor:"pointer",transition:"all 0.2s",position:"relative"}}>
{l.enabled&&<div style={{position:"absolute",top:0,left:0,width:3,height:"100%",background:l.group==="str"?"#f59e0b":l.group==="ai"?"#ec4899":"#10b981",borderRadius:"3px 0 0 3px"}}/>}
<div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:14,height:14,borderRadius:3,background:l.enabled?(l.group==="str"?"#f59e0b":l.group==="ai"?"#ec4899":"#10b981"):"#334155",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,color:"#fff",fontWeight:700,flexShrink:0}}>{l.enabled?"✓":""}</div>
<span style={{fontSize:11,fontWeight:600,color:l.enabled?"#f1f5f9":"#64748b",flex:1}}>{gc[l.group]||""} {l.label}</span>
{l.implementationCost===0&&l.group==="ai"&&<span style={{fontSize:8,padding:"1px 5px",borderRadius:8,background:"#10b98120",color:"#10b981",fontWeight:700}}>FREE</span>}
<span style={{fontSize:8,padding:"1px 4px",borderRadius:6,background:`${dc[l.difficulty]}12`,color:dc[l.difficulty],fontWeight:600}}>{l.difficulty}</span></div>
<p style={{margin:"3px 0 0 20px",fontSize:10,color:"#64748b",lineHeight:1.4}}>{l.description}</p>
{l.enabled&&<div style={{marginTop:3,marginLeft:20,display:"flex",flexWrap:"wrap",gap:"2px 8px"}}>
{l.impacts.permitTimeReduction>0&&<span style={{fontSize:9}}><span style={{color:"#64748b"}}>Permit </span><span style={{color:"#10b981",fontWeight:600}}>-{(l.impacts.permitTimeReduction*100)|0}%</span></span>}
{l.impacts.vacancyReductionDays>0&&<span style={{fontSize:9}}><span style={{color:"#64748b"}}>Vacancy </span><span style={{color:"#10b981",fontWeight:600}}>-{l.impacts.vacancyReductionDays}d</span></span>}
{l.impacts.businessAttractionBoost>0&&<span style={{fontSize:9}}><span style={{color:"#64748b"}}>Biz </span><span style={{color:"#3b82f6",fontWeight:600}}>+{(l.impacts.businessAttractionBoost*100)|0}%</span></span>}
{l.impacts.totRevenue>0&&<span style={{fontSize:9}}><span style={{color:"#64748b"}}>TOT </span><span style={{color:"#f59e0b",fontWeight:600}}>+{fmt(l.impacts.totRevenue,true)}</span></span>}
{l.impacts.staffCostSavings>0&&<span style={{fontSize:9}}><span style={{color:"#64748b"}}>Staff </span><span style={{color:"#10b981",fontWeight:600}}>+{fmt(l.impacts.staffCostSavings,true)}</span></span>}
</div>}</div>);}

export default function Dashboard(){
  const[levers,setLevers]=useState(LEVERS);
  const[horizon,setHorizon]=useState(5);
  const[useNPV,setUseNPV]=useState(false);
  const[fg,setFG]=useState("all");
  const[ap,setAP]=useState("hermosa");
  const[showSTR,setShowSTR]=useState(false);
  const toggle=useCallback(id=>{setLevers(p=>p.map(l=>l.id===id?{...l,enabled:!l.enabled}:l));setAP(null);},[]);
  const applyPreset=id=>{const p=CITY_PRESETS.find(x=>x.id===id);if(!p)return;setLevers(LEVERS.map(l=>({...l,enabled:p.levers.includes(l.id)})));setAP(id);};
  const r=useMemo(()=>compute(levers,horizon,useNPV),[levers,horizon,useNPV]);
  const cp=CITY_PRESETS.find(p=>p.id===ap);
  const sfP=Math.min(250,(r.aG/3600000)*100);
  const mxW=Math.max(r.bizST,r.dS+r.vR,r.nPT+r.muPT,r.strR,Math.abs(r.tI),1);
  const groups=[{id:"all",label:"All"},{id:"process",label:"Process"},{id:"ai",label:"🤖 AI"},{id:"zoning",label:"Zoning"},{id:"construction",label:"Build"},{id:"institutional",label:"Institutional"},{id:"str",label:"🏠 STR"}];
  const fl=fg==="all"?levers:levers.filter(l=>l.group===fg);

  return(<div style={{fontFamily:"'DM Sans','Helvetica Neue',sans-serif",background:"#020617",color:"#e2e8f0",minHeight:"100vh",padding:"12px 10px"}}>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet"/>

  <div style={{maxWidth:1280,margin:"0 auto 8px"}}>
    <span style={{fontSize:9,color:"#475569",textTransform:"uppercase",letterSpacing:1.5,fontWeight:600}}>Hermosa Beach, CA · Friction Cost Simulator v4</span>
    <h1 style={{margin:"2px 0",fontSize:20,fontWeight:700,color:"#f8fafc"}}>What If Hermosa Operated Like <span style={{color:cp?.color||"#10b981"}}>{cp?.label||"a custom mix"}</span>?</h1>
    <p style={{margin:0,fontSize:11,color:"#64748b",maxWidth:750}}>Choose a city model, then toggle individual reforms. See how each decision impacts revenue and the $3.6M shortfall.</p>
  </div>

  {/* Presets */}
  <div style={{maxWidth:1280,margin:"0 auto 6px",display:"flex",gap:4,flexWrap:"wrap"}}>
    {CITY_PRESETS.map(p=>(<button key={p.id} onClick={()=>applyPreset(p.id)} style={{padding:"5px 10px",background:ap===p.id?`${p.color}18`:"#0f172a",border:ap===p.id?`2px solid ${p.color}`:"1px solid #1e293b",borderRadius:7,cursor:"pointer",fontFamily:"inherit",transition:"all 0.2s",minWidth:110}}>
      <div style={{display:"flex",alignItems:"center",gap:4}}><span style={{fontSize:14}}>{p.emoji}</span><span style={{fontSize:11,fontWeight:600,color:ap===p.id?p.color:"#94a3b8"}}>{p.label}</span></div>
      <span style={{fontSize:8,color:"#475569",marginLeft:22}}>{p.sub}</span>
    </button>))}
    <button onClick={()=>setShowSTR(!showSTR)} style={{padding:"5px 10px",background:showSTR?"#f59e0b15":"#0f172a",border:showSTR?"1px solid #f59e0b":"1px solid #1e293b",borderRadius:7,cursor:"pointer",fontFamily:"inherit",marginLeft:"auto"}}>
      <span style={{fontSize:11,fontWeight:600,color:showSTR?"#f59e0b":"#94a3b8"}}>📊 STR Data</span>
    </button>
  </div>

  {/* Context */}
  {cp&&<div style={{maxWidth:1280,margin:"0 auto 6px",background:`${cp.color}06`,border:`1px solid ${cp.color}20`,borderRadius:7,padding:"8px 12px"}}>
    <div style={{display:"flex",flexWrap:"wrap",gap:"3px 14px",marginBottom:3}}>
      {[["Pop",cp.pop],["Area",cp.sqmi+" sq mi"],["Home",cp.medianHome],["Budget",cp.budget],["Levers",cp.levers.length+"/"+LEVERS.length]].map(([k,v],i)=>(
        <span key={i} style={{fontSize:10,color:"#94a3b8"}}>{k}: <strong style={{color:i===4?cp.color:"#e2e8f0"}}>{v}</strong></span>
      ))}
    </div>
    <p style={{margin:0,fontSize:10,color:"#94a3b8",lineHeight:1.4}}>{cp.description}</p>
  </div>}

  {/* AI ROI Panel */}
  {r.aiLever&&<div style={{maxWidth:1280,margin:"0 auto 6px",background:"linear-gradient(135deg,#ec489908,#1e293b)",border:"1px solid #ec489925",borderRadius:8,padding:12}}>
    <h3 style={{margin:"0 0 6px",fontSize:13,color:"#ec4899"}}>🤖 AI Plan Check ROI — Addressing the "Too Expensive" Concern</h3>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:8,marginBottom:8}}>
      {[["Cost to City","$0","CivCheck is FREE to cities. Applicants pay ~$150/app.","#10b981"],["Setup Time","~2 weeks","Can be live in as little as 1 week per CivCheck","#3b82f6"],["Staff Hours Saved","1,800/yr","Plan reviewers did 4-5 reviews in 20 min vs 1-1.5 hrs each","#8b5cf6"],["Staff Cost Saved","$153K/yr","1,800 hrs × $85/hr avg loaded cost","#10b981"],["Resubmissions Cut","80%+","90% of San Jose ADU apps returned; AI eliminates this","#f59e0b"],["Timeline Reduction","45 days","Denver, Honolulu, Austin all seeing 80%+ faster approvals","#3b82f6"]].map(([l,v,d,c],i)=>(
        <div key={i} style={{background:"#0f172a",borderRadius:6,padding:8}}>
          <div style={{fontSize:9,color:"#64748b"}}>{l}</div>
          <div style={{fontSize:16,fontWeight:700,color:c,fontFamily:"'JetBrains Mono',monospace"}}>{v}</div>
          <div style={{fontSize:8,color:"#475569",lineHeight:1.3}}>{d}</div>
        </div>
      ))}
    </div>
    <div style={{background:"#0f172a",borderRadius:6,padding:10}}>
      <p style={{margin:0,fontSize:11,color:"#94a3b8",lineHeight:1.6}}>
        <strong style={{color:"#ec4899"}}>Bottom line:</strong> CivCheck offers its platform <strong style={{color:"#e2e8f0"}}>completely free to city partners forever</strong>. Applicants pay a small prescreening fee (~$150). Honolulu's pilot launched at <strong style={{color:"#e2e8f0"}}>no cost to the city</strong>. Denver, Austin, and Lancaster are all live. For Hermosa's ~450 annual permit applications, the math is: $0 city cost, ~$153K/yr in staff time savings, and 80%+ faster approvals that accelerate every other revenue lever in this model. The question isn't "can we afford it?" — it's "can we afford not to?"
      </p>
    </div>
  </div>}

  {/* STR Panel */}
  {showSTR&&<div style={{maxWidth:1280,margin:"0 auto 6px",background:"linear-gradient(135deg,#f59e0b06,#1e293b)",border:"1px solid #f59e0b20",borderRadius:8,padding:12}}>
    <h3 style={{margin:"0 0 6px",fontSize:13,color:"#f59e0b"}}>🏠 Short-Term Rental Landscape</h3>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:6}}>
      {STR_DATA.map(s=>(<div key={s.city} style={{background:"#0f172a",borderRadius:6,padding:8,border:`1px solid ${s.color}25`}}>
        <div style={{fontSize:12,fontWeight:600,color:s.color,marginBottom:3}}>{s.city}</div>
        <div style={{fontSize:9,color:"#64748b",lineHeight:1.3,marginBottom:4,minHeight:36}}>{s.status}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:3}}>
          <div><div style={{fontSize:8,color:"#475569"}}>Listings</div><div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",fontFamily:"'JetBrains Mono',monospace"}}>{s.listings.toLocaleString()}</div></div>
          <div><div style={{fontSize:8,color:"#475569"}}>Avg Rev</div><div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",fontFamily:"'JetBrains Mono',monospace"}}>{fmt(s.avgRev,true)}</div></div>
          <div><div style={{fontSize:8,color:"#475569"}}>Current TOT</div><div style={{fontSize:10,fontWeight:600,color:s.current.includes("$0")?"#ef4444":"#10b981"}}>{s.current}</div></div>
          <div><div style={{fontSize:8,color:"#475569"}}>Potential</div><div style={{fontSize:10,fontWeight:600,color:"#10b981"}}>{s.potential}</div></div>
        </div>
      </div>))}
    </div>
  </div>}

  <div style={{maxWidth:1280,margin:"0 auto",display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,alignItems:"start"}}>
    {/* LEFT */}
    <div style={{minWidth:0}}>
      <div style={{display:"flex",gap:2,marginBottom:5,flexWrap:"wrap",alignItems:"center"}}>
        {groups.map(g=>(<button key={g.id} onClick={()=>setFG(g.id)} style={{padding:"3px 7px",borderRadius:5,fontSize:10,background:fg===g.id?"#1e293b":"transparent",color:fg===g.id?"#e2e8f0":"#64748b",border:fg===g.id?"1px solid #334155":"1px solid transparent",cursor:"pointer",fontFamily:"inherit"}}>{g.label}</button>))}
        <button onClick={()=>{setLevers(LEVERS.map(l=>({...l,enabled:false})));setAP(null);}} style={{marginLeft:"auto",padding:"2px 7px",borderRadius:4,fontSize:8,background:"transparent",border:"1px solid #334155",color:"#64748b",cursor:"pointer",fontFamily:"inherit"}}>Clear</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:"76vh",overflowY:"auto",paddingRight:3}}>
        {fl.map(l=><LC key={l.id} lever={l} onToggle={toggle}/>)}
      </div>
    </div>

    {/* RIGHT */}
    <div style={{minWidth:0,position:"sticky",top:8}}>
      <div style={{display:"flex",gap:5,marginBottom:6,alignItems:"center",flexWrap:"wrap"}}>
        <div style={{display:"flex",gap:2}}>{[1,5,10].map(y=>(<button key={y} onClick={()=>setHorizon(y)} style={{padding:"3px 9px",borderRadius:5,fontSize:10,background:horizon===y?"#1e293b":"transparent",color:horizon===y?"#e2e8f0":"#64748b",border:horizon===y?"1px solid #334155":"1px solid transparent",cursor:"pointer",fontFamily:"inherit"}}>{y}yr</button>))}</div>
        <label style={{display:"flex",alignItems:"center",gap:3,cursor:"pointer"}}><input type="checkbox" checked={useNPV} onChange={e=>setUseNPV(e.target.checked)} style={{accentColor:"#10b981"}}/><span style={{fontSize:10,color:"#94a3b8"}}>NPV</span></label>
        <span style={{fontSize:8,color:"#334155",marginLeft:"auto"}}>{r.ac}/{r.tc}</span>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
        <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9}}>
          <div style={{fontSize:8,color:"#64748b",textTransform:"uppercase",letterSpacing:.5}}>Annual Uplift</div>
          <div style={{fontSize:19,fontWeight:700,color:"#10b981",fontFamily:"'JetBrains Mono',monospace"}}>{r.aG>0?"+":""}{fmt(r.aG,true)}</div>
          <div style={{fontSize:8,color:"#475569"}}>{r.strR>0?`incl ${fmt(r.strR,true)} STR`:""}{r.aiLever?" + AI savings":""}</div>
        </div>
        <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9}}>
          <div style={{fontSize:8,color:"#64748b",textTransform:"uppercase",letterSpacing:.5}}>{horizon}yr Total</div>
          <div style={{fontSize:19,fontWeight:700,color:"#3b82f6",fontFamily:"'JetBrains Mono',monospace"}}>{fmt(r.cum,true)}</div>
          <div style={{fontSize:8,color:"#475569"}}>{useNPV?"present value":"nominal"}</div>
        </div>
      </div>

      {/* Shortfall */}
      <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9,marginBottom:6}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
          <span style={{fontSize:10,color:"#94a3b8"}}>$3.6M Shortfall</span>
          <span style={{fontSize:12,fontWeight:700,color:sfP>=100?"#10b981":"#f59e0b",fontFamily:"'JetBrains Mono',monospace"}}>{sfP.toFixed(0)}%</span>
        </div>
        <div style={{height:8,background:"#1e293b",borderRadius:4,overflow:"hidden",position:"relative"}}>
          <div style={{position:"absolute",top:0,left:0,height:"100%",width:`${Math.min(100,sfP)}%`,background:sfP>=100?"linear-gradient(90deg,#10b981,#059669)":"linear-gradient(90deg,#f59e0b,#d97706)",borderRadius:4,transition:"width 0.5s"}}/>
        </div>
        {r.strR>0&&<div style={{fontSize:8,color:"#f59e0b",marginTop:2}}>STR alone: {((r.strR/3600000)*100).toFixed(0)}%</div>}
      </div>

      {/* Process */}
      <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9,marginBottom:6}}>
        <div style={{fontSize:8,color:"#64748b",textTransform:"uppercase",letterSpacing:.5,marginBottom:5,fontWeight:600}}>Process</div>
        {[{v:r.newPM,mx:6,l:"Permit",f:v=>`${v.toFixed(1)}mo`,c:r.newPM<=2?"#10b981":"#f59e0b"},{v:r.newVD,mx:150,l:"Vacancy",f:v=>`${Math.round(v)}d`,c:r.newVD<=50?"#10b981":"#f59e0b"},{v:r.newBiz,mx:60,l:"New Biz/yr",f:v=>`+${v}`,c:"#3b82f6"}].map((g,i)=>(
          <div key={i} style={{marginBottom:3}}><div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:10,color:"#94a3b8"}}>{g.l}</span><span style={{fontSize:12,fontWeight:700,color:g.c,fontFamily:"'JetBrains Mono',monospace"}}>{g.f(g.v)}</span></div>
          <div style={{height:5,background:"#1e293b",borderRadius:3,overflow:"hidden",marginTop:1}}><div style={{height:"100%",width:`${Math.min(100,(g.v/g.mx)*100)}%`,background:g.c,borderRadius:3,transition:"width 0.4s"}}/></div></div>
        ))}
      </div>

      {/* Waterfall */}
      <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9,marginBottom:6}}>
        <div style={{fontSize:8,color:"#64748b",textTransform:"uppercase",letterSpacing:.5,marginBottom:5,fontWeight:600}}>Revenue (Annual)</div>
        <WR l="New biz sales tax" v={r.bizST} mx={mxW} c="#10b981" i="🏪"/>
        <WR l="Direct sales boosts" v={r.dS} mx={mxW} c="#10b981" i="💰"/>
        <WR l="Vacancy recovery" v={r.vR} mx={mxW} c="#3b82f6" i="🔑"/>
        <WR l="Property tax" v={r.nPT+r.muPT} mx={mxW} c="#8b5cf6" i="🏠"/>
        {r.strR>0&&<WR l="STR (TOT+permits)" v={r.strR} mx={mxW} c="#f59e0b" i="🏠"/>}
        {(r.sS>0||r.fR>0)&&<WR l="Efficiency+fees" v={r.sS-r.aS+r.fR-r.lR} mx={mxW} c="#10b981" i="👥"/>}
        {r.tI>0&&<WR l="Year 1 setup" v={-r.tI} mx={mxW} c="#ef4444" i="⚙️"/>}
        <div style={{borderTop:"1px solid #334155",marginTop:3,paddingTop:3,display:"flex",justifyContent:"space-between"}}>
          <span style={{fontSize:10,fontWeight:600,color:"#e2e8f0"}}>Net Annual</span>
          <span style={{fontSize:12,fontWeight:700,color:"#10b981",fontFamily:"'JetBrains Mono',monospace"}}>+{fmt(r.aG,true)}</span>
        </div>
      </div>

      {/* Chart */}
      <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9,marginBottom:6}}>
        <div style={{fontSize:8,color:"#64748b",textTransform:"uppercase",letterSpacing:.5,marginBottom:3,fontWeight:600}}>{horizon}yr</div>
        <div style={{display:"flex",alignItems:"flex-end",gap:1,height:45}}>
          {r.yd.map((d,i)=>{const mx=Math.max(...r.yd.map(x=>Math.abs(x.adjusted)),1);return(<div key={i} style={{display:"flex",flexDirection:"column",alignItems:"center",flex:1}}><div style={{width:"100%",maxWidth:18,height:Math.max(1,(Math.max(0,d.adjusted)/mx)*38),background:d.adjusted<0?"#ef4444":"linear-gradient(to top,#3b82f6,#3b82f688)",borderRadius:"2px 2px 0 0",transition:"height 0.4s"}}/><span style={{fontSize:7,color:"#475569"}}>Y{d.year}</span></div>);})}
        </div>
      </div>

      {/* Impl */}
      <div style={{background:"linear-gradient(135deg,#0f172a,#1e293b)",borderRadius:7,border:"1px solid #1e293b",padding:9}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:5}}>
          <div><div style={{fontSize:13,fontWeight:700,color:r.tI===0?"#10b981":"#f59e0b",fontFamily:"'JetBrains Mono',monospace"}}>{r.tI===0?"$0":fmt(r.tI,true)}</div><div style={{fontSize:8,color:"#475569"}}>setup</div></div>
          <div><div style={{fontSize:13,fontWeight:700,color:"#e2e8f0",fontFamily:"'JetBrains Mono',monospace"}}>{r.mIM}mo</div><div style={{fontSize:8,color:"#475569"}}>lead time</div></div>
          <div><div style={{fontSize:13,fontWeight:700,color:"#10b981",fontFamily:"'JetBrains Mono',monospace"}}>{r.aG>0?(r.tI===0?"instant":`${Math.max(1,Math.round(r.tI/r.aG*12))}mo`):"—"}</div><div style={{fontSize:8,color:"#475569"}}>payback</div></div>
        </div>
      </div>
    </div>
  </div>

  <div style={{maxWidth:1280,margin:"14px auto 0",textAlign:"center"}}>
    <p style={{fontSize:7,color:"#1e293b"}}>Sources: Hermosa Beach budget, LA County Assessor, AirDNA, Easy Reader News, LAEDC Eddy Awards, Keen v. Manhattan Beach (2022), Koerner v. Hermosa Beach (2025-26), Newport Beach Ordinance 2022 (activity categories), San Jose/CivCheck/GovTech (2025), Honolulu DPP, Denver/Clariti, Route Fifty, StateScoop. Revenue: 2.5yr ramp. Inflation 3.5%. Discount 4.5%.</p>
  </div>
  </div>);
}
