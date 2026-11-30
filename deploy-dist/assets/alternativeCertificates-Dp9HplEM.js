import"./inputSanitization-BqOnCaOx.js";import{T as e,_ as t}from"./sanitization-CNFUyCVG.js";import{$t as n,At as r,Dt as i,Et as a,F as o,Mt as s,Nn as c,Rn as l,jt as u,zn as d}from"./domain-foundations-CZ_Azra8.js";import{o as f}from"./pedigreePrintStyles-BoCbD_c9.js";function p(e){return`birth-certificate-${(e.name||e.tattoo||e.id||`pet`).trim().toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`pet`}.htm`}function m(n,i,a,p,m){var h;let g=l(n.species,a),_=f({colorPreset:(h=m==null?void 0:m.colorPreset)==null?`classic_sage`:h},p.customColors),v=e(m==null?void 0:m.primaryPhotoDataUrl),y=n.sireId?i.find(e=>e.id===n.sireId&&e.species.toLowerCase()===n.species.toLowerCase()):void 0,b=n.damId?i.find(e=>e.id===n.damId&&e.species.toLowerCase()===n.species.toLowerCase()):void 0,x=((m==null?void 0:m.companionFamilyName)||n.buyerName||``).trim(),S=((m==null?void 0:m.keepsakeMessage)||`Presented as a keepsake companion birth record for ${n.name||`your new companion`}. May you share many happy, healthy years together.`).trim(),C=u(n.sex,g),w=d(g,p);return o({title:`Birth Certificate - ${t(n.name)}`,styles:`
  @page { size: letter landscape; margin: 12mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${_.inkHex}; margin: 0; padding: 0; }
  body { font-family: Georgia, "Times New Roman", serif; padding: 18px; max-width: 10.2in; margin: 0 auto; }
  .cert-outer { border: 4px double ${_.borderHex}; border-radius: 12px; padding: 22px 28px; background: #ffffff; box-sizing: border-box; }
  .cert-inner { border: 1px solid ${_.cellBorderHex}; border-radius: 8px; padding: 22px 26px; background: #ffffff; }
  .banner { text-align: center; border-bottom: 1.5px solid ${_.borderHex}; padding-bottom: 14px; margin-bottom: 18px; }
  .eyebrow { font-family: Arial, Helvetica, sans-serif; font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase; color: ${_.accentHex}; margin-bottom: 6px; font-weight: bold; }
  .title { font-size: 30px; font-weight: bold; color: ${_.primaryHex}; margin: 0; letter-spacing: 0.03em; }
  .subtitle { font-size: 13px; color: ${_.mutedInkHex}; margin-top: 4px; font-style: italic; }
  .hero { display: flex; align-items: center; gap: 22px; margin-bottom: 18px; flex-wrap: wrap; }
  .portrait { width: 132px; height: 132px; object-fit: cover; border-radius: 14px; border: 2px solid ${_.borderHex}; flex-shrink: 0; }
  .pet-focus { flex: 1; min-width: 240px; }
  .pet-name { font-size: 28px; font-weight: bold; color: ${_.primaryHex}; margin: 0 0 6px 0; }
  .pet-tagline { font-size: 14px; color: ${_.inkHex}; line-height: 1.45; }
  .details-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 16px; border: 1px solid ${_.cellBorderHex}; border-radius: 8px; padding: 14px 16px; margin-bottom: 16px; background: #ffffff; }
  .field-label { font-family: Arial, Helvetica, sans-serif; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: ${_.mutedInkHex}; margin-bottom: 2px; }
  .field-value { font-size: 13.5px; font-weight: bold; color: ${_.inkHex}; }
  .parents-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
  .parent-box { border: 1px solid ${_.cellBorderHex}; border-radius: 8px; padding: 10px 14px; }
  .parent-box.sire { border-left: 4px solid ${_.sireHex}; }
  .parent-box.dam { border-left: 4px solid ${_.damHex}; }
  .keepsake { text-align: center; font-style: italic; font-size: 13px; line-height: 1.55; color: ${_.mutedInkHex}; border-top: 1px solid ${_.cellBorderHex}; padding-top: 14px; margin-top: 6px; }
  .companion-line { text-align: center; font-size: 13.5px; color: ${_.primaryHex}; font-weight: bold; margin-bottom: 10px; }
  .issued-note { text-align: center; font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: ${_.mutedInkHex}; margin-top: 12px; }
  @media print {
    body { padding: 0; max-width: none; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  }
`,body:`
  <div class="cert-outer">
    <div class="cert-inner">
      <div class="banner">
        <div class="eyebrow">Companion Livestock Keepsake</div>
        <h1 class="title">Certificate of Birth</h1>
        <div class="subtitle">Official Companion ${t(g.name)} Birth Record</div>
      </div>

      <div class="hero">
        ${v?`<img class="portrait" src="${v}" alt="${t(n.name)}" />`:``}
        <div class="pet-focus">
          <h2 class="pet-name">${t(n.name||`Unnamed Companion`)}</h2>
          <div class="pet-tagline">
            This certifies the birth of <strong>${t(n.name||`this companion`)}</strong>, a
            <strong>${t(n.variety?`${n.variety} `:``)}${t(n.breed||g.name)}</strong>
            (${t(C)}), born on
            <strong>${t(r(n.birthDateIso))}</strong>.
          </div>
        </div>
      </div>

      <div class="details-grid">
        <div>
          <div class="field-label">Birth Date</div>
          <div class="field-value">${t(r(n.birthDateIso))}</div>
        </div>
        <div>
          <div class="field-label">Breed &amp; Coat Variety</div>
          <div class="field-value">${t([n.breed,n.variety].filter(Boolean).join(` · `)||g.name)}</div>
        </div>
        <div>
          <div class="field-label">Sex</div>
          <div class="field-value">${t(C)}</div>
        </div>
        <div>
          <div class="field-label">Identification / Ear ID</div>
          <div class="field-value">${t(n.tattoo||`Companion Pet (Unmarked)`)}</div>
        </div>
        <div>
          <div class="field-label">Species</div>
          <div class="field-value">${t(g.name)}</div>
        </div>
        <div>
          <div class="field-label">Recorded Weight</div>
          <div class="field-value">${n.weightGrams>0?t(s(n.weightGrams,w)):`Not Recorded`}</div>
        </div>
      </div>

      <div class="parents-row">
        <div class="parent-box sire">
          <div class="field-label">Father (${t(g.maleLabel)})</div>
          <div class="field-value">${t(y?`${y.name}${y.variety?` (${y.variety})`:``}`:`Not Listed`)}</div>
        </div>
        <div class="parent-box dam">
          <div class="field-label">Mother (${t(g.femaleLabel)})</div>
          <div class="field-value">${t(b?`${b.name}${b.variety?` (${b.variety})`:``}`:`Not Listed`)}</div>
        </div>
      </div>

      ${x?`<div class="companion-line">Welcomed Home By: ${t(x)}</div>`:``}

      <div class="keepsake">${t(S)}</div>
      <div class="issued-note">Companion Birth Record Issued ${t(r(c().slice(0,10)))}</div>
    </div>
  </div>
`,metaTags:[`<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,`<meta name="color-scheme" content="light only" />`,`<meta name="workspace-page-orientation" content="landscape" />`]})}function h(e){return`breeding-certificate-${`${e.sireName||`sire`}-x-${e.damName||`dam`}-${e.bredDateIso||`service`}`.trim().toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||e.id}.htm`}function g(s,l,u,d,p,m){var h,g,_,v;let y=f({colorPreset:(h=m==null?void 0:m.colorPreset)==null?`classic_sage`:h},p.customColors),b=(g=m==null?void 0:m.showBreederLogo)==null||g,x=(m==null?void 0:m.breederLogoDataUrl)===void 0?p.breederLogoDataUrl:m.breederLogoDataUrl,S=b?e(x):``,C=((m==null?void 0:m.breederContactLine)||``).trim(),w=((m==null?void 0:m.studOwnerName)||(l==null?void 0:l.ownerName)||p.breederName||p.workspaceName||``).trim(),T=((m==null?void 0:m.damOwnerName)||(u==null?void 0:u.ownerName)||p.breederName||p.workspaceName||``).trim(),E=a(s.status,d),D=n(p.currencyCode,`USD`),O=s.serviceFeeCents&&s.serviceFeeCents>0?`${i(s.serviceFeeCents,D)}${s.serviceFeeDirection===`earned`?` (Stud Fee Received)`:s.serviceFeeDirection===`paid`?` (Stud Fee Paid)`:``}`:`None / On-Site Pairing`,k=((_=(v=m==null?void 0:m.serviceNotes)==null?s.notes:v)==null?``:_).trim(),A=(e,n,r,i,a)=>`<div class="animal-card ${n}">
    <div class="card-role">${t(e)}</div>
    <div class="card-name">${t((r==null?void 0:r.name)||i||`Unknown`)}</div>
    <div class="card-meta"><strong>Tattoo / ID:</strong> ${t((r==null?void 0:r.tattoo)||`Unmarked`)}</div>
    <div class="card-meta"><strong>Breed &amp; Variety:</strong> ${t([r==null?void 0:r.breed,r==null?void 0:r.variety].filter(Boolean).join(` · `)||`—`)}</div>
    <div class="card-meta"><strong>Reg # / GC #:</strong> ${t([r!=null&&r.registrationNumber?`Reg ${r.registrationNumber}`:``,r!=null&&r.grandChampionNumber?`GC ${r.grandChampionNumber}`:``].filter(Boolean).join(` · `)||`Unregistered`)}</div>
    <div class="card-meta"><strong>Breeder:</strong> ${t((r==null?void 0:r.breederName)||`—`)}</div>
    <div class="card-meta"><strong>Owner:</strong> ${t(a||(r==null?void 0:r.ownerName)||`—`)}</div>
  </div>`;return o({title:`Breeding Certificate - ${t(s.sireName)} x ${t(s.damName)}`,styles:`
  @page { size: letter portrait; margin: 12mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${y.inkHex}; margin: 0; padding: 0; }
  body { font-family: Georgia, "Times New Roman", serif; padding: 16px; max-width: 8.2in; margin: 0 auto; }
  .frame { border: 3px double ${y.borderHex}; padding: 20px 24px; background: #ffffff; }
  .header { display: flex; justify-content: space-between; align-items: center; gap: 14px; border-bottom: 2px solid ${y.borderHex}; padding-bottom: 12px; margin-bottom: 16px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .logo { max-height: 48px; max-width: 120px; object-fit: contain; border-radius: 4px; }
  .title { font-size: 22px; font-weight: bold; color: ${y.primaryHex}; margin: 0; }
  .subtitle { font-size: 12px; color: ${y.mutedInkHex}; margin-top: 2px; }
  .animals-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 16px; }
  .animal-card { border: 1px solid ${y.cellBorderHex}; border-radius: 6px; padding: 12px 14px; background: #ffffff; }
  .animal-card.sire { border-left: 4px solid ${y.sireHex}; }
  .animal-card.dam { border-left: 4px solid ${y.damHex}; }
  .card-role { font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.08em; color: ${y.mutedInkHex}; margin-bottom: 4px; }
  .card-name { font-size: 17px; font-weight: bold; color: ${y.primaryHex}; margin-bottom: 6px; }
  .card-meta { font-size: 12px; line-height: 1.45; color: ${y.inkHex}; }
  .facts-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 14px; border: 1px solid ${y.cellBorderHex}; border-radius: 6px; padding: 12px 14px; margin-bottom: 16px; }
  .fact-label { font-family: Arial, Helvetica, sans-serif; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: ${y.mutedInkHex}; margin-bottom: 2px; }
  .fact-val { font-size: 13px; font-weight: bold; color: ${y.inkHex}; }
  .notes-box { border: 1px solid ${y.cellBorderHex}; border-radius: 6px; padding: 10px 14px; margin-bottom: 18px; font-size: 12px; line-height: 1.45; }
  .cert-clause { font-size: 12px; line-height: 1.5; color: ${y.inkHex}; margin-bottom: 20px; }
  .sigs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-top: 22px; }
  .sig-block { border-top: 1px solid ${y.inkHex}; padding-top: 6px; font-size: 11px; color: ${y.mutedInkHex}; }
  .footer-meta { margin-top: 16px; border-top: 1px solid ${y.cellBorderHex}; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10.5px; color: ${y.mutedInkHex}; flex-wrap: wrap; gap: 8px; }
  @media print {
    body { padding: 0; max-width: none; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  }
`,body:`
  <div class="frame">
    <div class="header">
      <div class="brand">
        ${S?`<img class="logo" src="${S}" alt="${t(p.workspaceName||`Workspace Logo`)}" />`:``}
        <div>
          <h1 class="title">Official Breeding Certificate</h1>
          <div class="subtitle">${t(p.workspaceName||`The Free Pedigree Project`)} &middot; ${t(d.name)} Service Record</div>
        </div>
      </div>
      <div class="subtitle">Record ID: ${t(s.id.slice(0,12))}</div>
    </div>

    <div class="animals-grid">
      ${A(`Sire (${d.maleLabel})`,`sire`,l,s.sireName,w)}
      ${A(`Dam (${d.femaleLabel})`,`dam`,u,s.damName,T)}
    </div>

    <div class="facts-grid">
      <div>
        <div class="fact-label">Service / Bred Date</div>
        <div class="fact-val">${t(r(s.bredDateIso))}</div>
      </div>
      <div>
        <div class="fact-label">Expected Due Date</div>
        <div class="fact-val">${t(r(s.expectedDueDateIso))}</div>
      </div>
      <div>
        <div class="fact-label">Actual ${t(d.birthEventLabel)} Date</div>
        <div class="fact-val">${s.actualBirthDateIso?t(r(s.actualBirthDateIso)):`Pending / Not Recorded`}</div>
      </div>
      <div>
        <div class="fact-label">Breeding Status</div>
        <div class="fact-val">${t(E)}</div>
      </div>
      <div>
        <div class="fact-label">Projected Pairing COI</div>
        <div class="fact-val">${(s.projectedCoiPercent||0).toFixed(2)}%</div>
      </div>
      <div>
        <div class="fact-label">Stud / Service Fee</div>
        <div class="fact-val">${t(O)}</div>
      </div>
      <div>
        <div class="fact-label">Offspring Outcome</div>
        <div class="fact-val">${s.actualBirthDateIso||s.liveCount>0||s.stillbornCount>0?`${s.liveCount} Live · ${s.stillbornCount} Stillborn · ${s.weanedCount} Weaned`:`Awaiting Litter Outcome`}</div>
      </div>
      <div>
        <div class="fact-label">Gestation Window</div>
        <div class="fact-val">${d.gestationDays} days</div>
      </div>
      <div>
        <div class="fact-label">Wean Target</div>
        <div class="fact-val">${d.weanDaysAfterBirth} days post-${t(d.birthEventLabel.toLowerCase())}</div>
      </div>
    </div>

    ${k?`<div class="notes-box"><strong>Service &amp; Pairing Notes:</strong> ${t(k)}</div>`:``}

    <div class="cert-clause">
      I hereby certify that the ${t(d.femaleLabel.toLowerCase())} identified above was bred to the
      ${t(d.maleLabel.toLowerCase())} listed above on
      <strong>${t(r(s.bredDateIso))}</strong>, and that the registration, tattoo, and parentage details recorded on this certificate are accurate to the best of my knowledge.
    </div>

    <div class="sigs">
      <div class="sig-block">
        ${t(d.maleLabel)} / Stud Owner Signature (${t(w||`Authorized Breeder`)}) &nbsp;&nbsp; Date: _____________
      </div>
      <div class="sig-block">
        ${t(d.femaleLabel)} Owner / Witness Signature (${t(T||`Owner`)}) &nbsp;&nbsp; Date: _____________
      </div>
    </div>

    <div class="footer-meta">
      <div>${t(C||p.workspaceName||`The Free Pedigree Project`)}</div>
      <div>Issued ${t(r(c().slice(0,10)))}</div>
    </div>
  </div>
`,metaTags:[`<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,`<meta name="color-scheme" content="light only" />`,`<meta name="workspace-page-orientation" content="portrait" />`]})}export{m as i,p as n,g as r,h as t};