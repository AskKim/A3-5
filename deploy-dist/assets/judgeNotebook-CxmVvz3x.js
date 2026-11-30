import{$t as e,At as t,Dt as n,F as r,Hn as i,Nn as a,Pt as o,Y as s,an as c,cn as l,in as u,on as d,sn as f,vn as p}from"./domain-foundations-CZ_Azra8.js";import{E as m,_ as h}from"./sanitization-CNFUyCVG.js";import{n as g,t as _}from"./csvCells-DxJ5Ka7S.js";import"./inputSanitization-BqOnCaOx.js";import{a as v,t as y}from"./speciesMemo-BmncSFa8.js";var b=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`];function x(e){let t=/^(\d{4})-(\d{2})$/.exec((e||``).trim());return t?`${b[Math.max(0,Math.min(11,Number(t[2])-1))]} ${t[1]}`:e||`Undated`}function S(e){return s.find(t=>t.id===e)||s[0]}function C(e){let t=Array.isArray(e)?e:typeof e==`string`?e.split(`,`):[],n=new Set,r=[];for(let e of t){if(typeof e!=`string`)continue;let t=m(e,40).replace(/^#+/,``).trim();if(!t)continue;let i=t.toLowerCase();if(!n.has(i)&&(n.add(i),r.push(t),r.length>=20))break}return r}function w(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=e,n=typeof t.id==`string`&&t.id.trim()?t.id.trim().slice(0,120):``;if(!n)return null;let r=typeof t.species==`string`&&t.species.trim()?t.species.trim().slice(0,80):`Rabbit`,o=typeof t.entryDateIso==`string`&&/^\d{4}-\d{2}-\d{2}$/.test(t.entryDateIso.trim())?t.entryDateIso.trim():i(),s=m(t.title||``,160)||`Journal Entry`,l=v(t.body||``,y),d=Array.isArray(t.linkedAnimalIds)?Array.from(new Set(t.linkedAnimalIds.filter(e=>typeof e==`string`&&e.trim().length>0).map(e=>e.trim()))):void 0,f=a();return{id:n,species:r,entryDateIso:o,title:s,body:l,colorCategory:u(t.colorCategory),starRating:c(t.starRating),tags:C(t.tags),pinned:!!t.pinned,...d&&d.length>0?{linkedAnimalIds:d}:{},...p(t,f)}}function T(e,t){let n=a();return{id:o(),species:e||`Rabbit`,entryDateIso:i(),title:``,body:``,colorCategory:`sage`,starRating:0,tags:[],pinned:!1,linkedAnimalIds:[],_rev:1,createdAt:n,updatedAt:n,...t}}function E(e,t,n=[]){let r=new Map(n.map(e=>[e.id,e])),i=(t.query||``).trim().toLowerCase().split(/\s+/).filter(Boolean);return e.filter(e=>{if(t.colorCategory&&t.colorCategory!==`all`&&e.colorCategory!==t.colorCategory||t.minStars&&e.starRating<t.minStars||t.pinnedOnly&&!e.pinned||t.dateFromIso&&e.entryDateIso<t.dateFromIso||t.dateToIso&&e.entryDateIso>t.dateToIso)return!1;if(i.length>0){var n;let t=S(e.colorCategory),a=((n=e.linkedAnimalIds)==null?[]:n).map(e=>{let t=r.get(e);return t?`${t.name} ${t.tattoo} ${t.breed}`:``}).join(` `),o=[e.title,e.body,e.entryDateIso,e.tags.join(` `),t.label,e.colorCategory,a].join(` `).toLowerCase();for(let e of i)if(!o.includes(e))return!1}return!0}).slice().sort((e,t)=>{if(e.pinned!==t.pinned)return e.pinned?-1:1;let n=t.entryDateIso.localeCompare(e.entryDateIso);return n===0?t.updatedAt.localeCompare(e.updatedAt):n})}function D(e){let n=[...e].sort((e,t)=>{let n=t.entryDateIso.localeCompare(e.entryDateIso);return n===0?e.pinned===t.pinned?t.updatedAt.localeCompare(e.updatedAt):e.pinned?-1:1:n}),r=new Map;for(let e of n){let t=e.entryDateIso||`Undated`,n=t.length>=7?t.slice(0,7):`Undated`,i=r.get(n);i||(i=new Map,r.set(n,i));let a=i.get(t)||[];a.push(e),i.set(t,a)}let i=[];for(let[e,n]of r.entries()){let r=[],a=0;for(let[e,i]of n.entries())a+=i.length,r.push({dateIso:e,dateLabel:e===`Undated`?`Undated`:t(e),entries:i});i.push({monthKey:e,monthLabel:x(e),entryCount:a,dates:r})}return i}function O(e){let t={sage:0,terracotta:0,amber:0,sky:0,plum:0,slate:0},n=0,r=0,i=0,a=0,o=new Set;for(let s of e)t[s.colorCategory]=(t[s.colorCategory]||0)+1,s.pinned&&(n+=1),s.starRating>0&&(r+=1,i+=s.starRating,s.starRating===5&&(a+=1)),s.entryDateIso&&s.entryDateIso.length>=7&&o.add(s.entryDateIso.slice(0,7));return{totalEntries:e.length,pinnedCount:n,ratedCount:r,averageRating:r>0?Number((i/r).toFixed(1)):0,fiveStarCount:a,byCategory:t,monthKeys:Array.from(o).sort((e,t)=>t.localeCompare(e))}}function k(e,n,r,a=[]){let o=new Map(a.map(e=>[e.id,e])),s=[...e].sort((e,t)=>t.entryDateIso.localeCompare(e.entryDateIso)),c=[`# ${n||`Workspace`} — ${r} Personal Journal`,``,`Exported: ${t(i())} (${s.length} entries)`,``];for(let e of s){var l;let t=S(e.colorCategory),n=e.starRating>0?`${`★`.repeat(e.starRating)}${`☆`.repeat(5-e.starRating)}`:`Unrated`,r=((l=e.linkedAnimalIds)==null?[]:l).map(e=>o.get(e)).filter(e=>!!e).map(e=>`${e.name}${e.tattoo?` (${e.tattoo})`:``}`);c.push(`## ${e.entryDateIso} — ${e.title}${e.pinned?` [Pinned]`:``}`),c.push(`- Category: ${t.label} | Rating: ${n}`),e.tags.length>0&&c.push(`- Tags: ${e.tags.map(e=>`#${e}`).join(` `)}`),r.length>0&&c.push(`- Animals: ${r.join(`, `)}`),c.push(``),c.push(e.body||`_No body text._`),c.push(``),c.push(`---`),c.push(``)}return c.join(`
`)}function A(e,t=[]){let n=new Map(t.map(e=>[e.id,e])),r=[[`Date`,`Species`,`Title`,`Category`,`Star Rating`,`Pinned`,`Tags`,`Linked Animals`,`Notes`].map(_).join(`,`)],i=[...e].sort((e,t)=>t.entryDateIso.localeCompare(e.entryDateIso));for(let e of i){var a;let t=S(e.colorCategory),i=((a=e.linkedAnimalIds)==null?[]:a).map(e=>n.get(e)).filter(e=>!!e).map(e=>`${e.name}${e.tattoo?` (${e.tattoo})`:``}`).join(`; `);r.push([e.entryDateIso,e.species,e.title,t.label,String(e.starRating),e.pinned?`Yes`:`No`,e.tags.join(`, `),i,e.body].map(_).join(`,`))}return`﻿`+r.join(`\r
`)}function j(e){var n;let a=new Map(((n=e.animals)==null?[]:n).map(e=>[e.id,e])),o=[...e.entries].sort((e,t)=>t.entryDateIso.localeCompare(e.entryDateIso)),s=o.map(e=>{var n;let r=S(e.colorCategory),i=e.starRating>0?`${`★`.repeat(e.starRating)}${`☆`.repeat(5-e.starRating)}`:``,o=((n=e.linkedAnimalIds)==null?[]:n).map(e=>a.get(e)).filter(e=>!!e).map(e=>`${e.name}${e.tattoo?` (${e.tattoo})`:``}`);return`<article class="entry" style="border-left: 5px solid ${h(r.hexAccent)}">
        <div class="entry-head">
          <div>
            <span class="badge">${h(r.label)}</span>
            ${e.pinned?`<span class="badge">Pinned</span>`:``}
            ${i?`<span class="stars">${h(i)}</span>`:``}
          </div>
          <div class="date">${h(t(e.entryDateIso))}</div>
        </div>
        <h3>${h(e.title)}</h3>
        ${e.tags.length>0||o.length>0?`<div class="submeta">${h([...e.tags.map(e=>`#${e}`),...o].join(` · `))}</div>`:``}
        <pre class="body">${h(e.body||``)}</pre>
      </article>`}).join(`
`);return r({title:`${h(e.workspaceName)} — ${h(e.speciesName)} Personal Journal`,styles:`
  body { font-family: Georgia, "Times New Roman", serif; color: #1c1917; margin: 28px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 4px 0; }
  .meta { font-size: 12px; color: #57534e; margin-bottom: 18px; }
  .entry { border: 1px solid #d6d3d1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; background: #fff; page-break-inside: avoid; }
  .entry-head { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; color: #57534e; margin-bottom: 4px; }
  .badge { display: inline-block; border: 1px solid #d6d3d1; border-radius: 4px; padding: 1px 6px; margin-right: 4px; font-size: 10px; font-weight: bold; }
  .stars { color: #b45309; font-weight: bold; }
  h3 { font-size: 15px; margin: 4px 0; }
  .submeta { font-size: 11px; color: #57534e; margin-bottom: 6px; }
  pre.body { font-family: inherit; white-space: pre-wrap; margin: 0; font-size: 12px; }
  @media print { body { margin: 14mm; } }
`,body:`
  <h1>${h(e.workspaceName||`Workspace`)} — ${h(e.speciesName)} Personal Journal</h1>
  <div class="meta">
    Entries: <strong>${o.length}</strong> ·
    Keeper: <strong>${h(e.breederName||`—`)}</strong> ·
    Printed: <strong>${h(t(i()))}</strong>
  </div>
  ${s||`<p>No journal entries recorded.</p>`}
`,charset:`utf-8`})}var M=/^\d{4}-\d{2}-\d{2}$/;function N(e,t=``){if(typeof e!=`string`)return t;let n=e.trim();return M.test(n)?n:t}function P(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=e,n=typeof t.id==`string`&&t.id.trim()?t.id.trim().slice(0,120):``,r=m(t.clubName||``,160);if(!n||!r)return null;let i=m(t.species||`Rabbit`,80)||`Rabbit`,o=a();return{id:n,species:i,clubName:r,sanctioningBody:m(t.sanctioningBody||`ARBA`,80)||`ARBA`,contactPerson:m(t.contactPerson||``,120),roleTitle:m(t.roleTitle||``,100),email:m(t.email||``,160),phone:m(t.phone||``,60),cityState:m(t.cityState||``,140),venueName:m(t.venueName||``,160),notes:g(t.notes||``,2e3),...p(t,o)}}function F(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=e,n=typeof t.id==`string`&&t.id.trim()?t.id.trim().slice(0,120):``,r=m(t.showName||``,180);if(!n||!r)return null;let o=m(t.species||`Rabbit`,80)||`Rabbit`,s=N(t.showDateIso,i()),c=N(t.endDateIso,``),l=c&&c>=s?c:``,u=(e,t=0)=>{let n=Number(e);return Number.isFinite(n)&&n>=0?Math.round(n):t},h=e=>{let t=Number(e);return Number.isFinite(t)&&t>=0?Number(t.toFixed(1)):0},_=a();return{id:n,species:o,showName:r,...typeof t.clubId==`string`&&t.clubId.trim()?{clubId:t.clubId.trim().slice(0,120)}:{},clubName:m(t.clubName||``,160),sanctioningBody:m(t.sanctioningBody||`ARBA`,80)||`ARBA`,showDateIso:s,endDateIso:l,location:m(t.location||``,160),venueAddress:m(t.venueAddress||``,220),assignmentRole:m(t.assignmentRole||``,140),breedsAssigned:m(t.breedsAssigned||``,240),bidStatus:d(t.bidStatus,`Bid Submitted`),bidSubmittedDateIso:N(t.bidSubmittedDateIso,``),bidResponseDueIso:N(t.bidResponseDueIso,``),contractStatus:f(t.contractStatus,`Not Sent`),contractNumber:m(t.contractNumber||``,80),contractSignedDateIso:N(t.contractSignedDateIso,``),judgingFeeCents:u(t.judgingFeeCents,0),perDiemCents:u(t.perDiemCents,0),hotelProvided:!!t.hotelProvided,mileageReimbursementRateCents:u(t.mileageReimbursementRateCents,70),estimatedMiles:h(t.estimatedMiles),actualMiles:h(t.actualMiles),...typeof t.linkedMileageLogId==`string`&&t.linkedMileageLogId.trim()?{linkedMileageLogId:t.linkedMileageLogId.trim().slice(0,120)}:{},feePaid:!!t.feePaid,feePaidDateIso:N(t.feePaidDateIso,``),contractTermsSummary:g(t.contractTermsSummary||``,3e3),notes:g(t.notes||``,3e3),...p(t,_)}}function I(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=e,n=typeof t.id==`string`&&t.id.trim()?t.id.trim().slice(0,120):``,r=m(t.description||``,180);if(!n||!r)return null;let o=m(t.species||`Rabbit`,80)||`Rabbit`,s=Number(t.amountCents),c=Number.isFinite(s)&&s>=0?Math.round(s):0,u=a();return{id:n,species:o,...typeof t.assignmentId==`string`&&t.assignmentId.trim()?{assignmentId:t.assignmentId.trim().slice(0,120)}:{},dateIso:N(t.dateIso,i()),category:l(t.category,`Other`),description:r,vendor:m(t.vendor||``,140),amountCents:c,reimbursable:!!t.reimbursable,reimbursed:!!t.reimbursed,reimbursedDateIso:N(t.reimbursedDateIso,``),taxDeductible:t.taxDeductible!==!1,notes:g(t.notes||``,2e3),...p(t,u)}}function L(e,t){let n=a();return{id:o(),species:e||`Rabbit`,clubName:``,sanctioningBody:`ARBA`,contactPerson:``,roleTitle:`Show Secretary`,email:``,phone:``,cityState:``,venueName:``,notes:``,_rev:1,createdAt:n,updatedAt:n,...t}}function R(e,t){let n=a();return{id:o(),species:e||`Rabbit`,showName:``,clubName:``,sanctioningBody:`ARBA`,showDateIso:i(),endDateIso:``,location:``,venueAddress:``,assignmentRole:`All-Breed Open`,breedsAssigned:``,bidStatus:`Bid Submitted`,bidSubmittedDateIso:i(),bidResponseDueIso:``,contractStatus:`Not Sent`,contractNumber:``,contractSignedDateIso:``,judgingFeeCents:0,perDiemCents:0,hotelProvided:!1,mileageReimbursementRateCents:70,estimatedMiles:0,actualMiles:0,feePaid:!1,feePaidDateIso:``,contractTermsSummary:``,notes:``,_rev:1,createdAt:n,updatedAt:n,...t}}function z(e,t){let n=a();return{id:o(),species:e||`Rabbit`,dateIso:i(),category:`Lodging / Hotel`,description:``,vendor:``,amountCents:0,reimbursable:!0,reimbursed:!1,reimbursedDateIso:``,taxDeductible:!0,notes:``,_rev:1,createdAt:n,updatedAt:n,...t}}var B=new Set([`Bid Submitted`,`Bid Accepted`,`Contracted`]);function V(e){let t=e.filter(e=>!!e.showDateIso&&B.has(e.bidStatus)&&e.contractStatus!==`Void`).slice().sort((e,t)=>e.showDateIso.localeCompare(t.showDateIso)),n=[];for(let e=0;e<t.length;e++){let r=t[e],i=r.showDateIso,a=r.endDateIso&&r.endDateIso>=i?r.endDateIso:i;for(let o=e+1;o<t.length;o++){let e=t[o],s=e.showDateIso,c=e.endDateIso&&e.endDateIso>=s?e.endDateIso:s;if(s>a)break;i<=c&&s<=a&&n.push({assignmentIdA:r.id,assignmentIdB:e.id,showNameA:r.showName,showNameB:e.showName,dateRangeA:a===i?i:`${i} to ${a}`,dateRangeB:c===s?s:`${s} to ${c}`})}}return n}function H(e,t,n=[]){let r=t.filter(t=>t.assignmentId===e.id),i=e.linkedMileageLogId?n.find(t=>t.id===e.linkedMileageLogId):void 0,a=e.actualMiles>0?e.actualMiles:i&&i.miles>0?i.miles:e.estimatedMiles>0?e.estimatedMiles:0,o=e.mileageReimbursementRateCents>=0?e.mileageReimbursementRateCents:70,s=Math.round(a*o),c=Math.max(0,e.judgingFeeCents)+Math.max(0,e.perDiemCents),l=0,u=0,d=0,f=0;for(let e of r){let t=Math.max(0,e.amountCents);l+=t,e.reimbursable&&(u+=t,e.reimbursed&&(d+=t)),!e.taxDeductible||e.reimbursable&&e.reimbursed||(f+=t)}let p=Math.max(0,u-d),m=Math.max(0,l-d),h=e.bidStatus===`Declined`||e.bidStatus===`Cancelled`,g=(!h&&!e.feePaid?c:0)+p,_=(h?0:c)-m;return{effectiveMiles:Number(a.toFixed(1)),mileageAllowanceCents:s,grossFeeAndPerDiemCents:c,totalExpensesCents:l,reimbursableExpensesCents:u,reimbursedExpensesCents:d,pendingReimbursementCents:p,unreimbursedExpensesCents:m,taxDeductibleExpensesCents:f,outstandingClubBalanceCents:g,netJudgingIncomeCents:_}}function U(e,t){let n=new Set;for(let t of e)t.showDateIso.length>=4&&n.add(t.showDateIso.slice(0,4));for(let e of t)e.dateIso.length>=4&&n.add(e.dateIso.slice(0,4));return Array.from(n).sort((e,t)=>t.localeCompare(e))}function W(e,t,n,r=[],a=i(),o=`all`){let s=o===`all`?e:e.filter(e=>e.showDateIso.startsWith(o)),c=o===`all`?t:t.filter(e=>e.dateIso.startsWith(o)),l=new Set(s.map(e=>e.id)),u=c.filter(e=>!e.assignmentId||!l.has(e.assignmentId)),d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0,S=0;for(let e of s){let t=e.bidStatus===`Declined`||e.bidStatus===`Cancelled`;!t&&e.bidStatus!==`Completed`&&(e.endDateIso||e.showDateIso)>=a&&d++,(e.bidStatus===`Inquiry`||e.bidStatus===`Bid Submitted`)&&f++,e.bidStatus!==`Bid Accepted`&&e.bidStatus!==`Contracted`||e.contractStatus!==`Not Sent`&&e.contractStatus!==`Draft`&&e.contractStatus!==`Sent to Club`||p++,e.bidStatus===`Completed`&&m++;let n=H(e,c,r);t||(h+=n.effectiveMiles,g+=n.mileageAllowanceCents,_+=n.grossFeeAndPerDiemCents,e.feePaid||(b+=n.grossFeeAndPerDiemCents)),v+=n.totalExpensesCents,y+=n.pendingReimbursementCents,x+=n.taxDeductibleExpensesCents,S+=n.netJudgingIncomeCents}for(let e of u){let t=Math.max(0,e.amountCents);v+=t,e.reimbursable&&!e.reimbursed&&(y+=t),!e.taxDeductible||e.reimbursable&&e.reimbursed||(x+=t),e.reimbursed||(S-=t)}return{yearLabel:o===`all`?`All Years`:o,totalAssignments:s.length,upcomingAssignmentsCount:d,pendingBidsCount:f,unsignedContractsCount:p,completedShowsCount:m,totalClubsCount:n.length,totalMiles:Number(h.toFixed(1)),mileageAllowanceCents:g,grossFeesCents:_,totalExpensesCents:v,pendingReimbursementCents:y,unpaidFeesCents:b,taxDeductibleExpensesCents:x,netJudgingEarningsCents:S}}function G(e,t={}){let n=(t.query||``).trim().toLowerCase(),r=t.todayIso||i();return e.filter(e=>{if(t.year&&t.year!==`all`&&!e.showDateIso.startsWith(t.year)||t.bidStatus&&t.bidStatus!==`all`&&e.bidStatus!==t.bidStatus||t.contractStatus&&t.contractStatus!==`all`&&e.contractStatus!==t.contractStatus)return!1;if(t.timeframe===`upcoming`){if((e.endDateIso||e.showDateIso)<r||e.bidStatus===`Declined`||e.bidStatus===`Cancelled`||e.bidStatus===`Completed`)return!1}else if(t.timeframe===`past`){if((e.endDateIso||e.showDateIso)>=r&&e.bidStatus!==`Completed`)return!1}else if(t.timeframe===`unpaid`&&(e.feePaid||e.bidStatus===`Declined`||e.bidStatus===`Cancelled`||e.judgingFeeCents+e.perDiemCents<=0))return!1;return!n||[e.showName,e.clubName,e.sanctioningBody,e.location,e.assignmentRole,e.breedsAssigned,e.contractNumber,e.bidStatus,e.contractStatus,e.notes].join(` `).toLowerCase().includes(n)}).slice().sort((e,t)=>e.showDateIso.localeCompare(t.showDateIso))}function K(e){let t=(e.showName||`show-judging-contract`).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,48),n=e.showDateIso||i();return`judging-contract-${t||`show`}-${n}.htm`}function q(e,t){return`judge-${e}-${(t||`workspace`).toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`workspace`}-${i()}.csv`}function J(t,n,r=[],i=`USD`){let a=e(i,`USD`);return`﻿${[[`Show Date`,`End Date`,`Species`,`Show Name`,`Club / Host`,`Sanctioning Body`,`Location`,`Role`,`Breeds Assigned`,`Bid Status`,`Contract Status`,`Contract #`,`Judging Fee (${a})`,`Per Diem (${a})`,`Hotel Provided`,`Effective Miles`,`Mileage Rate (${a}/mi)`,`Mileage Value (${a})`,`Linked Expenses (${a})`,`Pending Reimb. (${a})`,`Fee Paid`,`Fee Paid Date`,`Notes`],...t.map(e=>{let t=H(e,n,r);return[e.showDateIso,e.endDateIso||``,e.species,e.showName,e.clubName,e.sanctioningBody,e.location,e.assignmentRole,e.breedsAssigned,e.bidStatus,e.contractStatus,e.contractNumber,(e.judgingFeeCents/100).toFixed(2),(e.perDiemCents/100).toFixed(2),e.hotelProvided?`Yes`:`No`,t.effectiveMiles.toFixed(1),(e.mileageReimbursementRateCents/100).toFixed(2),(t.mileageAllowanceCents/100).toFixed(2),(t.totalExpensesCents/100).toFixed(2),(t.pendingReimbursementCents/100).toFixed(2),e.feePaid?`Yes`:`No`,e.feePaidDateIso||``,e.notes]})].map(e=>e.map(_).join(`,`)).join(`\r
`)}`}function Y(t,n,r=`USD`){let i=e(r,`USD`),a=new Map(n.map(e=>[e.id,e]));return`﻿${[[`Date`,`Species`,`Category`,`Description`,`Vendor`,`Show Assignment`,`Amount (${i})`,`Reimbursable`,`Reimbursed`,`Reimbursed Date`,`Tax Deductible`,`Notes`],...t.map(e=>{let t=e.assignmentId?a.get(e.assignmentId):void 0;return[e.dateIso,e.species,e.category,e.description,e.vendor,t?`${t.showName} (${t.showDateIso})`:``,(e.amountCents/100).toFixed(2),e.reimbursable?`Yes`:`No`,e.reimbursed?`Yes`:`No`,e.reimbursedDateIso||``,e.taxDeductible?`Yes`:`No`,e.notes]})].map(e=>e.map(_).join(`,`)).join(`\r
`)}`}function X(i,a,o){let s=e(o.currencyCode,`USD`),c=o.breederName||o.workspaceName||`Show Judge`,l=i.endDateIso&&i.endDateIso!==i.showDateIso?`${t(i.showDateIso)} – ${t(i.endDateIso)}`:t(i.showDateIso),u=i.actualMiles>0?i.actualMiles:i.estimatedMiles,d=Math.round(u*i.mileageReimbursementRateCents);return r({title:`Judging Agreement — ${h(i.showName)}`,styles:`
  body { font-family: Georgia, "Times New Roman", serif; color: #1f241f; margin: 28px auto; max-width: 780px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 4px; letter-spacing: -0.01em; }
  .subtitle { color: #525c52; font-size: 13px; margin-bottom: 18px; border-bottom: 2px solid #4f6d54; padding-bottom: 10px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 16px 0; }
  .box { border: 1px solid #d5dcd3; border-radius: 8px; padding: 12px 14px; background: #fafbf9; }
  .box h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #4f6d54; margin: 0 0 6px; font-family: system-ui, sans-serif; }
  .row { font-size: 13px; margin: 3px 0; }
  .label { color: #5b655b; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
  th, td { border: 1px solid #d5dcd3; padding: 8px 10px; text-align: left; }
  th { background: #eef2ec; font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
  .terms { border: 1px solid #d5dcd3; border-radius: 8px; padding: 12px 14px; margin: 16px 0; font-size: 13px; white-space: pre-wrap; }
  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 34px; }
  .sig-line { border-top: 1px solid #2b322b; padding-top: 6px; font-size: 12px; color: #475047; }
  @media print { body { margin: 12px; } }
`,body:`
  <h1>Show Judging Agreement &amp; Engagement Contract</h1>
  <div class="subtitle">
    ${h(i.sanctioningBody)} · ${h(i.species)} Show
    ${i.contractNumber?` · Contract #${h(i.contractNumber)}`:``}
    · Status: ${h(i.contractStatus)}
  </div>

  <div class="grid">
    <div class="box">
      <h2>Judge</h2>
      <div class="row"><span class="label">Name:</span> ${h(c)}</div>
      ${o.breederLocation?`<div class="row"><span class="label">Home Base:</span> ${h(o.breederLocation)}</div>`:``}
      ${o.breederEmail?`<div class="row"><span class="label">Email:</span> ${h(o.breederEmail)}</div>`:``}
      ${o.breederPhone?`<div class="row"><span class="label">Phone:</span> ${h(o.breederPhone)}</div>`:``}
    </div>

    <div class="box">
      <h2>Host Club &amp; Contact</h2>
      <div class="row"><span class="label">Club:</span> ${h((a==null?void 0:a.clubName)||i.clubName||`Unassigned Club`)}</div>
      <div class="row"><span class="label">Contact:</span> ${h((a==null?void 0:a.contactPerson)||`—`)}${a!=null&&a.roleTitle?` (${h(a.roleTitle)})`:``}</div>
      ${a!=null&&a.email?`<div class="row"><span class="label">Email:</span> ${h(a.email)}</div>`:``}
      ${a!=null&&a.phone?`<div class="row"><span class="label">Phone:</span> ${h(a.phone)}</div>`:``}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Show Event</th>
        <th>Date(s)</th>
        <th>Location / Venue</th>
        <th>Assignment &amp; Breeds</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>${h(i.showName)}</strong></td>
        <td>${h(l)}</td>
        <td>${h(i.location||(a==null?void 0:a.cityState)||`—`)}${i.venueAddress?`<br/><small>${h(i.venueAddress)}</small>`:``}</td>
        <td>${h(i.assignmentRole||`Show Judge`)}${i.breedsAssigned?`<br/><small>${h(i.breedsAssigned)}</small>`:``}</td>
      </tr>
    </tbody>
  </table>

  <table>
    <thead>
      <tr>
        <th>Judging Fee</th>
        <th>Per Diem / Meals</th>
        <th>Travel Mileage Terms</th>
        <th>Lodging</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${h(n(i.judgingFeeCents,s))}</td>
        <td>${h(n(i.perDiemCents,s))}</td>
        <td>${h(n(i.mileageReimbursementRateCents,s))}/mi (${u.toFixed(1)} mi ≈ ${h(n(d,s))})</td>
        <td>${i.hotelProvided?`Provided / Covered by Club`:`Not Provided / Reimbursed Separately`}</td>
      </tr>
    </tbody>
  </table>

  <div class="terms"><strong>Terms &amp; Special Provisions:</strong>
${h(i.contractTermsSummary||`Judge agrees to officiate assigned classes fairly under sanctioning body rules. Host club agrees to remit judging fee and agreed travel/lodging reimbursements upon completion of the show.`)}</div>

  <div class="sigs">
    <div>
      <div class="sig-line"><strong>Judge Signature</strong> (${h(c)}) · Date: ${i.contractSignedDateIso?h(t(i.contractSignedDateIso)):`____________`}</div>
    </div>
    <div>
      <div class="sig-line"><strong>Club Representative</strong> (${h((a==null?void 0:a.contactPerson)||i.clubName||`Show Secretary`)}) · Date: ____________</div>
    </div>
  </div>
`,language:`en-US`,charset:`utf-8`})}function Z(a){let{summary:o,assignments:s,expenses:c,mileageLogs:l=[],settings:u,scopeLabel:d}=a,f=e(u.currencyCode,`USD`),p=u.breederName||u.workspaceName||`Show Judge`,m=s.map(e=>{let t=H(e,c,l);return`<tr>
        <td>${h(e.showDateIso)}</td>
        <td>${h(e.showName)}</td>
        <td>${h(e.clubName||`—`)}</td>
        <td>${h(e.bidStatus)} / ${h(e.contractStatus)}</td>
        <td>${t.effectiveMiles.toFixed(1)} mi</td>
        <td>${h(n(t.grossFeeAndPerDiemCents,f))}</td>
        <td>${h(n(t.totalExpensesCents,f))}</td>
        <td>${e.feePaid?`Paid`:`Unpaid`}</td>
      </tr>`}).join(``);return r({title:`Judge's Notebook Summary — ${h(o.yearLabel)}`,styles:`
  body { font-family: system-ui, -apple-system, sans-serif; color: #1e231e; margin: 24px; line-height: 1.45; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { font-size: 12px; color: #566056; margin-bottom: 16px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
  .kpi { border: 1px solid #d5dcd3; border-radius: 8px; padding: 10px; background: #f9faf8; }
  .kpi .k { font-size: 11px; color: #566056; }
  .kpi .v { font-size: 16px; font-weight: 700; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #d5dcd3; padding: 6px 8px; text-align: left; }
  th { background: #eef2ec; font-size: 11px; text-transform: uppercase; }
`,body:`
  <h1>The Judge's Notebook — ${h(d)} (${h(o.yearLabel)})</h1>
  <div class="meta">Judge: ${h(p)} · Generated ${h(t(i()))}</div>
  <div class="kpis">
    <div class="kpi"><div class="k">Assignments</div><div class="v">${o.totalAssignments} (${o.completedShowsCount} done)</div></div>
    <div class="kpi"><div class="k">Travel Mileage</div><div class="v">${o.totalMiles.toFixed(1)} mi (${h(n(o.mileageAllowanceCents,f))})</div></div>
    <div class="kpi"><div class="k">Gross Fees &amp; Per Diem</div><div class="v">${h(n(o.grossFeesCents,f))}</div></div>
    <div class="kpi"><div class="k">Net Judging Earnings</div><div class="v">${h(n(o.netJudgingEarningsCents,f))}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Show</th>
        <th>Club</th>
        <th>Bid / Contract</th>
        <th>Miles</th>
        <th>Fee + Per Diem</th>
        <th>Expenses</th>
        <th>Payment</th>
      </tr>
    </thead>
    <tbody>
      ${m||`<tr><td colspan="8">No judging assignments in selected scope.</td></tr>`}
    </tbody>
  </table>
`,language:`en-US`,charset:`utf-8`})}export{j as C,C as D,w as E,O,x as S,D as T,W as _,z as a,k as b,J as c,X as d,Z as f,I as g,P as h,L as i,Y as l,F as m,q as n,V as o,U as p,R as r,H as s,K as t,G as u,T as v,S as w,E as x,A as y};