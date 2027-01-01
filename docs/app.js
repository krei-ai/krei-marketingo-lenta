'use strict';

const DATA = window.DEMO;
const $ = id => document.getElementById(id);
const make = (tag, text, cls) => {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (cls) element.className = cls;
  return element;
};
const paths = {
  chart:'<path d="M3 3v18h18M7 14l4-4 4 3 6-8"/>',
  megaphone:'<path d="m3 11 18-6v14L3 13v-2ZM7 14l2 7h3l-2-6M21 9v6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  images:'<rect x="7" y="3" width="14" height="14" rx="2"/><path d="M17 17v4H3V7h4m0 7 4-4 6 6 4-4"/>',
  camera:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  facebook:'<path d="M14 21V12h3l1-4h-4V6c0-1 .5-2 2-2h2V1h-3c-3 0-5 2-5 5v2H7v4h3v9"/>',
  linkedin:'<rect x="3" y="8" width="4" height="13"/><path d="M11 21V8h4v2c2-3 6-2 6 2v9M15 12v9"/><circle cx="5" cy="3" r="1.5"/>',
  play:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z"/>',
  music:'<path d="M14 3v13a4 4 0 1 1-4-4M14 3c1 4 4 5 7 5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  messages:'<path d="M21 11a8 8 0 0 1-8 8H5l-3 3V5a3 3 0 0 1 3-3h13a3 3 0 0 1 3 3Z"/><path d="M7 8h9M7 12h6"/>',
  users:'<circle cx="9" cy="7" r="4"/><path d="M1 21v-2a7 7 0 0 1 14 0v2m1-18a4 4 0 0 1 0 8m2 3a7 7 0 0 1 5 7"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  link:'<path d="m10 13 4-4m-6 7-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"/>',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = paths[name] || paths.chart;
  return svg;
}
const navItems = [
  ['overview','Apžvalga','chart','Rezultatai'],
  ['leads','Užklausų kelias','messages'],
  ['ads/meta_ads','Meta Ads','megaphone','Reklamos'],
  ['ads/google_ads','Google Ads','target'],
  ['organic','Visi socialiniai','images','Socialiniai tinklai'],
  ['organic/instagram','Instagram','camera',null,true],
  ['organic/facebook','Facebook','facebook',null,true],
  ['organic/linkedin','LinkedIn','linkedin',null,true],
  ['organic/youtube','YouTube','play',null,true],
  ['organic/tiktok','TikTok','music',null,true],
  ['website','Svetainė · GA4','globe','Kiti kanalai'],
  ['search','Google paieška','search'],
  ['newsletter','Naujienlaiškis','mail'],
  ['networking','Ryšiai','users'],
  ['sources','Šaltiniai','database'],
];
const sourceRoutes = {
  meta_ads:'ads/meta_ads',google_ads:'ads/google_ads',instagram:'organic/instagram',
  facebook:'organic/facebook',linkedin:'organic/linkedin',youtube:'organic/youtube',
  tiktok:'organic/tiktok',newsletter:'newsletter',google_organic:'search',
  referral:'networking',event:'networking',direct:'website',
};
const sourceIcons = {
  meta_ads:'megaphone',google_ads:'target',instagram:'camera',facebook:'facebook',
  linkedin:'linkedin',youtube:'play',tiktok:'music',newsletter:'mail',
  google_organic:'search',referral:'users',event:'users',direct:'globe',
};
const state = {route:'overview',from:DATA.defaultFrom,to:DATA.defaultTo,compare:true};
const fmt = new Intl.NumberFormat('lt-LT', {maximumFractionDigits:1});
const currency = new Intl.NumberFormat('lt-LT', {style:'currency',currency:'EUR'});
const count = n => fmt.format(n);
const dayStamp = iso => new Date(`${iso}T12:00:00Z`);
const iso = date => date.toISOString().slice(0,10);
function shift(value, days) { const result=dayStamp(value);result.setUTCDate(result.getUTCDate()+days);return iso(result); }
const numDays = (a,b) => Math.round((dayStamp(b)-dayStamp(a))/86400000)+1;
const dateLabel = value => new Intl.DateTimeFormat('lt-LT',{month:'2-digit',day:'2-digit',timeZone:'UTC'}).format(dayStamp(value));
const rangeLabel = (a,b) => a===b ? a : `${a} / ${b}`;
const ratio = (a,b) => b ? a/b*100 : null;
function format(value, unit='count') {
  if (value==null) return 'Nežinoma';
  if (unit==='eur') return currency.format(value/100);
  if (unit==='percent') return `${count(value)} %`;
  if (unit==='seconds') return `${count(value)} s`;
  return count(value);
}
const fields = ['enquiries','qualified','conversations','agreements','workshopEnquiries','assistantEnquiries','workshops','installs','trained','impressions','clicks','views','interactions','newFollowers','profileVisits','landingViews','spendCents','connections','positionSum','positionCount','sends','delivered','uniqueClicks','opens','replies','unsubscribes','bounces','sessions','engagedSessions','formStarts'];
const blank = () => Object.fromEntries(fields.map(key=>[key,0]));
function aggregate(from,to) {
  const days = DATA.days.filter(row=>row.date>=from&&row.date<=to);
  const sources = Object.fromEntries(DATA.sources.map(source=>[source.id,blank()]));
  const website = blank();
  for (const day of days) {
    for (const source of DATA.sources) for (const field of fields) sources[source.id][field] += day.sources[source.id][field]||0;
    for (const [field,value] of Object.entries(day.website)) website[field] += value;
  }
  const totals=blank();
  for(const row of Object.values(sources)) for(const field of fields) totals[field]+=row[field];
  return {sources,totals,website,days};
}
function sumSources(data,ids) {
  const total=blank();
  ids.forEach(id=>fields.forEach(field=>{total[field]+=data.sources[id][field]||0;}));
  return total;
}
function metricValue(row,key,days) {
  if(key==='ctr') return ratio(row.clicks,row.impressions);
  if(key==='cpe') return row.enquiries ? row.spendCents/row.enquiries : null;
  if(key==='engagementRate') return ratio(row.engagedSessions,row.sessions);
  if(key==='emailClickRate') return ratio(row.uniqueClicks,row.delivered);
  if(key==='position') return row.positionCount ? row.positionSum/row.positionCount : null;
  // One invented period-level unique observation, never a sum of daily Reach.
  if(key==='reach') return Math.round(row.impressions*.66/(1+days/45));
  return row[key];
}
function delta(value,previous,unit='count',lower=false) {
  const span=make('span',null,'delta');
  if(!state.compare){span.hidden=true;return span;}
  if(value==null||previous==null){span.classList.add('unavailable');span.textContent='Nėra palyginimo';return span;}
  const difference=value-previous;
  if(Math.abs(difference)<.00001){span.classList.add('same');span.textContent='0 · be pokyčio';return span;}
  span.classList.add((difference>0)!==lower?'better':'worse');
  span.append(icon(difference>0?'up':'down'));
  let text;
  if(unit==='percent') text=`${difference>0?'+':''}${count(difference)} proc. p.`;
  else if(previous===0) text=`+${format(difference,unit)} · buvo 0`;
  else text=`${difference>0?'+':''}${count(difference/previous*100)} %`;
  span.append(make('span',text));
  span.title=`Anksčiau: ${format(previous,unit)}`;
  return span;
}
function metric(label,value,previous,unit='count',lower=false) {
  const box=make('div',null,'metric');
  box.append(make('span',label,'metric-label'),make('strong',format(value,unit),`metric-value${unit==='eur'?' small-value':''}`),delta(value,previous,unit,lower));
  return box;
}
function metricStrip(current,previous,specs) {
  const grid=make('section',null,'metrics');grid.setAttribute('aria-label','Pagrindiniai rodikliai');
  for(const [key,label,unit='count',lower=false] of specs) grid.append(metric(label,metricValue(current,key,numDays(state.from,state.to)),metricValue(previous,key,numDays(state.from,state.to)),unit,lower));
  return grid;
}
function heading(tag,text) {return make(tag,text,text.includes('ū')?'sans-heading':'');}
function panel(title,link) {
  const section=make('section',null,'panel');
  const header=make('div',null,'panel-header');header.append(heading('h2',title));
  if(link){const a=make('a',link[0]);a.href=`#${link[1]}`;a.append(icon('arrow'));header.append(a);}
  section.append(header);return section;
}
function table(headings,rows,cls='data-table') {
  const scroll=make('div',null,'table-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',headings.join(', '));
  const element=make('table',null,cls),thead=make('thead'),tr=make('tr');
  headings.forEach(label=>{const th=make('th',label);th.scope='col';tr.append(th);});thead.append(tr);
  const tbody=make('tbody');
  rows.forEach(row=>{const line=make('tr');row.forEach((value,i)=>{const cell=make(i===0?'th':'td');if(i===0)cell.scope='row';cell.append(value instanceof Node?value:document.createTextNode(String(value)));line.append(cell);});tbody.append(line);});
  element.append(thead,tbody);scroll.append(element);return scroll;
}
function cellValue(value,previous,unit='count',lower=false) {
  const block=make('div');block.append(make('strong',format(value,unit)),delta(value,previous,unit,lower));return block;
}
function chartPanel(title,label,current,previous,valueForDay) {
  const section=panel(title),legend=make('div',null,'chart-caption');
  legend.append(make('span',label,'legend-key'));
  if(state.compare)legend.append(make('span','Ankstesnis laikotarpis','legend-key previous'));
  section.append(legend);
  const values=current.days.map(valueForDay),old=previous.days.map(valueForDay);
  const wrap=make('div');section.append(wrap);
  const svgNS='http://www.w3.org/2000/svg';
  function draw() {
    const width=Math.max(220,wrap.getBoundingClientRect().width),height=220;
    const svg=document.createElementNS(svgNS,'svg');svg.classList.add('chart');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('role','img');svg.setAttribute('aria-label',`${title}. ${label}: ${values.map(count).join(', ')}.`);
    const put=(tag,attrs,text)=>{const e=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([key,value])=>e.setAttribute(key,value));if(text!=null)e.textContent=text;svg.append(e);return e;};
    const left=34,right=16,top=18,bottom=37,plot=height-top-bottom;
    const peak=Math.max(1,...values,...(state.compare?old:[]));
    const step=peak<=4?1:Math.ceil(peak/4),maximum=Math.ceil(peak/step)*step;
    const x=i=>left+(values.length>1?i/(values.length-1):.5)*(width-left-right),y=v=>top+plot-v/maximum*plot;
    for(let value=0;value<=maximum;value+=step){put('line',{x1:left,y1:y(value),x2:width-right,y2:y(value),class:'grid-line'});put('text',{x:left-10,y:y(value)+5,'text-anchor':'end'},count(value));}
    const points=arr=>arr.map((value,i)=>`${x(i)},${y(value)}`).join(' ');
    if(state.compare&&old.length) put('polyline',{points:points(old),class:'previous-line'});
    put('polyline',{points:points(values),class:'current-line'});
    values.forEach((value,i)=>{const dot=put('circle',{cx:x(i),cy:y(value),r:3});const title=document.createElementNS(svgNS,'title');title.textContent=`${current.days[i].date}: ${count(value)}`;dot.append(title);});
    const marks=values.length<=1?[0]:width>460?[0,Math.floor((values.length-1)/2),values.length-1]:[0,values.length-1];
    [...new Set(marks)].forEach(i=>{if(current.days[i])put('text',{x:x(i),y:height-7,'text-anchor':i===0?'start':i===values.length-1?'end':'middle'},dateLabel(current.days[i].date));});
    wrap.replaceChildren(svg);
  }
  const detail=make('details',null,'exact');detail.append(make('summary','Dienų skaičiai'));
  const columns=['Data',label,...(state.compare?['Anksčiau']:[])];
  detail.append(table(columns,current.days.map((row,i)=>[row.date,count(values[i]),...(state.compare?[count(old[i]||0)]:[])])));
  section.append(detail);
  section._draw=draw;
  return section;
}
function funnel(current,previous) {
  const section=panel('Užklausų kelias',['Išsamiau','leads']),list=make('div',null,'funnel');
  for(const [key,label] of [['enquiries','Užklausos'],['qualified','Tinkamos'],['conversations','Pokalbiai'],['agreements','Susitarimai']]) {
    const row=make('div',null,'funnel-row'),labelRow=make('div',null,'funnel-label'),right=make('div');
    right.append(make('strong',count(current[key])));labelRow.append(make('span',label),right);
    const track=make('div',null,'track'),fill=make('span');fill.style.width=`${current.enquiries?current[key]/current.enquiries*100:0}%`;track.append(fill);
    row.append(labelRow,track);list.append(row);
  }
  section.append(list,make('p',`${count(current.workshops)} mokymų ir ${count(current.installs)} diegimų susitarimai.`,'panel-note'));
  return section;
}
function channelTable(current,previous,filter=()=>true) {
  const section=panel('Iš kur ateina užklausos');
  const selected=DATA.sources.filter(filter).sort((a,b)=>current.sources[b.id].enquiries-current.sources[a.id].enquiries);
  const total=selected.reduce((sum,source)=>sum+current.sources[source.id].enquiries,0);
  const rows=selected.map(source=>{
    const now=current.sources[source.id],old=previous.sources[source.id];
    const link=make('a',null,'channel-name');link.href=`#${sourceRoutes[source.id]}`;link.append(icon(sourceIcons[source.id]),make('span',source.label));
    const share=make('div',null,'channel-share'),track=make('span',null,'mini-track'),fill=make('span');fill.style.width=`${total?now.enquiries/total*100:0}%`;track.append(fill);share.append(track,make('span',`${count(total?now.enquiries/total*100:0)} %`));
    return [link,cellValue(now.enquiries,old.enquiries),cellValue(now.qualified,old.qualified),cellValue(now.agreements,old.agreements),share];
  });
  section.append(table(['Kanalas','Užklausos','Tinkamos','Susitarimai','Dalis'],rows,'channel-table'));
  section.append(make('p','Užklausa priskiriama vienam pirminiam kanalui. Peržiūros ir paspaudimai nėra klientai.','panel-note'));
  return section;
}
function pairPanel(title,current,previous,specs) {
  const section=panel(title);
  for(const [key,label] of specs){const row=make('div',null,'split-stat'),right=make('div');right.append(make('strong',count(current[key])),delta(current[key],previous[key]));row.append(make('span',label),right);section.append(row);}
  return section;
}
function definitions() {
  const details=make('details',null,'panel explanation');details.append(make('summary','Kaip skaičiuojama'));
  details.append(make('p','Užklausos, tinkamos užklausos, pokalbiai ir susitarimai priskiriami pirmos užklausos laikotarpiui. Viena užklausa gali pasiekti kelis etapus.'));
  details.append(make('p','Tinkamoje užklausoje aiškiai įvardytas įmonės poreikis. Susitarimas reiškia užsakytus mokymus arba sutartą asistento diegimą. Tai nėra gautas mokėjimas.'));
  details.append(make('p','Apmokytos įmonės skaičiuojamos pagal įvykusių mokymų datą. Jos gali būti užsakiusios anksčiau, todėl tai atskiras rodiklis.'));
  details.append(make('p','Lyginamas tokios pat trukmės ankstesnis laikotarpis. Žalia reiškia gerėjimą, raudona blogėjimą. Mažesnė reklamos užklausos kaina ir paieškos pozicija yra geriau.'));
  return details;
}
function overview(current,previous) {
  const root=$('content'),now=current.totals,old=previous.totals;
  root.append(metricStrip(now,old,[['enquiries','Užklausos'],['qualified','Tinkamos užklausos'],['workshops','Užsakyti mokymai'],['trained','Apmokytos įmonės']]));
  const grid=make('div',null,'content-grid');
  grid.append(chartPanel('Užklausų eiga','Užklausos',current,previous,row=>Object.values(row.sources).reduce((sum,source)=>sum+source.enquiries,0)),funnel(now,old));root.append(grid,channelTable(current,previous));
  const pair=make('div',null,'summary-pair');pair.append(pairPanel('Ko ieško įmonės',now,old,[['workshopEnquiries','DI mokymų užklausos'],['assistantEnquiries','Asistentų užklausos']]),pairPanel('Susitarimai',now,old,[['workshops','Užsakyti mokymai'],['installs','Sutarti diegimai']]));root.append(pair,definitions());
}
function leads(current,previous) {
  const root=$('content'),now=current.totals,old=previous.totals;
  root.append(metricStrip(now,old,[['enquiries','Užklausos'],['qualified','Tinkamos užklausos'],['conversations','Pokalbiai'],['agreements','Susitarimai']]));
  const grid=make('div',null,'summary-pair');grid.append(funnel(now,old),pairPanel('Ko ieško įmonės',now,old,[['workshopEnquiries','DI mokymai'],['assistantEnquiries','Asistentų diegimas']]));root.append(grid);
  root.append(channelTable(current,previous));
  const pair=make('div',null,'summary-pair');pair.append(pairPanel('Užklausų formos',now,old,[['workshopEnquiries','Mokymų forma'],['assistantEnquiries','Asistento forma']]),pairPanel('Rezervuoti darbai',now,old,[['workshops','DI mokymai'],['installs','Asistentų diegimai']]));root.append(pair,definitions());
}
const platformSpecs={
  meta_ads:[['enquiries','Užklausos'],['clicks','Paspaudimai'],['ctr','CTR','percent'],['cpe','Užklausos kaina','eur',true]],
  google_ads:[['enquiries','Užklausos'],['clicks','Paspaudimai'],['ctr','CTR','percent'],['cpe','Užklausos kaina','eur',true]],
  instagram:[['reach','Reach'],['interactions','Sąveikos'],['newFollowers','Nauji sekėjai'],['enquiries','Užklausos']],
  facebook:[['reach','Reach'],['interactions','Sąveikos'],['newFollowers','Nauji sekėjai'],['enquiries','Užklausos']],
  linkedin:[['impressions','Parodymai'],['clicks','Paspaudimai'],['newFollowers','Nauji sekėjai'],['enquiries','Užklausos']],
  youtube:[['views','Vaizdo peržiūros'],['interactions','Sąveikos'],['newFollowers','Nauji prenumeratoriai'],['enquiries','Užklausos']],
  tiktok:[['views','Vaizdo peržiūros'],['interactions','Sąveikos'],['newFollowers','Nauji sekėjai'],['enquiries','Užklausos']],
  ga4:[['sessions','Sesijos'],['engagementRate','Įsitraukimas','percent'],['formStarts','Pradėtos formos'],['enquiries','Pateiktos užklausos']],
  google_organic:[['clicks','Paspaudimai'],['impressions','Parodymai'],['ctr','CTR','percent'],['position','Vidutinė pozicija','count',true]],
  newsletter:[['delivered','Pristatyta'],['uniqueClicks','Unikalūs paspaudimai'],['emailClickRate','Paspaudimų dalis','percent'],['enquiries','Užklausos']],
};
function allocation(total,i,weights=[.5,.3,.2]) {
  return i===weights.length-1?total-weights.slice(0,-1).reduce((sum,w)=>sum+Math.floor(total*w),0):Math.floor(total*weights[i]);
}
function contentTable(id,now,old) {
  const isAds=['meta_ads','google_ads'].includes(id);
  const titles=isAds?['DI mokymai vadovams','DI praktika komandai','Asistentas kasdienai']:id==='ga4'?['Mokymai įmonėms','Asistentų diegimas','Praktiniai pavyzdžiai']:id==='google_organic'?['DI mokymai įmonėms','DI asistentas komandai','Praktiniai DI mokymai']:['DI praktika darbe','Komandos darbo įpročiai','Asistentas kasdienai'];
  const section=panel(isAds?'Kampanijų rezultatai':id==='ga4'?'Svetainės puslapiai':id==='google_organic'?'Paieškos užklausos':'Turinio temos');
  if(isAds){
    section.append(table(['Kampanija','Užklausos','Paspaudimai','Reklamos išlaidos'],titles.map((title,i)=>[title,cellValue(allocation(now.enquiries,i),allocation(old.enquiries,i)),cellValue(allocation(now.clicks,i),allocation(old.clicks,i)),cellValue(allocation(now.spendCents,i),allocation(old.spendCents,i),'eur',true)]),'channel-table'));
  }else{
    const key=id==='ga4'?'sessions':id==='google_organic'?'clicks':'views';
    const label=id==='ga4'?'Sesijos':id==='google_organic'?'Paspaudimai':'Peržiūros';
    section.append(table([id==='ga4'?'Puslapis':id==='google_organic'?'Užklausa':'Tema',label,'Užklausos'],titles.map((title,i)=>[title,cellValue(allocation(now[key],i),allocation(old[key],i)),cellValue(allocation(now.enquiries,i),allocation(old.enquiries,i))])));
    if(!['ga4','google_organic'].includes(id))section.append(make('p','Užklausos priskirtos pagal turinio nuorodą. Sąveikos ir peržiūros nėra užklausos.','panel-note'));
  }
  return section;
}
function reportDetails(id,now,old) {
  const details=make('details',null,'panel');details.append(make('summary','Visi laikotarpio rodikliai'));
  let specs=platformSpecs[id];
  if(['meta_ads','google_ads'].includes(id))specs=[...specs,['impressions','Parodymai'],['landingViews','Nukreipimo puslapio peržiūros'],['spendCents','Reklamos išlaidos','eur',true]];
  if(id==='newsletter')specs=[...specs,['sends','Išsiųsti laiškai'],['opens','Atidarymai, papildomas rodiklis'],['replies','Atsakymai'],['unsubscribes','Atsisakymai','count',true],['bounces','Nepristatyta','count',true]];
  const periodDays=numDays(state.from,state.to);
  details.append(table(['Rodiklis','Dabar',...(state.compare?['Anksčiau','Pokytis']:[])],specs.map(([key,label,unit='count',lower=false])=>{
    const value=metricValue(now,key,periodDays),previous=metricValue(old,key,periodDays);
    return [label,format(value,unit),...(state.compare?[format(previous,unit),delta(value,previous,unit,lower)]:[])];
  })));
  return details;
}
function newsletterCampaigns(current,previous) {
  const section=panel('Išsiųsti naujienlaiškiai');
  const sends=current.days.filter(row=>row.sources.newsletter.sends);
  if(!sends.length){section.append(make('p','Šiuo laikotarpiu naujienlaiškių nesiųsta. Pasirinkite ilgesnį laikotarpį.','empty'));return section;}
  section.append(table(['Tema','Data','Pristatyta','Unikalūs paspaudimai'],sends.map((row,i)=>[i%2?'DI įpročiai komandai':'Vienas praktiškas DI pavyzdys',row.date,count(row.sources.newsletter.delivered),count(row.sources.newsletter.uniqueClicks)]),'channel-table'));
  section.append(make('p','Paspaudimai unikalūs kiekviename laiške. Tas pats žmogus keliuose laiškuose gali būti suskaičiuotas pakartotinai.','panel-note'));
  return section;
}
function platform(id,current,previous) {
  const root=$('content'),now=id==='ga4'?current.website:current.sources[id],old=id==='ga4'?previous.website:previous.sources[id];
  root.append(metricStrip(now,old,platformSpecs[id]));
  const chartKey=['meta_ads','google_ads','google_organic'].includes(id)?'clicks':id==='newsletter'?'uniqueClicks':id==='ga4'?'sessions':id==='linkedin'?'impressions':'views';
  const chartLabel={clicks:'Paspaudimai',views:'Peržiūros',impressions:'Parodymai',sessions:'Sesijos',uniqueClicks:'Unikalūs paspaudimai'}[chartKey];
  const grid=make('div',null,'content-grid');
  grid.append(chartPanel('Laikotarpio eiga',chartLabel,current,previous,row=>(id==='ga4'?row.website:row.sources[id])[chartKey]));
  if(id==='ga4'){
    const section=pairPanel('Nuo apsilankymo iki užklausos',now,old,[['formStarts','Pradėtos formos'],['enquiries','Pateiktos užklausos']]);section.append(make('p','Svetainės užklausos jau įtrauktos į bendrą lentos rezultatą.','panel-note'));grid.append(section);
  }else grid.append(pairPanel('Užklausos iš kanalo',now,old,[['enquiries','Užklausos'],['qualified','Tinkamos'],['agreements','Susitarimai']]));
  root.append(grid,id==='newsletter'?newsletterCampaigns(current,previous):contentTable(id,now,old));
  if(id==='youtube'){
    const snapshot=panel('Kanalo būsena');snapshot.append(make('p','Prenumeratoriai 2026-12-04: 184. Tai vienos dienos būsena, ji nepriklauso nuo pasirinkto laikotarpio.','quiet'));root.append(snapshot);
  }
  root.append(reportDetails(id,now,old));
}
function socialOverview(current,previous) {
  const root=$('content'),ids=DATA.sources.filter(source=>source.group==='organic').map(source=>source.id),now=sumSources(current,ids),old=sumSources(previous,ids);
  root.append(metricStrip(now,old,[['enquiries','Užklausos'],['qualified','Tinkamos užklausos'],['conversations','Pokalbiai'],['agreements','Susitarimai']]));
  const grid=make('div',null,'social-grid');
  ids.forEach(id=>{const source=DATA.sources.find(source=>source.id===id),section=panel(source.label,['Atverti',sourceRoutes[id]]),stats=make('div',null,'social-card-stats');
    for(const [key,label] of [['views','Peržiūros'],['enquiries','Užklausos']]){const block=make('div');block.append(make('span',label,'metric-label'),make('strong',count(current.sources[id][key])),delta(current.sources[id][key],previous.sources[id][key]));stats.append(block);}
    section.append(stats);grid.append(section);
  });
  root.append(grid,channelTable(current,previous,source=>source.group==='organic'));
}
function networking(current,previous) {
  const root=$('content'),ids=['referral','event'],now=sumSources(current,ids),old=sumSources(previous,ids);
  root.append(metricStrip(now,old,[['connections','Nauji ryšiai'],['enquiries','Užklausos'],['conversations','Pokalbiai'],['agreements','Susitarimai']]));
  const grid=make('div',null,'content-grid');grid.append(chartPanel('Užklausų eiga','Užklausos',current,previous,row=>ids.reduce((sum,id)=>sum+row.sources[id].enquiries,0)),pairPanel('Ryšių rezultatai',now,old,[['qualified','Tinkamos užklausos'],['workshops','Užsakyti mokymai'],['installs','Sutarti diegimai']]));
  root.append(grid,channelTable(current,previous,source=>source.group==='networking'));
}
function sourcesView() {
  const root=$('content'),section=panel('Demonstracijos šaltiniai');
  section.append(make('p','Visi kanalai naudoja vietinius pavyzdinius duomenis. Pasirinkite kanalą, kad atvertumėte jo rezultatus.','panel-note'));
  const grid=make('div',null,'source-grid');
  const sources=navItems.filter(row=>row[0].includes('/')||['website','search','newsletter'].includes(row[0]));
  for(const [route,title,name] of sources){const row=make('div',null,'source-row'),a=make('a');a.href=`#${route}`;a.append(icon(name),make('span',title));row.append(a,make('span','Vietiniai duomenys'));grid.append(row);}
  section.append(grid);root.append(section);
  const info=panel('Duomenų ribos');info.append(make('p',`Pasirenkami laikotarpiai: ${DATA.selectableFrom} / ${DATA.asOf}. Ankstesnio laikotarpio duomenys paruošti palyginimui.`),make('p','GA4 ir Search Console yra stebėjimo šaltiniai. Jie nesukuria papildomų užklausų bendrame rezultate.','panel-note'));root.append(info);
}
const subtitles={
  overview:'DI mokymai ir asistentai komandoms',leads:'Nuo pirmos užklausos iki sutarto darbo',
  'ads/meta_ads':'DI mokymų ir asistentų reklama','ads/google_ads':'DI mokymų ir asistentų reklama',
  organic:'Turinio rodikliai ir atskirai priskirtos užklausos',
  'organic/facebook':'Paskyros analitika, įskaitant mokamą sklaidą',
  'organic/instagram':'Paskyros analitika, įskaitant mokamą sklaidą',
  'organic/linkedin':'DI praktika įmonėms ir komandoms','organic/youtube':'Praktiniai DI vaizdo įrašai',
  'organic/tiktok':'Trumpi DI praktikos vaizdo įrašai',website:'GA4 · tik lankytojai, sutikę su statistinių duomenų rinkimu',
  search:'Search Console · nemokama Google paieška',newsletter:'Praktiniai DI pavyzdžiai prenumeratoriams',
  networking:'Rekomendacijos ir susitikimai renginiuose',sources:'Visi skaičiai paruošti tik demonstracijai',
};
let chartObserver;
function render() {
  const title=navItems.find(row=>row[0]===state.route)?.[1]||'Apžvalga';
  $('page-title').textContent=title; $('page-title').classList.toggle('sans-heading',title.includes('ū'));
  $('page-subtitle').textContent=subtitles[state.route];document.title=`${title} | krei`;
  document.querySelectorAll('[data-route]').forEach(a=>{if(a.dataset.route===state.route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  const days=numDays(state.from,state.to),priorFrom=shift(state.from,-days),priorTo=shift(state.from,-1);
  $('period-range').textContent=rangeLabel(state.from,state.to);
  {const r=$('comparison-range'),d=document.createElement('span');d.className='nowrap';d.textContent=rangeLabel(priorFrom,priorTo);r.replaceChildren('Lyginama su ',d);}$('comparison-range').hidden=!state.compare;
  $('date-from').value=state.from;$('date-to').value=state.to;
  const current=aggregate(state.from,state.to),previous=aggregate(priorFrom,priorTo);
  chartObserver?.disconnect();$('content').replaceChildren();
  if(state.route==='overview')overview(current,previous);
  else if(state.route==='leads')leads(current,previous);
  else if(state.route==='organic')socialOverview(current,previous);
  else if(state.route==='networking')networking(current,previous);
  else if(state.route==='sources')sourcesView();
  else {const id=state.route==='website'?'ga4':state.route==='search'?'google_organic':state.route==='newsletter'?'newsletter':state.route.split('/')[1];platform(id,current,previous);}
  chartObserver=new ResizeObserver(entries=>entries.forEach(entry=>entry.target._draw?.()));
  document.querySelectorAll('#content .panel').forEach(section=>{if(section._draw){section._draw();chartObserver.observe(section);}});
  $('announcer').textContent=`${title}. ${rangeLabel(state.from,state.to)}. Pavyzdiniai duomenys.`;
}
function route() {
  const hash=location.hash.slice(1);
  state.route=navItems.some(row=>row[0]===hash)?hash:'overview';
  render();
}
for(const [route,title,name,group,nested] of navItems){
  if(group)$('navigation').append(make('span',group,'nav-group'));
  const a=make('a',null,`nav-link${nested?' nested':''}`);a.href=`#${route}`;a.dataset.route=route;a.append(icon(name),make('span',title));$('navigation').append(a);
}
$('calendar-icon').append(icon('calendar'));
for(const field of ['date-from','date-to']){$(field).min=DATA.selectableFrom;$(field).max=DATA.asOf;}
$('period').addEventListener('change',event=>{
  const value=event.target.value;
  if(value==='custom'){$('custom-period').open=true;$('date-from').focus();return;}
  if(value==='today')state.from=state.to=DATA.asOf;
  else if(value==='previous'){state.from=shift(DATA.defaultFrom,-7);state.to=shift(DATA.defaultTo,-7);}
  else {state.to=DATA.defaultTo;state.from=shift(state.to,value==='month'?-27:-6);}
  $('custom-period').open=false;$('date-error').hidden=true;render();
});
$('date-form').addEventListener('submit',event=>{
  event.preventDefault();const from=$('date-from').value,to=$('date-to').value;
  const priorFrom=shift(from,-numDays(from,to));
  let message='';
  if(from>to)message='Pradžios data turi būti ne vėlesnė už pabaigos datą.';
  else if(from<DATA.selectableFrom||to>DATA.asOf)message=`Pasirinkite datas nuo ${DATA.selectableFrom} iki ${DATA.asOf}.`;
  else if(state.compare&&priorFrom<DATA.dataFrom)message='Šiam palyginimui neužtenka ankstesnių duomenų. Pasirinkite trumpesnį laikotarpį arba išjunkite palyginimą.';
  $('date-error').textContent=message;$('date-error').hidden=!message;
  if(message)return;
  state.from=from;state.to=to;$('period').value='custom';$('custom-period').open=false;render();
});
$('compare').addEventListener('change',event=>{
  if(event.target.checked&&shift(state.from,-numDays(state.from,state.to))<DATA.dataFrom){
    event.target.checked=false;
    $('custom-period').open=true;
    $('date-error').textContent='Šiam palyginimui neužtenka ankstesnių duomenų. Pasirinkite trumpesnį laikotarpį.';
    $('date-error').hidden=false;
    return;
  }
  state.compare=event.target.checked;render();
});
window.addEventListener('hashchange',()=>{route();$('main').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});
route();
