import{r as e}from"./rolldown-runtime-DUjHZjTj.js";import{t}from"./csvExport-DY_R7Z1G.js";import{_ as n}from"./sanitization-CNFUyCVG.js";import{t as r}from"./csvCells-DxJ5Ka7S.js";import"./inputSanitization-BqOnCaOx.js";import{$ as i,$t as a,At as o,Dt as s,F as c,Hn as l,Mt as u,zn as d}from"./domain-foundations-B6tiK1P1.js";var f=e({calculateDressOutPercent:()=>m});function p(e){let t=i.find(t=>t.value===e);return t?t.label:e||`Other`}function m(e,t){if(!Number.isFinite(e)||!Number.isFinite(t)||e<=0||t<=0)return;let n=t/e*100;return Math.round(n*10)/10}function h(e,t){let n=t.get(e.feedBatchId);return!n||!n.totalCostCents||n.totalCostCents<=0||!n.totalQuantity||n.totalQuantity<=0||!e.quantity||e.quantity<=0?0:Math.round(n.totalCostCents*e.quantity/n.totalQuantity)}function g(e){let{animals:t,breedings:n,ledgerEntries:r,feedBatches:i,feedAllocations:a,processingLogs:o}=e,s=(e.dateFromIso||``).trim(),c=(e.dateToIso||``).trim(),l=e=>{if(!s&&!c)return!0;let t=(e||``).trim();return!(!t||s&&t<s||c&&t>c)},u=new Map(i.map(e=>[e.id,e])),d=[];for(let e of t){let t=(e.status===`Sold`||(e.salePriceCents||0)>0)&&l(e.soldDateIso||e.updatedAt.slice(0,10))?Math.max(0,Math.round(e.salePriceCents||0)):0,i=(e.purchaseCostCents||0)>0&&l(e.birthDateIso||e.createdAt.slice(0,10))?Math.max(0,Math.round(e.purchaseCostCents||0)):0,s=0,c=0;for(let t of n){if(!l(t.actualBirthDateIso||t.bredDateIso))continue;let n=Math.max(0,Math.round(t.serviceFeeCents||0));n<=0||(t.sireId===e.id&&t.serviceFeeDirection!==`paid`&&(s+=n),t.damId===e.id&&t.serviceFeeDirection===`paid`&&(c+=n))}let f=0,p=0;for(let t of r){if(t.linkedAnimalId!==e.id||!l(t.dateIso))continue;let n=Math.max(0,Math.round(t.amountCents||0));t.entryType===`income`?f+=n:p+=n}let m=0;for(let t of a)t.targetType===`animal`&&t.targetId===e.id&&l(t.dateIso)&&(m+=h(t,u));let g=0,_=0;for(let t of o)t.linkedAnimalId===e.id&&t.status!==`Cancelled`&&l(t.harvestDateIso||t.scheduledDateIso)&&(_+=Math.max(0,Math.round(t.processingCostCents||0)),t.status===`Processed`&&(g+=Math.max(0,Math.round(t.meatValueCents||0))+Math.max(0,Math.round(t.peltValueCents||0))));let v=t+s+f+g,y=i+c+m+p+_,b=v-y,x=v>0?Math.round(b/v*100*10)/10:null;(v!==0||y!==0)&&d.push({animal:e,directSaleCents:t,studFeesEarnedCents:s,ledgerIncomeCents:f,processingRevenueCents:g,totalRevenueCents:v,purchaseCostCents:i,studFeesPaidCents:c,allocatedFeedCostCents:m,ledgerExpenseCents:p,processingCostCents:_,totalCostCents:y,netProfitCents:b,marginPercent:x})}return d.sort((e,t)=>t.netProfitCents-e.netProfitCents||t.totalRevenueCents-e.totalRevenueCents||e.animal.name.localeCompare(t.animal.name))}function _(e){let{animals:t,breedings:n,ledgerEntries:r,feedBatches:i,feedAllocations:a,processingLogs:o}=e,s=(e.dateFromIso||``).trim(),c=(e.dateToIso||``).trim(),l=e=>{if(!s&&!c)return!0;let t=(e||``).trim();return!(!t||s&&t<s||c&&t>c)},u=new Map(i.map(e=>[e.id,e])),d=[];for(let e of n){let n=(e.actualBirthDateIso||``).trim();if(!l(n||e.bredDateIso))continue;let i=n?t.filter(t=>t.sireId===e.sireId&&t.damId===e.damId&&(t.birthDateIso||``).trim()===n):[],s=i.reduce((e,t)=>t.status!==`Sold`&&(t.salePriceCents||0)<=0?e:e+Math.max(0,Math.round(t.salePriceCents||0)),0),c=Math.max(0,Math.round(e.serviceFeeCents||0)),f=e.serviceFeeDirection===`paid`?0:c,p=e.serviceFeeDirection===`paid`?c:0,m=0,g=0;for(let t of r){if(t.linkedBreedingId!==e.id)continue;let n=Math.max(0,Math.round(t.amountCents||0));t.entryType===`income`?m+=n:g+=n}let _=0;for(let t of a)t.targetType===`litter`&&t.targetId===e.id&&(_+=h(t,u));let v=0,y=0;for(let t of o)t.linkedBreedingId===e.id&&t.status!==`Cancelled`&&(y+=Math.max(0,Math.round(t.processingCostCents||0)),t.status===`Processed`&&(v+=Math.max(0,Math.round(t.meatValueCents||0))+Math.max(0,Math.round(t.peltValueCents||0))));let b=s+f+m+v,x=p+_+g+y,S=b-x,C=b>0?Math.round(S/b*100*10)/10:null,w=e.weanedCount>0?e.weanedCount:e.liveCount>0?e.liveCount:0,T=w>0&&x>0?Math.round(x/w):null,E=n||e.bredDateIso,D=`${e.damName||`Dam`} × ${e.sireName||`Sire`} (${E})`;d.push({breeding:e,label:D,offspringMatchedCount:i.length,offspringSalesCents:s,studFeesEarnedCents:f,ledgerIncomeCents:m,processingRevenueCents:v,totalRevenueCents:b,studFeesPaidCents:p,allocatedFeedCostCents:_,ledgerExpenseCents:g,processingCostCents:y,totalCostCents:x,netProfitCents:S,marginPercent:C,costPerWeanedCents:T})}return d.sort((e,t)=>(t.breeding.actualBirthDateIso||t.breeding.bredDateIso).localeCompare(e.breeding.actualBirthDateIso||e.breeding.bredDateIso)||t.netProfitCents-e.netProfitCents)}function v(e){let t=a(e.currencyCode,`USD`),n=(e.dateFromIso||``).trim(),r=(e.dateToIso||``).trim(),i=e=>{if(!n&&!r)return!0;let t=(e||``).trim();return!(!t||n&&t<n||r&&t>r)},o=0,s=0;for(let t of e.animals)(t.status===`Sold`||(t.salePriceCents||0)>0)&&i(t.soldDateIso||t.updatedAt.slice(0,10))&&(o+=Math.max(0,Math.round(t.salePriceCents||0))),(t.purchaseCostCents||0)>0&&i(t.birthDateIso||t.createdAt.slice(0,10))&&(s+=Math.max(0,Math.round(t.purchaseCostCents||0)));let c=0,l=0;for(let t of e.breedings){if(!i(t.actualBirthDateIso||t.bredDateIso))continue;let e=Math.max(0,Math.round(t.serviceFeeCents||0));e<=0||(t.serviceFeeDirection===`paid`?l+=e:c+=e)}let u=0,d=0,f=0,m=new Set,h=new Map,g=(e,t,n)=>{if(n<=0)return;let r=h.get(e);r?r.amountCents+=n:h.set(e,{label:t,amountCents:n})};for(let t of e.ledgerEntries){if((t.receiptPhotoDataUrl||t.receiptPhotoThumbnailDataUrl)&&(f+=1),!i(t.dateIso))continue;let e=Math.max(0,Math.round(t.amountCents||0));t.entryType===`income`?u+=e:(d+=e,t.linkedFeedBatchId&&m.add(t.linkedFeedBatchId),g(t.category,p(t.category),e))}let _=0;for(let t of e.feedBatches){if(m.has(t.id)||!i(t.purchaseDateIso))continue;let e=Math.max(0,Math.round(t.totalCostCents||0));e>0&&(_+=e)}g(`feed`,`Feed & Supplements`,_),g(`animal_purchase`,`Stock Purchases`,s),g(`stud_fee_paid`,`Stud Fees Paid`,l);let v=0,y=0;for(let t of e.processingLogs){if(t.status===`Cancelled`||!i(t.harvestDateIso||t.scheduledDateIso))continue;let e=Math.max(0,Math.round(t.processingCostCents||0));y+=e,t.status===`Processed`&&(v+=Math.max(0,Math.round(t.meatValueCents||0))+Math.max(0,Math.round(t.peltValueCents||0)))}g(`processing`,`Butcher & Pelt Processing`,y);let b=o+c+u+v,x=s+l+_+d+y,S=b-x,C=b>0?Math.round(S/b*100*10)/10:null,w=Array.from(h.entries()).map(([e,t])=>({categoryKey:e,label:t.label,amountCents:t.amountCents,sharePercent:x>0?Math.round(t.amountCents/x*100*10)/10:0})).sort((e,t)=>t.amountCents-e.amountCents);return{currencyCode:t,totalRevenueCents:b,totalExpenseCents:x,netProfitCents:S,marginPercent:C,animalSalesRevenueCents:o,studFeesEarnedCents:c,ledgerIncomeCents:u,processingRevenueCents:v,animalPurchaseCostsCents:s,studFeesPaidCents:l,unlinkedFeedBatchCostCents:_,ledgerExpensesCents:d,processingCostCents:y,receiptAttachedCount:f,expenseBreakdown:w}}function y(e,t=l()){var n;let r=0,i=0,a=0,o=[],s=[],c=0,u=0,d=0,f=0,p={},h=0,g=0,_=0;for(let n of e){if(n.status===`Cancelled`){a+=1;continue}if(n.status===`Scheduled`){r+=1,n.scheduledDateIso&&n.scheduledDateIso<t?s.push(n):o.push(n);continue}i+=1,c+=Math.max(1,Math.round(n.animalCount||1)),n.liveWeightGrams>0&&n.dressedWeightGrams>0?(u+=Math.round(n.liveWeightGrams),d+=Math.round(n.dressedWeightGrams)):n.dressedWeightGrams>0&&(d+=Math.round(n.dressedWeightGrams));let e=Math.max(0,Math.round(n.peltCount||0));f+=e;let l=n.peltGrade||`Unspecified`;(e>0||n.peltGrade)&&(p[l]=(p[l]||0)+Math.max(1,e)),h+=Math.max(0,Math.round(n.meatValueCents||0)),g+=Math.max(0,Math.round(n.peltValueCents||0)),_+=Math.max(0,Math.round(n.processingCostCents||0))}o.sort((e,t)=>(e.scheduledDateIso||`9999-12-31`).localeCompare(t.scheduledDateIso||`9999-12-31`)),s.sort((e,t)=>(e.scheduledDateIso||``).localeCompare(t.scheduledDateIso||``));let v=(n=m(u,d))==null?null:n;return{totalLogs:e.length,scheduledCount:r,processedCount:i,cancelledCount:a,upcomingScheduledLogs:o,overdueScheduledLogs:s,totalAnimalsProcessed:c,totalLiveWeightGrams:u,totalDressedWeightGrams:d,averageDressOutPercent:v,totalPelts:f,peltGradeCounts:p,totalMeatValueCents:h,totalPeltValueCents:g,totalProcessingCostCents:_}}function b(e,t){var n,r,i;let a=new Set((n=e.linkedAnimalIds)==null?[]:n),o=new Set((r=e.linkedBreedingIds)==null?[]:r),s=t.animals.filter(e=>a.has(e.id)),c=t.breedings.filter(e=>o.has(e.id)),l=t.ledgerEntries.filter(t=>t.linkedProjectId===e.id).sort((e,t)=>(t.dateIso||``).localeCompare(e.dateIso||``)),u=(i=e.feedLogs)==null?[]:i,d=u.reduce((e,t)=>e+(t.quantity||0),0),f=u.reduce((e,t)=>e+Math.max(0,Math.round(t.costCents||0)),0),p=0,m=0,h=new Set;for(let e of l){let t=Math.max(0,Math.round(e.amountCents||0));e.entryType===`income`?(p+=t,e.linkedAnimalId&&e.category===`animal_sale`&&h.add(e.linkedAnimalId)):m+=t}let g=0,_=0;for(let e of s)!h.has(e.id)&&(e.salePriceCents||0)>0&&(g+=Math.round(e.salePriceCents||0)),(e.purchaseCostCents||0)>0&&(_+=Math.round(e.purchaseCostCents||0));let v=p+g,y=f+m+_,b=v-y,x=Math.round(e.endingInventoryValueCents||0)-Math.round(e.startingInventoryValueCents||0),S=b+x;return{project:e,enrolledAnimals:s,enrolledBreedings:c,linkedLedgerEntries:l,feedLogCount:u.length,totalFeedQuantity:Number(d.toFixed(2)),totalFeedLogCostCents:f,ledgerIncomeCents:p,ledgerExpenseCents:m,enrolledAnimalSalesCents:g,enrolledAnimalPurchaseCents:_,totalIncomeCents:v,totalExpenseCents:y,cashNetCents:b,inventoryDeltaCents:x,netProjectProfitCents:S}}function x(e,n=`USD`){let i=[`Species`,`Date`,`Type`,`Category`,`Title`,`Vendor / Party`,`Amount`,`Has Receipt Photo`,`Linked Animal ID`,`Linked Breeding ID`,`Linked Project ID`,`Notes`],a=[...e].sort((e,t)=>(t.dateIso||``).localeCompare(e.dateIso||``)).map(e=>[e.species,e.dateIso,e.entryType===`income`?`Income`:`Expense`,p(e.category),e.title,e.vendorOrParty,s(e.amountCents,n),e.receiptPhotoDataUrl||e.receiptPhotoThumbnailDataUrl?`Yes`:`No`,e.linkedAnimalId||``,e.linkedBreedingId||``,e.linkedProjectId||``,e.notes]);return t+[i,...a].map(e=>e.map(e=>r(e)).join(`,`)).join(`\r
`)}function S(e,n=`lbs_oz`,i=`USD`){let a=[`Species`,`Title / Batch`,`Status`,`Scheduled Date`,`Harvest Date`,`Animal Count`,`Live Weight`,`Dressed Weight`,`Dress-Out %`,`Pelts Saved`,`Pelt Grade`,`Pelt Notes`,`Processing Cost`,`Meat Value`,`Pelt Value`,`Notes`],o=[...e].sort((e,t)=>(t.harvestDateIso||t.scheduledDateIso).localeCompare(e.harvestDateIso||e.scheduledDateIso)).map(e=>{var t;let r=(t=e.dressOutPercent)==null?m(e.liveWeightGrams,e.dressedWeightGrams):t;return[e.species,e.title,e.status,e.scheduledDateIso,e.harvestDateIso,e.animalCount,e.liveWeightGrams>0?u(e.liveWeightGrams,n):``,e.dressedWeightGrams>0?u(e.dressedWeightGrams,n):``,r===void 0?``:`${r.toFixed(1)}%`,e.peltCount,e.peltGrade||``,e.peltColorNotes,e.processingCostCents?s(e.processingCostCents,i):``,e.meatValueCents?s(e.meatValueCents,i):``,e.peltValueCents?s(e.peltValueCents,i):``,e.notes]});return t+[a,...o].map(e=>e.map(e=>r(e)).join(`,`)).join(`\r
`)}function C(e){var t;let{summary:r,settings:i,speciesProfile:f}=e,m=r.project,h=a(i.currencyCode,`USD`),g=d(f,i),_=e.generatedDateIso||l(),v=r.enrolledAnimals.length>0?r.enrolledAnimals.map(e=>`<tr>
              <td>${n(e.tattoo||`—`)}</td>
              <td>${n(e.name)}</td>
              <td>${n([e.breed,e.variety].filter(Boolean).join(` · `)||`—`)}</td>
              <td>${n(e.sex)}</td>
              <td>${n(e.status)}</td>
              <td class="num">${n(u(e.weightGrams,g))}</td>
              <td class="num">${n(e.purchaseCostCents?s(e.purchaseCostCents,h):`—`)}</td>
              <td class="num">${n(e.salePriceCents?s(e.salePriceCents,h):`—`)}</td>
            </tr>`).join(``):`<tr><td colspan="8" class="empty">No animals enrolled in this project book yet.</td></tr>`,y=((t=m.feedLogs)==null?[]:t).length>0?m.feedLogs.map(e=>`<tr>
              <td>${n(o(e.dateIso))}</td>
              <td>${n(e.feedType)}</td>
              <td class="num">${n(`${e.quantity} ${e.unit}`)}</td>
              <td class="num">${n(s(e.costCents,h))}</td>
              <td>${n(e.notes||`—`)}</td>
            </tr>`).join(``):`<tr><td colspan="5" class="empty">No feed log entries recorded.</td></tr>`,b=r.linkedLedgerEntries.length>0?r.linkedLedgerEntries.map(e=>`<tr>
              <td>${n(o(e.dateIso))}</td>
              <td>${n(e.entryType===`income`?`Income`:`Expense`)}</td>
              <td>${n(p(e.category))}</td>
              <td>${n(e.title)}</td>
              <td>${n(e.vendorOrParty||`—`)}</td>
              <td class="num">${n(s(e.amountCents,h))}</td>
            </tr>`).join(``):`<tr><td colspan="6" class="empty">No project-linked ledger transactions recorded.</td></tr>`;return c({title:`${n(m.organization)} Project Book — ${n(m.projectTitle)}`,styles:`
  @page { size: letter portrait; margin: 0.55in; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1f241f; background: #fff; margin: 0; padding: 20px; font-size: 12px; line-height: 1.45; }
  .sheet { max-width: 820px; margin: 0 auto; }
  .header { border-bottom: 2px solid #2b412e; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  .org-badge { font-family: system-ui, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #2b412e; }
  h1 { margin: 2px 0 4px; font-size: 20px; color: #1a211b; }
  .meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 14px; background: #f6f7f5; border: 1px solid #d5dbd3; border-radius: 6px; padding: 10px 12px; margin-bottom: 14px; font-family: system-ui, sans-serif; font-size: 11px; }
  .meta-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #5b655c; font-weight: 700; }
  .meta-val { font-weight: 600; color: #1f241f; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 16px; font-family: system-ui, sans-serif; }
  .kpi { border: 1px solid #d5dbd3; border-radius: 6px; padding: 8px 10px; }
  .kpi-label { font-size: 9px; text-transform: uppercase; color: #5b655c; font-weight: 700; }
  .kpi-val { font-size: 14px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
  h2 { font-family: system-ui, sans-serif; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #2b412e; border-bottom: 1px solid #d5dbd3; padding-bottom: 4px; margin: 16px 0 8px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-family: system-ui, sans-serif; font-size: 11px; }
  th, td { border: 1px solid #d5dbd3; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #eef1ed; font-weight: 700; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #364137; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  td.empty { text-align: center; color: #6b726c; font-style: italic; padding: 10px; }
  .box { border: 1px solid #d5dbd3; border-radius: 6px; padding: 9px 11px; margin-bottom: 10px; background: #fcfdfc; white-space: pre-wrap; }
  .sigs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; margin-top: 28px; font-family: system-ui, sans-serif; font-size: 10px; color: #4a534b; }
  .sig-line { border-top: 1px solid #364137; padding-top: 4px; margin-top: 26px; }
  @media print { body { padding: 0; } }
`,body:`
  <div class="sheet">
    <div class="header">
      <div>
        <div class="org-badge">${n(m.organization)} Livestock Project Record Book</div>
        <h1>${n(m.projectTitle)}</h1>
        <div>${n(i.workspaceName||`Workspace`)} · ${n(m.species)} Project (${n(m.projectYear)})</div>
      </div>
      <div style="text-align:right; font-family:system-ui,sans-serif; font-size:10px; color:#5b655c;">
        <div>Status: <strong>${n(m.status)}</strong></div>
        <div>Printed: ${n(o(_))}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div><div class="meta-label">Youth Member</div><div class="meta-val">${n(m.memberName||`—`)}</div></div>
      <div><div class="meta-label">Club / FFA Chapter</div><div class="meta-val">${n(m.clubOrChapter||`—`)}</div></div>
      <div><div class="meta-label">Leader / Advisor</div><div class="meta-val">${n(m.leaderOrAdvisor||`—`)}</div></div>
      <div><div class="meta-label">Project Period</div><div class="meta-val">${n(o(m.startDateIso))} – ${n(m.endDateIso?o(m.endDateIso):`Present`)}</div></div>
      <div><div class="meta-label">Starting Inventory</div><div class="meta-val">${n(s(m.startingInventoryValueCents,h))}</div></div>
      <div><div class="meta-label">Ending Inventory</div><div class="meta-val">${n(s(m.endingInventoryValueCents,h))}</div></div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="kpi-label">Total Income</div><div class="kpi-val">${n(s(r.totalIncomeCents,h))}</div></div>
      <div class="kpi"><div class="kpi-label">Feed &amp; Expenses</div><div class="kpi-val">${n(s(r.totalExpenseCents,h))}</div></div>
      <div class="kpi"><div class="kpi-label">Inventory Change</div><div class="kpi-val">${n(s(r.inventoryDeltaCents,h))}</div></div>
      <div class="kpi"><div class="kpi-label">Net Project Return</div><div class="kpi-val">${n(s(r.netProjectProfitCents,h))}</div></div>
    </div>

    <h2>1. Enrolled Project Livestock (${r.enrolledAnimals.length})</h2>
    <table>
      <thead>
        <tr>
          <th>ID / Tattoo</th><th>Name</th><th>Breed &amp; Variety</th><th>Sex</th><th>Status</th>
          <th class="num">Weight</th><th class="num">Purchase Cost</th><th class="num">Sale Price</th>
        </tr>
      </thead>
      <tbody>${v}</tbody>
    </table>

    <h2>2. Project Feed Record Log (${r.feedLogCount} entries · ${n(String(r.totalFeedQuantity))} total units · ${n(s(r.totalFeedLogCostCents,h))})</h2>
    <table>
      <thead>
        <tr><th>Date</th><th>Feed / Ration</th><th class="num">Quantity</th><th class="num">Cost</th><th>Notes</th></tr>
      </thead>
      <tbody>${y}</tbody>
    </table>

    <h2>3. Project Income &amp; Expense Ledger (${r.linkedLedgerEntries.length})</h2>
    <table>
      <thead>
        <tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Vendor / Buyer</th><th class="num">Amount</th></tr>
      </thead>
      <tbody>${b}</tbody>
    </table>

    <h2>4. Goals, Skills Gained &amp; Fair / Showmanship Notes</h2>
    <div class="box"><strong>Project Goals &amp; Reflection:</strong>\n${n(m.goalsAndReflection||`Not recorded.`)}</div>
    <div class="box"><strong>Fairs, Showmanship &amp; Community Service:</strong>\n${n(m.showAndCommunityNotes||`Not recorded.`)}</div>
    ${m.notes?`<div class="box"><strong>Additional Notes:</strong>\n${n(m.notes)}</div>`:``}

    <div class="sigs">
      <div class="sig-line">Member Signature &amp; Date</div>
      <div class="sig-line">Parent / Guardian Signature &amp; Date</div>
      <div class="sig-line">Leader / FFA Advisor Signature &amp; Date</div>
    </div>
  </div>
`,metaTags:[`<meta name="viewport" content="width=device-width, initial-scale=1" />`],charset:`utf-8`})}export{y as a,x as c,p as d,f as i,S as l,g as n,v as o,_ as r,b as s,m as t,C as u};