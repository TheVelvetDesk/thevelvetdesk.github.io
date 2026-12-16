// Small, uncompressed ZIP writer for a single-sheet Office Open XML workbook.
function zip(files){
 const encode=s=>new TextEncoder().encode(s),parts=[],directory=[];
 let offset=0,length=0;
 function block(n,fields){
  const a=new Uint8Array(n),v=new DataView(a.buffer);
  for(const [k,value,size] of fields)v[size===4?'setUint32':'setUint16'](k,value,true);
  return a;
 }
 for(const [path,body] of Object.entries(files)){
  const name=encode(path),data=encode(body);
  let crc=-1;
  for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=crc>>>1^(crc&1?0xedb88320:0)}
  const fields=[[4,20],[12,33],[14,~crc,4],[18,data.length,4],[22,data.length,4],[26,name.length]];
  parts.push(block(30,[[0,0x04034b50,4],...fields]),name,data);
  directory.push(block(46,[[0,0x02014b50,4],[4,20],...fields.map(([k,...a])=>[k+2,...a]),[42,offset,4]]),name);
  offset+=30+name.length+data.length;length+=46+name.length;
 }
 const n=directory.length/2;
 return new Blob([...parts,...directory,block(22,[[0,0x06054b50,4],[8,n],[10,n],[12,length,4],[16,offset,4]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function workbook(groups,pages){
 const ns='http://schemas.openxmlformats.org/',office=ns+'officeDocument/2006/relationships',main=ns+'spreadsheetml/2006/main';
 const relationship=(type,target)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+office+'/'+type+'" Target="'+target+'"/></Relationships>';
 const rows=[['Symbol','Item','Material USD each',...pages.map(p=>'PDF p. '+p),'Quantity','Material USD']];
 const col=i=>String.fromCharCode(65+i),last=pages.length+2,Q=col(last+1),T=col(last+2);
 let total=0;
 groups.forEach((g,i)=>{
  const counts=pages.map(p=>g.marks.filter(m=>m.page===p).length),q=g.marks.length;
  const amount=Math.round(g.price*100)*q/100;total+=amount;
  rows.push([i+1,g.name,g.price,...counts,['SUM(D'+(i+2)+':'+col(last)+(i+2)+')',q],['ROUND(C'+(i+2)+'*'+Q+(i+2)+',2)',amount]]);
 });
 rows.push(['','Materials total',...Array(pages.length+2).fill(''),['SUM('+T+'2:'+T+(groups.length+1)+')',Math.round(total*100)/100]]);
 rows.push(['','Review quantities against original plans. Unit prices are user inputs. Labor, tax and waste excluded.']);
 const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const xml=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,i)=>'<c r="'+col(i)+(r+1)+'" s="'+(r===0?1:r===groups.length+1?i===last+2?4:3:r<=groups.length&&(i===2||i===last+2)?2:0)+'"'+(Array.isArray(v)?'><f>'+v[0]+'</f><v>'+v[1]+'</v>':typeof v==='number'?'><v>'+v+'</v>':' t="inlineStr"><is><t>'+esc(v)+'</t></is>')+'</c>').join('')+'</row>').join('');
 return zip({
 '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
 '_rels/.rels':relationship('officeDocument','xl/workbook.xml'),
 'xl/_rels/workbook.xml.rels':relationship('worksheet','worksheets/sheet1.xml').replace('</Relationships>','<Relationship Id="rId2" Type="'+office+'/styles" Target="styles.xml"/></Relationships>'),
 'xl/styles.xml':'<styleSheet xmlns="'+main+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF173349"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173349"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD7EEE9"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0"/><xf numFmtId="164" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
 'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+office+'"><sheets><sheet name="Materials" sheetId="1" r:id="rId1"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="36" customWidth="1"/><col min="3" max="17" width="21" customWidth="1"/></cols><sheetData>'+xml+'</sheetData></worksheet>'
 });
}
