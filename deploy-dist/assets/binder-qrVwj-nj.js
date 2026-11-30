import{H as e,V as t,z as n}from"./index-CuGBeH7P.js";import{At as r,D as i,Et as a,F as o,Hn as s,Ht as c,It as l,Mt as u,N as d,Nn as f,O as p,Rn as m,jt as h,k as g,o as _,zn as v,zt as y}from"./domain-foundations-DPfP4iwK.js";import{D as b,T as x,_ as S}from"./sanitization-CNFUyCVG.js";import"./inputSanitization-BqOnCaOx.js";import{r as C,t as ee}from"./showResults-CUBXNsw4.js";import{a as w}from"./speciesMemo-BmncSFa8.js";import{c as T,o as E,s as D,t as O}from"./carrierGenetics-BreocTTr.js";import{m as k,p as A}from"./alerts-CbNH5sVw.js";function j(e,t){return typeof e==`string`&&e.length>0&&e===t}function M(e){return S(e)}function N(e){return M(e).replace(/\r\n|\r|\n/g,`<br />`)}function P(n,r){let i=(n||``).trim(),a=/^#[0-9a-fA-F]{6}$/.test(i)?i.toUpperCase():r.toUpperCase(),o=e(a);return o>.34?t(a,`#141B15`,.56):o>.22?t(a,`#141B15`,.3):a}function F(e,t){if(e===`ink_saver`)return{mode:`ink_saver`,paperBg:`#FFFFFF`,ink:`#000000`,mutedInk:`#3F3F46`,primary:`#000000`,accent:`#18181B`,male:`#18181B`,female:`#3F3F46`,border:`#27272A`,hairline:`#D4D4D8`};let r=P(t==null?void 0:t.lightPrimary,n.lightPrimary),i=P(t==null?void 0:t.lightAccent,n.lightAccent);return{mode:`color`,paperBg:`#FFFFFF`,ink:`#171C17`,mutedInk:`#4A524A`,primary:r,accent:i,male:P(t==null?void 0:t.lightMale,n.lightMale),female:i,border:r,hairline:`#D1D5D1`}}function I(e,t){var n,r,i,a,o,s,c,l,u;let d=e.defaultGenerations===4||e.defaultGenerations===5||e.defaultGenerations===6?e.defaultGenerations:3;return{colorMode:(n=t==null?void 0:t.colorMode)==null?`color`:n,includeArchived:(r=t==null?void 0:t.includeArchived)!=null&&r,generations:(i=t==null?void 0:t.generations)==null?d:i,includePhotos:(a=t==null?void 0:t.includePhotos)==null||a,includeCoverAndSignature:(o=t==null?void 0:t.includeCoverAndSignature)==null||o,includeSpeciesOverview:(s=t==null?void 0:t.includeSpeciesOverview)==null||s,includeHealthAndLitters:(c=t==null?void 0:t.includeHealthAndLitters)==null||c,includeShowsAndKinship:(l=t==null?void 0:t.includeShowsAndKinship)==null||l,breederTransferNote:(u=t==null?void 0:t.breederTransferNote)==null?``:u}}function L(e,t,n){let r=(e||``).trim();return`${!r||r.toLowerCase()===`my workspace`?`pedigree`:b(r,`pedigree`)}-${b(t,`species`)}-binder-${n||s()}.htm`}function te(e){switch(e){case`lbs_oz`:return`Pounds & Oz`;case`lbs`:return`Decimal Pounds (lbs)`;case`kg`:return`Kilograms (kg)`;case`grams`:return`Grams (g)`}}function R(e,t){let n=[];e.grandChampionNumber.trim()&&n.push(`GC #${e.grandChampionNumber.trim()}`);let r=Math.max(e.legsCount||0,t);if(r>=3&&!e.grandChampionNumber.trim()?n.push(`Grand Champion Eligible (${r} Legs)`):r>0&&n.push(`${r} Show Leg${r===1?``:`s`}`),n.length!==0)return n.join(` · `)}function z(e,t){return e.grandChampionNumber.trim().length>0||(e.legsCount||0)>=1||t>=1}function ne(e,t,n,r){let i=new Map(t.map(e=>[e.id,e])),a=new Map;for(let e of n)(e.type===`Show / Leg`||e.showLegEarned)&&a.set(e.animalId,(a.get(e.animalId)||0)+1);let o=e=>[...e].sort((e,t)=>e.inHerd===t.inHerd?(t.animal.birthDateIso||``).localeCompare(e.animal.birthDateIso||``)||e.animal.name.localeCompare(t.animal.name):e.inHerd?-1:1),s=[],c=new Set;for(let n of t){if(n.id===e.id)continue;let t=n.sireId===e.id,o=n.damId===e.id;if(!t&&!o)continue;c.add(n.id);let l=t?n.damId:n.sireId,u=l?i.get(l):void 0,d=u?`with ${u.name}${u.tattoo?` (${u.tattoo})`:``}`:void 0;s.push({animal:n,relationLabel:`${r.offspringLabel} (${t?`by ${r.maleLabel}`:`out of ${r.femaleLabel}`})`,inHerd:!y(n),otherParentLabel:d,achievementBadge:R(n,a.get(n.id)||0)})}let l=o(s),u=new Map,d=(t,n,r)=>{if(!t||t===e.id)return;let i=u.get(t);(!i||r<i.priority)&&u.set(t,{label:n,priority:r})};e.sireId&&i.has(e.sireId)&&d(e.sireId,`Sire (${r.maleLabel})`,1),e.damId&&i.has(e.damId)&&d(e.damId,`Dam (${r.femaleLabel})`,1);let f=new Set([e.id]),p=[];for(e.sireId&&i.has(e.sireId)&&p.push({id:e.sireId,depth:1,side:`Paternal`}),e.damId&&i.has(e.damId)&&p.push({id:e.damId,depth:1,side:`Maternal`});p.length>0;){let e=p.shift();if(f.has(e.id))continue;f.add(e.id);let t=i.get(e.id);t&&(e.depth===2?d(e.id,`${e.side} Grandparent`,3):e.depth===3?d(e.id,`${e.side} Great-Grandparent`,5):e.depth===4&&d(e.id,`${e.side} 2nd Great-Grandparent`,6),e.depth<4&&(t.sireId&&i.has(t.sireId)&&p.push({id:t.sireId,depth:e.depth+1,side:e.side}),t.damId&&i.has(t.damId)&&p.push({id:t.damId,depth:e.depth+1,side:e.side})))}for(let n of t){if(n.id===e.id)continue;let t=!!(e.sireId&&n.sireId&&n.sireId===e.sireId),i=!!(e.damId&&n.damId&&n.damId===e.damId);t&&i?d(n.id,`Full Sibling`,2):t?d(n.id,`Half Sibling (Shared ${r.maleLabel})`,4):i&&d(n.id,`Half Sibling (Shared ${r.femaleLabel})`,4),(n.sireId&&c.has(n.sireId)||n.damId&&c.has(n.damId))&&d(n.id,`Grand-Offspring`,4)}let m=[];for(let[e,t]of u.entries()){if(c.has(e))continue;let n=i.get(e);n&&!y(n)&&m.push({animal:n,relationLabel:t.label,inHerd:!0,achievementBadge:R(n,a.get(n.id)||0)})}let h=m.sort((e,t)=>{var n,r,i,a;return((n=(r=u.get(e.animal.id))==null?void 0:r.priority)==null?99:n)-((i=(a=u.get(t.animal.id))==null?void 0:a.priority)==null?99:i)||e.animal.name.localeCompare(t.animal.name)}),g=new Map;for(let e of l){let t=a.get(e.animal.id)||0;z(e.animal,t)&&g.set(e.animal.id,{animal:e.animal,relationLabel:`Direct Offspring`,inHerd:e.inHerd,achievementBadge:R(e.animal,t)})}for(let[e,t]of u.entries()){let n=i.get(e);if(!n)continue;let r=a.get(n.id)||0;z(n,r)&&g.set(n.id,{animal:n,relationLabel:t.label,inHerd:!y(n),achievementBadge:R(n,r)})}return{directOffspring:l,inHerdRelatives:h,noteworthyRelatives:Array.from(g.values()).sort((e,t)=>{let n=+!!e.animal.grandChampionNumber.trim(),r=+!!t.animal.grandChampionNumber.trim();if(n!==r)return r-n;let i=(t.animal.legsCount||0)-(e.animal.legsCount||0);return i===0?e.animal.name.localeCompare(t.animal.name):i})}}function re(e,t,n,a,o,s,c,l){let f=i(e,t,s,n),p=g(e,t),m=d(p),v=new Map;for(let e of f)v.set(`${e.generation}:${e.slotIndex}`,e);let y=s>=5,b=!1,S=(e,i,a)=>{let s=v.get(`${e}:${i}`),c=s==null?void 0:s.animal,l=i%2==0?n.maleLabel:n.femaleLabel;if(!c)return`<td rowspan="${a}" class="ped-cell ped-empty">
        <div class="ped-role">${M(l)} &mdash; Unknown</div>
      </td>`;let d=c.genotypeRaw||_(c.genotype);!y&&d&&(b=!0);let f=D(c,{herdById:t,includeCleared:!0,ultraCompact:y,maxItemsPerGroup:y?2:4}),p=[c.tattoo?`ID: ${M(c.tattoo)}`:``,!y&&c.variety?M(c.variety):``,!y&&c.weightGrams>0?M(u(c.weightGrams,o)):``].filter(Boolean),m=[c.registrationNumber?`Reg: ${M(c.registrationNumber)}`:``,c.grandChampionNumber?`GC: ${M(c.grandChampionNumber)}`:``,c.legsCount>0?`Legs: ${c.legsCount}`:``].filter(Boolean);return`<td rowspan="${a}" class="ped-cell ${i%2==0?`ped-sire`:`ped-dam`}">
      <div class="ped-name">${M(c.name)}</div>
      ${p.length?`<div class="ped-meta">${p.join(` &middot; `)}</div>`:``}
      ${!y&&c.birthDateIso?`<div class="ped-meta">DOB: ${M(r(c.birthDateIso))}</div>`:``}
      ${m.length?`<div class="ped-meta ped-reg">${m.join(` &middot; `)}</div>`:``}
      ${!y&&d?`<div class="ped-geno">${M(d)}</div>`:``}
      ${f?`<div class="ped-carrier">${M(f)}</div>`:``}
    </td>`},C=1<<s,ee=[];for(let e=0;e<C;e++){let t=[];for(let n=1;n<=s;n++){let r=1<<s-n;if(e%r===0){let i=Math.floor(e/r);t.push(S(n,i,r))}}ee.push(`<tr>${t.join(``)}</tr>`)}let w=[`<th>Parents (Gen 1)</th>`,`<th>Grandparents (Gen 2)</th>`,`<th>Great-Grandparents (Gen 3)</th>`];s>=4&&w.push(`<th>Gen 4</th>`),s>=5&&w.push(`<th>Gen 5</th>`),s>=6&&w.push(`<th>Gen 6</th>`);let T=c&&l!=null&&l.dataUrl?x(l.dataUrl):``,E=e.genotypeRaw||_(e.genotype),O=D(e,{herdById:t,includeLineage:!0,includeCleared:!0}),k=p.sharedAncestors.length>0?`<div class="sub-card">
          <div class="sub-card-title">Linebreeding &amp; Shared Ancestor Contributions</div>
          <table class="data-table compact">
            <thead>
              <tr>
                <th>Common Ancestor</th>
                <th>ID / Tattoo</th>
                <th>Sire Line</th>
                <th>Dam Line</th>
                <th>COI Contribution</th>
              </tr>
            </thead>
            <tbody>
              ${p.sharedAncestors.slice(0,8).map(e=>`<tr>
                    <td><strong>${M(e.ancestor.name)}</strong></td>
                    <td class="mono">${M(e.ancestor.tattoo||`—`)}</td>
                    <td class="mono">${e.sireAppearances}x</td>
                    <td class="mono">${e.damAppearances}x</td>
                    <td class="mono">${e.coiContributionPercent.toFixed(2)}%</td>
                  </tr>`).join(``)}
            </tbody>
          </table>
        </div>`:``;return`<div class="binder-sheet">
    <div class="sheet-banner">
      <div>
        <div class="sheet-kicker">PEDIGREE SHEET &middot; ${s}-GENERATION LINEAGE</div>
        <h3 class="sheet-title">${M(e.name)}${e.tattoo?` <span class="mono muted">(${M(e.tattoo)})</span>`:``}</h3>
      </div>
      <div class="sheet-meta-right">
        <div><strong>Wright COI:</strong> <span class="mono">${p.coiPercent.toFixed(2)}%</span> (${M(p.risk.label)})</div>
        <div><strong>3-Gen Completeness:</strong> <span class="mono">${m.known3Gen}/${m.max3Gen} (${m.percent3Gen}%)</span></div>
      </div>
    </div>

    <div class="subject-strip">
      ${T?`<img class="subject-thumb" src="${T}" alt="${M(e.name)}" />`:``}
      <div class="subject-facts">
        <div><strong>Breed &amp; Variety:</strong> ${M([e.breed,e.variety].filter(Boolean).join(` — `)||`Not specified`)}</div>
        <div><strong>Sex:</strong> ${M(h(e.sex,n))}</div>
        <div><strong>DOB:</strong> ${M(r(e.birthDateIso))}</div>
        <div><strong>Weight:</strong> ${M(u(e.weightGrams,o))}</div>
        <div><strong>Reg #:</strong> <span class="mono">${M(e.registrationNumber||`Unregistered`)}</span></div>
        ${e.grandChampionNumber?`<div><strong>GC #:</strong> <span class="mono">${M(e.grandChampionNumber)}</span></div>`:``}
        ${e.legsCount>0?`<div><strong>Legs:</strong> <span class="mono">${e.legsCount}</span></div>`:``}
        ${e.rufusLevel?`<div><strong>Rufus Intensity:</strong> ${M(e.rufusLevel)}</div>`:``}
        ${E?`<div><strong>Genotype:</strong> <code class="mono">${M(E)}</code></div>`:``}
        ${O?`<div><strong>Carrier Disclosures:</strong> ${M(O)}</div>`:``}
      </div>
    </div>

    <table class="ped-table ${y?`ped-compact`:``}">
      <thead><tr>${w.join(``)}</tr></thead>
      <tbody>${ee.join(``)}</tbody>
    </table>

    ${E||b||e.rufusLevel?`<p class="small muted" style="margin-top:6px;">Notice: Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</p>`:``}

    ${k}
  </div>`}function B(e,t,n){var i;let s=e.settings,d=I(s,n),b=m(t,e.speciesProfiles),S=v(b,s,e.speciesProfiles),D=!b.preferredUnit,j=F(d.colorMode,s.customColors),P=l(b.name),L=f(),R=r(L.slice(0,10)),z=(s.workspaceName||``).trim()||`The Free Pedigree Project`,B=(s.breederName||``).trim()||`Recorded Breeder`,V=e.animals.filter(e=>c(e.species,b.name)),H=p(V,b.name),ie=new Set(V.map(e=>e.id)),U=((i=e.animalPhotos)==null?[]:i).filter(e=>c(e.species,b.name)||ie.has(e.animalId)),W=new Map;for(let e of U){let t=W.get(e.animalId)||[];t.push(e),W.set(e.animalId,t)}for(let e of W.values())e.sort((e,t)=>e.isPrimary===t.isPrimary?e.sortOrder-t.sortOrder||e.createdAt.localeCompare(t.createdAt):e.isPrimary?-1:1);let G=e.careLogs.filter(e=>c(e.species,b.name)||ie.has(e.animalId)),ae=e.breedings.filter(e=>c(e.species,b.name)),K=e.shows.filter(e=>c(e.species,b.name)),q=e.cages.filter(e=>c(e.species,b.name)).sort((e,t)=>e.label.localeCompare(t.label)),J=V.filter(e=>!y(e)),Y=V.filter(e=>y(e)),X=(d.includeArchived?[...J,...Y]:[...J]).sort((e,t)=>{let n=+!!y(e)-!!y(t);return n===0?e.name.localeCompare(t.name)||e.tattoo.localeCompare(t.tattoo):n}),Z=new Map;for(let e of G){let t=Z.get(e.animalId)||[];t.push(e),Z.set(e.animalId,t)}for(let e of Z.values())e.sort((e,t)=>(t.dateIso||``).localeCompare(e.dateIso||``));let Q=new Map;for(let e of ae){if(e.sireId){let t=Q.get(e.sireId)||[];t.push(e),Q.set(e.sireId,t)}if(e.damId&&e.damId!==e.sireId){let t=Q.get(e.damId)||[];t.push(e),Q.set(e.damId,t)}}for(let e of Q.values())e.sort((e,t)=>(t.bredDateIso||``).localeCompare(e.bredDateIso||``));let $=new Map;for(let e of K){let t=C(e.enteredAnimalIds||[],e.results);for(let n of t){let t=$.get(n)||[];t.push(e),$.set(n,t)}}for(let e of $.values())e.sort((e,t)=>(t.eventDateIso||``).localeCompare(e.eventDateIso||``));let oe=(d.breederTransferNote||``).trim(),se=d.includeCoverAndSignature?`<section class="binder-page cover-page">
        <div class="cover-top">
          <div class="cover-eyebrow">${M(z)} &middot; OFFICIAL ARCHIVAL HERD RECORD</div>
          <h1 class="cover-title">${M(b.name)} Binder</h1>
          <p class="cover-subtitle">
            Complete human-readable livestock registry, multi-generation pedigrees, genetics, health &amp; medical logs,
            ${M(b.birthEventLabel.toLowerCase())} records, show honors, kinship directory, and photograph archive.
          </p>
        </div>

        <div class="cover-grid">
          <div class="info-box">
            <div class="box-title">Binder Scope &amp; Herd Totals</div>
            <dl class="kv-list">
              <div><dt>Document Date</dt><dd>${M(R)}</dd></div>
              <div><dt>Included Stock Scope</dt><dd>${d.includeArchived?`Complete Species Archive (Active + Archived / Sold / Deceased)`:`Active &amp; Current Breeding Stock Only`}</dd></div>
              <div><dt>Animals in Binder</dt><dd class="mono">${X.length} (${J.length} Active &middot; ${Y.length} Archived/Historical)</dd></div>
              <div><dt>Breedings &amp; Litters</dt><dd class="mono">${ae.length}</dd></div>
              <div><dt>Medical &amp; Care Logs</dt><dd class="mono">${G.length}</dd></div>
              <div><dt>Shows &amp; Events</dt><dd class="mono">${K.length}</dd></div>
              <div><dt>Uploaded Photos</dt><dd class="mono">${d.includePhotos?U.length:`Omitted by preview setting (${U.length} stored)`}</dd></div>
            </dl>
          </div>

          <div class="info-box">
            <div class="box-title">Workspace Standards &amp; Species Inheritance</div>
            <dl class="kv-list">
              <div><dt>Workspace / Rabbitry Name</dt><dd>${M(z)}</dd></div>
              <div><dt>Owner / Breeder</dt><dd>${M(B)}</dd></div>
              <div><dt>Weight Display Unit</dt><dd>${M(te(S))} <span class="muted">(${D?`inherited from Workspace Settings`:`${M(b.name)} override`})</span></dd></div>
              <div><dt>Pedigree Chart Depth</dt><dd class="mono">${d.generations} Generations${d.generations===s.defaultGenerations?` (inherited default)`:``}</dd></div>
              <div><dt>Terminology</dt><dd>${M(b.maleLabel)} / ${M(b.femaleLabel)} / ${M(b.offspringLabel)} (${M(b.birthEventLabel)})</dd></div>
              <div><dt>Cycle Defaults</dt><dd class="mono">${b.gestationDays}d gestation &middot; ${b.weanDaysAfterBirth}d wean &middot; ${b.rebreedDaysAfterBirth}d rebreed</dd></div>
              <div><dt>Print Style</dt><dd>${j.mode===`color`?`Color Accents (White Paper Lock)`:`Ink Saver Monochrome`}</dd></div>
            </dl>
          </div>
        </div>

        <div class="certification-box">
          <div class="box-title">Breeder Truthfulness Acknowledgment &amp; Herd Transfer Certification</div>
          <p class="cert-statement">
            I hereby certify and acknowledge that the pedigrees, registration numbers, health and medical logs,
            ${M(b.birthEventLabel.toLowerCase())} dates, show awards, and lineage records contained in this binder are
            true, complete, and accurate to the best of my knowledge and belief as of ${M(R)}.
          </p>
          ${oe?`<p class="cert-contact"><strong>Breeder / Transfer Contact:</strong> ${M(oe)}</p>`:``}
          <div class="sig-grid">
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Breeder Printed Name (${M(B)})</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Breeder Authorized Signature</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Certification Date</span></div>
          </div>
          <div class="sig-grid sig-buyer">
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Buyer / Transferee Name (Optional — Complete upon Sale/Transfer)</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Buyer / Transferee Signature</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Transfer Date</span></div>
          </div>
        </div>

        <div class="page-foot">
          <span>${M(z)} &middot; ${M(b.name)} Binder</span>
          <span>Generated ${M(L.slice(0,10))}</span>
        </div>
      </section>`:``,ce=w(b.memoText),le=d.includeSpeciesOverview?`<section class="binder-page overview-page">
        <div class="sheet-banner">
          <div>
            <div class="sheet-kicker">SECTION 01 &middot; ${M(b.name.toUpperCase())} INDEX &amp; OPERATIONS</div>
            <h2 class="sheet-title">Herd Index, Biological Schedule &amp; Facility Directory</h2>
          </div>
          <div class="sheet-meta-right">
            <div class="mono">${X.length} Included Animal${X.length===1?``:`s`}</div>
          </div>
        </div>

        <div class="sub-card">
          <div class="sub-card-title">Herd Index (Table of Contents)</div>
          ${X.length===0?`<p class="empty-msg">No animals match the selected herd scope for this species.</p>`:`<table class="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Animal Name</th>
                      <th>${M(P.shortLabel)}</th>
                      <th>Breed / Variety</th>
                      <th>Sex</th>
                      <th>Reg #</th>
                      <th>Cage / Pen</th>
                      <th>Status</th>
                      <th>COI</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${X.map((e,t)=>{let n=g(e,H);return`<tr>
                          <td class="mono">${t+1}</td>
                          <td><strong>${M(e.name)}</strong></td>
                          <td class="mono">${M(e.tattoo||`—`)}</td>
                          <td>${M([e.breed,e.variety].filter(Boolean).join(` · `)||`—`)}</td>
                          <td>${M(h(e.sex,b))}</td>
                          <td class="mono">${M(e.registrationNumber||`—`)}</td>
                          <td>${M(e.cageLocation||`—`)}</td>
                          <td>${M(e.status)}</td>
                          <td class="mono">${n.coiPercent.toFixed(2)}%</td>
                        </tr>`}).join(``)}
                  </tbody>
                </table>`}
        </div>

        ${b.milestones.length>0?`<div class="sub-card">
                <div class="sub-card-title">${M(b.name)} Automated Care Milestones</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Milestone Task</th>
                      <th>Timing Rule</th>
                      <th>Category</th>
                      <th>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${b.milestones.map(e=>{let t=e.relativeTo===`AFTER_BRED`?`${e.daysOffset} days after breeding`:e.relativeTo===`BEFORE_BIRTH`?e.daysOffset===0?`On expected ${b.birthEventLabel.toLowerCase()} date`:`${e.daysOffset} days before ${b.birthEventLabel.toLowerCase()}`:`${e.daysOffset} days after birth`;return`<tr>
                          <td><strong>${M(e.label)}</strong></td>
                          <td>${M(t)}</td>
                          <td>${M(e.category)}</td>
                          <td>${M(e.priority)}</td>
                        </tr>`}).join(``)}
                  </tbody>
                </table>
              </div>`:``}

        ${ce?`<div class="sub-card">
                <div class="sub-card-title">${M(b.name)} Note / Memo Pad${b.memoUpdatedAt?` <span class="muted mono">(Updated ${M(r(b.memoUpdatedAt.slice(0,10)))})</span>`:``}</div>
                <div class="prose-note">${N(ce)}</div>
              </div>`:``}

        ${q.length>0?`<div class="sub-card">
                <div class="sub-card-title">Cages, Hutches &amp; Pens Directory (${q.length})</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Label</th>
                      <th>Facility Section</th>
                      <th>Capacity</th>
                      <th>Current Occupants</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${q.map(e=>{let t=k(e.label),n=t?J.filter(e=>A(e)&&k(e.cageLocation)===t):[],r=Math.max(1,Number(e.capacity)||1),i=`${n.length}/${r}`,a=n.length>r;return`<tr>
                          <td><strong>${M(e.label)}</strong></td>
                          <td>${M(e.section||`Main`)}</td>
                          <td class="mono">${M(i)}${a?` <strong>(over capacity)</strong>`:``}</td>
                          <td>${n.length>0?M(n.map(e=>`${e.name}${e.tattoo?` (${e.tattoo})`:``}`).join(`, `)):`<span class="muted">Vacant</span>`}</td>
                          <td>${M(e.notes||`—`)}</td>
                        </tr>`}).join(``)}
                  </tbody>
                </table>
              </div>`:``}

        ${K.length>0?`<div class="sub-card">
                <div class="sub-card-title">Recorded ${M(b.name)} Shows &amp; Events (${K.length})</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Event Date</th>
                      <th>Show Name</th>
                      <th>Sanction</th>
                      <th>Location</th>
                      <th>Entered Animals</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${K.map(e=>{let t=(e.enteredAnimalIds||[]).map(e=>H.get(e)).filter(e=>!!e).map(e=>`${e.name}${e.tattoo?` (${e.tattoo})`:``}`);return`<tr>
                          <td class="mono">${M(r(e.eventDateIso))}</td>
                          <td><strong>${M(e.name)}</strong></td>
                          <td>${M(e.sanctioningBody||`—`)}</td>
                          <td>${M(e.location||`—`)}</td>
                          <td>${t.length>0?M(t.join(`, `)):`—`}</td>
                        </tr>`}).join(``)}
                  </tbody>
                </table>
              </div>`:``}
      </section>`:``,ue=X.map((e,t)=>{var n;let i=t+1,o=W.get(e.id)||[],c=o.find(e=>e.isPrimary)||o[0],l=Z.get(e.id)||[],f=Q.get(e.id)||[],p=$.get(e.id)||[],m=g(e,H),v=ne(e,V,G,b),y=e.sireId?H.get(e.sireId):void 0,C=e.damId?H.get(e.damId):void 0,w=e.genotypeRaw||_(e.genotype),D=T(e),k=O(e,H),A=l.filter(e=>e.type===`Show / Leg`||e.showLegEarned),j=ee(e,p,l),F=re(e,H,b,s,S,d.generations,d.includePhotos,c),I=(e,t)=>e.map(e=>{let n=e.inHerd?`In Herd (${e.animal.status})`:`Historical (${e.animal.status})`;return`<tr>
              <td><strong>${M(e.animal.name)}</strong></td>
              <td class="mono">${M(e.animal.tattoo||`—`)}</td>
              <td>${M(e.relationLabel)}${t&&e.otherParentLabel?`<div class="muted small">${M(e.otherParentLabel)}</div>`:``}</td>
              <td class="mono">${M(r(e.animal.birthDateIso))}</td>
              <td>${M(n)}</td>
              <td>${M(e.achievementBadge||(e.animal.registrationNumber?`Reg: ${e.animal.registrationNumber}`:`—`))}</td>
            </tr>`}).join(``);return`<article class="animal-dossier">
        ${F}
        <div class="binder-sheet">
        <div class="sheet-banner">
          <div>
            <div class="sheet-kicker">DOSSIER #${i} &middot; PROFILE, GENETICS &amp; KINSHIP</div>
            <h3 class="sheet-title">${M(e.name)}${e.tattoo?` <span class="mono muted">(${M(e.tattoo)})</span>`:``}</h3>
          </div>
          <div class="sheet-meta-right">
            <div><strong>Reg #:</strong> <span class="mono">${M(e.registrationNumber||`Unregistered`)}</span></div>
            <div><strong>Status:</strong> ${M(e.status)}</div>
          </div>
        </div>

        <div class="two-col-grid">
          <div class="sub-card">
            <div class="sub-card-title">Supplemental Identification &amp; Registry Profile</div>
            <dl class="kv-list">
              <div><dt>Registered Name</dt><dd><strong>${M(e.name)}</strong></dd></div>
              <div><dt>${M(P.fieldLabel)}</dt><dd class="mono">${M(e.tattoo||`Unmarked`)}</dd></div>
              <div><dt>Registration Number</dt><dd class="mono">${M(e.registrationNumber||`Unregistered`)}</dd></div>
              <div><dt>Grand Champion (GC) #</dt><dd class="mono">${M(e.grandChampionNumber||`None`)}</dd></div>
              <div><dt>Show Legs / GC Progress</dt><dd class="mono">${M(j.gcProgress.statusLabel)}</dd></div>
              <div><dt>Species &amp; Breed</dt><dd>${M(b.name)} &mdash; ${M(e.breed||`Unspecified`)}</dd></div>
              <div><dt>Variety / Color</dt><dd>${M(e.variety||`Unspecified`)}</dd></div>
              <div><dt>Biological Sex</dt><dd>${M(h(e.sex,b))}</dd></div>
              <div><dt>Date of Birth</dt><dd>${M(r(e.birthDateIso))}</dd></div>
              <div><dt>Recorded Weight</dt><dd class="mono">${M(u(e.weightGrams,S))}</dd></div>
              <div><dt>Cage / Pen Location</dt><dd>${M(e.cageLocation||`Unassigned`)}</dd></div>
              <div><dt>Breeder</dt><dd>${M(e.breederName||B)}</dd></div>
              <div><dt>Current Owner</dt><dd>${M(e.ownerName||B)}</dd></div>
              <div><dt>Sire / Dam</dt><dd>${M(y?`${y.name} (${y.tattoo||`No ID`})`:`Unknown`)} &times; ${M(C?`${C.name} (${C.tattoo||`No ID`})`:`Unknown`)}</dd></div>
            </dl>
          </div>

          <div class="sub-card">
            <div class="sub-card-title">Coat Color Genetics, Carriers &amp; COI Summary</div>
            <dl class="kv-list">
              <div><dt>Genotype String</dt><dd><code class="mono">${M(w||`Not recorded`)}</code></dd></div>
              ${e.rufusLevel?`<div><dt>Rufus Intensity</dt><dd>${M(e.rufusLevel)}</dd></div>`:``}
              <div><dt>Confirmed Carrier Of</dt><dd>${M(D.confirmed.length>0?D.confirmed.join(`, `):`None recorded`)}</dd></div>
              <div><dt>Suspected Carrier Of</dt><dd>${M(D.suspected.length>0?D.suspected.join(`, `):`None recorded`)}</dd></div>
              <div><dt>Cleared (Non-Carrier Of)</dt><dd>${M(k.cleared.length>0||k.genotypeCleared.length>0?[...k.cleared.map(e=>`${e.trait} (${E(e)})`),...k.genotypeCleared.map(e=>`${e.trait} (Homozygous ${e.pair})`)].join(`; `):`None recorded`)}</dd></div>
              <div><dt>Lineage Potential Carriers</dt><dd>${M(k.lineagePotential.length>0?k.lineagePotential.map(e=>`${e.trait} (via ${e.viaBranches.join(`/`)})`).join(`; `):k.blockedBranches.length>0?`None open (${k.blockedBranches.map(e=>`${e.trait} cleared on ${e.branch} line by ${e.clearedByName}`).join(`; `)})`:`None from known pedigree`)}</dd></div>
              <div><dt>Wright COI</dt><dd class="mono">${m.coiPercent.toFixed(2)}% &mdash; ${M(m.risk.label)}</dd></div>
              <div><dt>COI Guidance</dt><dd>${M(m.risk.guidance)}</dd></div>
            </dl>
            ${e.genotype.length>0?`<table class="data-table compact" style="margin-top:8px;">
                    <thead><tr><th>Locus</th><th>Allele 1</th><th>Allele 2</th></tr></thead>
                    <tbody>
                      ${e.genotype.map(e=>`<tr>
                            <td class="mono"><strong>${M(e.locus)}</strong></td>
                            <td class="mono">${M(e.allele1)}</td>
                            <td class="mono">${M(e.allele2)}</td>
                          </tr>`).join(``)}
                    </tbody>
                  </table>`:``}
            <p class="small muted" style="margin-top:8px;">Notice: Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified &mdash; recorded values reflect breeder notes rather than verified formulas).</p>
          </div>
        </div>

        ${d.includeShowsAndKinship?`<div class="sub-card">
                <div class="sub-card-title">Direct Offspring (${v.directOffspring.length})</div>
                ${v.directOffspring.length===0?`<p class="empty-msg">No recorded offspring in this species herd.</p>`:`<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Offspring Name</th>
                            <th>ID</th>
                            <th>Relationship / Mate</th>
                            <th>DOB</th>
                            <th>Herd Status</th>
                            <th>Titles / Reg #</th>
                          </tr>
                        </thead>
                        <tbody>${I(v.directOffspring,!0)}</tbody>
                      </table>`}
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Related Animals Still Within the Herd (${v.inHerdRelatives.length})</div>
                ${v.inHerdRelatives.length===0?`<p class="empty-msg">No active/in-herd parents, siblings, or extended relatives recorded.</p>`:`<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Relative Name</th>
                            <th>ID</th>
                            <th>Relationship</th>
                            <th>DOB</th>
                            <th>Herd Status</th>
                            <th>Titles / Reg #</th>
                          </tr>
                        </thead>
                        <tbody>${I(v.inHerdRelatives,!1)}</tbody>
                      </table>`}
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Noteworthy &amp; Titled Relatives Across Lineage (${v.noteworthyRelatives.length})</div>
                ${v.noteworthyRelatives.length===0?`<p class="empty-msg">No Grand Champions or Show Leg winners recorded among ancestors, siblings, or offspring.</p>`:`<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Titled Relative</th>
                            <th>ID</th>
                            <th>Relationship</th>
                            <th>DOB</th>
                            <th>Current / Historical Status</th>
                            <th>Accomplishments</th>
                          </tr>
                        </thead>
                        <tbody>${I(v.noteworthyRelatives,!1)}</tbody>
                      </table>`}
              </div>`:``}
      </div>
        ${d.includeHealthAndLitters?`<div class="binder-sheet">
            <div class="sheet-banner">
              <div>
                <div class="sheet-kicker">DOSSIER #${i} &middot; HEALTH, WEIGHTS &amp; ${M(b.birthEventLabel.toUpperCase())} HISTORY</div>
                <h3 class="sheet-title">${M(e.name)}${e.tattoo?` <span class="mono muted">(${M(e.tattoo)})</span>`:``}</h3>
              </div>
              <div class="sheet-meta-right">
                <div><strong>Care Logs:</strong> <span class="mono">${l.length}</span> &middot; <strong>Litters:</strong> <span class="mono">${f.length}</span></div>
              </div>
            </div>

            <div class="sub-card">
              <div class="sub-card-title">Medical, Health, Weight &amp; Care History (${l.length})</div>
              ${l.length===0?`<p class="empty-msg">No medical, weight, palpation, or care history entries logged for this animal.</p>`:`<table class="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Log Type</th>
                          <th>Title / Treatment</th>
                          <th>Weight</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${l.map(e=>`<tr>
                              <td class="mono">${M(r(e.dateIso))}</td>
                              <td><strong>${M(e.type)}</strong>${e.showLegEarned?` (Leg)`:``}</td>
                              <td>${M(e.title||`—`)}</td>
                              <td class="mono">${e.weightGrams>0?M(u(e.weightGrams,S)):`—`}</td>
                              <td>${e.notes?N(e.notes):`—`}</td>
                            </tr>`).join(``)}
                      </tbody>
                    </table>`}
            </div>

            <div class="sub-card">
              <div class="sub-card-title">${M(b.birthEventLabel)}s, Pairings &amp; Litter Records (${f.length})</div>
              ${f.length===0?`<p class="empty-msg">No ${M(b.birthEventLabel.toLowerCase())} or breeding pairings recorded as ${M(b.maleLabel)} or ${M(b.femaleLabel)}.</p>`:`<table class="data-table">
                      <thead>
                        <tr>
                          <th>Role &amp; Mate</th>
                          <th>Bred Date</th>
                          <th>Due / Actual Birth</th>
                          <th>Status</th>
                          <th>Outcome Counts</th>
                          <th>Proj. COI</th>
                          <th>Breeding Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${f.map(t=>{let n=t.sireId===e.id,i=n?t.damId?H.get(t.damId):void 0:t.sireId?H.get(t.sireId):void 0,o=i?`${i.name}${i.tattoo?` (${i.tattoo})`:``}`:n?t.damName||`Unknown Dam`:t.sireName||`Unknown Sire`,s=n?`As ${b.maleLabel} × `:`As ${b.femaleLabel} × `,c=[`Live: ${t.liveCount}`,`Still: ${t.stillbornCount}`,t.fosteredCount?`Fost: ${t.fosteredCount}`:``,`Weaned: ${t.weanedCount}`].filter(Boolean).join(` · `);return`<tr>
                              <td><strong>${M(s+o)}</strong></td>
                              <td class="mono">${M(r(t.bredDateIso))}</td>
                              <td class="mono">Due ${M(r(t.expectedDueDateIso))}${t.actualBirthDateIso?`<br />Born ${M(r(t.actualBirthDateIso))}`:``}</td>
                              <td>${M(a(t.status,b))}</td>
                              <td class="mono">${M(c)}</td>
                              <td class="mono">${t.projectedCoiPercent.toFixed(2)}%</td>
                              <td>${t.notes?N(t.notes):`—`}</td>
                            </tr>`}).join(``)}
                      </tbody>
                    </table>`}
            </div>
          </div>`:``}
        ${d.includeShowsAndKinship||d.includePhotos||(n=e.notes)!=null&&n.trim()?`<div class="binder-sheet">
              <div class="sheet-banner">
                <div>
                  <div class="sheet-kicker">DOSSIER #${i} &middot; SHOWS, PHOTOS &amp; SUPPLEMENTAL NOTES</div>
                  <h3 class="sheet-title">${M(e.name)}${e.tattoo?` <span class="mono muted">(${M(e.tattoo)})</span>`:``}</h3>
                </div>
                <div class="sheet-meta-right">
                  <div><strong>Reg #:</strong> <span class="mono">${M(e.registrationNumber||`Unregistered`)}</span></div>
                  <div><strong>GC #:</strong> <span class="mono">${M(e.grandChampionNumber||`—`)}</span> &middot; <strong>Legs:</strong> <span class="mono">${j.effectiveLegs}</span></div>
                </div>
              </div>

              ${d.includeShowsAndKinship?`<div class="sub-card">
                      <div class="sub-card-title">Show Winnings, Show Legs &amp; E-Leg Vault</div>
                      <div class="reg-summary-bar">
                        <span><strong>Registration #:</strong> <span class="mono">${M(e.registrationNumber||`Unregistered`)}</span></span>
                        <span><strong>GC Progress:</strong> <span class="mono">${M(j.gcProgress.statusLabel)}</span></span>
                        ${j.awardsSummaryText?`<span><strong>Awards:</strong> <span class="mono">${M(j.awardsSummaryText)}</span></span>`:``}
                        ${j.totalPoints>0?`<span><strong>Points:</strong> <span class="mono">${j.totalPoints}</span></span>`:``}
                      </div>
                      ${A.length===0&&p.length===0?`<p class="empty-msg">No show events or show leg winnings recorded yet.</p>`:`<table class="data-table compact">
                              <thead>
                                <tr>
                                  <th>Date</th>
                                  <th>Show / Event</th>
                                  <th>Placement &amp; Awards</th>
                                  <th>Legs / Pts</th>
                                  <th>Judge &amp; Notes</th>
                                </tr>
                              </thead>
                              <tbody>
                                ${p.map(t=>{var n;let i=((n=t.results)==null?[]:n).find(t=>t.animalId===e.id),a=[i!=null&&i.classPlacement?M(i.classPlacement):``,i&&i.awards.length>0?`<strong>${M(i.awards.join(`, `))}</strong>`:``].filter(Boolean),o=[i&&i.legsEarned>0?`${i.legsEarned} Leg${i.legsEarned===1?``:`s`}`:``,i!=null&&i.pointsEarned&&i.pointsEarned>0?`${i.pointsEarned} pts`:``,i!=null&&i.legCertificateNumber?`Cert #${i.legCertificateNumber}`:``].filter(Boolean),s=[i!=null&&i.judgeName?`Judge: ${M(i.judgeName)}`:``,i!=null&&i.judgeNotes?N(i.judgeNotes):``,!(i!=null&&i.judgeNotes)&&t.notes?N(t.notes):``].filter(Boolean);return`<tr>
                                      <td class="mono">${M(r(t.eventDateIso))}</td>
                                      <td><strong>${M(t.name)}</strong><div class="muted small">${M([t.sanctioningBody,t.location].filter(Boolean).join(` · `)||`—`)}</div></td>
                                      <td>${a.length>0?a.join(` &middot; `):`Entered on roster`}</td>
                                      <td class="mono">${o.length>0?M(o.join(` · `)):`—`}</td>
                                      <td>${s.length>0?s.join(`<br />`):`—`}</td>
                                    </tr>`}).join(``)}
                                ${A.map(e=>`<tr>
                                      <td class="mono">${M(r(e.dateIso))}</td>
                                      <td><strong>${M(e.title||`Show / Leg Log`)}</strong><div class="muted small">Care Log Entry</div></td>
                                      <td>${e.showLegEarned?`<strong>Leg Earned</strong>`:`Show Log`}</td>
                                      <td class="mono">${e.showLegEarned?`1 Leg`:`—`}</td>
                                      <td>${e.notes?N(e.notes):`—`}</td>
                                    </tr>`).join(``)}
                              </tbody>
                            </table>`}
                      ${j.eLegAttachments.length>0?d.includePhotos?`<div class="photo-grid" style="margin-top:8px;">
                                ${j.eLegAttachments.map((t,n)=>{let i=x(t.dataUrl||t.thumbnailDataUrl);return`<figure class="photo-card">
                                      ${i?`<img src="${i}" alt="${M(t.caption||`${e.name} E-Leg ${n+1}`)}" />`:``}
                                      <figcaption>
                                        <div class="photo-label">E-Leg #${n+1} &middot; ${M(t.showName)} (${M(r(t.eventDateIso))})</div>
                                        <div class="photo-caption">${t.legCertificateNumber?`Cert #${M(t.legCertificateNumber)} &middot; `:``}${t.caption?M(t.caption):M(t.fileName)}</div>
                                      </figcaption>
                                    </figure>`}).join(``)}
                              </div>`:`<p class="empty-msg" style="margin-top:6px;">${j.eLegAttachments.length} E-Leg certificate photo(s) attached (image rendering disabled by preview setting).</p>`:``}
                    </div>`:``}

              <div class="sub-card">
                <div class="sub-card-title">Uploaded Photographs &amp; Photo Notes (${o.length})</div>
                ${o.length===0?`<p class="empty-msg">No uploaded photographs attached to this animal.</p>`:d.includePhotos?`<div class="photo-grid">
                        ${o.map((t,n)=>{let r=x(t.dataUrl);return`<figure class="photo-card">
                              ${r?`<img src="${r}" alt="${M(t.caption||`${e.name} photo ${n+1}`)}" />`:``}
                              <figcaption>
                                <div class="photo-label">Photo #${n+1}${t.isPrimary?` (Primary Cover)`:``}${t.originalFileName?` &middot; <span class="mono">${M(t.originalFileName)}</span>`:``}</div>
                                <div class="photo-caption">${t.caption?N(t.caption):`<span class="muted">No photo notes entered.</span>`}</div>
                              </figcaption>
                            </figure>`}).join(``)}
                      </div>`:`<p class="empty-msg">Image rendering disabled by preview setting (${o.length} photo caption${o.length===1?``:`s`} summarized): ${M(o.map((e,t)=>`#${t+1}${e.caption?`: ${e.caption}`:``}`).join(` | `))}</p>`}
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Additional / General Profile Notes</div>
                <div class="prose-note">${e.notes&&e.notes.trim()?N(e.notes.trim()):`<span class="muted">No additional general notes recorded on this animal&rsquo;s profile.</span>`}</div>
              </div>
            </div>`:``}
      </article>`}).join(`
`),de=X.length===0?`<section class="binder-page">
          <div class="sub-card">
            <div class="sub-card-title">No Animal Dossiers Selected</div>
            <p class="empty-msg">
              There are currently no ${d.includeArchived?``:`active `}${M(b.name)} animals in the selected binder scope.
              ${!d.includeArchived&&Y.length>0?`Enable <strong>Include Archived / Sold / Deceased</strong> in the Binder toolbar to print ${Y.length} historical animal record${Y.length===1?``:`s`}.`:``}
            </p>
          </div>
        </section>`:``;return o({title:`${M(z)} - ${M(b.name)} Binder`,styles:`
  @page { size: letter portrait; margin: 12mm; }
  :root, html, body {
    color-scheme: light only;
    background: #ffffff;
    background-color: #ffffff;
    color: ${j.ink};
    margin: 0;
    padding: 0;
  }
  body {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 11.5px;
    line-height: 1.42;
    padding: 16px;
  }
  * { box-sizing: border-box; }
  .mono { font-family: "Courier New", Courier, monospace; font-variant-numeric: tabular-nums; }
  .muted { color: ${j.mutedInk}; }
  .small { font-size: 10px; }

  .binder-page, .binder-sheet {
    background: #ffffff;
    background-color: #ffffff;
    page-break-after: always;
    break-after: page;
    padding-bottom: 10px;
  }
  .binder-sheet:last-child, .animal-dossier:last-child .binder-sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  /* Cover Page */
  .cover-page {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 9.3in;
    border: 2px solid ${j.border};
    padding: 24px 26px;
    background: #ffffff;
  }
  .cover-eyebrow {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5px;
    letter-spacing: 0.14em;
    font-weight: bold;
    color: ${j.accent};
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .cover-title {
    font-size: 30px;
    line-height: 1.15;
    margin: 0 0 8px 0;
    color: ${j.primary};
    border-bottom: 2.5px solid ${j.primary};
    padding-bottom: 10px;
  }
  .cover-subtitle {
    font-size: 12.5px;
    color: ${j.mutedInk};
    margin: 10px 0 0 0;
    max-width: 660px;
  }
  .cover-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin: 18px 0;
  }
  .info-box, .sub-card, .certification-box {
    background: #ffffff;
    background-color: #ffffff;
    border: 1px solid ${j.hairline};
    border-top: 2.5px solid ${j.primary};
    padding: 10px 12px;
    margin-bottom: 10px;
    break-inside: avoid;
  }
  .certification-box {
    border-top: 2.5px solid ${j.accent};
    margin-top: 8px;
  }
  .box-title, .sub-card-title {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    font-weight: bold;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: ${j.primary};
    border-bottom: 1px solid ${j.hairline};
    padding-bottom: 4px;
    margin-bottom: 8px;
  }
  .kv-list {
    margin: 0;
    padding: 0;
  }
  .kv-list > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 3px 0;
    border-bottom: 1px dotted ${j.hairline};
    font-size: 11px;
  }
  .kv-list > div:last-child { border-bottom: none; }
  .kv-list dt { font-weight: bold; color: ${j.mutedInk}; min-width: 130px; }
  .kv-list dd { margin: 0; text-align: right; color: ${j.ink}; }

  .cert-statement { font-size: 11.5px; margin: 4px 0 10px 0; font-style: italic; }
  .cert-contact { font-size: 11px; margin: 0 0 10px 0; color: ${j.primary}; }
  .sig-grid {
    display: grid;
    grid-template-columns: 1.2fr 1.4fr 0.9fr;
    gap: 16px;
    margin-top: 18px;
  }
  .sig-buyer { margin-top: 22px; }
  .sig-field { display: flex; flex-direction: column; }
  .sig-line {
    border-bottom: 1px solid ${j.ink};
    height: 22px;
    margin-bottom: 4px;
  }
  .sig-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    color: ${j.mutedInk};
  }
  .page-foot {
    display: flex;
    justify-content: space-between;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    color: ${j.mutedInk};
    border-top: 1px solid ${j.hairline};
    padding-top: 6px;
    margin-top: 10px;
  }

  /* Sheet Headers & Layout */
  .sheet-banner {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    border-bottom: 2px solid ${j.primary};
    padding-bottom: 6px;
    margin-bottom: 10px;
  }
  .sheet-kicker {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    letter-spacing: 0.1em;
    font-weight: bold;
    color: ${j.accent};
    text-transform: uppercase;
  }
  .sheet-title {
    font-size: 19px;
    margin: 2px 0 0 0;
    color: ${j.primary};
  }
  .sheet-meta-right {
    text-align: right;
    font-size: 10.5px;
    color: ${j.mutedInk};
    white-space: nowrap;
  }
  .two-col-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  /* Subject Strip & Pedigree Table */
  .subject-strip {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid ${j.hairline};
    border-left: 3.5px solid ${j.primary};
    background: #ffffff;
    padding: 8px 10px;
    margin-bottom: 10px;
  }
  .subject-thumb {
    width: 68px;
    height: 68px;
    object-fit: cover;
    border: 1px solid ${j.hairline};
    border-radius: 4px;
    flex-shrink: 0;
  }
  .subject-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    font-size: 11px;
    flex: 1;
  }
  table.ped-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    background: #ffffff;
    margin-bottom: 10px;
  }
  table.ped-table th {
    background: #ffffff;
    color: ${j.primary};
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10px;
    text-align: left;
    padding: 4px 6px;
    border: 1px solid ${j.hairline};
    border-bottom: 2px solid ${j.primary};
  }
  td.ped-cell {
    background: #ffffff;
    border: 1px solid ${j.hairline};
    padding: 4px 6px;
    vertical-align: middle;
    font-size: 10px;
    line-height: 1.25;
    word-break: break-word;
  }
  td.ped-sire { border-left: 3px solid ${j.male}; }
  td.ped-dam { border-left: 3px solid ${j.female}; }
  td.ped-empty { color: ${j.mutedInk}; font-style: italic; }
  table.ped-compact td.ped-cell { padding: 2px 4px; font-size: 8.5px; line-height: 1.15; }
  .ped-name { font-weight: bold; color: ${j.ink}; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 9px; color: ${j.mutedInk}; }
  .ped-reg { color: ${j.accent}; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 8.5px; color: ${j.primary}; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 8.2px; font-weight: bold; color: ${j.accent}; margin-top: 1.5px; line-height: 1.15; }

  /* Data Tables */
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    background: #ffffff;
    font-size: 10.5px;
  }
  table.data-table.compact { font-size: 10px; }
  table.data-table th {
    background: #ffffff;
    color: ${j.primary};
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    text-align: left;
    padding: 5px 6px;
    border-bottom: 1.5px solid ${j.primary};
    border-top: 1px solid ${j.hairline};
  }
  table.data-table td {
    background: #ffffff;
    padding: 5px 6px;
    border-bottom: 1px solid ${j.hairline};
    vertical-align: top;
  }
  .reg-summary-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    font-size: 11px;
    padding-bottom: 6px;
    margin-bottom: 6px;
    border-bottom: 1px solid ${j.hairline};
  }
  .prose-note {
    font-size: 11px;
    line-height: 1.5;
    padding: 4px 2px;
    white-space: normal;
    word-break: break-word;
  }
  .empty-msg {
    font-size: 10.5px;
    color: ${j.mutedInk};
    font-style: italic;
    margin: 2px 0;
  }

  /* Photo Gallery Grid */
  .photo-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .photo-card {
    margin: 0;
    border: 1px solid ${j.hairline};
    background: #ffffff;
    padding: 6px;
    break-inside: avoid;
  }
  .photo-card img {
    width: 100%;
    height: 165px;
    object-fit: contain;
    background: #ffffff;
    border-bottom: 1px solid ${j.hairline};
    margin-bottom: 5px;
  }
  .photo-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5px;
    font-weight: bold;
    color: ${j.primary};
    margin-bottom: 2px;
  }
  .photo-caption {
    font-size: 10.5px;
    color: ${j.ink};
    word-break: break-word;
  }

  @media print {
    :root, html, body, .binder-page, .binder-sheet, .cover-page, .info-box, .sub-card, .certification-box, .subject-strip, table.ped-table, table.ped-table th, td.ped-cell, table.data-table, table.data-table th, table.data-table td, .photo-card, .photo-card img {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      box-shadow: none !important;
    }
    ${j.mode===`ink_saver`?`:root, html, body, * {
             color: #000000 !important;
             -webkit-print-color-adjust: economy !important;
             print-color-adjust: economy !important;
           }`:`* {
             -webkit-print-color-adjust: exact;
             print-color-adjust: exact;
           }`}
  }
`,body:`
  ${se}
  ${le}
  ${ue||de}
`,metaTags:[`<meta name="color-scheme" content="light only" />`,`${j.mode===`color`?`<meta name="workspace-preserve-accent-ink" content="true" />`:``}`]})}export{F as a,B as i,I as n,j as o,ne as r,L as t};