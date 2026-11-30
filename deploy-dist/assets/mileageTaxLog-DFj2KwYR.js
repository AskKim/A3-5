import{t as e}from"./csvCells-DxJ5Ka7S.js";import{E as t,_ as n}from"./sanitization-CNFUyCVG.js";import"./inputSanitization-BqOnCaOx.js";import{At as r,Dt as i,F as a,Hn as o,Nn as s,Pt as c,et as l,fn as u,vn as d}from"./domain-foundations-CZ_Azra8.js";var f=[{label:`2025/2026 IRS Business ($0.70/mi)`,rateCentsPerMile:70,note:`Standard Schedule F / C business travel`},{label:`2024 IRS Business ($0.67/mi)`,rateCentsPerMile:67,note:`Prior tax year business rate`},{label:`Medical / Moving ($0.21/mi)`,rateCentsPerMile:21,note:`Reduced statutory rate`},{label:`4-H / Charitable Volunteer ($0.14/mi)`,rateCentsPerMile:14,note:`Charitable organization travel`}];function p(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let n=e,r=typeof n.id==`string`&&n.id.trim()?n.id.trim().slice(0,120):``,i=typeof n.species==`string`&&n.species.trim()?n.species.trim().slice(0,80):`Rabbit`;if(!r)return null;let a=typeof n.dateIso==`string`&&/^\d{4}-\d{2}-\d{2}$/.test(n.dateIso.trim())?n.dateIso.trim():o(),c=Number(n.miles),l=Number.isFinite(c)&&c>=0?Number(c.toFixed(1)):0,f=Number(n.rateCentsPerMile),p=Number.isFinite(f)&&f>=0?Math.round(f):70,m=Number(n.parkingAndTollsCents),h=Number.isFinite(m)&&m>0?Math.round(m):0,g=Number(n.odometerStart),_=Number(n.odometerEnd),v=n.odometerStart!==void 0&&n.odometerStart!==null&&n.odometerStart!==``&&Number.isFinite(g)&&g>=0?Number(g.toFixed(1)):void 0,y=n.odometerEnd!==void 0&&n.odometerEnd!==null&&n.odometerEnd!==``&&Number.isFinite(_)&&_>=0?Number(_.toFixed(1)):void 0,b=s();return{id:r,species:i,dateIso:a,purpose:u(n.purpose),origin:t(n.origin||``,160),destination:t(n.destination||``,160),roundTrip:!!n.roundTrip,miles:l,...v===void 0?{}:{odometerStart:v},...y===void 0?{}:{odometerEnd:y},rateCentsPerMile:p,...h>0?{parkingAndTollsCents:h}:{},...typeof n.linkedShowId==`string`&&n.linkedShowId.trim()?{linkedShowId:n.linkedShowId.trim()}:{},...typeof n.linkedClientId==`string`&&n.linkedClientId.trim()?{linkedClientId:n.linkedClientId.trim()}:{},...typeof n.vehicleLabel==`string`&&n.vehicleLabel.trim()?{vehicleLabel:t(n.vehicleLabel,80)}:{},taxDeductible:n.taxDeductible!==!1,notes:typeof n.notes==`string`?n.notes.slice(0,1500):``,...d(n,b)}}function m(e,t){let n=s();return{id:c(),species:e||`Rabbit`,dateIso:o(),purpose:`Show Travel`,origin:``,destination:``,roundTrip:!0,miles:0,rateCentsPerMile:70,parkingAndTollsCents:0,vehicleLabel:``,taxDeductible:!0,notes:``,_rev:1,createdAt:n,updatedAt:n,...t}}function h(e){let t=Number.isFinite(e.miles)&&e.miles>0?Number(e.miles):0,n=Number.isFinite(e.rateCentsPerMile)&&e.rateCentsPerMile>=0?Math.round(e.rateCentsPerMile):0,r=Math.round(t*n),i=Number.isFinite(Number(e.parkingAndTollsCents))&&Number(e.parkingAndTollsCents)>0?Math.round(Number(e.parkingAndTollsCents)):0,a=r+i;return{miles:t,rateCentsPerMile:n,mileageAllowanceCents:r,parkingAndTollsCents:i,totalTripValueCents:a,deductibleCents:e.taxDeductible===!1?0:a}}function g(e){let t=new Set;for(let n of e)n.dateIso&&/^\d{4}/.test(n.dateIso)&&t.add(n.dateIso.slice(0,4));return Array.from(t).sort((e,t)=>t.localeCompare(e))}function _(e,t){let n=(t||``).trim(),r=n&&n!==`all`?e.filter(e=>e.dateIso.startsWith(`${n}-`)):e,i=0,a=0,o=0,s=0,c=0,u=0,d=new Map;for(let e of l)d.set(e,{purpose:e,tripCount:0,totalMiles:0,deductibleMiles:0,deductibleCents:0});let f=new Map;for(let e of r){let t=h(e);a+=t.miles;let n=e.taxDeductible!==!1;n?(i+=1,o+=t.miles,c+=t.mileageAllowanceCents,u+=t.parkingAndTollsCents):s+=t.miles;let r=d.get(e.purpose)||{purpose:e.purpose,tripCount:0,totalMiles:0,deductibleMiles:0,deductibleCents:0};r.tripCount+=1,r.totalMiles=Number((r.totalMiles+t.miles).toFixed(1)),n&&(r.deductibleMiles=Number((r.deductibleMiles+t.miles).toFixed(1)),r.deductibleCents+=t.deductibleCents),d.set(e.purpose,r);let l=e.dateIso&&e.dateIso.length>=7?e.dateIso.slice(0,7):`Unknown`,p=f.get(l)||{monthKey:l,tripCount:0,totalMiles:0,deductibleCents:0};p.tripCount+=1,p.totalMiles=Number((p.totalMiles+t.miles).toFixed(1)),p.deductibleCents+=t.deductibleCents,f.set(l,p)}return{yearLabel:n&&n!==`all`?n:`All Years`,totalTrips:r.length,deductibleTrips:i,totalMiles:Number(a.toFixed(1)),deductibleMiles:Number(o.toFixed(1)),nonDeductibleMiles:Number(s.toFixed(1)),mileageDeductionCents:c,parkingAndTollsCents:u,totalDeductibleCents:c+u,byPurpose:Array.from(d.values()).filter(e=>e.tripCount>0),byMonth:Array.from(f.values()).sort((e,t)=>e.monthKey.localeCompare(t.monthKey))}}function v(t){var n,r;let a=new Map(((n=t.shows)==null?[]:n).map(e=>[e.id,e])),o=new Map(((r=t.clients)==null?[]:r).map(e=>[e.id,e])),s=t.currencyCode||`USD`,c=[`Date`,`Species`,`Purpose`,`Origin`,`Destination`,`Round Trip`,`Miles`,`Odometer Start`,`Odometer End`,`Rate (per mile)`,`Mileage Deduction`,`Parking & Tolls`,`Total Deductible`,`Tax Deductible`,`Vehicle`,`Linked Show`,`Linked Client`,`Notes`],l=[...t.logs].sort((e,t)=>e.dateIso.localeCompare(t.dateIso)),u=[c.map(e).join(`,`)];for(let t of l){var d,f;let n=h(t),r=t.linkedShowId&&((d=a.get(t.linkedShowId))==null?void 0:d.name)||``,c=t.linkedClientId&&((f=o.get(t.linkedClientId))==null?void 0:f.fullName)||``,l=[t.dateIso,t.species,t.purpose,t.origin,t.destination,t.roundTrip?`Yes`:`No`,n.miles.toFixed(1),t.odometerStart===void 0?``:String(t.odometerStart),t.odometerEnd===void 0?``:String(t.odometerEnd),i(n.rateCentsPerMile,s),i(n.mileageAllowanceCents,s),i(n.parkingAndTollsCents,s),i(n.deductibleCents,s),t.taxDeductible===!1?`No`:`Yes`,t.vehicleLabel||``,r,c,t.notes||``];u.push(l.map(e).join(`,`))}return`﻿`+u.join(`\r
`)}function y(e){var t,s;let c=e.currencyCode||`USD`,l=_(e.logs,e.yearLabel===`All Years`?`all`:e.yearLabel),u=[...e.yearLabel&&e.yearLabel!==`All Years`?e.logs.filter(t=>t.dateIso.startsWith(`${e.yearLabel}-`)):e.logs].sort((e,t)=>e.dateIso.localeCompare(t.dateIso)),d=new Map(((t=e.shows)==null?[]:t).map(e=>[e.id,e])),f=new Map(((s=e.clients)==null?[]:s).map(e=>[e.id,e])),p=u.map(e=>{let t=h(e),a=[];return e.linkedShowId&&d.get(e.linkedShowId)&&a.push(`Show: ${d.get(e.linkedShowId).name}`),e.linkedClientId&&f.get(e.linkedClientId)&&a.push(`Client: ${f.get(e.linkedClientId).fullName}`),e.vehicleLabel&&a.push(`Vehicle: ${e.vehicleLabel}`),`<tr>
        <td>${n(r(e.dateIso))}</td>
        <td>${n(e.purpose)}</td>
        <td>${n(e.origin||`Workspace`)} → ${n(e.destination||`—`)}${e.roundTrip?` (RT)`:``}</td>
        <td class="num">${n(t.miles.toFixed(1))}</td>
        <td class="num">${n(i(t.rateCentsPerMile,c))}</td>
        <td class="num">${n(i(t.parkingAndTollsCents,c))}</td>
        <td class="num">${n(i(t.deductibleCents,c))}</td>
        <td>${n(a.concat(e.notes?[e.notes]:[]).join(` · `)||`—`)}</td>
      </tr>`}).join(`
`),m=l.byPurpose.map(e=>`<tr>
        <td>${n(e.purpose)}</td>
        <td class="num">${e.tripCount}</td>
        <td class="num">${e.totalMiles.toFixed(1)} mi</td>
        <td class="num">${e.deductibleMiles.toFixed(1)} mi</td>
        <td class="num">${n(i(e.deductibleCents,c))}</td>
      </tr>`).join(`
`);return a({title:`${n(e.workspaceName)} — ${n(e.yearLabel)} Mileage &amp; Tax Report`,styles:`
  body { font-family: Georgia, "Times New Roman", serif; color: #1c1917; margin: 28px; line-height: 1.45; }
  h1 { font-size: 22px; margin: 0 0 4px 0; }
  h2 { font-size: 15px; margin: 20px 0 8px 0; border-bottom: 1px solid #d6d3d1; padding-bottom: 4px; }
  .meta { font-size: 12px; color: #57534e; margin-bottom: 16px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
  .kpi { border: 1px solid #d6d3d1; border-radius: 6px; padding: 10px; background: #fafaf9; }
  .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #57534e; }
  .kpi-value { font-size: 17px; font-weight: bold; margin-top: 2px; font-family: monospace; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
  th, td { border: 1px solid #d6d3d1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f5f5f4; font-weight: 600; }
  td.num, th.num { text-align: right; font-family: monospace; }
  .note { font-size: 11px; color: #57534e; margin-top: 18px; border-top: 1px dashed #d6d3d1; padding-top: 10px; }
  @media print { body { margin: 14mm; } }
`,body:`
  <h1>${n(e.workspaceName||`Workspace`)} — Annual Mileage &amp; Tax Deduction Log</h1>
  <div class="meta">
    Tax Period: <strong>${n(e.yearLabel)}</strong> ·
    Species Scope: <strong>${n(e.speciesName)}</strong> ·
    Preparer / Breeder: <strong>${n(e.breederName||`—`)}</strong> ·
    Generated: <strong>${n(r(o()))}</strong>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">Deductible Trips</div>
      <div class="kpi-value">${l.deductibleTrips} / ${l.totalTrips}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Deductible Miles</div>
      <div class="kpi-value">${l.deductibleMiles.toFixed(1)} mi</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Parking &amp; Tolls</div>
      <div class="kpi-value">${n(i(l.parkingAndTollsCents,c))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Tax Deduction</div>
      <div class="kpi-value">${n(i(l.totalDeductibleCents,c))}</div>
    </div>
  </div>

  <h2>Deduction Breakdown by Business Purpose</h2>
  <table>
    <thead>
      <tr>
        <th>Purpose</th>
        <th class="num">Trips</th>
        <th class="num">Total Miles</th>
        <th class="num">Deductible Miles</th>
        <th class="num">Deductible Total</th>
      </tr>
    </thead>
    <tbody>
      ${m||`<tr><td colspan="5">No trips logged in this period.</td></tr>`}
    </tbody>
  </table>

  <h2>Contemporaneous Trip Ledger</h2>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Purpose</th>
        <th>Route</th>
        <th class="num">Miles</th>
        <th class="num">Rate</th>
        <th class="num">Tolls/Pkg</th>
        <th class="num">Deductible</th>
        <th>Details &amp; Notes</th>
      </tr>
    </thead>
    <tbody>
      ${p||`<tr><td colspan="8">No mileage records for this period.</td></tr>`}
    </tbody>
  </table>

  <p class="note">
    Prepared for farm/breeder bookkeeping (e.g., IRS Schedule F / Schedule C standard mileage documentation).
    Verify applicable annual IRS standard mileage rates and tax eligibility with your tax professional.
  </p>
`,charset:`utf-8`})}export{v as a,p as c,_ as i,h as n,y as o,m as r,g as s,f as t};