import{r as e}from"./rolldown-runtime-DUjHZjTj.js";import{n as t}from"./alerts-OGsfHzz4.js";import{T as n,_ as r}from"./sanitization-CNFUyCVG.js";import{t as i}from"./csvCells-DxJ5Ka7S.js";import{t as a}from"./csvExport-ylANWRpl.js";import"./inputSanitization-BqOnCaOx.js";import{$t as o,At as s,Dt as c,Hn as l,Ht as u,U as d,it as f,jt as p,zt as m}from"./domain-foundations-CZ_Azra8.js";var h=e({buildSuggestedAgreementNumber:()=>x,evaluateReservationFinancials:()=>b}),g=new Set([`Active`,`Matched`]),_=new Set([`Picked Up / Completed`,`Cancelled`]);function v(e){var t,n;return(t=(n=d.find(t=>t.value===e))==null?void 0:n.label)==null?`Buyer`:t}function y(e){var t,n;return(t=(n=f.find(t=>t.value===e))==null?void 0:n.label)==null?`SMS`:t}function b(e){let t=Math.max(0,Math.round(Number(e.totalPriceCents)||0)),n=Math.max(0,Math.round(Number(e.depositRequiredCents)||0)),r=Math.max(0,Math.round(Number(e.depositPaidCents)||0)),i=Math.max(0,n-r),a=Math.max(0,t-r),o=n>0?Math.min(100,Math.round(r/n*100)):r>0?100:0,s=t>0?Math.min(100,Math.round(r/t*100)):r>0?100:0,c=n>0?r>=n:r>0,l=t>0&&r>=t,u=e.status;return _.has(e.status)||(l?u=e.status===`Ready for Pickup`?`Ready for Pickup`:`Paid in Full`:c&&(e.status===`Inquiry Hold`||e.status===`Pending Deposit`)?u=`Deposit Paid`:n>0&&r<n&&e.status===`Inquiry Hold`&&(u=`Pending Deposit`)),{totalPriceCents:t,depositRequiredCents:n,depositPaidCents:r,depositRemainingCents:i,balanceRemainingCents:a,depositCoveragePercent:o,totalPaidPercent:s,isDepositSatisfied:c,isPaidInFull:l,suggestedStatus:u}}function x(e,t=`SA`){let n=0;for(let t of e){let e=(t.agreementNumber||``).trim().match(/(\d+)\s*$/);if(e){let t=Number(e[1]);Number.isFinite(t)&&t>n&&(n=t)}}return`${(t||`SA`).trim().toUpperCase().replace(/[^A-Z0-9-]/g,``)||`SA`}-${String(n+1).padStart(4,`0`)}`}function S(e){var n,r,i,a;let s=e.todayIso||l(),u=o(e.currencyCode,`USD`),d=(n=e.depositLeadDays)==null?3:n,f=(r=e.holdLeadDays)==null?2:r,p=(i=e.pickupLeadDays)==null?5:i,m=(a=e.waitlistLeadDays)==null?3:a,h=new Map;for(let t of e.clients)h.set(t.id,t);let _=(e,t)=>{var n;let r=h.get(e);return r!=null&&(n=r.fullName)!=null&&n.trim()?r.fullName.trim():(t==null?void 0:t.trim())||`Buyer`},v=[],y=0,x=0,S=0,C=0,w=0,T=0;for(let n of e.reservations){var E;if(n.status===`Cancelled`)continue;let e=b(n),r=_(n.clientId,n.clientName),i=((E=n.itemLabel)==null?void 0:E.trim())||n.agreementNumber||`Reserved stock`;if(n.status===`Picked Up / Completed`)T+=1,y+=Math.max(e.totalPriceCents,e.depositPaidCents),x+=e.depositPaidCents;else{if(w+=1,y+=e.totalPriceCents,x+=e.depositPaidCents,S+=e.depositRemainingCents,C+=e.balanceRemainingCents,e.depositRemainingCents>0&&n.depositDueDateIso){let a=t(s,n.depositDueDateIso);if(Number.isFinite(a)&&a<=d){let t=a<0,o=t?`deposit_overdue`:`deposit_due_soon`,s=t?`overdue`:a===0?`due_soon`:`upcoming`,l=c(e.depositRemainingCents,u);v.push({id:`rem-${o}-${n.id}-${n.depositDueDateIso}`,kind:o,urgency:s,entityType:`reservation`,entityId:n.id,clientId:n.clientId,clientName:r,title:t?`Overdue Deposit (${Math.abs(a)}d) — ${r}`:a===0?`Deposit Due Today — ${r}`:`Deposit Due in ${a}d — ${r}`,detail:`${l} deposit remaining on ${i} (${n.agreementNumber||`Reservation`}).`,targetDateIso:n.depositDueDateIso,daysDelta:a,linkedAnimalId:n.animalId,linkedBreedingId:n.breedingId,suggestedTaskTitle:`Follow up with ${r}: ${l} deposit for ${i}`,suggestedTaskCategory:`Other`,suggestedTaskPriority:t||a===0?`High`:`Normal`})}}if(!e.isDepositSatisfied&&n.holdExpiresDateIso){let e=t(s,n.holdExpiresDateIso);if(Number.isFinite(e)&&e<=f){let t=e<0?`overdue`:e===0?`due_soon`:`upcoming`;v.push({id:`rem-hold_expiring-${n.id}-${n.holdExpiresDateIso}`,kind:`hold_expiring`,urgency:t,entityType:`reservation`,entityId:n.id,clientId:n.clientId,clientName:r,title:e<0?`Hold Expired (${Math.abs(e)}d ago) — ${r}`:e===0?`Hold Expires Today — ${r}`:`Hold Expires in ${e}d — ${r}`,detail:`Confirm deposit or release temporary hold on ${i}.`,targetDateIso:n.holdExpiresDateIso,daysDelta:e,linkedAnimalId:n.animalId,linkedBreedingId:n.breedingId,suggestedTaskTitle:`Confirm hold or release ${i} (${r})`,suggestedTaskCategory:`Other`,suggestedTaskPriority:e<=0?`High`:`Normal`})}}if(e.balanceRemainingCents>0&&n.balanceReminderDateIso){let a=t(s,n.balanceReminderDateIso);if(Number.isFinite(a)&&a<=d){let t=a<0?`overdue`:a===0?`due_soon`:`upcoming`,o=c(e.balanceRemainingCents,u);v.push({id:`rem-balance_due-${n.id}-${n.balanceReminderDateIso}`,kind:`balance_due`,urgency:t,entityType:`reservation`,entityId:n.id,clientId:n.clientId,clientName:r,title:a<0?`Balance Follow-Up Overdue (${Math.abs(a)}d) — ${r}`:a===0?`Balance Due Today — ${r}`:`Balance Due in ${a}d — ${r}`,detail:`${o} remaining balance on ${i}.`,targetDateIso:n.balanceReminderDateIso,daysDelta:a,linkedAnimalId:n.animalId,linkedBreedingId:n.breedingId,suggestedTaskTitle:`Collect ${o} balance from ${r} (${i})`,suggestedTaskCategory:`Other`,suggestedTaskPriority:a<=0?`High`:`Normal`})}}if(n.pickupScheduledDateIso){let a=t(s,n.pickupScheduledDateIso);if(Number.isFinite(a)&&a<=p){let t=a<0?`overdue`:a<=1?`due_soon`:`upcoming`;v.push({id:`rem-pickup_upcoming-${n.id}-${n.pickupScheduledDateIso}`,kind:`pickup_upcoming`,urgency:t,entityType:`reservation`,entityId:n.id,clientId:n.clientId,clientName:r,title:a<0?`Missed Pickup (${Math.abs(a)}d) — ${r}`:a===0?`Pickup Scheduled Today — ${r}`:`Pickup in ${a}d — ${r}`,detail:`${i} (${n.status})${e.balanceRemainingCents>0?` — ${c(e.balanceRemainingCents,u)} balance at handoff`:` — Paid in full`}.`,targetDateIso:n.pickupScheduledDateIso,daysDelta:a,linkedAnimalId:n.animalId,linkedBreedingId:n.breedingId,suggestedTaskTitle:`Prepare ${i} handoff & sales agreement for ${r}`,suggestedTaskCategory:`Other`,suggestedTaskPriority:a<=1?`High`:`Normal`})}}}}let D=0,O=0;for(let n of e.waitlistEntries)if(g.has(n.status)&&(D+=1),n.status===`Matched`&&(O+=1),g.has(n.status)&&n.followUpDateIso){let e=t(s,n.followUpDateIso);if(Number.isFinite(e)&&e<=m){let t=_(n.clientId,n.clientName),r=e<0?`overdue`:e===0?`due_soon`:`upcoming`,i=[n.desiredBreed,n.desiredVariety,n.preferredSex===`Any`?``:n.preferredSex].filter(Boolean).join(` · `)||n.intent;v.push({id:`rem-waitlist_follow_up-${n.id}-${n.followUpDateIso}`,kind:`waitlist_follow_up`,urgency:r,entityType:`waitlist`,entityId:n.id,clientId:n.clientId,clientName:t,title:e<0?`Waitlist Follow-Up Overdue (${Math.abs(e)}d) — ${t}`:e===0?`Waitlist Follow-Up Today — ${t}`:`Waitlist Follow-Up in ${e}d — ${t}`,detail:`Queue #${n.priorityRank||1} (${n.status}) seeking ${i}.`,targetDateIso:n.followUpDateIso,daysDelta:e,linkedBreedingId:n.preferredBreedingId,suggestedTaskTitle:`Contact waitlist buyer ${t} re: ${i}`,suggestedTaskCategory:`Other`,suggestedTaskPriority:e<0?`High`:`Normal`})}}let k=e=>e===`overdue`?0:e===`due_soon`?1:2;return v.sort((e,t)=>k(e.urgency)-k(t.urgency)||e.daysDelta-t.daysDelta||e.targetDateIso.localeCompare(t.targetDateIso)),{totalClients:e.clients.length,activeWaitlistCount:D,matchedWaitlistCount:O,activeReservationsCount:w,completedReservationsCount:T,reservedRevenueCents:y,collectedDepositsCents:x,outstandingDepositsCents:S,outstandingBalancesCents:C,reminders:v,overdueReminderCount:v.filter(e=>e.urgency===`overdue`).length,dueSoonReminderCount:v.filter(e=>e.urgency===`due_soon`).length}}function C(e,t,n,r){let i=new Set;for(let e of r)e.status!==`Cancelled`&&e.animalId&&i.add(e.animalId);let a=e.desiredBreed.trim().toLowerCase(),o=e.desiredVariety.trim().toLowerCase(),c=e.preferredSex,l=[];for(let n of t){if(!u(n.species,e.species)||m(n)||n.status===`Sold`||n.status===`Deceased`||n.culled||i.has(n.id))continue;let t=0,r=[];if(c===`Any`||n.sex===c)t+=c===`Any`?1:25,c!==`Any`&&r.push(`Matches ${c} sex`);else continue;let s=(n.breed||``).trim().toLowerCase(),d=(n.variety||``).trim().toLowerCase();if(a){if(s===a)t+=40,r.push(`Exact breed match`);else if(s.includes(a)||a.includes(s))t+=20,r.push(`Partial breed match`);else continue}o&&(d===o?(t+=25,r.push(`Exact variety match`)):(d.includes(o)||o.includes(d))&&(t+=12,r.push(`Partial variety match`))),r.length===0&&r.push(`Available in herd`),l.push({kind:`animal`,id:n.id,label:`${n.name}${n.tattoo?` (#${n.tattoo})`:``}`,sublabel:`${n.breed||`Unlisted breed`}${n.variety?` · ${n.variety}`:``} · ${n.sex}`,score:t,reasons:r})}for(let t of n){if(!u(t.species,e.species)||t.status===`Missed`||t.status===`Weaned`)continue;let n=e.preferredBreedingId===t.id?60:15,r=[];e.preferredBreedingId===t.id?r.push(`Preferred pairing`):r.push(`Active ${t.status.toLowerCase()} pairing`),t.expectedDueDateIso&&r.push(`Due ${s(t.expectedDueDateIso)}`),l.push({kind:`breeding`,id:t.id,label:`${t.sireName||`Sire`} × ${t.damName||`Dam`}`,sublabel:`${t.status}${t.expectedDueDateIso?` · Due ${s(t.expectedDueDateIso)}`:``}`,score:n,reasons:r})}return l.sort((e,t)=>t.score-e.score||e.label.localeCompare(t.label)).slice(0,8)}function w(e){let t=[[`Client Name`,`Ranch / Herd Name`,`Client Type`,`Preferred Contact`,`Phone`,`Email`,`City / State`,`Address`,`Tags`,`Notes`].map(i).join(`,`)];for(let r of e){var n;t.push([r.fullName,r.ranchOrHerdName,v(r.clientKind),y(r.preferredContact),r.phone,r.email,r.cityState,r.shippingAddress,((n=r.tags)==null?[]:n).join(`; `),r.notes].map(i).join(`,`))}return a+t.join(`\r
`)}function T(e,t=`USD`){let n=[[`Queue Rank`,`Buyer Name`,`Status`,`Intent`,`Desired Breed`,`Desired Variety`,`Preferred Sex`,`Inquiry Date`,`Follow-Up Date`,`Requested By`,`Max Budget`,`Notes`].map(i).join(`,`)],r=[...e].sort((e,t)=>(e.priorityRank||9999)-(t.priorityRank||9999)||e.inquiryDateIso.localeCompare(t.inquiryDateIso));for(let e of r)n.push([e.priorityRank,e.clientName,e.status,e.intent,e.desiredBreed,e.desiredVariety,e.preferredSex,e.inquiryDateIso,e.followUpDateIso,e.requestedByDateIso,e.maxBudgetCents&&e.maxBudgetCents>0?c(e.maxBudgetCents,t):``,e.notes].map(i).join(`,`));return a+n.join(`\r
`)}function E(e,t=`USD`){let n=[[`Agreement #`,`Buyer Name`,`Animal / Litter Pick`,`Status`,`Reserved Date`,`Total Price`,`Deposit Required`,`Amount Paid`,`Balance Remaining`,`Deposit Due Date`,`Hold Expires Date`,`Pickup Date`,`Payment Method`,`Notes`].map(i).join(`,`)];for(let r of e){let e=b(r);n.push([r.agreementNumber,r.clientName,r.itemLabel,r.status,r.reservedDateIso,c(e.totalPriceCents,t),c(e.depositRequiredCents,t),c(e.depositPaidCents,t),c(e.balanceRemainingCents,t),r.depositDueDateIso,r.holdExpiresDateIso,r.pickupScheduledDateIso,r.paymentMethod,r.notes].map(i).join(`,`))}return a+n.join(`\r
`)}function D(e){var t,i,a,u,d,f,m,h;let{reservation:g,client:_,animal:v,breeding:y,sire:x,dam:S,settings:C,speciesProfile:w,activeWithdrawal:T,generatedDateIso:E=l()}=e,D=o(C.currencyCode,`USD`),O=b(g),k=C.breederLogoDataUrl?n(C.breederLogoDataUrl):``,A=((t=C.workspaceName)==null?void 0:t.trim())||`The Free Pedigree Project`,j=((i=C.breederName)==null?void 0:i.trim())||A,M=(_==null||(a=_.fullName)==null?void 0:a.trim())||((u=g.clientName)==null?void 0:u.trim())||`Buyer`,N=((d=g.agreementNumber)==null?void 0:d.trim())||g.id.slice(0,8).toUpperCase(),P=v?p(v.sex,w==null?void 0:w):`Unspecified`,F=((f=g.termsSummary)==null?void 0:f.trim())||`A deposit holds the described animal or litter pick until the agreed pickup/balance date. Deposits are applied in full toward the total purchase price and are non-refundable if the buyer cancels, unless the animal becomes unavailable due to breeder illness or injury (in which case the deposit is refunded or transferred in full). Ownership and registration/pedigree paperwork transfer upon receipt of full payment.`,I=((m=g.healthGuaranteeNotes)==null?void 0:m.trim())||`Seller guarantees that the animal leaves the premises in apparent good health, free of visible signs of illness, injury, or parasites at the time of handoff. Seller does not guarantee future adult weight, show placements, or fertility once the animal leaves Seller custody.`,L=v!=null&&v.sireId&&x?`${x.name}${x.tattoo?` (#${x.tattoo})`:``}`:(y==null?void 0:y.sireName)||`Unlisted`,R=v!=null&&v.damId&&S?`${S.name}${S.tattoo?` (#${S.tattoo})`:``}`:(y==null?void 0:y.damName)||`Unlisted`,z=T&&T.isActive?`<div class="withdrawal-box">
          <strong>ACTIVE MEDICATION WITHDRAWAL DISCLOSURE:</strong>
          ${r(T.medicationSummary)} — clears ${r(s(T.clearDateIso))} (${r(T.countdownLabel)}). Animal must not be processed for meat until withdrawal clearance date.
        </div>`:``;return`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Sales Agreement ${r(N)} — ${r(M)}</title>
<style>
  @page { size: letter portrait; margin: 0.45in; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1c2420;
    background: #ffffff;
    font-size: 12px;
    line-height: 1.45;
  }
  .sheet {
    max-width: 780px;
    margin: 0 auto;
    border: 1px solid #cbd5ce;
    border-radius: 6px;
    padding: 22px 26px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 2px solid #2f4f3e;
    padding-bottom: 12px;
    margin-bottom: 16px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .brand img {
    max-height: 52px;
    max-width: 90px;
    object-fit: contain;
    border-radius: 4px;
  }
  .brand h1 {
    margin: 0;
    font-size: 18px;
    color: #1d3327;
  }
  .brand p {
    margin: 2px 0 0;
    color: #4f5e56;
    font-size: 11px;
  }
  .meta-right {
    text-align: right;
    font-size: 11px;
  }
  .meta-right .doc-title {
    font-size: 15px;
    font-weight: 700;
    color: #1d3327;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }
  .status-badge {
    display: inline-block;
    margin-top: 4px;
    padding: 2px 8px;
    border: 1px solid #2f4f3e;
    border-radius: 4px;
    font-weight: 600;
    font-size: 11px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-bottom: 14px;
  }
  .card {
    border: 1px solid #d5ded8;
    border-radius: 5px;
    padding: 10px 12px;
    background: #fafcfb;
  }
  .card h2 {
    margin: 0 0 6px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #3d5648;
    border-bottom: 1px solid #e2e9e4;
    padding-bottom: 4px;
  }
  .kv {
    margin: 3px 0;
  }
  .kv strong {
    color: #24332b;
  }
  table.finance {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 14px;
  }
  table.finance th,
  table.finance td {
    border: 1px solid #d5ded8;
    padding: 6px 9px;
    text-align: left;
  }
  table.finance th {
    background: #eef3ef;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #2c4437;
  }
  table.finance td.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
  .withdrawal-box {
    border: 1.5px solid #b45309;
    background: #fffbeb;
    color: #78350f;
    padding: 9px 11px;
    border-radius: 5px;
    margin-bottom: 14px;
    font-size: 11.5px;
  }
  .clause {
    margin-bottom: 12px;
  }
  .clause h3 {
    margin: 0 0 4px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #3d5648;
  }
  .clause p {
    margin: 0;
    white-space: pre-wrap;
  }
  .signatures {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 22px;
    padding-top: 10px;
  }
  .sig-line {
    border-top: 1px solid #2b3a32;
    padding-top: 5px;
    font-size: 11px;
    color: #3b4b42;
    display: flex;
    justify-content: space-between;
  }
  @media print {
    body { padding: 0; }
    .sheet { border: none; padding: 0; max-width: none; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        ${k?`<img src="${k}" alt="Workspace Logo" />`:``}
        <div>
          <h1>${r(A)}</h1>
          <p>Breeder / Seller: ${r(j)} · Species: ${r(g.species)}</p>
        </div>
      </div>
      <div class="meta-right">
        <div class="doc-title">Sales Agreement &amp; Deposit Receipt</div>
        <div>Agreement #: <strong>${r(N)}</strong></div>
        <div>Issued: ${r(s(E))} · Reserved: ${r(s(g.reservedDateIso))}</div>
        <span class="status-badge">${r(g.status)}</span>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h2>Buyer Information</h2>
        <div class="kv"><strong>Name:</strong> ${r(M)}</div>
        ${_!=null&&_.ranchOrHerdName?`<div class="kv"><strong>Ranch / Herd:</strong> ${r(_.ranchOrHerdName)}</div>`:``}
        ${_!=null&&_.phone?`<div class="kv"><strong>Phone:</strong> ${r(_.phone)}</div>`:``}
        ${_!=null&&_.email?`<div class="kv"><strong>Email:</strong> ${r(_.email)}</div>`:``}
        ${_!=null&&_.cityState?`<div class="kv"><strong>Location:</strong> ${r(_.cityState)}</div>`:``}
        ${_!=null&&_.shippingAddress?`<div class="kv"><strong>Address:</strong> ${r(_.shippingAddress)}</div>`:``}
      </div>

      <div class="card">
        <h2>Animal / Litter Pick Details</h2>
        <div class="kv"><strong>Reserved Item:</strong> ${r(g.itemLabel||(v?v.name:`Litter Pick`))}</div>
        ${v?`<div class="kv"><strong>ID / Tattoo:</strong> ${r(v.tattoo||`Pending`)} · <strong>Sex:</strong> ${r(P)}</div>`:``}
        ${v?`<div class="kv"><strong>Breed / Variety:</strong> ${r([v.breed,v.variety].filter(Boolean).join(` · `)||`Unspecified`)}</div>`:``}
        ${v!=null&&v.birthDateIso?`<div class="kv"><strong>Date of Birth:</strong> ${r(s(v.birthDateIso))}</div>`:``}
        ${v!=null&&v.registrationNumber?`<div class="kv"><strong>Registration #:</strong> ${r(v.registrationNumber)}</div>`:``}
        ${g.pickOrder?`<div class="kv"><strong>Litter Pick Order:</strong> Pick #${r(String(g.pickOrder))}</div>`:``}
        <div class="kv"><strong>Sire × Dam:</strong> ${r(L)} × ${r(R)}</div>
      </div>
    </div>

    ${z}

    <table class="finance">
      <thead>
        <tr>
          <th>Payment &amp; Schedule Summary</th>
          <th>Date / Method</th>
          <th style="text-align:right;">Amount (${r(D)})</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Agreed Purchase Price</td>
          <td>Reserved ${r(s(g.reservedDateIso))}</td>
          <td class="num">${r(c(O.totalPriceCents,D))}</td>
        </tr>
        <tr>
          <td>Required Deposit to Hold Stock</td>
          <td>${g.depositDueDateIso?`Due ${r(s(g.depositDueDateIso))}`:`Upon Agreement`}</td>
          <td class="num">${r(c(O.depositRequiredCents,D))}</td>
        </tr>
        <tr>
          <td>Total Payments / Deposit Received</td>
          <td>${[g.depositPaidDateIso?s(g.depositPaidDateIso):``,g.paymentMethod||``].filter(Boolean).map(r).join(` · `)||`Pending`}</td>
          <td class="num">${r(c(O.depositPaidCents,D))}</td>
        </tr>
        <tr>
          <td><strong>Remaining Balance Due at Handoff</strong></td>
          <td>${g.pickupScheduledDateIso?`Pickup ${r(s(g.pickupScheduledDateIso))}`:g.balanceReminderDateIso?`Due ${r(s(g.balanceReminderDateIso))}`:`Prior to / at Pickup`}</td>
          <td class="num"><strong>${r(c(O.balanceRemainingCents,D))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="clause">
      <h3>Agreement &amp; Deposit Terms</h3>
      <p>${r(F)}</p>
    </div>

    <div class="clause">
      <h3>Health &amp; Transfer Guarantee</h3>
      <p>${r(I)}</p>
    </div>

    ${(h=g.notes)!=null&&h.trim()?`<div class="clause"><h3>Additional Notes</h3><p>${r(g.notes)}</p></div>`:``}

    <div class="signatures">
      <div>
        <div class="sig-line">
          <span>Seller Signature (${r(j)})</span>
          <span>Date</span>
        </div>
      </div>
      <div>
        <div class="sig-line">
          <span>Buyer Signature (${r(M)})</span>
          <span>Date</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`}export{C as a,y as c,D as d,b as i,E as l,h as n,v as o,S as r,w as s,x as t,T as u};