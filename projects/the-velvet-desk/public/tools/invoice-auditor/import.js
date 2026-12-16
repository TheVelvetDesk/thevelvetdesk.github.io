// Private CSV/TSV to tokenized audit data. Only the returned input is for the server.
(function () {
  'use strict';
  const names = {orders:'Orders', bills:'Bills', receipts:'Receipts'};
  const fields = {
    vendor:'Vendor', po:'PO', sku:'SKU or item', qty:'Quantity',
    pack:'Units per case', unit:'Unit price', doc:'Document number', amount:'Line amount'
  };
  const common = ['vendor','po','sku','qty','pack'];
  const allowed = {orders:[...common,'unit'], bills:[...common,'doc','amount'], receipts:common};
  const where = new WeakMap();
  const fail = message => { throw new Error(message); };

  function parse(text) {
    if (typeof text !== 'string') fail('Choose a CSV or tab-delimited text file.');
    if (text.length > 8000000) fail('File too large. Export a smaller date range.');
    if (/[\u0000\uFFFD]/.test(text)) fail('Save as UTF-8 CSV or TSV, then try again.');
    const s = text.replace(/^\uFEFF/, '').replace(/\r\n?/g,'\n');
    // Detect tabs only in the first populated record, outside quoted fields.
    let delimiter = ',', quoted = false;
    const first = s.lastIndexOf('\n', s.search(/\S/)) + 1;
    for (let i=first; i<s.length; i++) {
      if (s[i] === '"') quoted = !quoted;
      if (!quoted && s[i] === '\t') { delimiter = '\t'; break; }
      if (!quoted && s[i] === '\n') break;
    }
    let line = 1, start = 1, cell = '', row = [], closed = false;
    const rows = [];
    quoted = false;
    for (let i=0; i<=s.length; i++) {
      const c = i === s.length ? '\n' : s[i];
      if (quoted) {
        if (c === '"') {
          if (s[i+1] === '"') { cell += '"'; i++; }
          else { quoted = false; closed = true; }
        } else {
          if (c === '\n') line++;
          cell += c;
        }
      } else if (c === delimiter || c === '\n') {
        row.push(cell.trim()); cell = ''; closed = false;
        if (row.length > 256) fail('Too many columns. Export only the fields used for matching.');
        if (c === '\n') {
          if (row.some(Boolean)) {
            if (rows.length && row.length !== rows[0].length)
              fail('Line '+start+' has '+row.length+' columns. Expected '+rows[0].length+'. Check delimiters and quote amounts containing commas.');
            where.set(row,start);
            rows.push(row);
            if (rows.length > 2001) fail('Use at most 2,000 data rows across the three files.');
          }
          start = ++line; row = [];
        }
      } else if (closed) {
        if (!/\s/.test(c)) fail('Line '+line+' has extra text after a quoted cell.');
      } else if (c === '"') {
        if (cell.trim()) fail('Line '+line+' contains an unexpected quote. Quote the whole field and double any internal quotes.');
        cell = ''; quoted = true;
      } else cell += c;
    }
    if (quoted) fail('Unclosed quote starting in record on line '+start+'.');
    return rows;
  }

  const aliases = {
    vendor:'vendor|vendor name|supplier|supplier name|company|company name|vendor id|supplier id|payee|vendor code|supplier code',
    po:'po|po number|po no|po id|po num|po ref|po reference|p o|p o number|purchase order|purchase order number|purchase order no|purchase order id|order number|order no|order id|purchase order ref',
    sku:'sku|item sku|product sku|vendor sku|supplier sku|sku number|sku id|item number|item no|item code|item id|product code|product id|part number|part no|material code|item|item name|product|product name|item description|description',
    pack:'units per case|units case|units per pack|units pack|pieces per case|each per case|each case|eaches per case|ea per case|ea case|case size|case pack|case pack size|pack size|pack|pack qty|quantity per case',
    qty:'qty|quantity|units|each|eaches|qty each|qty ea|quantity each|units ordered|units billed|units received|quantity invoiced|invoiced qty|ordered|received|billed|billed units|ordered units|received units',
    unit:'unit|unit price|unit cost|unit price each|unit cost each|price per unit|cost per unit|price each|price per each|unit price ea|price ea|po unit price|cost each|unit rate|rate|price',
    doc:'doc|invoice number|invoice no|invoice id|invoice ref|invoice|bill number|bill no|bill id|bill|credit memo|document number|doc number|doc no|reference|ref|document|invoice credit|bill reference',
    amount:'amount|line amount|line total|net line amount|net line total|net amount|extended price|extended cost|line subtotal|net total|subtotal|total|billed amount|invoice amount'
  };
  const cases = ['cases','case quantity','case qty','qty cases','quantity cases','cases ordered','cases billed','cases received','packs','cartons'];
  const canonical = h => String(h).trim().replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
    .replace(/#/g,' number ').replace(/[^a-z0-9]+/g,' ').replace(/\busd\b/g,'').trim().replace(/ +/g,' ');

  function detect(headers,type) {
    if (!Object.hasOwn(allowed,type)) fail('Choose orders, bills or receipts.');
    const keys = headers.map(canonical), result = {};
    const action = {orders:'ordered',bills:'billed',receipts:'received'}[type];
    for (const field of allowed[type]) {
      let choices = aliases[field].split('|');
      if (field === 'qty') choices = [...cases,action+' qty','qty '+action,action+' quantity','quantity '+action,action+' units','units '+action,...choices];
      for (const choice of choices) {
        const index = keys.indexOf(choice);
        if (index === -1) continue;
        if (index === keys.lastIndexOf(choice)) result[field] = index;
        break; // Ambiguous columns require explicit selection.
      }
    }
    // Exports sometimes include both converted units and a pack-size column.
    if (/\b(?:units|each|ea|eaches)\b/.test(keys[result.qty]||'')) delete result.pack;
    return result;
  }

  const present = v => v !== '' && v !== undefined && v !== null && v !== -1 && v !== '-1';
  const fold = s => s.normalize('NFC').replace(/\s+/g,' ').toLowerCase();
  const digits = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/;
  function integer(s, name) {
    const raw = s.replace(/\.0+$/,'');
    if (!digits.test(raw)) fail(name+' must be a whole nonnegative number.');
    const n = Number(raw.replaceAll(',',''));
    if (n>1000000) fail(name+' exceeds 1,000,000.');
    return n;
  }
  function cents(s, name) {
    let negative = false;
    if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1,-1).trim(); }
    else if (s.startsWith('-')) { negative = true; s = s.slice(1).trim(); }
    else if (/^\$\s*-/.test(s)) { negative = true; s = s.replace(/^\$\s*-/, '').trim(); if(s.startsWith('$')) fail(name+' has more than one currency sign.'); }
    if (s.startsWith('$')) s = s.slice(1).trim();
    const parts = s.split('.');
    if (parts.length>2 || !digits.test(parts[0]||'0') || !/^\d{0,2}$/.test(parts[1]||'') || !/\d/.test(s))
      fail(name+' must be in USD with at most two decimals, for example 19.95.');
    const n = Number(parts[0].replaceAll(',',''))*100 + Number((parts[1]||'').padEnd(2,'0'));
    if (n>1000000000) fail(name+' exceeds $10,000,000.');
    return negative && n ? -n : n;
  }

  function normalize(files) {
    const input={orders:[],bills:[],receipts:[]}, labels={}, keys=new Map(), docIDs=new Map(), orderCosts=new Map();
    const vendors = Object.keys(input).some(type=>present(files?.[type]?.mapping?.vendor));
    let total=0;
    for (const type of Object.keys(input)) {
      const {rows,mapping} = files?.[type] || {};
      const name = names[type];
      if (!Array.isArray(rows) || rows.length<2 || !Array.isArray(rows[0])) fail(name+' needs a header row and at least one data row.');
      total += rows.length-1;
      if (total>2000) fail('Use at most 2,000 data rows across the three files.');
      const indices = {};
      for (const k of allowed[type]) {
        const raw = mapping?.[k];
        if (!present(raw)) {
          if (k==='pack' || (k==='vendor' && !vendors)) continue;
          if (k==='vendor') fail(name+' needs a Vendor column. Map Vendor in all three files or leave it unmapped in all three.');
          fail(name+' needs a column for '+fields[k]+'.');
        }
        if (!/^\d+$/.test(String(raw)) || Number(raw)>=rows[0].length) fail(name+' has an invalid column for '+fields[k]+'.');
        if (Object.values(indices).includes(+raw)) fail(name+' uses the same column twice. Choose a separate column for '+fields[k]+'.');
        indices[k] = +raw;
      }
      const byCase = cases.includes(canonical(rows[0][indices.qty]));
      if (byCase && indices.pack===undefined) fail(name+' lists cases or packs. Map the units per case, or select an each quantity column.');
      for(let i=1;i<rows.length;i++){
        const row=rows[i], source=name+' row '+(where.get(row) || row.sourceRow || i+1);
        try {
          if (!Array.isArray(row) || row.length>rows[0].length) fail('Column count differs from the header.');
          const data={};
          for (const [k,index] of Object.entries(indices)) {
            const v = String(row[index] ?? '').trim();
            if (!v) fail(fields[k]+' is blank. Enter a value or fix the column mapping.');
            if (v.length>250 || /[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(v)) fail('Check the value in '+fields[k]+'.');
            data[k] = v;
          }
          const {vendor='',po,sku,doc}=data;
          const qtyCount = integer(data.qty,fields.qty);
          const pack = integer(data.pack ?? '1',fields.pack);
          if (!pack) fail('Units per case must be at least one.');
          const qty = qtyCount*pack;
          if (qty>1000000) fail('Converted quantity exceeds 1,000,000 units.');
          const signature = JSON.stringify([vendor,po,sku].map(fold));
          if (!keys.has(signature)) {
            const key='K'+(keys.size+1);
            keys.set(signature,key);
            labels[key]={vendor,po,sku,docs:[],sources:[]};
          }
          const key=keys.get(signature), label=labels[key];
          label.sources.push(source);
          if (type==='orders') {
            const unit=cents(data.unit,fields.unit);
            if (unit<0) fail('Order unit price cannot be negative.');
            if (!qty) fail('Order quantity must be positive.');
            if (orderCosts.has(key) && orderCosts.get(key)!==unit)
              fail('Conflicting unit prices for this PO and item. Use a unique line identifier across all three files.');
            orderCosts.set(key,unit);
            input.orders.push({key,qty,unit});
          } else if (type==='bills') {
            const amount=cents(data.amount,fields.amount);
            if (amount<0 && qty!==0) fail('For dollar credits, enter zero quantity and a negative line amount.');
            if (amount>=0 && qty===0) fail('A charge needs a positive quantity. Use zero only for credits.');
            const reference = JSON.stringify([vendor,doc].map(fold));
            if (!docIDs.has(reference)) docIDs.set(reference, {id:'D'+(docIDs.size+1),doc});
            const entry = docIDs.get(reference);
            if (!label.docs.includes(entry.doc)) label.docs.push(entry.doc);
            input.bills.push({key,doc:entry.id,qty,amount});
          } else input.receipts.push({key,qty});
        } catch(err) { fail(source+' — '+err.message); }
      }
    }
    return {input,labels};
  }

  const sample = {
    orders: 'Vendor,PO,SKU,Units ordered,Unit price\nHarbor Supply,1042,L12,120,4.00\nHarbor Supply,1042,C6,60,8.00\nHarbor Supply,1042,M4,40,10.00\nHarbor Supply,1042,P1,10,9.00\nHarbor Supply,1042,T9,20,6.00',
    bills: 'Vendor,PO,SKU,Invoice number,Cases,Units per case,Line amount\nHarbor Supply,1042,L12,INV 901,10,12,480.00\nHarbor Supply,1042,C6,INV 901,10,6,480.00\nHarbor Supply,1042,M4,INV 901,10,4,440.00\nHarbor Supply,1042,M4,Credit 24,0,4,-40.00\nHarbor Supply,1042,P1,INV 901,10,1,115.00\nHarbor Supply,1042,T9,INV 902,5,5,150.00',
    receipts: 'Vendor,PO,SKU,Units received\nHarbor Supply,1042,L12,48\nHarbor Supply,1042,L12,72\nHarbor Supply,1042,C6,54\nHarbor Supply,1042,M4,40\nHarbor Supply,1042,P1,10\nHarbor Supply,1042,T9,20'
  };
  window.AuditImport = {parse,detect,normalize,sample};
})();
