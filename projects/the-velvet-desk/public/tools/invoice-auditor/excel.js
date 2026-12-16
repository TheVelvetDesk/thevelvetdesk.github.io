// XLSX importer. Reads only workbook metadata, styles, strings and worksheet values.
// Formula cells use the cached value. No scripts, plugins or external references run.
(() => {
  'use strict';
  const MB = 1024 * 1024;
  const decode = new TextDecoder('utf-8', {fatal:true});
  function check(ok, msg='This workbook is invalid or unsupported. Save a new .xlsx copy or export CSV.') {
    if (!ok) throw new Error(msg);
  }
  const crcTable = Uint32Array.from({length:256}, (_, i) => {
    for (let n=0;n<8;n++) i = i & 1 ? (i>>>1)^0xedb88320 : i>>>1;
    return i;
  });
  function crc32(data) {
    let crc=-1;
    for (const byte of data) crc = crcTable[(crc^byte)&255]^(crc>>>8);
    return (~crc)>>>0;
  }
  function openZip(buffer) {
    check(buffer.byteLength <= 20*MB, 'Please choose an XLSX file smaller than 20 MB.');
    const view = new DataView(buffer);
    const u16 = p=>view.getUint16(p,true), u32 = p=>view.getUint32(p,true);
    const bytes = (p,size)=>new Uint8Array(buffer,p,size);
    const len = view.byteLength, files = new Map();
    let e = len-22;
    while (e>=Math.max(0,len-65557) && (u32(e)!==0x06054b50 || e+22+u16(e+20)!==len)) e--;
    check(e>=Math.max(0,len-65557) && !u32(e+4) && u16(e+8)===u16(e+10));
    const count = u16(e+10), directory = u32(e+16);
    check(count<=2048 && directory+u32(e+12)===e);
    let p = directory;
    for(let i=0;i<count;i++){
      check(p+46<=e && u32(p)===0x02014b50);
      const size=u32(p+24), compressed=u32(p+20), crc=u32(p+16);
      const offset=u32(p+42), method=u16(p+10), nameLen=u16(p+28);
      const next = p+46+nameLen+u16(p+30)+u16(p+32);
      check(next<=e && !(u16(p+8)&1), 'Encrypted or damaged workbook. Please export an unlocked XLSX copy.');
      const name=decode.decode(bytes(p+46,nameLen));
      check(!files.has(name));
      files.set(name,{size,compressed,crc,offset,method});
      p=next;
    }
    let total=0;
    async function xml(path, root) {
      const file=files.get(path);
      check(file);
      const {size,compressed,crc,offset,method}=file;
      total+=size;
      check(size<=16*MB && total<=40*MB,'The workbook expands beyond the size limit. Export a smaller sheet.');
      check(offset+30<=directory && u32(offset)===0x04034b50 && u16(offset+8)===method);
      const start=offset+30+u16(offset+26)+u16(offset+28);
      check(start+compressed<=directory);
      let data = bytes(start,compressed);
      if(method===8){
        check(typeof DecompressionStream==='function','Use a current browser to import XLSX, or export as CSV.');
        const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const expanded=new Uint8Array(size);
        let used=0;
        for(;;){
          const {done,value}=await reader.read();
          if(done) break;
          if(used+value.length>size){await reader.cancel();throw new Error('Invalid compressed workbook size.');}
          expanded.set(value,used);
          used+=value.length;
        }
        check(used===size);
        data=expanded;
      } else check(method===0 && size===compressed);
      check(crc32(data)===crc,'Workbook integrity check failed. Save a fresh copy.');
      const text=decode.decode(data);
      check(!/<!\s*(?:DOCTYPE|ENTITY)|<\?xml-stylesheet|\u0000/i.test(text),'Unsupported XML declaration in workbook.');
      // Bound markup density before building an inert XML document.
      let tags=0;
      for(let i=0;i<text.length;i++) if(text.charCodeAt(i)===60) tags++;
      check(tags<1100000,'Too many cells in this sheet. Export a smaller batch.');
      const doc=new DOMParser().parseFromString(text,'application/xml');
      check(!doc.doctype && !doc.getElementsByTagNameNS('*','parsererror').length && doc.documentElement.localName===root);
      return doc.documentElement;
    }
    return {xml,has:path=>files.has(path)};
  }
  function children(el,name){
    return el?Array.from(el.children).filter(x=>x.localName===name):[];
  }
  const first=(el,name)=>children(el,name)[0];
  const attr=(el,name)=>el?.getAttribute(name);
  function richText(el){
    return Array.from(el?.children||[], part=>part.localName==='t'?part.textContent:
      part.localName==='r'?first(part,'t')?.textContent||'':'').join('');
  }
  function dateStyles(styles){
    const formats=new Map(children(first(styles,'numFmts'),'numFmt').map(el=>[+attr(el,'numFmtId'),attr(el,'formatCode')||'']));
    return children(first(styles,'cellXfs'),'xf').map(x=>{
      const id=+attr(x,'numFmtId');
      const fmt=(formats.get(id)||'').replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'').split(';')[0];
      return (id>=14&&id<=17)||id===22||(id>=27&&id<=36)||(id>=50&&id<=58)||/[dy]/i.test(fmt);
    });
  }
  function asDate(serial,epoch1904){
    const n=Number(serial);
    if(!Number.isFinite(n)||n<0||n>2958465) return serial;
    if(!epoch1904 && Math.floor(n)===60) return '1900-02-29'; // Excel's historical leap-year behavior
    const day=epoch1904?Date.UTC(1904,0,1):Date.UTC(1899,11,n<60?31:30);
    const iso=new Date(day+Math.round(n*86400000)).toISOString();
    return Number.isInteger(n)?iso.slice(0,10):iso.slice(0,19).replace('T',' ');
  }
  window.readAuditWorkbook=async function readAuditWorkbook(buffer){
    const {xml,has}=openZip(buffer);
    const wb=await xml('xl/workbook.xml','workbook');
    const epoch1904=/^(1|true)$/i.test(attr(first(wb,'workbookPr'),'date1904')||'');
    const rels=await xml('xl/_rels/workbook.xml.rels','Relationships');
    const refs=new Map();
    for (const rel of children(rels,'Relationship')) {
      if(attr(rel,'TargetMode')==='External'||!attr(rel,'Type')?.endsWith('/worksheet')) continue;
      const target=attr(rel,'Target')||'';
      const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
      check(/^xl\/worksheets\/[\w .-]+\.xml$/i.test(path));
      refs.set(attr(rel,'Id'),path);
    }
    const styles=has('xl/styles.xml')?dateStyles(await xml('xl/styles.xml','styleSheet')):[];
    const strings=has('xl/sharedStrings.xml')?children(await xml('xl/sharedStrings.xml','sst'),'si').map(richText):[];
    const output=[];
    let cells=0,totalChars=0,totalRows=0;
    for(const sheet of children(first(wb,'sheets'),'sheet')){
      const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
      if(!refs.has(id)) continue;
      check(output.length<64,'The workbook has more than 64 sheets.');
      const doc=await xml(refs.get(id),'worksheet'), rows=[];
      for(const row of children(first(doc,'sheetData'),'row')){
        const values=[];
        let index=0;
        for(const c of children(row,'c')){
          const ref=attr(c,'r');
          if(ref){
            const match=/^([A-Z]{1,3})[1-9]\d*$/i.exec(ref);
            check(match);
            index=0;
            for(const char of match[1].toUpperCase()) index=index*26+char.charCodeAt(0)-64;
            index--;
          }
          const type=attr(c,'t')||'n';
          let value=type==='inlineStr'?richText(first(c,'is')):first(c,'v')?.textContent||'';
          if(value && type==='s'){
            check(/^\d+$/.test(value) && +value<strings.length);
            value=strings[+value];
          } else if(value && type==='b') value=value==='1'?'TRUE':'FALSE';
          else if(value && type==='n' && styles[+(attr(c,'s')||0)]) value=asDate(value,epoch1904);
          if(value.trim()){
            check(index<1024,'Sheet exceeds 1,024 columns. Export a smaller range.');
            totalChars+=value.length;
            check(totalChars<=24*MB,'Too much text in workbook. Export a smaller range.');
            while(values.length<index) values.push('');
            values[index]=value;
          }
          index++;
        }
        if(values.length){
          cells+=values.length;
          check(cells<=500000 && ++totalRows<=50000,'Import up to 50,000 rows and 500,000 cells per workbook.');
          values.sourceRow=Number(attr(row,'r'))||rows.length+1;rows.push(values);
        }
      }
      if(rows.length)output.push({name:attr(sheet,'name')||'Sheet '+(output.length+1),rows});
    }
    check(output.length,'No worksheet with readable data was found.');
    return output;
  };
})();
