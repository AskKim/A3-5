import{s as e}from"./carrierGenetics-BreocTTr.js";import{At as t,D as n,F as r,Nn as i,O as a,Rn as o,jt as s,k as c,kt as ee,o as l,zn as u}from"./domain-foundations-DPfP4iwK.js";import{T as d,_ as f}from"./sanitization-CNFUyCVG.js";import"./inputSanitization-BqOnCaOx.js";import{o as p}from"./pedigreePrintStyles-DqxcKiGd.js";import{o as m,yt as h}from"./index-CuGBeH7P.js";import{t as g}from"./showResults-CUBXNsw4.js";import{n as _,s as v,u as y}from"./woolFiber-t6ENoMA0.js";function b(e){return`pedigree-card-${(e.tattoo||e.name||e.id||`animal`).trim().toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`animal`}.html`}function x(b,x,te,S,ne=3,re,C){var w,T,E,D,O,ie,ae;let k=o(b.species,te),A=a(x,b.species),j=Math.min(8,Math.max(3,ne)),M=n(b,A,j,k),N=c(b,A),P=p(C,S.customColors),F=(w=C==null?void 0:C.showWeights)==null||w,I=!!(C!=null&&C.arbaLbsOzDotNotation),L=(T=C==null?void 0:C.showGenotypes)!=null&&T,oe=(E=C==null?void 0:C.showBreederFooter)==null||E,R=((C==null?void 0:C.breederContactLine)||``).trim(),se=(D=C==null?void 0:C.showBreederLogo)==null||D,ce=(C==null?void 0:C.breederLogoDataUrl)===void 0?S.breederLogoDataUrl:C.breederLogoDataUrl,z=se?d(ce):``,B=d(re),le=u(k,S),V=new Map;for(let e of M)V.set(`${e.generation}:${e.slotIndex}`,e);let H=L?b.genotypeRaw||l(b.genotype):``,U=e(b,{herdById:A,includeLineage:!0,includeCleared:!0}),W=C!=null&&C.includeQrCode&&C!=null&&C.appBaseUrl?m(C.appBaseUrl,b):``,G=W?h(W,{sizePx:64,quietZone:2,ariaLabel:`QR code to open ${b.name||b.tattoo||`animal`} profile`,className:`qr-svg`}):``,K=(O=C==null?void 0:C.woolHarvests)==null?[]:O,ue=K.length>0?_(K):new Map,q=K.length>0?y(K,b.id):null,J=q?v(q):``,Y=(e,t,n=!1)=>{var r,i,a,o;let s=V.get(`${e}:${t}`),c=s==null?void 0:s.animal,l=t%2==0,u=l?k.maleLabel:k.femaleLabel;if(!c)return`<div class="node empty ${l?`sire`:`dam`}">
        <div class="node-role">${f(u)}</div>
        <div class="node-empty">Unknown</div>
      </div>`;let d=[c.tattoo?`#${f(c.tattoo)}`:``,c.variety?f(c.variety):``,F&&!n&&c.weightGrams>0?f(ee(c.weightGrams,le,I)):``].filter(Boolean),p=((C==null||(r=C.shows)==null?void 0:r.length)||0)>0||((C==null||(i=C.careLogs)==null?void 0:i.length)||0)>0?g(c,(a=C==null?void 0:C.shows)==null?[]:a,(o=C==null?void 0:C.careLogs)==null?[]:o):null,m=p?p.effectiveLegs:c.legsCount,h=ue.get(c.id),_=h&&(h.harvestCount>0||h.highestIagarbScore)?v(h,{compact:!0}):``,y=[c.registrationNumber?`Reg ${f(c.registrationNumber)}`:``,c.grandChampionNumber?`GC ${f(c.grandChampionNumber)}`:``,m>0?`${m} Leg${m===1?``:`s`}`:``,p!=null&&p.awardsSummaryText?f(p.awardsSummaryText):``,!n&&_?f(_):``].filter(Boolean);return`<div class="node ${l?`sire`:`dam`}">
      <div class="node-name">${f(c.name)}</div>
      ${d.length?`<div class="node-meta">${d.join(` &middot; `)}</div>`:``}
      ${!n&&y.length?`<div class="node-honors">${y.join(` &middot; `)}</div>`:``}
    </div>`},X=[],Z=0;for(let e=4;e<=j;e++){let t=M.filter(t=>t.generation===e&&t.animal);if(t.length===0)continue;Z+=t.length;let n=t.map(t=>{let n=t.animal,r=t.slotIndex<1<<e-1?`Sire Line`:`Dam Line`,i=n.tattoo?` (${f(n.tattoo)})`:``,a=n.variety?` &mdash; ${f(n.variety)}`:``;return`<li><span class="deep-role">${f(r)}:</span> <strong>${f(n.name)}</strong>${i}${a}</li>`}).join(``);X.push(`<div class="deep-gen"><h4>Generation ${e} (${t.length} recorded)</h4><ul>${n}</ul></div>`)}let de=P.borderStyle===`modern_rounded`?`14px`:P.borderStyle===`double_frame`?`4px`:`8px`,fe=P.borderStyle===`double_frame`?`4px double ${P.borderHex}`:P.borderStyle===`minimal_lines`?`1px solid ${P.cellBorderHex}`:`2px solid ${P.borderHex}`,Q=[`<span class="badge">${f(b.species)}</span>`,`<span class="badge">${f(s(b.sex,k))}</span>`,`<span class="badge">COI ${N.coiPercent.toFixed(2)}% (${f(N.risk.label)})</span>`];b.registrationNumber&&Q.push(`<span class="badge accent">Reg: ${f(b.registrationNumber)}</span>`);let $=g(b,(ie=C==null?void 0:C.shows)==null?[]:ie,(ae=C==null?void 0:C.careLogs)==null?[]:ae);return b.grandChampionNumber&&Q.push(`<span class="badge accent">GC: ${f(b.grandChampionNumber)}</span>`),$.effectiveLegs>0&&Q.push(`<span class="badge accent">${$.effectiveLegs} ${$.effectiveLegs===1?`Leg`:`Legs`}</span>`),$.gcProgress.isEligible?Q.push(`<span class="badge accent">GC Eligible</span>`):$.showsEntered>0&&$.effectiveLegs===0&&!$.gcProgress.isGrandChampion&&Q.push(`<span class="badge accent">0/${$.gcProgress.legsTarget} legs</span>`),$.awardsSummaryText&&Q.push(`<span class="badge accent">${f($.awardsSummaryText)}</span>`),$.totalPoints>0&&Q.push(`<span class="badge accent">${$.totalPoints} pts</span>`),r({title:`Pedigree Card - ${f(b.name)}`,styles:`
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${P.inkHex}; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif; padding: 14px; }
  .card { max-width: 680px; margin: 0 auto; background: #ffffff; border: ${fe}; border-radius: ${de}; padding: 16px; box-sizing: border-box; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1.5px solid ${P.borderHex}; padding-bottom: 10px; margin-bottom: 12px; flex-wrap: wrap; }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .logo { max-height: 36px; max-width: 96px; object-fit: contain; border-radius: 4px; }
  .workspace-name { font-size: 14px; font-weight: 700; color: ${P.primaryHex}; }
  .card-sub { font-size: 11px; color: ${P.mutedInkHex}; }
  .hero { display: flex; gap: 14px; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; }
  .portrait { width: 88px; height: 88px; object-fit: cover; border-radius: 8px; border: 1px solid ${P.cellBorderHex}; flex-shrink: 0; }
  .hero-main { flex: 1; min-width: 200px; }
  .subj-name { font-size: 20px; font-weight: 700; color: ${P.primaryHex}; line-height: 1.15; margin: 0 0 4px 0; }
  .subj-id { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: ${P.mutedInkHex}; margin-bottom: 6px; }
  .badges { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; }
  .badge { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; border: 1px solid ${P.cellBorderHex}; background: #ffffff; color: ${P.inkHex}; font-weight: 600; }
  .badge.accent { border-color: ${P.primaryHex}; color: ${P.primaryHex}; }
  .facts { font-size: 12px; color: ${P.inkHex}; line-height: 1.45; }
  .qr-wrap { flex-shrink: 0; border: 1px solid ${P.cellBorderHex}; padding: 3px; border-radius: 6px; text-align: center; background: #ffffff; }
  .qr-svg { display: block; width: 64px; height: 64px; }
  .qr-label { font-size: 8px; font-family: ui-monospace, monospace; text-transform: uppercase; color: ${P.mutedInkHex}; margin-top: 2px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: ${P.primaryHex}; font-weight: 700; margin: 12px 0 6px 0; }
  .tree-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
  .col { display: flex; flex-direction: column; gap: 6px; justify-content: space-around; }
  .col-head { font-size: 10px; font-weight: 700; color: ${P.mutedInkHex}; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid ${P.cellBorderHex}; padding-bottom: 2px; margin-bottom: 2px; }
  .node { border: 1px solid ${P.cellBorderHex}; border-radius: 6px; padding: 5px 7px; background: #ffffff; font-size: 11px; line-height: 1.25; }
  .node.sire { border-left: 3px solid ${P.sireHex}; }
  .node.dam { border-left: 3px solid ${P.damHex}; }
  .node.empty { opacity: 0.7; }
  .node-name { font-weight: 700; color: ${P.inkHex}; word-break: break-word; }
  .node-meta, .node-honors, .node-role, .node-empty { font-size: 9.5px; color: ${P.mutedInkHex}; margin-top: 1px; }
  .node-honors { color: ${P.primaryHex}; font-weight: 600; }
  .disclosures { margin-top: 10px; padding: 7px 9px; border: 1px dashed ${P.cellBorderHex}; border-radius: 6px; font-size: 11px; color: ${P.inkHex}; }
  details.deep-box { margin-top: 10px; border: 1px solid ${P.cellBorderHex}; border-radius: 6px; padding: 7px 10px; font-size: 11px; }
  details.deep-box summary { cursor: pointer; font-weight: 700; color: ${P.primaryHex}; }
  .deep-gen h4 { margin: 8px 0 4px 0; font-size: 11px; color: ${P.primaryHex}; }
  .deep-gen ul { margin: 0; padding-left: 16px; }
  .deep-gen li { margin-bottom: 2px; }
  .deep-role { color: ${P.mutedInkHex}; }
  .notice { margin-top: 8px; font-size: 10px; color: ${P.mutedInkHex}; }
  .footer { margin-top: 12px; padding-top: 8px; border-top: 1px solid ${P.cellBorderHex}; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; font-size: 10.5px; color: ${P.mutedInkHex}; }
  .footer strong { color: ${P.primaryHex}; }
  @media (max-width: 560px) {
    .tree-grid { grid-template-columns: 1fr; }
  }
  @media print {
    body { padding: 0; }
    .card { max-width: none; }
    :root, html, body, .card, .node, .badge { background: #ffffff !important; }
  }
`,body:`
  <article class="card">
    <header class="top">
      <div class="brand">
        ${z?`<img class="logo" src="${z}" alt="${f(S.workspaceName||`Workspace Logo`)}" />`:``}
        <div>
          <div class="workspace-name">${f(S.workspaceName||`Pedigree`)}</div>
          <div class="card-sub">Shareable ${j}-Gen Pedigree Card${S.breederName?` &middot; ${f(S.breederName)}`:``}</div>
        </div>
      </div>
      <div class="card-sub">Generated ${f(t(i().slice(0,10)))}</div>
    </header>

    <section class="hero">
      ${B?`<img class="portrait" src="${B}" alt="${f(b.name)}" />`:``}
      <div class="hero-main">
        <h1 class="subj-name">${f(b.name)}</h1>
        <div class="subj-id">${f(b.tattoo||`Unmarked ID`)} &middot; ${f([b.breed,b.variety].filter(Boolean).join(` — `)||`Unspecified Breed/Variety`)}</div>
        <div class="badges">${Q.join(``)}</div>
        <div class="facts">
          ${b.birthDateIso?`<span><strong>DOB:</strong> ${f(t(b.birthDateIso))}</span>`:``}
          ${F?`<span>${b.birthDateIso?` &middot; `:``}<strong>Weight:</strong> ${f(ee(b.weightGrams,le,I))}</span>`:``}
          ${J?`<div><strong>Wool / Fiber:</strong> ${f(J)}</div>`:``}
          ${L&&H?`<div><strong>Genotype:</strong> <code>${f(H)}</code></div>`:``}
        </div>
      </div>
      ${G?`<div class="qr-wrap" data-qr-url="${f(W)}">${G}<div class="qr-label">Profile</div></div>`:``}
    </section>

    <div class="section-title">3-Generation Lineage Summary</div>
    <section class="tree-grid" aria-label="3-Generation Lineage Summary">
      <div class="col">
        <div class="col-head">Parents (Gen 1)</div>
        ${Y(1,0)}
        ${Y(1,1)}
      </div>
      <div class="col">
        <div class="col-head">Grandparents (Gen 2)</div>
        ${Y(2,0)}
        ${Y(2,1)}
        ${Y(2,2)}
        ${Y(2,3)}
      </div>
      <div class="col">
        <div class="col-head">Great-Grandparents (Gen 3)</div>
        ${Y(3,0,!0)}
        ${Y(3,1,!0)}
        ${Y(3,2,!0)}
        ${Y(3,3,!0)}
        ${Y(3,4,!0)}
        ${Y(3,5,!0)}
        ${Y(3,6,!0)}
        ${Y(3,7,!0)}
      </div>
    </section>

    ${U?`<div class="disclosures"><strong>Carrier Disclosures:</strong> ${f(U)}</div>`:``}

    ${X.length>0?`<details class="deep-box">
            <summary>Extended Ancestry (Gen 4&ndash;${j}: ${Z} recorded ancestor${Z===1?``:`s`})</summary>
            ${X.join(``)}
          </details>`:``}

    ${L&&H||b.rufusLevel?`<div class="notice"><strong>Notice:</strong> Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</div>`:``}

    ${oe?`<footer class="footer">
            <span>${R?`<strong>${f(R)}</strong>`:f(S.workspaceName||`Pedigree`)}</span>
            <span>Open-source offline pedigree record</span>
          </footer>`:``}
  </article>
`,metaTags:[`<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,`<meta name="color-scheme" content="light only" />`,`<meta name="workspace-preserve-accent-ink" content="true" />`]})}export{x as n,b as t};