const $ = id => document.getElementById(id);
const colors = {重大:'#bc382f',较大:'#c66d13',一般:'#826600',低:'#19866a'};
const key = 'dafeng-inspection-demo-v1';
const samples = [
  ['白驹兴业精密铸造','白驹镇','金属铸造','重大','熔融金属吊运、中频炉',120.22,33.26],
  ['白驹新禾木制品','白驹镇','木材加工','较大','粉尘涉爆、除尘设备',120.174,33.287],
  ['刘庄丰途冷链','刘庄镇','仓储物流','较大','制冷设备、叉车作业',120.323,33.165],
  ['白驹启源机械制造','白驹镇','机械制造','一般','起重作业、焊接',120.266,33.234],
  ['刘庄禾谷食品','刘庄镇','食品加工','一般','有限空间、设备清洗',120.272,33.126],
  ['刘庄嘉泰包装','刘庄镇','包装制品','低','机械伤害、消防通道',120.371,33.11],
].map(([name,town,industry,risk,points,lng,lat],i)=>({id:String(i+1),name,town,industry,risk,points,lng,lat,media:[],hazards:[]}));
samples[0].hazards.push({description:'熔炼区应急疏散通道堆放物料',due:'2026-12-18',major:true,closed:false},{description:'吊运区域警示标识缺失',due:'2026-12-20',major:false,closed:false});
samples.forEach(e=>e.demoLocation=true);
let data = samples;
try { data = JSON.parse(localStorage.getItem(key)) ?? samples; } catch {}
let selected = data[0]?.id;
const current = () => data.find(e=>e.id===selected);
function el(tag,value='',className=''){
  const node=document.createElement(tag);
  node.textContent=value;
  node.className=className;
  return node;
}
function button(label,action,style=''){
  const node=el('button',label,style);
  node.type='button';
  node.onclick=action;
  return node;
}
function persist(next,message){
  try { localStorage.setItem(key,JSON.stringify(next)); }
  catch { $('notice').textContent='保存失败，浏览器存储空间不足或不可用。'; return false; }
  data=next;
  render();
  $('notice').textContent=message;
  return true;
}
function update(id,fields,message){
  return persist(data.map(e=>e.id===id?{...e,...fields}:e),message);
}
function locate(e){return [(e.lng-120.10)/.35,(33.35-e.lat)/.30];}
function readAmapLink(text){
  const match=text.match(/https?:\/\/[^\s<>"，。；！）】]+/i);
  if(!match)return null;
  let url;
  try { url=new URL(match[0]); } catch { return null; }
  if(!['amap.com','www.amap.com','m.amap.com','surl.amap.com','uri.amap.com'].includes(url.hostname)||url.username||url.password)return null;
  url.protocol='https:';
  const marker=url.hostname==='uri.amap.com'&&url.pathname==='/marker';
  const position=marker?url.searchParams.get('position')?.split(','):[url.searchParams.get('longitude'),url.searchParams.get('latitude')];
  const [lng,lat]=position?.map(value=>value?.trim()?Number(value):NaN)??[];
  const latitude=marker&&url.searchParams.get('coordinate')==='wgs84'?null:lat;
  const coordinates=Number.isFinite(lng)&&Math.abs(lng)<=180&&Number.isFinite(latitude)&&Math.abs(latitude)<=90?{lng,lat:latitude}:{};
  return {url:url.href,name:url.searchParams.get('name')||'',...coordinates};
}
function mapUrl(e){
  if(e.mapLink)return readAmapLink(e.mapLink)?.url;
  if(e.demoLocation||(!e.locationName&&samples.some(sample=>sample.id===e.id&&sample.lng===e.lng&&sample.lat===e.lat)))return '';
  if(!Number.isFinite(e.lng)||!Number.isFinite(e.lat))return '';
  return 'https://uri.amap.com/marker?'+new URLSearchParams({position:e.lng+','+e.lat,name:e.locationName||e.name,coordinate:'gaode',callnative:'1'});
}
function drawMap(){
  const canvas=$('map').querySelector('canvas');
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=devicePixelRatio||1;
  canvas.width=w*dpr;canvas.height=h*dpr;
  const c=canvas.getContext('2d');
  c.setTransform(w*dpr/600,0,0,h*dpr/440,0,0);
  c.fillStyle='#e9f0e6';c.fillRect(0,0,600,440);
  function path(points,color,width){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  for(let i=0;i<15;i++) path([[0,i*33-60],[600,i*33+34]],'#dce8dc',1);
  for(let i=0;i<17;i++) path([[i*42-110,0],[i*42+10,440]],'#dce8dc',1);
  path([[18,440],[83,355],[161,320],[232,230],[331,189],[399,98],[460,58],[514,0]],'#abd6df',24);
  const roads=[[[0,137],[122,136],[218,177],[351,172],[600,230]],[[108,0],[145,90],[215,139],[273,243],[361,286],[444,440]],[[0,335],[160,310],[299,319],[441,302],[600,331]],[[44,0],[85,77],[198,101],[361,112],[494,89],[600,107]],[[358,0],[342,117],[372,212],[487,264],[536,440]]];
  roads.forEach(p=>{path(p,'#d6dfd5',9);path(p,'#fffefa',6);});
  c.fillStyle='#3a5760';c.font='bold 19px system-ui';c.fillText('白驹镇',87,105);c.fillText('刘庄镇',407,256);
  c.font='14px system-ui';c.fillText('↑ 北',548,34);
}
function render(){
  const open=data.flatMap(e=>e.hazards).filter(h=>!h.closed);
  $('stats').replaceChildren(...[['监管企业',data.length],['重大风险企业',data.filter(e=>e.risk==='重大').length],['待整改隐患',open.length],['待整改重大隐患',open.filter(h=>h.major).length]].map(([label,n])=>{
    const card=el('div',label,'card');card.append(el('b',n));return card;
  }));
  const q=$('query').value.trim().toLowerCase();
  const visible=data.filter(e=>(!$('town').value||e.town===$('town').value)&&(!$('risk').value||e.risk===$('risk').value)&&[e.name,e.industry,e.points].some(v=>v.toLowerCase().includes(q)));
  if(!visible.some(e=>e.id===selected)) selected=visible[0]?.id;
  $('count').textContent=visible.length+' 家';
  $('list').replaceChildren();
  $('pins').replaceChildren();
  visible.forEach((e,i)=>{
    const choose=()=>{selected=e.id;render();};
    const row=button(e.name,choose,'row'+(selected===e.id?' active':''));
    row.append(el('small',e.town+' · '+e.industry+' · '+e.risk+'风险'));
    row.setAttribute('aria-pressed',String(selected===e.id));
    $('list').append(row);
    if(!Number.isFinite(e.lng)||!Number.isFinite(e.lat))return;
    const [x,y]=locate(e);
    if(x<0||x>1||y<0||y>1)return;
    const pin=button(i+1,choose,'pin'+(selected===e.id?' active':''));
    pin.style.left=(3+x*94)+'%';pin.style.top=(4+y*92)+'%';
    pin.style.setProperty('--risk',colors[e.risk]);pin.title=e.name+' · '+e.risk+'风险';
    pin.setAttribute('aria-label',pin.title);$('pins').append(pin);
  });
  if(!visible.length) $('list').append(el('p','没有匹配企业','muted'));
  renderDetail();
}
function renderDetail(){
  const e=current(),panel=$('detail');
  panel.replaceChildren(el('h2','企业监管档案'));
  if(!e){panel.append(el('p','请选择企业','muted'));return;}
  const badge=el('span',e.risk+'风险','badge');
  badge.style.color=colors[e.risk];
  const facts=el('dl');
  [['所属乡镇',e.town],['行业类别',e.industry],['位置',e.locationName||(e.mapLink?'已导入高德定位':'待补充地点名称或地址')],['主要风险点',e.points||'待补充']].forEach(([label,value])=>facts.append(el('dt',label,'muted'),el('dd',value)));
  const actions=el('div','','actions');
  actions.append(button('导出 Excel',()=>exportRecord(e)),button('编辑档案',()=>edit(e)),button('登记隐患',()=>{
    $('hazardForm').reset();$('hazardDialog').dataset.id=e.id;$('hazardDialog').showModal();
  }));
  panel.append(el('h3',e.name),badge,facts,actions);
  const url=mapUrl(e);
  if(url){
    const link=el('a','在高德地图打开','map-link');
    link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    actions.append(link);
  }
  for(const module of e.modules ?? []){
    const section=el('section','','hazard custom-module');
    section.append(el('h4',module.title),el('p',module.content||'暂无内容'));
    panel.append(section);
  }
  panel.append(el('p','隐患记录（'+e.hazards.length+'）'));
  e.hazards.forEach((h,index)=>{
    const item=el('div','','hazard');
    item.append(el('small',(h.major?'重大事故隐患':'一般隐患')+' · '+(h.closed?'已销号':'待整改')+' · '+h.due),el('p',h.description));
    if(!h.closed) item.append(button('确认销号',()=>{
      if(confirm('确认已完成整改并复查通过？')) update(e.id,{hazards:e.hazards.map((entry,i)=>i===index?{...entry,closed:true}:entry)},'隐患已销号。');
    }));
    panel.append(item);
  });
  const upload=el('input');upload.type='file';upload.accept='image/*,video/*';upload.hidden=true;
  upload.onchange=()=>{
    const file=upload.files[0];
    if(!file)return;
    if(!/^(image|video)\//.test(file.type)||file.size>2*1024*1024){$('notice').textContent='请选择不超过 2 MB 的图片或视频。';return;}
    const reader=new FileReader();
    reader.onerror=()=>{$('notice').textContent='读取影像失败。';};
    reader.onload=()=>{
      const record=data.find(entry=>entry.id===e.id);
      update(e.id,{media:[...record.media,{url:reader.result,name:file.name,video:file.type.startsWith('video/')}]},'影像已保存。');
    };
    reader.readAsDataURL(file);
  };
  panel.append(el('p','现场影像（'+e.media.length+'）'),button('添加图片 / 视频',()=>upload.click()),upload);
  e.media.forEach(m=>{
    const media=el(m.video?'video':'img','','media');
    media.src=m.url;
    if(m.video)media.controls=true;
    else media.alt=m.name;
    panel.append(media);
  });
}
const moduleEditor=el('section','','module-editor');
const locationEditor=el('section','','module-editor');
const coordinates=$('editForm').elements.lng.closest('.pair');
const locationNote=coordinates.nextElementSibling;
locationNote.textContent='经纬度选填，使用高德坐标。示意地图只标注范围内的点位。';
const locationName=el('input');
locationName.name='locationName';locationName.placeholder='例如：厂区北门或完整地址';
const locationLabel=el('label','地点名称或详细地址');
locationLabel.append(locationName);
const mapInput=el('input');
mapInput.name='mapLink';mapInput.placeholder='粘贴高德地图分享链接或分享文字';
mapInput.oninput=()=>mapInput.setCustomValidity('');
const mapLabel=el('label','高德地图定位');
mapLabel.append(mapInput);
locationEditor.append(el('h3','企业位置'),locationLabel,mapLabel,el('small','保存时导入链接。链接包含高德坐标时，可自动填入经纬度。'));
coordinates.before(locationEditor);
for(const field of ['lng','lat']){
  const input=$('editForm').elements[field];
  input.required=false;
  input.min=field==='lng'?-180:-90;input.max=-Number(input.min);
}
const moduleRows=el('div');
function addModule({title='',content=''}={},focus=false){
  const row=el('div','','module-row');
  const titleLabel=el('label','模块名称');
  const titleInput=el('input');
  titleInput.value=title;
  titleInput.required=true;
  titleInput.placeholder='例如：应急联系人';
  titleInput.oninput=()=>titleInput.setCustomValidity('');
  titleLabel.append(titleInput);
  const contentLabel=el('label','模块内容');
  const contentInput=el('textarea');
  contentInput.rows=3;
  contentInput.value=content;
  contentLabel.append(contentInput);
  row.append(titleLabel,contentLabel,button('移除此模块',()=>{
    row.remove();
    addModuleButton.focus();
  }));
  moduleRows.append(row);
  if(focus)titleInput.focus();
}
const addModuleButton=button('＋ 添加自定义模块',()=>addModule({},true));
moduleEditor.append(el('h3','自定义信息模块'),moduleRows,addModuleButton);
$('editForm').querySelector('.actions').before(moduleEditor);
function edit(e){
  $('editTitle').textContent=e?'编辑企业档案':'新增监管企业';
  const form=$('editForm');
  form.reset();form.dataset.id=e?.id||'';
  moduleRows.replaceChildren();
  (e?.modules ?? []).forEach(module=>addModule(module));
  mapInput.setCustomValidity('');
  const values=e??{risk:'一般'};
  for(const field of ['name','town','industry','risk','points','lng','lat','locationName','mapLink']){
    if(values[field]!=null) form.elements.namedItem(field).value=values[field];
  }
  $('editor').showModal();
}
$('add').onclick=()=>edit();
$('editForm').onsubmit=event=>{
  event.preventDefault();
  const form=event.currentTarget,fields=Object.fromEntries(new FormData(form));
  fields.name=fields.name.trim();fields.industry=fields.industry.trim();
  if(!fields.name||!fields.industry){alert('请填写企业名称和行业类别。');return;}
  fields.lng=fields.lng===''?null:Number(fields.lng);
  fields.lat=fields.lat===''?null:Number(fields.lat);
  fields.locationName=fields.locationName.trim();
  fields.mapLink=fields.mapLink.trim();
  const previous=data.find(record=>record.id===form.dataset.id);
  if(fields.mapLink){
    const imported=readAmapLink(fields.mapLink);
    if(!imported){
      mapInput.setCustomValidity('请粘贴有效的高德地图 HTTPS 分享链接。');
      mapInput.reportValidity();
      return;
    }
    fields.mapLink=imported.url;
    fields.locationName ||= imported.name;
    if(fields.mapLink!==previous?.mapLink&&imported.lng!=null){
      fields.lng=imported.lng;
      fields.lat=imported.lat;
    }else if(fields.mapLink!==previous?.mapLink&&fields.lng===previous?.lng&&fields.lat===previous?.lat){
      fields.lng=null;
      fields.lat=null;
    }
  }
  const sameCoordinates=fields.lng===previous?.lng&&fields.lat===previous?.lat;
  fields.demoLocation=sameCoordinates&&Boolean(previous?.demoLocation??samples.some(e=>e.id===previous?.id&&e.lng===fields.lng&&e.lat===fields.lat));
  fields.modules=[];
  for(const row of moduleRows.children){
    const titleInput=row.querySelector('input');
    const title=titleInput.value.trim();
    if(!title){
      titleInput.setCustomValidity('请输入模块名称。');
      titleInput.reportValidity();
      return;
    }
    fields.modules.push({title,content:row.querySelector('textarea').value.trim()});
  }
  const id=form.dataset.id;
  const recordId=id||globalThis.crypto?.randomUUID?.()||String(Date.now());
  const oldSelection=selected;
  selected=recordId;
  const filters=['query','town','risk'].map($);
  const oldFilters=filters.map(input=>input.value);
  filters.forEach(input=>input.value='');
  const saved=id?update(id,fields,'企业档案已更新。'):persist([...data,{...fields,id:recordId,hazards:[],media:[]}],'企业已新增。');
  if(saved)$('editor').close();
  else{
    selected=oldSelection;filters.forEach((input,i)=>input.value=oldFilters[i]);
    alert('保存失败，浏览器存储空间不足或不可用。');
  }
};
$('hazardForm').onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(event.currentTarget),e=data.find(record=>record.id===$('hazardDialog').dataset.id);
  const description=values.get('description').trim();
  if(!description){alert('请填写隐患描述。');return;}
  if(update(e.id,{hazards:[...e.hazards,{description,due:values.get('due'),major:values.has('major'),closed:false}]},'隐患已登记。')) $('hazardDialog').close();
  else alert('保存失败，浏览器存储空间不足或不可用。');
};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
['query','town','risk'].forEach(id=>$(id).addEventListener('input',render));
Object.entries(colors).forEach(([risk,color])=>{
  const label=el('small'),dot=el('i','','dot');
  dot.style.setProperty('--risk',color);label.append(dot,risk+'风险');$('legend').append(label);
});
new ResizeObserver(drawMap).observe($('map'));
render();

function exportRecord(e){
  const sheets=[
    ['企业档案',[['项目','内容'],['企业名称',e.name],['所属乡镇',e.town],['行业类别',e.industry],['风险等级',e.risk],['主要风险点',e.points],['地点名称或详细地址',e.locationName],['高德地图链接',mapUrl(e)],['经度',e.lng],['纬度',e.lat]]],
    ['自定义模块',[['模块名称','模块内容'],...(e.modules??[]).map(m=>[m.title,m.content])]],
    ['隐患记录',[['隐患描述','类别','整改期限','状态'],...e.hazards.map(h=>[h.description,h.major?'重大事故隐患':'一般隐患',h.due,h.closed?'已销号':'待整改'])]],
    ['影像清单',[['文件名','类型'],...e.media.map(m=>[m.name,m.video?'视频':'图片'])]],
  ];
  const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const packageNamespace='http://schemas.openxmlformats.org/package/2006';
  const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const escape=value=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
  const entries={
    '[Content_Types].xml':'<Types xmlns="'+packageNamespace+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
    '_rels/.rels':'<Relationships xmlns="'+packageNamespace+'/relationships"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+office+'"><sheets>'+sheets.map(([name],i)=>'<sheet name="'+name+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+packageNamespace+'/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+office+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>',
  };
  sheets.forEach(([,rows],i)=>{
    const body=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((value,c)=>{
      const ref=String.fromCharCode(65+c)+(r+1);
      return typeof value==='number'?'<c r="'+ref+'"><v>'+value+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+escape(value)+'</t></is></c>';
    }).join('')+'</row>').join('');
    entries['xl/worksheets/sheet'+(i+1)+'.xml']='<worksheet xmlns="'+main+'"><cols><col min="1" max="2" width="38" customWidth="1"/><col min="3" max="4" width="18" customWidth="1"/></cols><sheetData>'+body+'</sheetData></worksheet>';
  });
  const url=URL.createObjectURL(makeWorkbook(entries));
  const link=el('a');
  link.href=url;
  link.download=e.name.replace(/[<>:"/\\|?*]/g,'_').slice(0,80)+'-企业档案.xlsx';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// XLSX uses a ZIP container. Store the small XML files without compression.
function makeWorkbook(entries){
  const encoder=new TextEncoder(),local=[],central=[];
  let offset=0,directorySize=0;
  const header=(size,fields)=>{
    const buffer=new ArrayBuffer(size),view=new DataView(buffer);
    for(const [position,value,width] of fields){
      if(width===4)view.setUint32(position,value,true);
      else view.setUint16(position,value,true);
    }
    return buffer;
  };
  for(const [path,xml] of Object.entries(entries)){
    const name=encoder.encode(path),bytes=encoder.encode(xml);
    let crc=0xffffffff;
    for(const byte of bytes){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    crc^=0xffffffff;
    local.push(header(30,[[0,0x04034b50,4],[4,20],[12,33],[14,crc,4],[18,bytes.length,4],[22,bytes.length,4],[26,name.length]]),name,bytes);
    central.push(header(46,[[0,0x02014b50,4],[4,20],[6,20],[14,33],[16,crc,4],[20,bytes.length,4],[24,bytes.length,4],[28,name.length],[42,offset,4]]),name);
    offset+=30+name.length+bytes.length;
    directorySize+=46+name.length;
  }
  const count=central.length/2;
  const end=header(22,[[0,0x06054b50,4],[8,count],[10,count],[12,directorySize,4],[16,offset,4]]);
  return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
