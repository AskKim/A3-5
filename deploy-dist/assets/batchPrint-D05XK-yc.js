import{s as e}from"./carrierGenetics-BreocTTr.js";import{At as t,D as n,F as r,Hn as i,Ht as a,It as o,Mt as s,Nn as c,O as l,Rn as u,j as d,jt as f,o as p,zn as m}from"./domain-foundations-DPfP4iwK.js";import{D as h,T as g,_}from"./sanitization-CNFUyCVG.js";import"./inputSanitization-BqOnCaOx.js";import{o as v,yt as y}from"./index-CuGBeH7P.js";var b=[{id:`cage_cards`,label:`Cage / Kennel Cards (8-Up)`,shortLabel:`Cage Cards (8-Up)`,description:`8 kennel/hutch cards per Letter page (2×4 grid) with optional scannable QR profile codes.`,itemsPerPage:8,supportsGenerations:!1,supportsCutLines:!0,supportsPaperMode:!1,supportsBreederFooter:!1,supportsQrCode:!0,prefersFullResPhotos:!1},{id:`mini_pedigree_4up`,label:`1/4-Page Mini Pedigrees (4-Up)`,shortLabel:`4-Up Mini Sheets`,description:`4 compact 3-generation pedigrees per landscape sheet for auctions & sale folders.`,itemsPerPage:4,supportsGenerations:!1,supportsCutLines:!0,supportsPaperMode:!1,supportsBreederFooter:!0,supportsQrCode:!1,prefersFullResPhotos:!1},{id:`photo_cards_4x6`,label:`3-Gen 4×6 Photo Cards`,shortLabel:`4×6 Photo Cards`,description:`Portrait + 3-generation pedigree cards sized 6"×4" (2-up Letter or direct 4×6).`,itemsPerPage:2,supportsGenerations:!1,supportsCutLines:!0,supportsPaperMode:!0,supportsBreederFooter:!0,supportsQrCode:!1,prefersFullResPhotos:!0},{id:`stacked_pedigrees`,label:`Stacked Formal Pedigrees (1-Up)`,shortLabel:`Stacked Pedigrees`,description:`Full formal multi-generation pedigrees (3–6G), one landscape page per animal.`,itemsPerPage:1,supportsGenerations:!0,supportsCutLines:!1,supportsPaperMode:!1,supportsBreederFooter:!0,supportsQrCode:!1,prefersFullResPhotos:!0}];function x(e){var t;return(t=b.find(t=>t.id===e))==null?b[0]:t}function S(e,t){var n,r,i,a,o,s,c,l,u,d;let f=e.defaultGenerations===4||e.defaultGenerations===5||e.defaultGenerations===6?e.defaultGenerations:3;return{layout:(n=t==null?void 0:t.layout)==null?`cage_cards`:n,generations:(r=t==null?void 0:t.generations)==null?f:r,includePhotos:(i=t==null?void 0:t.includePhotos)==null||i,showWeights:(a=t==null?void 0:t.showWeights)==null||a,showGenotypes:(o=t==null?void 0:t.showGenotypes)!=null&&o,showBreederFooter:(s=t==null?void 0:t.showBreederFooter)==null||s,breederContactLine:(c=t==null?void 0:t.breederContactLine)==null?``:c,includeCutLines:(l=t==null?void 0:t.includeCutLines)==null||l,includeQrCodes:(u=t==null?void 0:t.includeQrCodes)==null||u,photoCardPaperMode:(d=t==null?void 0:t.photoCardPaperMode)==null?`letter_2up`:d}}function C(e,t){let n=Math.max(0,Math.floor(e));return n===0?0:t.layout===`cage_cards`?Math.ceil(n/8):t.layout===`mini_pedigree_4up`?Math.ceil(n/4):t.layout===`photo_cards_4x6`?t.photoCardPaperMode===`photo_4x6`?n:Math.ceil(n/2):n}function w(e,t,n,r){if(e.length===0)return[];let i=new Set(e),o=new Set,s=[];for(let e of t)i.has(e.id)&&!o.has(e.id)&&a(e.species,r)&&(o.add(e.id),s.push(e));if(s.length<i.size){let t=new Map;for(let e of n)a(e.species,r)&&t.set(e.id,e);for(let n of e){if(o.has(n))continue;let e=t.get(n);e&&(o.add(n),s.push(e))}}return s}function T(e,t,n,r,a){let o=(e||``).trim(),s=!o||o.toLowerCase()===`my workspace`?`pedigree`:h(o,`pedigree`),c=h(t,`species`),l=n===`cage_cards`?`cage-cards`:n===`mini_pedigree_4up`?`mini-pedigrees-4up`:n===`photo_cards_4x6`?`photo-cards-4x6`:`stacked-pedigrees`,u=a||i();return`${s}-${c}-${l}-${Math.max(0,Math.floor(r))}-${u}.htm`}function E(e,t){let n=Math.max(1,t),r=[];for(let t=0;t<e.length;t+=n)r.push(e.slice(t,t+n));return r}function D(e){return _(e)}function O(e,t,n){return!t||!n?``:g(n[e])}function k(e,t,n){return!n||!e||e<=0?``:s(e,t)}function A(t){let{subject:r,herdById:i,sp:a,weightUnit:o,showWeights:s,showGenotypes:c,density:l}=t,u=n(r,i,3,a),d=new Map;for(let e of u)d.set(`${e.generation}:${e.slotIndex}`,e);let f=!!r.rufusLevel,m=c?r.genotypeRaw||p(r.genotype):``;c&&m&&(f=!0);let h=(t,n,r)=>{let u=d.get(`${t}:${n}`),m=u==null?void 0:u.animal,h=n%2==0?a.maleLabel:a.femaleLabel;if(!m)return`<td rowspan="${r}" class="ped-cell ped-empty"><span class="ped-unk">${D(h)} &mdash; Unknown</span></td>`;let g=c?m.genotypeRaw||p(m.genotype):``;c&&g&&t<=2&&(f=!0);let _=[];m.tattoo&&_.push(D(m.tattoo)),m.variety&&(l===`photo4x6`||t<=2)&&_.push(D(m.variety));let v=k(m.weightGrams,o,s);v&&t<=2&&_.push(D(v)),m.registrationNumber&&t<=2?_.push(`Reg ${D(m.registrationNumber)}`):m.grandChampionNumber&&t<=2&&_.push(`GC ${D(m.grandChampionNumber)}`);let y=t<=2?e(m,{herdById:i,includeCleared:!1,ultraCompact:!0,maxItemsPerGroup:2}):``;return`<td rowspan="${r}" class="ped-cell ${n%2==0?`ped-sire`:`ped-dam`}">
      <div class="ped-name">${D(m.name)}</div>
      ${_.length>0?`<div class="ped-meta">${_.join(` &middot; `)}</div>`:``}
      ${c&&t<=2&&g?`<div class="ped-geno">${D(g)}</div>`:``}
      ${y?`<div class="ped-carrier">${D(y)}</div>`:``}
    </td>`},g=[];for(let e=0;e<8;e++){let t=[];for(let n=1;n<=3;n++){let r=1<<3-n;e%r===0&&t.push(h(n,Math.floor(e/r),r))}g.push(`<tr>${t.join(``)}</tr>`)}return{tableHtml:`<table class="ped-table ped-${l}">
    <thead>
      <tr>
        <th>Parents (G1)</th>
        <th>Grandparents (G2)</th>
        <th>Great-Grandparents (G3)</th>
      </tr>
    </thead>
    <tbody>${g.join(``)}</tbody>
  </table>`,hasGenotypeOrRufus:f}}function j(n){let{subjects:i,herdById:a,sp:s,settings:c,weightUnit:l,options:u,photoDataUrlByAnimalId:d,appBaseUrl:m}=n,h=o(s.name),g=E(i,8),_=u.includeCutLines?`with-cut-lines`:`no-cut-lines`,b=g.map((n,r)=>{let i=n.map(n=>{let r=n.sireId?a.get(n.sireId):void 0,i=n.damId?a.get(n.damId):void 0,o=O(n.id,u.includePhotos,d),g=u.includeQrCodes&&m?v(m,n):``,b=g?y(g,{sizePx:66,quietZone:2,ariaLabel:`QR code to open ${n.name||n.tattoo||`animal`} profile`,className:`cage-qr-svg`}):``,x=u.showGenotypes?n.genotypeRaw||p(n.genotype):``,S=e(n,{herdById:a,includeCleared:!1,ultraCompact:!0,maxItemsPerGroup:2}),C=k(n.weightGrams,l,u.showWeights),w=[n.registrationNumber?`Reg: ${D(n.registrationNumber)}`:``,n.grandChampionNumber?`GC: ${D(n.grandChampionNumber)}`:``,n.legsCount>0?`Legs: ${n.legsCount}`:``].filter(Boolean),T=[C?`Wt: ${D(C)}`:``,...w,x?`${D(x)} (genetics in dev)`:``].filter(Boolean);return`<article class="cage-card ${_}">
            <div class="cage-top">
              <span class="cage-tattoo">${D(n.tattoo||`NO-ID`)}</span>
              <span class="cage-loc">${D(n.cageLocation||c.workspaceName||s.name)}</span>
            </div>
            <div class="cage-body">
              ${o?`<img class="cage-photo" src="${o}" alt="${D(n.name)}" />`:``}
              <div class="cage-info">
                <div class="cage-name">${D(n.name)}</div>
                <div class="cage-row">
                  <span>${D([n.breed,n.variety].filter(Boolean).join(` `)||s.name)}</span>
                  <span><strong>${D(f(n.sex,s))}</strong></span>
                </div>
                <div class="cage-row cage-sub">
                  <span>DOB: ${D(t(n.birthDateIso))}</span>
                  <span>${D(h.shortLabel)}: ${D(n.tattoo||`Unmarked`)}</span>
                </div>
                <div class="cage-parent"><strong>Sire:</strong> ${D(r?`${r.name}${r.tattoo?` (${r.tattoo})`:``}`:`Unknown`)}</div>
                <div class="cage-parent"><strong>Dam:</strong> ${D(i?`${i.name}${i.tattoo?` (${i.tattoo})`:``}`:`Unknown`)}</div>
              </div>
              ${b?`<div class="cage-qr" data-qr-url="${D(g)}">
                      ${b}
                      <span class="cage-qr-cap">Scan</span>
                    </div>`:``}
            </div>
            ${T.length>0?`<div class="cage-mono">${T.join(` &middot; `)}</div>`:``}
            ${S?`<div class="cage-carrier">${D(S)}</div>`:``}
          </article>`}).join(`
`);return`<section class="batch-page cage-page" data-page="${r+1}">
        <div class="cage-grid">
          ${i}
        </div>
      </section>`}).join(`
`),x=`Batch Cage Cards (${i.length} ${s.name}) - ${c.workspaceName||`The Free Pedigree Project`}`;return r({title:`${D(x)}`,styles:`
  @page { size: letter portrait; margin: 0.35in; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 10px; }
  .batch-page { width: 7.8in; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .cage-grid { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(4, 2.4in); gap: 0.14in; width: 100%; }
  .cage-card { box-sizing: border-box; border: 2px solid #000000; padding: 7px 9px; background: #ffffff; color: #000000; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .cage-card.with-cut-lines { outline: 1px dashed #777777; outline-offset: 4px; }
  .cage-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 1.5px solid #000000; padding-bottom: 3px; margin-bottom: 4px; }
  .cage-tattoo { font-family: "Courier New", monospace; font-size: 16px; font-weight: bold; line-height: 1.1; }
  .cage-loc { font-family: "Courier New", monospace; font-size: 10.5px; font-weight: bold; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-body { display: flex; align-items: flex-start; gap: 7px; flex: 1; min-height: 0; }
  .cage-photo { width: 54px; height: 54px; object-fit: cover; border: 1px solid #444444; border-radius: 4px; flex-shrink: 0; }
  .cage-info { flex: 1; min-width: 0; }
  .cage-name { font-size: 13px; font-weight: bold; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-row { font-size: 9.8px; margin-top: 2px; display: flex; justify-content: space-between; gap: 6px; }
  .cage-sub { color: #333333; font-family: "Courier New", monospace; font-size: 9px; }
  .cage-parent { font-size: 9.2px; margin-top: 2px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-qr { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 1px; border: 1px solid #cccccc; padding: 2px; background: #ffffff; }
  .cage-qr-svg { display: block; width: 64px; height: 64px; }
  .cage-qr-cap { font-family: "Courier New", monospace; font-size: 6.5px; font-weight: bold; letter-spacing: 0.05em; text-transform: uppercase; color: #111111; }
  .cage-mono { font-family: "Courier New", monospace; font-size: 9.2px; margin-top: 4px; border-top: 1px solid #cccccc; padding-top: 3px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cage-carrier { font-size: 8.5px; font-weight: bold; color: #5c2d13; margin-top: 2px; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  @media print {
    body { padding: 0 !important; }
    .batch-page { margin: 0 !important; }
    :root, html, body, .batch-page, .cage-card, .cage-qr {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }
`,body:`
${b}
`,metaTags:[`<meta name="color-scheme" content="light only" />`]})}function M(i){let{subjects:a,herdById:o,sp:l,settings:u,weightUnit:m,options:h,photoDataUrlByAnimalId:g}=i,_=h.generations,v=_>=5,y=d(o),b=t(c().slice(0,10)),x=(h.breederContactLine||``).trim(),S=[`<th>Parents (Gen 1)</th>`,`<th>Grandparents (Gen 2)</th>`,`<th>Great-Grandparents (Gen 3)</th>`];_>=4&&S.push(`<th>4th Generation (Gen 4)</th>`),_>=5&&S.push(`<th>5th Generation (Gen 5)</th>`),_>=6&&S.push(`<th>6th Generation (Gen 6)</th>`);let C=1<<_,w=a.map((r,i)=>{let c=n(r,o,_,l),d=y.calculateAnimalCoi(r),w=new Map;for(let e of c)w.set(`${e.generation}:${e.slotIndex}`,e);let T=!1,E=(n,r,i)=>{let a=w.get(`${n}:${r}`),c=a==null?void 0:a.animal,u=r%2==0?l.maleLabel:l.femaleLabel;if(!c)return`<td rowspan="${i}" class="cell empty">
            <div class="role">${D(u)} &mdash; Unknown</div>
          </td>`;let d=h.showGenotypes?c.genotypeRaw||p(c.genotype):``;h.showGenotypes&&!v&&d&&(T=!0);let f=e(c,{herdById:o,includeCleared:!0,ultraCompact:v,maxItemsPerGroup:v?2:4}),g=[c.tattoo?`ID: ${D(c.tattoo)}`:``,!v&&c.variety?D(c.variety):``,h.showWeights&&!v&&c.weightGrams>0?D(s(c.weightGrams,m)):``].filter(Boolean),_=[c.registrationNumber?`Reg: ${D(c.registrationNumber)}`:``,c.grandChampionNumber?`GC: ${D(c.grandChampionNumber)}`:``,c.legsCount>0?`Legs: ${c.legsCount}`:``].filter(Boolean);return`<td rowspan="${i}" class="cell ${r%2==0?`sire`:`dam`}">
          <div class="name">${D(c.name)}</div>
          ${g.length?`<div class="meta">${g.join(` &middot; `)}</div>`:``}
          ${!v&&c.birthDateIso?`<div class="meta">DOB: ${D(t(c.birthDateIso))}</div>`:``}
          ${!v&&_.length?`<div class="meta">${_.join(` &middot; `)}</div>`:``}
          ${h.showGenotypes&&!v&&d?`<div class="geno">${D(d)}</div>`:``}
          ${f?`<div class="carrier">${D(f)}</div>`:``}
        </td>`},k=[];for(let e=0;e<C;e++){let t=[];for(let n=1;n<=_;n++){let r=1<<_-n;e%r===0&&t.push(E(n,Math.floor(e/r),r))}k.push(`<tr>${t.join(``)}</tr>`)}let A=h.showGenotypes?r.genotypeRaw||p(r.genotype):``,j=e(r,{herdById:o,includeLineage:!0,includeCleared:!0}),M=O(r.id,h.includePhotos,g),N=h.showGenotypes&&(!!A||T)||!!r.rufusLevel;return`<section class="batch-page ped-page" data-page="${i+1}">
        <div class="header">
          <div>
            <div class="workspace-title">${D(u.workspaceName||`The Free Pedigree Project`)}</div>
            <div class="sub-title">Official ${_}-Generation ${D(r.species)} Pedigree Certificate${u.breederName?` &middot; Breeder: ${D(u.breederName)}`:``}</div>
          </div>
          <div class="sub-title">Page ${i+1} of ${a.length} &middot; Generated ${D(b)} &middot; Wright COI: ${d.coiPercent.toFixed(2)}% (${D(d.risk.label)})</div>
        </div>

        <div class="subject-wrap">
          ${M?`<img class="subject-photo" src="${M}" alt="${D(r.name)}" />`:``}
          <div class="subject-box">
            <div><strong>Name:</strong> ${D(r.name)}</div>
            <div><strong>Tattoo / ID:</strong> ${D(r.tattoo||`Unmarked`)}</div>
            <div><strong>Breed &amp; Variety:</strong> ${D(r.breed)} ${D(r.variety)}</div>
            <div><strong>Sex:</strong> ${D(f(r.sex,l))}</div>
            <div><strong>DOB:</strong> ${D(t(r.birthDateIso))}</div>
            ${h.showWeights?`<div><strong>Weight:</strong> ${D(s(r.weightGrams,m))}</div>`:``}
            ${r.registrationNumber?`<div><strong>Reg #:</strong> ${D(r.registrationNumber)}</div>`:``}
            ${r.grandChampionNumber?`<div><strong>GC #:</strong> ${D(r.grandChampionNumber)}</div>`:``}
            ${r.legsCount>0?`<div><strong>Legs:</strong> ${r.legsCount}</div>`:``}
            ${r.rufusLevel?`<div><strong>Rufus Intensity:</strong> ${D(r.rufusLevel)}</div>`:``}
            ${h.showGenotypes&&A?`<div><strong>Genotype:</strong> <code>${D(A)}</code></div>`:``}
            ${j?`<div><strong>Carrier Disclosures:</strong> ${D(j)}</div>`:``}
          </div>
        </div>

        <table class="pedigree">
          <thead><tr>${S.join(``)}</tr></thead>
          <tbody>${k.join(``)}</tbody>
        </table>

        ${N?`<div class="genetics-notice"><strong>Notice:</strong> Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</div>`:``}

        ${h.showBreederFooter?`<div class="footer">
                ${x?`<div class="footer-contact">${D(x)}</div>`:``}
                <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
                <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
              </div>`:``}
      </section>`}).join(`
`),T=`Stacked Pedigrees (${a.length} ${l.name}, ${_}G) - ${u.workspaceName||`The Free Pedigree Project`}`;return r({title:`${D(T)}`,styles:`
  @page { size: letter landscape; margin: ${v?`8mm`:`10mm`}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #1e241e; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: ${v?`8px`:`14px`}; }
  .batch-page { background: #ffffff; margin: 0 auto 20px auto; max-width: 10.2in; box-sizing: border-box; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2px solid #2d5a3d; padding-bottom: 6px; margin-bottom: 8px; }
  .workspace-title { font-size: 19px; font-weight: bold; color: #1e3f2a; }
  .sub-title { font-size: 11px; color: #434d42; }
  .subject-wrap { border: 1px solid #999999; padding: 8px 12px; margin-bottom: 8px; background: #ffffff; display: flex; align-items: center; gap: 14px; }
  .subject-photo { width: 76px; height: 76px; object-fit: cover; border-radius: 6px; border: 1px solid #8c8678; flex-shrink: 0; }
  .subject-box { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; flex: 1; }
  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree th { background: #ffffff; color: #1e3f2a; font-size: ${v?`9.5px`:`11.5px`}; padding: ${v?`3px 4px`:`5px 6px`}; text-align: left; border: 1px solid #2d5a3d; border-bottom: 2px solid #2d5a3d; }
  td.cell { border: 1px solid #b8b3a8; padding: ${v?`2px 4px`:`5px 7px`}; vertical-align: middle; font-size: ${v?`8.5px`:`11px`}; line-height: ${v?`1.15`:`1.3`}; word-break: break-word; background: #ffffff; }
  td.sire { border-left: 3px solid #366685; }
  td.dam { border-left: 3px solid #8c3f20; }
  td.empty { color: #555555; font-style: italic; }
  .name { font-weight: bold; font-size: ${v?`9px`:`12px`}; color: #111111; }
  .meta { color: #333333; font-family: "Courier New", monospace; font-size: ${v?`8px`:`10px`}; }
  .geno { color: #1e3f2a; font-family: "Courier New", monospace; font-size: 9.5px; margin-top: 2px; }
  .carrier { color: #6e3b1b; font-family: Arial, Helvetica, sans-serif; font-size: ${v?`7.5px`:`9px`}; font-weight: 600; margin-top: 2px; line-height: 1.15; }
  .genetics-notice { margin-top: 6px; font-size: 9.5px; color: #434d42; font-family: Arial, Helvetica, sans-serif; }
  .footer { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 5px 14px; font-size: 10.5px; color: #333333; border-top: 1px solid #cccccc; padding-top: 6px; }
  .footer-contact { width: 100%; font-size: 10px; color: #1e3f2a; font-weight: bold; }
  @media print {
    body { padding: 0 !important; }
    .batch-page { margin: 0 !important; max-width: none !important; }
    :root, html, body, .batch-page, .header, .subject-wrap, table.pedigree, table.pedigree th, td.cell, .genetics-notice, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }
`,body:`
${w}
`,metaTags:[`<meta name="color-scheme" content="light only" />`]})}function N(e){let{subjects:n,herdById:i,sp:a,settings:o,weightUnit:s,options:l,photoDataUrlByAnimalId:u}=e,m=d(i),h=E(n,4),g=l.includeCutLines?`with-cut-lines`:`no-cut-lines`,_=(l.breederContactLine||``).trim(),v=o.workspaceName||`The Free Pedigree Project`,y=h.map((e,n)=>{let r=e.map(e=>{let n=m.calculateAnimalCoi(e),r=O(e.id,l.includePhotos,u),{tableHtml:d,hasGenotypeOrRufus:h}=A({subject:e,herdById:i,sp:a,weightUnit:s,showWeights:l.showWeights,showGenotypes:l.showGenotypes,density:`mini`}),y=k(e.weightGrams,s,l.showWeights),b=[e.tattoo?`ID: ${D(e.tattoo)}`:`Unmarked`,D(f(e.sex,a)),D([e.breed,e.variety].filter(Boolean).join(` `)||a.name),e.birthDateIso?`DOB ${D(t(e.birthDateIso))}`:``,y?D(y):``,e.registrationNumber?`Reg ${D(e.registrationNumber)}`:``,e.grandChampionNumber?`GC ${D(e.grandChampionNumber)}`:``,e.legsCount>0?`${e.legsCount} Leg${e.legsCount===1?``:`s`}`:``].filter(Boolean),x=l.showGenotypes?e.genotypeRaw||p(e.genotype):``;return`<article class="mini-card ${g}">
            <div class="mini-head">
              <div class="mini-head-left">
                <span class="mini-workspace">${D(v)}</span>
                <span class="mini-kicker">&middot; 3G Mini Pedigree</span>
              </div>
              <span class="mini-coi">COI ${n.coiPercent.toFixed(1)}%</span>
            </div>

            <div class="mini-subject">
              ${r?`<img class="mini-photo" src="${r}" alt="${D(e.name)}" />`:``}
              <div class="mini-subject-text">
                <div class="mini-name">${D(e.name)}</div>
                <div class="mini-facts">${b.join(` &middot; `)}</div>
                ${l.showGenotypes&&x?`<div class="mini-geno">Geno: ${D(x)}</div>`:``}
              </div>
            </div>

            <div class="mini-table-wrap">
              ${d}
            </div>

            <div class="mini-foot">
              <span>${l.showBreederFooter?D(_||o.breederName||v):``}</span>
              <span>${h?`Genetics in dev (unverified)`:D(t(c().slice(0,10)))}</span>
            </div>
          </article>`}).join(`
`);return`<section class="batch-page mini-page" data-page="${n+1}">
        <div class="mini-grid">
          ${r}
        </div>
      </section>`}).join(`
`),b=`4-Up Mini Pedigrees (${n.length} ${a.name}) - ${v}`;return r({title:`${D(b)}`,styles:`
  @page { size: letter landscape; margin: 0.25in; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: 8px; }
  .batch-page { width: 10.5in; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .mini-grid { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(2, 3.84in); gap: 0.16in; width: 100%; }
  .mini-card { box-sizing: border-box; border: 1.5px solid #2d5a3d; padding: 6px 7px; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .mini-card.with-cut-lines { outline: 1px dashed #888888; outline-offset: 4px; }
  .mini-head { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; border-bottom: 1.5px solid #2d5a3d; padding-bottom: 2px; margin-bottom: 4px; }
  .mini-head-left { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-workspace { font-size: 10px; font-weight: bold; color: #1e3f2a; }
  .mini-kicker { font-size: 8px; color: #434d42; font-family: Arial, Helvetica, sans-serif; }
  .mini-coi { font-family: "Courier New", monospace; font-size: 8.5px; font-weight: bold; flex-shrink: 0; }
  .mini-subject { display: flex; align-items: center; gap: 7px; margin-bottom: 4px; padding: 3px 5px; border: 1px solid #bbbbbb; background: #ffffff; }
  .mini-photo { width: 38px; height: 38px; object-fit: cover; border-radius: 3px; border: 1px solid #777777; flex-shrink: 0; }
  .mini-subject-text { min-width: 0; flex: 1; }
  .mini-name { font-size: 11px; font-weight: bold; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-facts { font-family: Arial, Helvetica, sans-serif; font-size: 8px; color: #333333; line-height: 1.2; margin-top: 1px; }
  .mini-geno { font-family: "Courier New", monospace; font-size: 7.5px; color: #1e3f2a; margin-top: 1px; }
  .mini-table-wrap { flex: 1; min-height: 0; overflow: hidden; }
  table.ped-table { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.ped-table th { font-size: 7.5px; padding: 2px 4px; text-align: left; border: 1px solid #2d5a3d; color: #1e3f2a; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  td.ped-cell { border: 1px solid #c2bdb2; padding: 1.5px 3.5px; vertical-align: middle; line-height: 1.12; word-break: break-word; overflow: hidden; background: #ffffff; }
  td.ped-sire { border-left: 2.5px solid #366685; }
  td.ped-dam { border-left: 2.5px solid #8c3f20; }
  td.ped-empty { color: #666666; font-style: italic; }
  .ped-unk { font-size: 7px; }
  .ped-name { font-weight: bold; font-size: 8px; color: #111111; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 7px; color: #333333; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 6.8px; color: #1e3f2a; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 6.5px; color: #6e3b1b; font-weight: bold; }
  .mini-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-top: 3px; padding-top: 2px; border-top: 1px solid #cccccc; font-family: Arial, Helvetica, sans-serif; font-size: 7.5px; color: #444444; }
  @media print {
    body { padding: 0 !important; }
    .batch-page { margin: 0 !important; }
    :root, html, body, .batch-page, .mini-card, .mini-subject, table.ped-table, table.ped-table th, td.ped-cell {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }
`,body:`
${y}
`,metaTags:[`<meta name="color-scheme" content="light only" />`]})}function P(n){let{subjects:i,herdById:a,sp:o,settings:s,weightUnit:l,options:u,photoDataUrlByAnimalId:m}=n,h=d(a),g=u.photoCardPaperMode===`photo_4x6`,_=E(i,g?1:2),v=!g&&u.includeCutLines?`with-cut-lines`:`no-cut-lines`,y=(u.breederContactLine||``).trim(),b=s.workspaceName||`The Free Pedigree Project`,x=_.map((n,r)=>{let i=n.map(n=>{let r=h.calculateAnimalCoi(n),i=O(n.id,u.includePhotos,m),{tableHtml:d,hasGenotypeOrRufus:g}=A({subject:n,herdById:a,sp:o,weightUnit:l,showWeights:u.showWeights,showGenotypes:u.showGenotypes,density:`photo4x6`}),_=k(n.weightGrams,l,u.showWeights),x=u.showGenotypes?n.genotypeRaw||p(n.genotype):``,S=e(n,{herdById:a,includeLineage:!1,includeCleared:!0,ultraCompact:!0,maxItemsPerGroup:3}),C=(n.name||o.name||`?`).trim().charAt(0).toUpperCase()||`?`,w=u.includePhotos?i?`<img class="photo4x6-img" src="${i}" alt="${D(n.name)}" />`:`<div class="photo4x6-placeholder" aria-label="No primary photo">
                  <span class="photo4x6-monogram">${D(C)}</span>
                  <span class="photo4x6-ph-label">No Photo</span>
                </div>`:``;return`<article class="photo4x6-card ${v}">
            <div class="photo4x6-top">
              ${w}
              <div class="photo4x6-summary">
                <div class="photo4x6-kicker-row">
                  <span class="photo4x6-workspace">${D(b)} &middot; ${D(o.name)} 3-Gen Card</span>
                  <span class="photo4x6-coi">COI ${r.coiPercent.toFixed(2)}%</span>
                </div>
                <div class="photo4x6-title-row">
                  <span class="photo4x6-name">${D(n.name)}</span>
                  <span class="photo4x6-tattoo">${D(n.tattoo||`UNMARKED`)}</span>
                </div>
                <div class="photo4x6-grid">
                  <div><strong>Breed/Var:</strong> ${D([n.breed,n.variety].filter(Boolean).join(` `)||`—`)}</div>
                  <div><strong>Sex:</strong> ${D(f(n.sex,o))}</div>
                  <div><strong>DOB:</strong> ${D(t(n.birthDateIso))}</div>
                  ${_?`<div><strong>Weight:</strong> ${D(_)}</div>`:``}
                  ${n.cageLocation?`<div><strong>Cage/Pen:</strong> ${D(n.cageLocation)}</div>`:``}
                  ${n.registrationNumber?`<div><strong>Reg #:</strong> ${D(n.registrationNumber)}</div>`:``}
                  ${n.grandChampionNumber?`<div><strong>GC #:</strong> ${D(n.grandChampionNumber)}</div>`:``}
                  ${n.legsCount>0?`<div><strong>Show Legs:</strong> ${n.legsCount}</div>`:``}
                </div>
                ${u.showGenotypes&&x?`<div class="photo4x6-geno"><strong>Genotype:</strong> ${D(x)}</div>`:``}
                ${S?`<div class="photo4x6-carrier">${D(S)}</div>`:``}
              </div>
            </div>

            <div class="photo4x6-ped">
              ${d}
            </div>

            <div class="photo4x6-foot">
              <span>${u.showBreederFooter?D(y||(s.breederName?`Breeder: ${s.breederName}`:b)):``}</span>
              <span>${g?`Color genetics under dev (unverified)`:`4×6 Pedigree Card · ${D(t(c().slice(0,10)))}`}</span>
            </div>
          </article>`}).join(`
`);return`<section class="batch-page photo4x6-page" data-page="${r+1}">
        <div class="photo4x6-stack">
          ${i}
        </div>
      </section>`}).join(`
`),S=`4x6 Photo Pedigree Cards (${i.length} ${o.name}) - ${b}`;return r({title:`${D(S)}`,styles:`
  @page { size: ${g?`6in 4in`:`letter portrait`}; margin: ${g?`0.12in`:`0.35in`}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; }
  body { font-family: Georgia, "Times New Roman", serif; margin: 0; padding: ${g?`4px`:`10px`}; }
  .batch-page { width: ${g?`5.76in`:`7.8in`}; margin: 0 auto 14px auto; box-sizing: border-box; background: #ffffff; }
  .batch-page:not(:last-child) { break-after: page; page-break-after: always; }
  .photo4x6-stack { display: flex; flex-direction: column; align-items: center; gap: ${g?`0`:`0.36in`}; }
  .photo4x6-card { box-sizing: border-box; width: ${g?`5.76in`:`6in`}; height: ${g?`3.76in`:`4in`}; border: 1.5px solid #2d5a3d; padding: 8px 10px; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .photo4x6-card.with-cut-lines { outline: 1px dashed #888888; outline-offset: 6px; }
  .photo4x6-top { display: flex; align-items: stretch; gap: 10px; border-bottom: 1.5px solid #2d5a3d; padding-bottom: 6px; margin-bottom: 6px; }
  .photo4x6-img { width: 1.22in; height: 1.22in; object-fit: cover; border-radius: 5px; border: 1px solid #777777; flex-shrink: 0; }
  .photo4x6-placeholder { width: 1.22in; height: 1.22in; border-radius: 5px; border: 1px dashed #888888; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #ffffff; color: #555555; }
  .photo4x6-monogram { font-size: 28px; font-weight: bold; line-height: 1; }
  .photo4x6-ph-label { font-family: Arial, Helvetica, sans-serif; font-size: 8px; margin-top: 3px; text-transform: uppercase; letter-spacing: 0.05em; }
  .photo4x6-summary { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; }
  .photo4x6-kicker-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font-family: Arial, Helvetica, sans-serif; font-size: 8.5px; color: #434d42; }
  .photo4x6-workspace { font-weight: bold; color: #1e3f2a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-coi { font-family: "Courier New", monospace; font-weight: bold; flex-shrink: 0; }
  .photo4x6-title-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 2px; }
  .photo4x6-name { font-size: 14.5px; font-weight: bold; line-height: 1.15; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-tattoo { font-family: "Courier New", monospace; font-size: 12px; font-weight: bold; flex-shrink: 0; }
  .photo4x6-grid { display: flex; flex-wrap: wrap; gap: 2px 10px; font-family: Arial, Helvetica, sans-serif; font-size: 8.8px; color: #222222; margin-top: 3px; line-height: 1.25; }
  .photo4x6-geno { font-family: "Courier New", monospace; font-size: 8.2px; color: #1e3f2a; margin-top: 2px; }
  .photo4x6-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 8px; font-weight: bold; color: #6e3b1b; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .photo4x6-ped { flex: 1; min-height: 0; overflow: hidden; }
  table.ped-table { width: 100%; height: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.ped-table th { font-size: 8px; padding: 2px 4px; text-align: left; border: 1px solid #2d5a3d; color: #1e3f2a; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  td.ped-cell { border: 1px solid #c2bdb2; padding: 1.5px 4px; vertical-align: middle; line-height: 1.12; word-break: break-word; overflow: hidden; background: #ffffff; }
  td.ped-sire { border-left: 2.5px solid #366685; }
  td.ped-dam { border-left: 2.5px solid #8c3f20; }
  td.ped-empty { color: #666666; font-style: italic; }
  .ped-unk { font-size: 7.5px; }
  .ped-name { font-weight: bold; font-size: 8.5px; color: #111111; }
  .ped-meta { font-family: "Courier New", monospace; font-size: 7.2px; color: #333333; }
  .ped-geno { font-family: "Courier New", monospace; font-size: 7px; color: #1e3f2a; }
  .ped-carrier { font-family: Arial, Helvetica, sans-serif; font-size: 6.8px; color: #6e3b1b; font-weight: bold; }
  .photo4x6-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 4px; padding-top: 3px; border-top: 1px solid #cccccc; font-family: Arial, Helvetica, sans-serif; font-size: 8px; color: #444444; }
  @media print {
    body { padding: 0 !important; }
    .batch-page { margin: 0 auto !important; }
    :root, html, body, .batch-page, .photo4x6-card, .photo4x6-placeholder, table.ped-table, table.ped-table th, td.ped-cell {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      color: #000000 !important;
    }
    * { -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
  }
`,body:`
${x}
`,metaTags:[`<meta name="color-scheme" content="light only" />`]})}function F(e){let{subjects:t,allAnimals:n,speciesProfiles:i,settings:o,speciesName:s,photoDataUrlByAnimalId:c,appBaseUrl:d}=e,f=S(o,e.options),p=u(s,i),h=m(p,o,i),g=l(n,p.name),_=new Set,v=[];for(let e of t)e&&e.id&&!_.has(e.id)&&a(e.species,p.name)&&(_.add(e.id),v.push(e),g.has(e.id)||g.set(e.id,e));if(v.length===0)return r({title:`Batch Print - No Animals Selected`,styles:`
  :root, html, body { color-scheme: light only; background: #ffffff; color: #111111; font-family: Arial, Helvetica, sans-serif; padding: 24px; }
`,body:`
  <p>No ${D(p.name)} animals are selected for batch printing.</p>
`,metaTags:[`<meta name="color-scheme" content="light only" />`]});let y={subjects:v,herdById:g,sp:p,settings:o,weightUnit:h,options:f,photoDataUrlByAnimalId:c,appBaseUrl:d};switch(f.layout){case`cage_cards`:return j(y);case`stacked_pedigrees`:return M(y);case`mini_pedigree_4up`:return N(y);case`photo_cards_4x6`:return P(y)}}export{F as a,C as i,T as n,x as o,S as r,w as s,b as t};