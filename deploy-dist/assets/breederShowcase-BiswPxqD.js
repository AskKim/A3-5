import{t as e}from"./alerts-OGsfHzz4.js";import{s as t}from"./carrierGenetics-nk9DA2rc.js";import{E as n,T as r,_ as i,w as a}from"./sanitization-CNFUyCVG.js";import{n as o}from"./csvCells-DxJ5Ka7S.js";import{$t as s,At as c,Bt as l,D as ee,Dt as u,F as d,Hn as f,Ht as p,N as te,Nn as m,O as h,Rn as ne,jt as re,k as ie,kt as ae,o as oe,zn as se}from"./domain-foundations-CZ_Azra8.js";import"./inputSanitization-BqOnCaOx.js";import{o as g}from"./pedigreePrintStyles-BoCbD_c9.js";import{yt as _}from"./index-rWT8MDFx.js";import{t as ce}from"./showResults-BgvVQnnL.js";import{n as v,s as le}from"./woolFiber-Ci0VNUNB.js";function y(e,t){return(e||``).trim().toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||t}function b(e,t,n=m().slice(0,10)){return`${y(e,`breeder`)}${t!=null&&t.trim()?`-${y(t,`stock`)}`:``}-for-sale-showcase-${/^\d{4}-\d{2}-\d{2}$/.test(n)?n:m().slice(0,10)}.html`}function x(e){let t=n(e||``,160).replace(/[\s<>"'()\\]/g,``);return!t||!t.includes(`@`)||t.startsWith(`@`)||t.endsWith(`@`)?``:t}function S(e){let t=n(e||``,80);if(!t)return{display:``,href:``};let r=t.replace(/[^0-9+().\- ]/g,``).trim();return r.replace(/\D/g,``).length<7?{display:t,href:``}:{display:t,href:`tel:${r.replace(/\s+/g,``)}`}}function ue(e,t){for(let n of t)if(n.animalId===e&&n.status!==`Cancelled`&&n.status!==`Picked Up / Completed`)return n.status===`Deposit Paid`||n.status===`Paid in Full`||n.status===`Ready for Pickup`?{label:`Reserved`,kind:`reserved`}:{label:`On Hold`,kind:`hold`};return null}function de(e,t,n){let i=t.filter(t=>t.animalId===e).sort((e,t)=>{var n,r;return e.isPrimary===t.isPrimary?((n=e.sortOrder)==null?0:n)-((r=t.sortOrder)==null?0:r):e.isPrimary?-1:1});for(let e of i){let t=n?e.thumbnailDataUrl||e.dataUrl:e.dataUrl||e.thumbnailDataUrl,i=r(t);if(i)return i}return``}function C(e){let t=e==null?void 0:e.animal;if(!t)return`Unknown`;let n=[t.name];return t.tattoo&&n.push(`#${t.tattoo}`),t.variety&&n.push(t.variety),t.grandChampionNumber&&n.push(`GC ${t.grandChampionNumber}`),n.join(` · `)}function fe(e,t,n){return e?`mailto:${encodeURIComponent(e)}?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(n)}`:``}function w(m,y={}){var w,T,E,D,O,k,A,j;let{settings:M}=m,N=((w=y.speciesName)==null?void 0:w.trim())||``,P=y.todayIso&&/^\d{4}-\d{2}-\d{2}$/.test(y.todayIso)?y.todayIso:f(),pe=(T=y.includePhotos)==null||T,me=(E=y.preferThumbnails)!=null&&E,F=(D=y.includePedigreeSummary)==null||D,he=(O=y.includeGenotypes)!=null&&O,I=(k=y.includeContactInfo)==null||k,L=(A=y.layoutMode)==null?`showcase_and_sheet`:A,R=y.selectedAnimalIds&&y.selectedAnimalIds.length>0?new Set(y.selectedAnimalIds):null,z=m.animals.filter(e=>!(!l(e)||N&&!p(e.species,N)||R&&!R.has(e.id))).sort((e,t)=>{let n=e.species.localeCompare(t.species);if(n!==0)return n;let r=(e.breed||``).localeCompare(t.breed||``);return r===0?e.name.localeCompare(t.name):r}),B=Array.from(new Set(z.map(e=>e.species))).sort((e,t)=>e.localeCompare(t)),ge=Array.from(new Set(z.map(e=>e.sex))).filter(e=>e===`Male`||e===`Female`),V=g({colorPreset:(j=y.colorPreset)==null?`classic_sage`:j},M.customColors),_e=s(M.currencyCode,`USD`),H=n(M.workspaceName,160)||`The Free Pedigree Project`,U=n(M.breederName,160),W=r(M.breederLogoDataUrl),G=I?x(M.breederEmail):``,K=I?S(M.breederPhone):{display:``,href:``},q=I?n(M.breederLocation||``,160):``,J=I?a(M.breederWebsite||``):``,Y=n(y.subtitle||M.showcaseTagline||``,240),X=n(y.title||(N?`${H} — ${N} Available Stock`:`${H} — Available Stock Showcase`),180),ve=a(y.appBaseUrl||``),Z=y.includeQrCode&&ve?J||ve:``,ye=Z?_(Z,{sizePx:68,quietZone:2,ariaLabel:`QR code for ${H}`,className:`qr-svg`}):``,be=e(m.careLogs,{todayIso:P}),xe=m.woolHarvests&&m.woolHarvests.length>0?v(m.woolHarvests):new Map,Se=new Map,Ce=e=>{let t=e.trim().toLowerCase(),n=Se.get(t);return n||(n=h(m.animals,e),Se.set(t,n)),n},we=0,Te=0,Ee=!1,De=[],Q=z.map(e=>{var n,r,i,a;let s=ne(e.species,m.speciesProfiles),l=se(s,M),d=Ce(e.species),f=ie(e,d),p=te(f),h=F?ee(e,d,3,s):[],g=new Map;for(let e of h)g.set(`${e.generation}:${e.slotIndex}`,e);let _=ue(e.id,(n=m.animalReservations)==null?[]:n);_&&we++;let v=be.get(e.id);v!=null&&v.isActive&&De.push(`${e.name}${e.tattoo?` (${e.tattoo})`:``} is under active medication withdrawal until ${c(v.clearDateIso)} (${v.medicationSummary}).`);let y=pe?de(e.id,(r=m.animalPhotos)==null?[]:r,me):``;y&&Te++;let b=ce(e,(i=m.shows)==null?[]:i,(a=m.careLogs)==null?[]:a),x=[];e.registrationNumber&&x.push(`Reg ${e.registrationNumber}`),e.grandChampionNumber&&x.push(`GC ${e.grandChampionNumber}`),b.effectiveLegs>0&&x.push(`${b.effectiveLegs} Leg${b.effectiveLegs===1?``:`s`}`),b.awardsSummaryText&&x.push(b.awardsSummaryText);let S=xe.get(e.id),w=S&&(S.harvestCount>0||S.highestIagarbScore)?le(S,{compact:!0}):``,T=he?e.genotypeRaw||oe(e.genotype):``;(T||e.rufusLevel)&&(Ee=!0);let E=t(e,{herdById:d,includeLineage:!0,includeCleared:!0}),D=e.askingPriceCents&&e.askingPriceCents>0?u(e.askingPriceCents,_e):`Inquire for Price`,O=re(e.sex,s),k=[e.breed,e.variety].filter(Boolean).join(` — `),A=e.weightGrams>0?ae(e.weightGrams,l,!1):``,j=e.birthDateIso?c(e.birthDateIso):``,N=o(e.saleNotes||``,1500).trim(),P=G?fe(G,`Inquiry: ${e.name}${e.tattoo?` (#${e.tattoo})`:``} — ${H}`,`Hello${U?` ${U}`:``},\n\nI saw ${e.name} (${e.species}${k?`, ${k}`:``}, listed at ${D}) in your ${H} showcase and would like to ask about availability.\n`):``,I=[e.name,e.tattoo,e.species,e.breed,e.variety,O,N,C(g.get(`1:0`)),C(g.get(`1:1`))].filter(Boolean).join(` `).toLowerCase();return{animal:e,sexLabel:O,breedVariety:k,priceText:D,weightText:A,dobText:j,photoUrl:y,reservation:_,withdrawal:v,sireLine:C(g.get(`1:0`)),damLine:C(g.get(`1:1`)),pgsLine:C(g.get(`2:0`)),pgdLine:C(g.get(`2:1`)),mgsLine:C(g.get(`2:2`)),mgdLine:C(g.get(`2:3`)),coiText:`${f.coiPercent.toFixed(2)}% (${f.risk.label})`,completenessText:`${p.known3Gen}/${p.max3Gen} 3-gen`,honors:x,woolLine:w,genotypeText:T,carrierLine:E,saleNotesText:N,inquiryHref:P,searchBlob:I}}),Oe=Q.map(e=>{var t;let n=e.animal,r=i((n.name||`?`).trim().charAt(0).toUpperCase()||`?`),a=e.reservation?`<span class="badge ${e.reservation.kind===`reserved`?`reserved`:`hold`}">${i(e.reservation.label)}</span>`:`<span class="badge avail">Available</span>`,o=n.sex===`Male`?`male`:n.sex===`Female`?`female`:`neutral`,s=e.photoUrl?`<div class="photo-wrap"><img class="animal-photo" src="${e.photoUrl}" alt="${i(n.name)}" loading="lazy" /></div>`:`<div class="photo-wrap placeholder" aria-hidden="true"><span>${r}</span></div>`,l=F?`<div class="pedigree-box">
            <div class="ped-head">
              <span>Lineage Summary</span>
              <span class="mono">COI ${i(e.coiText)} &middot; ${i(e.completenessText)}</span>
            </div>
            <div class="ped-grid">
              <div class="ped-branch sire">
                <div class="ped-role">Sire</div>
                <div class="ped-name">${i(e.sireLine)}</div>
                ${e.pgsLine!==`Unknown`||e.pgdLine!==`Unknown`?`<div class="ped-gp">PGS: ${i(e.pgsLine)}<br/>PGD: ${i(e.pgdLine)}</div>`:``}
              </div>
              <div class="ped-branch dam">
                <div class="ped-role">Dam</div>
                <div class="ped-name">${i(e.damLine)}</div>
                ${e.mgsLine!==`Unknown`||e.mgdLine!==`Unknown`?`<div class="ped-gp">MGS: ${i(e.mgsLine)}<br/>MGD: ${i(e.mgdLine)}</div>`:``}
              </div>
            </div>
          </div>`:``,ee=(t=e.withdrawal)!=null&&t.isActive?`<div class="alert-hold"><strong>Medication Withdrawal Hold:</strong> Clears ${i(c(e.withdrawal.clearDateIso))} (${i(e.withdrawal.countdownLabel)})</div>`:``,u=[e.honors.length>0?`<div class="meta-line"><strong>Show &amp; Registry:</strong> ${i(e.honors.join(` · `))}</div>`:``,e.woolLine?`<div class="meta-line"><strong>Wool / Fiber:</strong> ${i(e.woolLine)}</div>`:``,e.genotypeText?`<div class="meta-line"><strong>Genotype:</strong> <code>${i(e.genotypeText)}</code></div>`:``,e.carrierLine?`<div class="meta-line"><strong>Disclosures:</strong> ${i(e.carrierLine)}</div>`:``].filter(Boolean).join(``);return`<article class="showcase-card" data-species="${i(n.species.toLowerCase())}" data-sex="${i(n.sex.toLowerCase())}" data-search="${i(e.searchBlob)}">
        ${s}
        <div class="card-body">
          <div class="card-top">
            <div class="card-titles">
              <div class="eyebrow">${i(n.species)}${n.tattoo?` &middot; <span class="mono">#${i(n.tattoo)}</span>`:``}</div>
              <h2 class="animal-name">${i(n.name)}</h2>
              <div class="breed-line">${i(e.breedVariety||`Purebred / Stock`)}</div>
            </div>
            <div class="price-col">
              <div class="price-tag">${i(e.priceText)}</div>
              ${a}
            </div>
          </div>
          <div class="badges-row">
            <span class="badge ${o}">${i(e.sexLabel)}</span>
            ${e.dobText?`<span class="badge">DOB ${i(e.dobText)}</span>`:``}
            ${e.weightText?`<span class="badge">Wt ${i(e.weightText)}</span>`:``}
          </div>
          ${ee}
          ${e.saleNotesText?`<p class="sale-notes">${i(e.saleNotesText).replace(/\r?\n/g,`<br/>`)}</p>`:``}
          ${u?`<div class="extra-meta">${u}</div>`:``}
          ${l}
          ${e.inquiryHref?`<div class="card-actions"><a class="inquire-btn" href="${i(e.inquiryHref)}">Inquire About ${i(n.name)}</a></div>`:``}
        </div>
      </article>`}).join(`
`),ke=Q.map(e=>{var t;let n=e.animal;return`<tr class="sheet-row" data-species="${i(n.species.toLowerCase())}" data-sex="${i(n.sex.toLowerCase())}" data-search="${i(e.searchBlob)}">
        <td><strong>${i(n.name)}</strong>${n.tattoo?`<br/><span class="mono muted">#${i(n.tattoo)}</span>`:``}</td>
        <td>${i(n.species)}${e.breedVariety?`<br/><span class="muted">${i(e.breedVariety)}</span>`:``}</td>
        <td>${i(e.sexLabel)}</td>
        <td class="mono">${i(e.dobText||`—`)}${e.weightText?`<br/><span class="muted">${i(e.weightText)}</span>`:``}</td>
        <td><span class="muted">S:</span> ${i(e.sireLine)}<br/><span class="muted">D:</span> ${i(e.damLine)}</td>
        <td class="mono">${i(e.coiText)}</td>
        <td class="mono"><strong>${i(e.priceText)}</strong></td>
        <td>${i(e.reservation?e.reservation.label:`Available`)}${(t=e.withdrawal)!=null&&t.isActive?`<br/><span class="muted">Hold until ${i(c(e.withdrawal.clearDateIso))}</span>`:``}</td>
      </tr>`}).join(`
`),$=[];U&&$.push(`<span class="contact-chip"><strong>Breeder:</strong> ${i(U)}</span>`),q&&$.push(`<span class="contact-chip"><strong>Location:</strong> ${i(q)}</span>`),G&&$.push(`<a class="contact-chip link" href="mailto:${encodeURIComponent(G)}">${i(G)}</a>`),K.display&&$.push(K.href?`<a class="contact-chip link" href="${i(K.href)}">${i(K.display)}</a>`:`<span class="contact-chip">${i(K.display)}</span>`),J&&$.push(`<a class="contact-chip link" href="${i(J)}" target="_blank" rel="noopener noreferrer">${i(J.replace(/^https?:\/\//i,``))}</a>`);let Ae=L===`showcase_and_sheet`&&Q.length>0?`<section class="toolbar no-print" aria-label="Filter available livestock">
          <div class="toolbar-inputs">
            <input id="showcase-search" type="search" placeholder="Search name, breed, variety, sire/dam..." aria-label="Search available livestock" />
            ${B.length>1?`<select id="showcase-species" aria-label="Filter by species">
                    <option value="">All Species (${Q.length})</option>
                    ${B.map(e=>`<option value="${i(e.toLowerCase())}">${i(e)}</option>`).join(``)}
                  </select>`:``}
            ${ge.length>1?`<select id="showcase-sex" aria-label="Filter by sex">
                    <option value="">All Sexes</option>
                    <option value="male">Males / Bucks / Rams</option>
                    <option value="female">Females / Does / Ewes</option>
                  </select>`:``}
          </div>
          <div class="toolbar-actions">
            <span id="showcase-count" class="count-label">Showing ${Q.length} of ${Q.length}</span>
            <button type="button" class="view-btn active" id="btn-view-cards" aria-pressed="true">Catalog Cards</button>
            <button type="button" class="view-btn" id="btn-view-sheet" aria-pressed="false">Stock Sheet</button>
          </div>
        </section>`:``,je=`<section class="empty-state">
    <h2>No Animals Currently Listed For Sale</h2>
    <p>Mark active animals as <strong>Available For Sale</strong> inside the Animal Editor in The Free Pedigree Project${N?` (filter: ${i(N)})`:``}, then re-export this standalone storefront HTML page.</p>
  </section>`,Me=Q.length===0?je:L===`stock_sheet_only`?`<section class="sheet-section" aria-label="Buyer Stock Sheet">
          <table class="stock-table">
            <thead>
              <tr>
                <th>Animal / ID</th>
                <th>Species &amp; Variety</th>
                <th>Sex</th>
                <th>DOB / Weight</th>
                <th>Parents (Sire / Dam)</th>
                <th>COI</th>
                <th>Asking Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${ke}</tbody>
          </table>
        </section>`:`<section id="showcase-cards-view" class="cards-grid" aria-label="Available Stock Cards">
          ${Oe}
        </section>
        <section id="showcase-sheet-view" class="sheet-section sheet-print-block hidden-screen" aria-label="Printable Buyer Stock Sheet">
          <h2 class="sheet-heading">Compact Buyer Stock Sheet (${Q.length} Head)</h2>
          <table class="stock-table">
            <thead>
              <tr>
                <th>Animal / ID</th>
                <th>Species &amp; Variety</th>
                <th>Sex</th>
                <th>DOB / Weight</th>
                <th>Parents (Sire / Dam)</th>
                <th>COI</th>
                <th>Asking Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${ke}</tbody>
          </table>
        </section>
        <div id="showcase-no-match" class="empty-state hidden-all">
          <h3>No matching stock found</h3>
          <p>Try clearing the search box or switching species/sex filters.</p>
        </div>`,Ne=L===`showcase_and_sheet`&&Q.length>0?`<script>
(function () {
  var searchEl = document.getElementById('showcase-search');
  var speciesEl = document.getElementById('showcase-species');
  var sexEl = document.getElementById('showcase-sex');
  var countEl = document.getElementById('showcase-count');
  var cardsWrap = document.getElementById('showcase-cards-view');
  var sheetWrap = document.getElementById('showcase-sheet-view');
  var emptyWrap = document.getElementById('showcase-no-match');
  var btnCards = document.getElementById('btn-view-cards');
  var btnSheet = document.getElementById('btn-view-sheet');
  if (!cardsWrap || !sheetWrap) return;

  var cards = Array.prototype.slice.call(cardsWrap.querySelectorAll('.showcase-card'));
  var rows = Array.prototype.slice.call(sheetWrap.querySelectorAll('.sheet-row'));
  var total = cards.length;

  function matches(el, q, sp, sx) {
    var elSp = el.getAttribute('data-species') || '';
    var elSx = el.getAttribute('data-sex') || '';
    var elText = el.getAttribute('data-search') || '';
    if (sp && elSp !== sp) return false;
    if (sx && elSx !== sx) return false;
    if (q && elText.indexOf(q) === -1) return false;
    return true;
  }

  function applyFilters() {
    var q = searchEl ? String(searchEl.value || '').trim().toLowerCase() : '';
    var sp = speciesEl ? String(speciesEl.value || '').toLowerCase() : '';
    var sx = sexEl ? String(sexEl.value || '').toLowerCase() : '';
    var shown = 0;
    for (var i = 0; i < cards.length; i++) {
      var ok = matches(cards[i], q, sp, sx);
      cards[i].style.display = ok ? '' : 'none';
      if (rows[i]) rows[i].style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + total;
    if (emptyWrap) {
      if (shown === 0) {
        emptyWrap.classList.remove('hidden-all');
      } else {
        emptyWrap.classList.add('hidden-all');
      }
    }
  }

  function setMode(mode) {
    if (mode === 'sheet') {
      cardsWrap.classList.add('hidden-screen');
      sheetWrap.classList.remove('hidden-screen');
      if (btnCards) { btnCards.classList.remove('active'); btnCards.setAttribute('aria-pressed', 'false'); }
      if (btnSheet) { btnSheet.classList.add('active'); btnSheet.setAttribute('aria-pressed', 'true'); }
    } else {
      cardsWrap.classList.remove('hidden-screen');
      sheetWrap.classList.add('hidden-screen');
      if (btnCards) { btnCards.classList.add('active'); btnCards.setAttribute('aria-pressed', 'true'); }
      if (btnSheet) { btnSheet.classList.remove('active'); btnSheet.setAttribute('aria-pressed', 'false'); }
    }
  }

  if (searchEl) searchEl.addEventListener('input', applyFilters);
  if (speciesEl) speciesEl.addEventListener('change', applyFilters);
  if (sexEl) sexEl.addEventListener('change', applyFilters);
  if (btnCards) btnCards.addEventListener('click', function () { setMode('cards'); });
  if (btnSheet) btnSheet.addEventListener('click', function () { setMode('sheet'); });
})();
<\/script>`:``;return{html:d({title:`${i(X)}`,styles:`
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${V.inkHex}; margin: 0; padding: 0; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif; padding: 18px; line-height: 1.45; }
  .shell { max-width: 1120px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; border: 2px solid ${V.borderHex}; border-radius: 14px; padding: 18px 20px; background: #ffffff; margin-bottom: 16px; }
  .brand-row { display: flex; align-items: center; gap: 14px; min-width: 0; flex: 1; }
  .workspace-logo { max-height: 56px; max-width: 140px; object-fit: contain; border-radius: 8px; border: 1px solid ${V.cellBorderHex}; padding: 3px; background: #ffffff; flex-shrink: 0; }
  .title-block h1 { margin: 0; font-size: 24px; line-height: 1.15; color: ${V.primaryHex}; }
  .tagline { margin: 4px 0 0 0; font-size: 13.5px; color: ${V.mutedInkHex}; }
  .stats-line { margin-top: 6px; font-size: 12px; color: ${V.mutedInkHex}; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .contact-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .contact-chip { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; border: 1px solid ${V.cellBorderHex}; font-size: 12px; color: ${V.inkHex}; text-decoration: none; background: #ffffff; }
  .contact-chip.link { border-color: ${V.primaryHex}; color: ${V.primaryHex}; font-weight: 600; }
  .contact-chip.link:hover { opacity: 0.82; }
  .header-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
  .qr-wrap { border: 1px solid ${V.cellBorderHex}; border-radius: 8px; padding: 4px; text-align: center; background: #ffffff; }
  .qr-svg { display: block; width: 68px; height: 68px; }
  .qr-label { font-size: 9px; font-family: ui-monospace, monospace; text-transform: uppercase; color: ${V.mutedInkHex}; margin-top: 2px; }
  .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px; padding: 12px 14px; border: 1px solid ${V.cellBorderHex}; border-radius: 12px; background: #fafaf8; }
  .toolbar-inputs { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; min-width: 240px; }
  .toolbar-inputs input, .toolbar-inputs select { min-height: 38px; padding: 6px 10px; border-radius: 8px; border: 1px solid ${V.cellBorderHex}; background: #ffffff; color: ${V.inkHex}; font-size: 13px; }
  .toolbar-inputs input { flex: 1; min-width: 190px; }
  .toolbar-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .count-label { font-size: 12px; font-family: ui-monospace, monospace; color: ${V.mutedInkHex}; margin-right: 4px; }
  .view-btn { min-height: 36px; padding: 6px 12px; border-radius: 8px; border: 1px solid ${V.cellBorderHex}; background: #ffffff; color: ${V.inkHex}; font-size: 12px; font-weight: 600; cursor: pointer; }
  .view-btn.active { background: ${V.primaryHex}; color: #ffffff; border-color: ${V.primaryHex}; }
  .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 16px; }
  .showcase-card { border: 1.5px solid ${V.cellBorderHex}; border-radius: 14px; overflow: hidden; background: #ffffff; display: flex; flex-direction: column; break-inside: avoid; }
  .photo-wrap { width: 100%; height: 215px; background: #f4f4f1; border-bottom: 1px solid ${V.cellBorderHex}; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .animal-photo { width: 100%; height: 100%; object-fit: cover; display: block; }
  .photo-wrap.placeholder span { font-size: 46px; font-weight: 700; color: ${V.primaryHex}; opacity: 0.4; }
  .card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
  .card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .card-titles { min-width: 0; }
  .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: ${V.mutedInkHex}; font-weight: 600; }
  .animal-name { margin: 2px 0; font-size: 19px; line-height: 1.2; color: ${V.primaryHex}; }
  .breed-line { font-size: 12.5px; color: ${V.mutedInkHex}; }
  .price-col { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
  .price-tag { font-size: 17px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: ${V.primaryHex}; white-space: nowrap; }
  .badges-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid ${V.cellBorderHex}; background: #ffffff; color: ${V.inkHex}; font-weight: 600; }
  .badge.male { border-color: ${V.sireHex}; color: ${V.sireHex}; }
  .badge.female { border-color: ${V.damHex}; color: ${V.damHex}; }
  .badge.avail { border-color: ${V.primaryHex}; color: ${V.primaryHex}; }
  .badge.hold, .badge.reserved { border-color: ${V.accentHex}; color: ${V.accentHex}; }
  .alert-hold { padding: 7px 10px; border-radius: 8px; border: 1px solid ${V.accentHex}; background: #fff9f5; font-size: 11.5px; color: ${V.inkHex}; }
  .sale-notes { margin: 0; font-size: 13px; color: ${V.inkHex}; }
  .extra-meta { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: ${V.inkHex}; }
  .meta-line code { font-family: ui-monospace, Menlo, monospace; font-size: 11px; background: #f4f4f1; padding: 1px 4px; border-radius: 4px; }
  .pedigree-box { border: 1px solid ${V.cellBorderHex}; border-radius: 10px; padding: 9px 10px; background: #fafaf8; }
  .ped-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: ${V.mutedInkHex}; font-weight: 700; margin-bottom: 6px; }
  .ped-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ped-branch { border-left: 3px solid ${V.cellBorderHex}; padding-left: 7px; font-size: 11.5px; }
  .ped-branch.sire { border-left-color: ${V.sireHex}; }
  .ped-branch.dam { border-left-color: ${V.damHex}; }
  .ped-role { font-size: 9.5px; text-transform: uppercase; color: ${V.mutedInkHex}; font-weight: 700; }
  .ped-name { font-weight: 600; color: ${V.inkHex}; word-break: break-word; }
  .ped-gp { font-size: 10px; color: ${V.mutedInkHex}; margin-top: 2px; line-height: 1.3; }
  .card-actions { margin-top: auto; padding-top: 4px; }
  .inquire-btn { display: inline-block; width: 100%; text-align: center; padding: 9px 12px; border-radius: 9px; background: ${V.primaryHex}; color: #ffffff; text-decoration: none; font-size: 12.5px; font-weight: 600; }
  .inquire-btn:hover { opacity: 0.92; }
  .sheet-section { margin-top: 16px; overflow-x: auto; }
  .sheet-heading { font-size: 16px; color: ${V.primaryHex}; margin: 0 0 8px 0; }
  .stock-table { width: 100%; border-collapse: collapse; font-size: 12px; background: #ffffff; }
  .stock-table th, .stock-table td { border: 1px solid ${V.cellBorderHex}; padding: 7px 9px; text-align: left; vertical-align: top; }
  .stock-table th { background: #f4f4f1; color: ${V.primaryHex}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .muted { color: ${V.mutedInkHex}; font-size: 11px; }
  .empty-state { border: 1.5px dashed ${V.cellBorderHex}; border-radius: 14px; padding: 28px 20px; text-align: center; color: ${V.mutedInkHex}; }
  .empty-state h2, .empty-state h3 { margin: 0 0 8px 0; color: ${V.primaryHex}; }
  .hidden-screen { display: none; }
  .hidden-all { display: none; }
  .footer { margin-top: 22px; padding-top: 12px; border-top: 1px solid ${V.cellBorderHex}; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 11px; color: ${V.mutedInkHex}; }
  @media (max-width: 600px) {
    body { padding: 12px; }
    .cards-grid { grid-template-columns: 1fr; }
    .ped-grid { grid-template-columns: 1fr; }
  }
  @media print {
    body { padding: 0; }
    .no-print, .card-actions { display: none !important; }
    .cards-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
    .sheet-print-block { display: block !important; page-break-before: always; }
    .header { border-width: 1px; margin-bottom: 10px; }
  }
`,body:`
  <main class="shell">
    <header class="header">
      <div class="brand-row">
        ${W?`<img class="workspace-logo" src="${W}" alt="${i(H)} logo" />`:``}
        <div class="title-block">
          <h1>${i(X)}</h1>
          ${Y?`<p class="tagline">${i(Y)}</p>`:``}
          <div class="stats-line">
            ${Q.length} animal${Q.length===1?``:`s`} listed${B.length>0?` &middot; ${i(B.join(`, `))}`:``} &middot; Updated ${i(c(P))}
          </div>
          ${$.length>0?`<div class="contact-bar">${$.join(``)}</div>`:``}
        </div>
      </div>
      ${ye?`<div class="header-right"><div class="qr-wrap" data-qr-url="${i(Z)}">${ye}<div class="qr-label">Details</div></div></div>`:``}
    </header>

    ${Ae}
    ${Me}

    <footer class="footer">
      <span><strong>${i(H)}</strong>${U?` &middot; ${i(U)}`:``}</span>
      <span>${Ee?`Color genetics/genotype notes are unverified &middot; `:``}Zero-server static breeder showcase</span>
    </footer>
  </main>
  ${Ne}
`,metaTags:[`<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,`<meta name="color-scheme" content="light only" />`,`<meta name="workspace-preserve-accent-ink" content="true" />`]}),filename:b(M.workspaceName,N||void 0,P),animalCount:Q.length,speciesNames:B,reservedCount:we,activeWithdrawalWarnings:De,hasPhotosEmbedded:Te>0}}function T(e,t={}){return w(e,t).html}export{w as n,T as r,b as t};