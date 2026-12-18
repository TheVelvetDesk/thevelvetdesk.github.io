// Content for the search guides, comparison pages and embeds.
// Every claim about our tools must match the tool itself. Every claim about
// another product must cite the page it came from and the date it was checked.

export const SITE = 'https://thevelvetdesk.org';
export const CHECKED = 'December 16, 2026';

const wine = ['#581a31', '#f2d29d', '#faf7ef'];

// tag: the tool reads the #from-guide / #from-embed / #from-compare campaign label at checkout.
// sample: the tool opens its worked example with ?sample.
export const tools = {
  electrical: {name: 'Electrical Takeoff', path: '/tools/electrical-takeoff/', colors: wine, tag: true, sample: true,
    price: 'Free count preview · $29 per project for Excel and marked PDF', offers: [[29, 'Excel estimate and marked PDF for one project']],
    pitch: 'Box one symbol on your drawing. The tool finds matching outlets, switches and fixtures across up to 12 sheets, and you check every mark before you price it.',
    category: 'Electrical estimating'},
  plumbing: {name: 'Plumbing Takeoff', path: '/tools/plumbing-takeoff/', colors: wine, tag: true, sample: true,
    price: 'Free count preview · $29 per PDF, shared with HVAC and fire sprinkler', offers: [[29, 'Export pass for one PDF across plumbing, HVAC and fire sprinkler']],
    pitch: 'Count toilets, lavatories, floor drains, sinks, urinals, showers, hose bibbs and cleanouts on PDF plans. Possible matches stay out of the total until you accept them.',
    category: 'Plumbing estimating'},
  hvac: {name: 'HVAC Takeoff', path: '/tools/hvac-takeoff/', colors: wine, tag: true, sample: true,
    price: 'Free count preview · $29 per PDF, shared with plumbing and fire sprinkler', offers: [[29, 'Export pass for one PDF across plumbing, HVAC and fire sprinkler']],
    pitch: 'Find supply diffusers, return grilles and exhaust fans on mechanical plans, check each sheet, and price the air devices you need.',
    category: 'HVAC estimating'},
  sprinkler: {name: 'Fire Sprinkler Takeoff', path: '/tools/fire-sprinkler-takeoff/', colors: wine, tag: true, sample: true,
    price: 'Free count preview · $29 per PDF, shared with plumbing and HVAC', offers: [[29, 'Export pass for one PDF across plumbing, HVAC and fire sprinkler']],
    pitch: 'Count pendent, upright and sidewall sprinkler heads on fire protection plans and review each mark before you price the head schedule.',
    category: 'Fire protection estimating'},
  floor: {name: 'Floorline', path: '/tools/flooring-takeoff-software/', colors: ['#12384e', '#6fe1df', '#eff5f7'], tag: true, sample: true,
    price: 'Free preview · $29 per plan', offers: [[29, 'Annotated room outlines and a flooring order workbook for one plan']],
    pitch: 'Set the scale on a PDF, trace each room, cut out voids, and get square footage, waste and whole boxes to order.',
    category: 'Flooring estimating'},
  compare: {name: 'Blueprint Compare', path: '/tools/blueprint-compare/', colors: wine, tag: false, sample: true,
    price: 'Free preview · $19 once for a complete PDF report', offers: [[19, 'Revision report for up to 12 sheet pairs']],
    pitch: 'Overlay two PDF plans. Removed lines show in red, added lines in teal, and each change area gets a number in the revision log.',
    category: 'Drawing comparison'},
  invoice: {name: 'Invoice Auditor', path: '/tools/invoice-auditor/', colors: ['#561b2f', '#f2d29d', '#faf7f0'], tag: false, sample: false,
    price: 'Free preview · $9 per full report or $29 a month for 30 reports', offers: [[9, 'One full audit report'], [29, '30 reports per billing month']],
    pitch: 'Match purchase orders, vendor invoices and receiving records from Excel or CSV. The preview shows possible overcharges before you pay a vendor.',
    category: 'Accounts payable'},
  fees: {name: 'Ratecheck', path: '/tools/credit-card-processing-fee-calculator/', colors: ['#113e36', '#d7f691', '#f1f5ee'], tag: true, sample: true,
    price: 'Free preview · $19 per report', offers: [[19, 'Fee review PDF and offer comparison workbook']],
    pitch: 'Find your effective rate from one statement, split out the fees you know, and compare a processor quote on the same month of sales.',
    category: 'Payments'},
  dup: {name: 'Paircheck', path: '/tools/duplicate-payment-finder/', colors: ['#483b96', '#dcd5ff', '#f5f4fb'], tag: true, sample: true,
    price: 'Free preview · $19 per report', offers: [[19, 'Duplicate payment evidence spreadsheet and PDF']],
    pitch: 'Compare paid bills by vendor, normalized invoice number and exact amount, then review the original rows before you contact a supplier.',
    category: 'Accounts payable'},
  food: {name: 'Platewise', path: '/tools/food-cost-calculator/', colors: ['#9b3421', '#ffdb96', '#fff7e9'], tag: true, sample: true,
    price: 'Free preview · $19 once', offers: [[19, 'Recipe cards and editable food cost workbooks']],
    pitch: 'Cost a recipe from the packs you buy, by weight, volume or count, with trim yield. Then price each plate for your target food cost.',
    category: 'Restaurant costing'},
  paint: {name: 'Coat & Co.', path: '/tools/painting-estimate-calculator/', colors: ['#233f79', '#ffd35f', '#f8f4ed'], tag: true, sample: true,
    price: 'Free preview · $29 once', offers: [[29, 'Client proposal PDFs and private job cost workbooks']],
    pitch: 'Price wall painting from room sizes, with coats, coverage, labor speed and markup, and print a proposal with your business name. Add ceilings as a measured area. Trim, doors and cabinets are not priced.',
    category: 'Painting estimating'},
  cleaning: {name: 'Sweepquote', path: '/tools/cleaning-estimate/', colors: ['#461426', '#f2d29d', '#f6f1ea'], tag: false, sample: false,
    price: 'Free · Pro $29 once', offers: [[0, 'Free cleaning estimates and printable quotes'], [29, 'Sweepquote Pro']],
    pitch: 'Price a first deep clean and recurring visits by crew time or square footage, with labor, travel, add-ons and margin. Print a client-ready quote.',
    category: 'Cleaning business'},
  podcast: {name: 'Podcast Sync', path: '/tools/podcast-sync/', colors: wine, tag: false, sample: true,
    price: 'Free preview · $9 per episode', offers: [[9, 'Two aligned WAV tracks and a timing report']],
    pitch: 'Line up two recordings of the same conversation. The tool measures the start offset and steady drift, and you hear an aligned preview before you pay.',
    category: 'Audio editing'},
  bank: {name: 'Ledgerpath', path: '/tools/bank-statement-to-excel/', colors: ['#144c72', '#a7e6f9', '#f2f8fc'], tag: false, sample: true,
    price: 'Free preview · $9 per statement or $29/month for 30', offers: [[9, 'One statement'], [29, '30 statements per month']],
    pitch: 'Review transactions from a text-based PDF statement, balance them against the opening and closing amounts, then export Excel and a QuickBooks CSV.',
    category: 'Bookkeeping'},
  wh347: {name: 'Weekform', path: '/tools/wh-347-certified-payroll/', colors: ['#263652', '#f5c673', '#f7f6f2'], tag: false, sample: true,
    price: 'Free beta · no card required', offers: [[0, 'Free beta']],
    pitch: 'Build an unsigned weekly certified payroll draft on the official Department of Labor WH-347 form. The certifying official reviews and signs it.',
    category: 'Construction payroll'}
};

// Guides: one page per search. calc names a free calculator from public/guides/calc.mjs.
export const guides = [
  {slug: 'electrical-takeoff-from-pdf-plans', tool: 'electrical', calc: 'order',
    title: 'How to Do an Electrical Takeoff from PDF Plans',
    description: 'Count outlets, switches and light fixtures on PDF drawings, check every mark, and turn the counts into a materials estimate. Free count preview.',
    h1: 'Electrical takeoff from PDF plans', eyebrow: 'Electrical estimating',
    lede: 'A takeoff is a count of every device on the drawings, priced per unit. On PDF plans you can do it in an afternoon instead of a day of highlighters.',
    sections: [
      {h: 'The order that keeps counts honest', steps: [
        'Use the current revision only. Remove superseded sheets before you start.',
        'Read the legend first so you know which symbol means duplex, GFCI, switch, 3-way and fixture type.',
        'Count one device type at a time across every sheet, not one sheet at a time.',
        'Mark each counted symbol so nothing is counted twice or skipped.',
        'Price per unit, then add spare quantity and round up to whole units.']},
      {h: 'What a takeoff tool saves you', p: [
        'Counting by hand is slow because every symbol has to be found, marked and tallied. Electrical Takeoff lets you box one example symbol, finds the matches across up to 12 sheets at the same scale, and shows uncertain matches in orange so you decide whether they count.',
        'The free preview shows the counts. The $29 export per project gives you the marked PDF sheets and an editable Excel materials estimate. Labor, wire runs, waste and tax stay yours to add.']}],
    faq: [
      ['Can I do an electrical takeoff without buying estimating software?', 'Yes. You can count by hand on printed sheets or in a PDF reader. A symbol counter mostly saves time and reduces missed devices on larger plan sets.'],
      ['Does the count include wire runs?', 'No. Electrical Takeoff counts symbols such as outlets, switches and fixtures. Measure wire and conduit runs separately.'],
      ['Are my drawings uploaded?', 'No. Plans stay in your browser. A file fingerprint is used to verify payment for the export.'],
      ['What if the tool finds a symbol that is not the device I want?', 'Possible matches stay out of the totals until you count them. Check every sheet for missed, duplicate or rotated symbols before you price.']],
    related: ['count-outlets-switches-and-lights-on-blueprints', 'electrical-takeoff-for-a-house', 'compare-two-blueprint-revisions']},
  {slug: 'count-outlets-switches-and-lights-on-blueprints', tool: 'electrical', calc: 'order',
    title: 'How to Count Outlets, Switches & Lights on Blueprints',
    description: 'A quick method for counting receptacles, switches and light fixtures on electrical drawings without missing or double counting. Try a free symbol counter.',
    h1: 'Count outlets, switches and lights on blueprints', eyebrow: 'Electrical takeoff',
    lede: 'Most counting mistakes come from two things: reading the wrong symbol and counting the same device twice. Here is how to avoid both.',
    sections: [
      {h: 'Read the symbols before you count', p: [
        'Electrical symbols vary by designer, so the legend on the drawing set wins over any chart online. Note every variant: duplex, GFCI, weatherproof, dedicated, single-pole, 3-way, dimmer and each fixture type letter.',
        'Skip legend and detail sheets when you count, or the examples on them end up in your totals.']},
      {h: 'A counting method that holds up', steps: [
        'Pick one device type.',
        'Go sheet by sheet and mark each symbol as you count it.',
        'Write the count per sheet, then total.',
        'Repeat for the next device type.',
        'Recount any sheet where the total looks off against similar rooms.']},
      {h: 'Faster on PDF', p: [
        'Electrical Takeoff finds repeated symbols for you. Box one outlet and it marks the matching outlets across your selected sheets. You accept or remove each uncertain match before it counts.']}],
    faq: [
      ['What is the symbol for a GFCI outlet on a blueprint?', 'It is usually the duplex receptacle symbol with GFI or GFCI written beside it, but check the legend on your drawing set because designers vary.'],
      ['Should I count from the floor plan or the panel schedule?', 'Count devices from the floor plans. Use the panel schedule to check circuits and loads, not device quantities.'],
      ['Can the counter handle rotated symbols?', 'Check rotated and mirrored symbols by eye. Box a separate example if a rotated version is missed.']],
    related: ['electrical-takeoff-from-pdf-plans', 'electrical-takeoff-for-a-house']},
  {slug: 'electrical-takeoff-for-a-house', tool: 'electrical', calc: 'order',
    title: 'Electrical Takeoff for a Single-Family Home',
    description: 'How to take off devices and fixtures for a house: what to count, how to group it by room, and how to turn counts into a materials order.',
    h1: 'Electrical takeoff for a single-family home', eyebrow: 'Residential estimating',
    lede: 'A house plan set is small enough to count in one sitting. The work is in counting every device type once and pricing it per unit.',
    sections: [
      {h: 'What to count on a house', steps: [
        'Receptacles: duplex, GFCI in kitchens, baths, garage and outdoors, and dedicated appliance outlets.',
        'Switches: single-pole, 3-way, 4-way and dimmers.',
        'Lighting: each fixture type letter, recessed cans, exterior lights and fans.',
        'Low voltage if it is in your scope: data, TV and doorbell.',
        'Smoke and CO detectors if they are on your sheets.']},
      {h: 'From counts to an order', p: [
        'Price each device type per unit, then add a few spares and round up. The calculator below shows the math for one line. Electrical Takeoff does every line at once and exports an Excel estimate you can edit.']}],
    faq: [
      ['How long does a residential electrical takeoff take?', 'By hand, a typical house plan set takes a few hours. Counting with a symbol finder and checking the marks is usually much faster.'],
      ['Does this include labor?', 'No. The export covers materials. Add labor using your own rates.'],
      ['How many pages can I use?', 'Up to 12 pages at the same drawing scale, from a PDF up to 40 MB.']],
    related: ['electrical-takeoff-from-pdf-plans', 'count-outlets-switches-and-lights-on-blueprints', 'plumbing-fixture-count-from-pdf-plans']},
  {slug: 'plumbing-fixture-count-from-pdf-plans', tool: 'plumbing', calc: 'order',
    title: 'Plumbing Fixture Count from PDF Plans',
    description: 'Count water closets, lavatories, floor drains and other plumbing fixtures from PDF drawings, then price your fixture list. Free count preview.',
    h1: 'Plumbing fixture count from PDF plans', eyebrow: 'Plumbing takeoff',
    lede: 'A fixture count is the start of every plumbing bid. It is quick to get wrong when similar symbols sit side by side.',
    sections: [
      {h: 'Count each fixture type separately', steps: [
        'Check the plumbing legend and fixture schedule first.',
        'Count water closets, then lavatories, then floor drains, and so on.',
        'Watch for look-alike symbols. Floor drains and cleanouts are often similar circles.',
        'Compare your counts with the fixture schedule where there is one.',
        'Price per fixture and add the spare quantity you carry.']},
      {h: 'How the counter helps', p: [
        'Plumbing Takeoff finds matches for one boxed example across your sheets. Similar symbols come up as orange possible matches and stay out of the total until you count them, so a floor drain does not slip into your toilet count.',
        'One $29 pass covers the same PDF in the plumbing, HVAC and fire sprinkler counters.']}],
    faq: [
      ['Which fixtures can it count?', 'Water closets, lavatories, floor drains, kitchen sinks, urinals, showers, hose bibbs and cleanouts. You can also add your own item.'],
      ['Does it measure pipe?', 'No. It counts fixture symbols. Measure pipe runs separately.'],
      ['Are plans uploaded?', 'No. Plans stay in your browser.']],
    related: ['count-diffusers-and-grilles-on-hvac-plans', 'sprinkler-head-count-from-plans', 'electrical-takeoff-from-pdf-plans']},
  {slug: 'count-diffusers-and-grilles-on-hvac-plans', tool: 'hvac', calc: 'order',
    title: 'Count Diffusers, Grilles & Exhaust Fans on HVAC Plans',
    description: 'Take off supply diffusers, return grilles and exhaust fans from mechanical drawings and price your air devices. Free count preview on PDF plans.',
    h1: 'Count diffusers, grilles and exhaust fans on HVAC plans', eyebrow: 'HVAC takeoff',
    lede: 'Air devices are quick to count once you separate them by type and size. The air device schedule tells you which is which.',
    sections: [
      {h: 'A clean air device takeoff', steps: [
        'Read the air device schedule. Note each tag, size and type.',
        'Count supply diffusers by tag across every sheet.',
        'Count return and exhaust grilles, then exhaust fans.',
        'Check ceiling plans and floor plans do not show the same device twice.',
        'Price each tag and round the order up.']},
      {h: 'Counting on PDF', p: [
        'HVAC Takeoff finds the symbol you box across your sheets and lets you name and price each item. The same $29 pass covers plumbing and fire sprinkler counts on that PDF.']}],
    faq: [
      ['Does it size ductwork?', 'No. It counts air device symbols. Ductwork is a separate takeoff.'],
      ['Can I use reflected ceiling plans?', 'Yes, if the devices are drawn there. Count each device on one sheet only.'],
      ['What file do I need?', 'A clear PDF up to 40 MB, with up to 12 pages at the same scale.']],
    related: ['plumbing-fixture-count-from-pdf-plans', 'sprinkler-head-count-from-plans']},
  {slug: 'sprinkler-head-count-from-plans', tool: 'sprinkler', calc: 'order',
    title: 'Sprinkler Head Count from Fire Protection Plans',
    description: 'Count pendent, upright and sidewall sprinkler heads from PDF fire protection drawings and price the head schedule. Free count preview.',
    h1: 'Sprinkler head count from fire protection plans', eyebrow: 'Fire sprinkler takeoff',
    lede: 'Head counts drive the material side of a sprinkler bid. Separate them by type before you price them.',
    sections: [
      {h: 'Count by head type', steps: [
        'Check the legend for pendent, upright, sidewall and concealed symbols.',
        'Count each type across every sheet.',
        'Keep spare heads per your code and owner requirements as a separate line.',
        'Price each type and total the head schedule.']},
      {h: 'Counting on PDF', p: [
        'Fire Sprinkler Takeoff finds the head symbol you box and marks matches for review. Uncertain matches stay out of the totals until you accept them.']}],
    faq: [
      ['Does it lay out pipe or check spacing?', 'No. It counts head symbols for pricing. Design and hydraulic checks stay with your designer.'],
      ['Is the $29 pass shared?', 'Yes. One pass covers the same PDF in the plumbing, HVAC and fire sprinkler counters.']],
    related: ['plumbing-fixture-count-from-pdf-plans', 'count-diffusers-and-grilles-on-hvac-plans']},
  {slug: 'how-many-boxes-of-flooring-do-i-need', tool: 'floor', calc: 'floor',
    title: 'How Many Boxes of Flooring Do I Need? Free Calculator',
    description: 'Work out boxes of flooring from square footage, waste and coverage per box. Free calculator with the formula, plus a PDF plan measuring tool.',
    h1: 'How many boxes of flooring do I need?', eyebrow: 'Flooring calculator',
    lede: 'Boxes = floor area × (1 + waste) ÷ coverage per box, rounded up. Try your numbers below.',
    sections: [
      {h: 'The formula, step by step', steps: [
        'Measure each room in feet and multiply length by width.',
        'Subtract areas you will not floor, such as islands or built-ins.',
        'Add waste: about 10% for straight lays, more for diagonal or herringbone.',
        'Divide by the square feet per box printed on the carton.',
        'Round up to whole boxes.']},
      {h: 'Measuring from plans instead of a tape', p: [
        'Floorline lets you set the scale on a PDF, trace each room, cut out voids, and get the square footage and boxes for the whole plan. The export adds annotated room outlines and an order workbook.']}],
    faq: [
      ['How much waste should I add for flooring?', 'A common allowance is around 10% for straight installs and 15% or more for diagonal or patterned layouts. Check the manufacturer’s guidance for your product.'],
      ['Should I round up boxes?', 'Yes. Order whole boxes and keep one spare for repairs if you can.'],
      ['Does the calculator handle odd-shaped rooms?', 'Split the room into rectangles and add them, or trace the shape on your PDF plan in Floorline.']],
    related: ['flooring-square-footage-from-pdf-plans', 'how-much-paint-for-a-room']},
  {slug: 'flooring-square-footage-from-pdf-plans', tool: 'floor', calc: 'floor',
    title: 'Measure Flooring Square Footage from PDF Plans',
    description: 'Set the scale on a PDF floor plan, trace rooms and calculate square footage, waste and boxes to order. Free preview in your browser.',
    h1: 'Measure flooring square footage from PDF plans', eyebrow: 'Flooring takeoff',
    lede: 'If you have the plans, you do not need to visit the site to price the floor. You need the scale and an outline of each room.',
    sections: [
      {h: 'How to measure a PDF plan', steps: [
        'Find a long dimension on the sheet that you trust.',
        'Calibrate the scale against it. Do this for every page.',
        'Trace inside the walls of each room.',
        'Cut out columns, voids and built-ins.',
        'Add waste and convert to boxes.']},
      {h: 'In Floorline', p: [
        'Floorline does those steps on the PDF in your browser and totals every room. You check each scale and outline before you export the order workbook and the annotated plan.']}],
    faq: [
      ['Why calibrate each page?', 'Sheets in one set can use different scales. Calibrating each page keeps the area right.'],
      ['How do I enter feet and inches?', 'Use decimal feet. 10 ft 6 in is 10.5 ft.'],
      ['Are plans uploaded?', 'No. Files stay on your device.']],
    related: ['how-many-boxes-of-flooring-do-i-need', 'electrical-takeoff-from-pdf-plans']},
  {slug: 'compare-two-blueprint-revisions', tool: 'compare',
    title: 'How to Compare Two Blueprint Revisions',
    description: 'Find what changed between two versions of a drawing before you update your bid. Overlay PDF plans and get a numbered list of changes. Free preview.',
    h1: 'Compare two blueprint revisions', eyebrow: 'Drawing review',
    lede: 'Revision clouds do not always catch every change. Overlaying the old and new sheets shows every line that moved.',
    sections: [
      {h: 'How an overlay comparison works', p: [
        'The two sheets are aligned and drawn on top of each other. Lines that match turn gray. Lines only on the original show in red, lines only on the revision show in teal.',
        'Blueprint Compare groups nearby differences into numbered change areas, so you can walk the list and decide what affects your price.']},
      {h: 'Get good results', steps: [
        'Use clean digital PDFs with light backgrounds.',
        'Pair sheets with the same size, orientation and scale.',
        'Pair by sheet title, not page number, if pages were inserted.',
        'Review each numbered area against the drawing.']}],
    faq: [
      ['Can I compare scanned drawings?', 'Clean digital exports work best. Scans with shifts, noise or different scales produce more false changes.'],
      ['How many sheets can I compare?', 'Up to 12 sheet pairs per report, 40 MB per file.'],
      ['Are the drawings uploaded?', 'No. Drawings stay in your browser. Checkout uses a fingerprint of the files and page selections.'],
      ['What does the report include?', 'The $19 report includes a numbered revision log and a side-by-side drawing report for every pair.']],
    related: ['overlay-two-pdf-drawings', 'electrical-takeoff-from-pdf-plans']},
  {slug: 'overlay-two-pdf-drawings', tool: 'compare',
    title: 'Overlay Two PDF Drawings Online to Spot Changes',
    description: 'Overlay two PDF drawings in your browser. Removed lines show red, added lines teal, with numbered change areas. Free preview, $19 report.',
    h1: 'Overlay two PDF drawings to spot changes', eyebrow: 'PDF overlay',
    lede: 'An overlay is the quickest way to see what changed between two sheets: anything that does not line up stands out in color.',
    sections: [
      {h: 'Reading an overlay', p: [
        'Gray lines are the same on both sheets. Red lines were on the original and are gone. Teal lines are new. A moved wall usually shows as a red line and a teal line next to each other.']},
      {h: 'Steps', steps: [
        'Choose the original PDF and the revised PDF.',
        'Enter the page numbers to pair.',
        'Preview the overlay free.',
        'Buy the report if you need the numbered change log as a PDF.']}],
    faq: [
      ['Does the overlay work for any PDF?', 'It is built for line drawings such as architectural and engineering plans. Text documents are better compared with a text comparison tool.'],
      ['Do I need to install anything?', 'No. It runs in your browser.']],
    related: ['compare-two-blueprint-revisions']},
  {slug: 'three-way-match-invoices-purchase-orders-receipts', tool: 'invoice',
    title: 'Three-Way Match: Invoices, Purchase Orders & Receipts',
    description: 'How three-way matching works and how to run it on Excel or CSV exports. Preview overcharges free before you pay a vendor.',
    h1: 'Three-way match invoices, POs and receipts', eyebrow: 'Accounts payable',
    lede: 'A three-way match checks that you are billed only for what you ordered, at the price you agreed, and only for what arrived.',
    sections: [
      {h: 'How the match works', steps: [
        'Group lines by PO number and item, plus vendor where PO numbers repeat.',
        'Combine split deliveries and deduct credits.',
        'Expected amount = PO unit price × the smallest of ordered, received and billed quantities.',
        'Anything billed above that is a possible overcharge to check.']},
      {h: 'Run it on your exports', p: [
        'Invoice Auditor reads three exports in CSV, TSV or XLSX, up to 2,000 rows combined, and previews the flagged lines free. A full report costs $9, or $29 a month for 30 reports.',
        'Your browser reads the files. Quantities, prices, amounts and substitute IDs are sent to our server for the check. Vendor names, document numbers and item labels stay in your tab.']}],
    faq: [
      ['What is the difference between two-way and three-way matching?', 'A two-way match compares the invoice with the purchase order. A three-way match also checks the receiving record, so you do not pay for goods that never arrived.'],
      ['Do I need accounting software?', 'No. Exports from any system work if each file includes the same PO number and item code.'],
      ['How are credits handled?', 'Enter dollar credits as negative amounts with zero quantity. They are deducted from the matched group.']],
    related: ['check-vendor-invoices-for-overcharges', 'find-duplicate-vendor-payments']},
  {slug: 'check-vendor-invoices-for-overcharges', tool: 'invoice',
    title: 'How to Check Vendor Invoices for Overcharges',
    description: 'Catch price creep, short shipments and billed-but-not-received lines before you pay. A simple checklist plus a free invoice audit preview.',
    h1: 'Check vendor invoices for overcharges', eyebrow: 'Invoice review',
    lede: 'Overcharges hide in three places: a unit price above the PO, more units billed than arrived, and lines billed twice.',
    sections: [
      {h: 'A checklist before you pay', steps: [
        'Compare every unit price with the purchase order.',
        'Compare billed quantity with what your receiving record shows.',
        'Look for the same item billed on two invoices.',
        'Check credits were applied.',
        'Hold payment on anything you cannot explain and ask the vendor.']},
      {h: 'Automate the first pass', p: [
        'Invoice Auditor runs the price and quantity checks on your exports and lists each possible overcharge with the amount. Use the free preview to see if a full report is worth it.']}],
    faq: [
      ['Are flagged lines always overcharges?', 'No. They are differences to check. Some are explained by agreed price changes or partial deliveries still in transit.'],
      ['Can it find duplicate payments?', 'For duplicates across paid bills, Paircheck compares vendor, invoice number and amount.']],
    related: ['three-way-match-invoices-purchase-orders-receipts', 'find-duplicate-vendor-payments']},
  {slug: 'credit-card-processing-effective-rate', tool: 'fees', calc: 'fees',
    title: 'Credit Card Processing Effective Rate Calculator',
    description: 'Find what you really pay to accept cards: total fees ÷ card sales. Free calculator, plus how to compare a processor quote on the same month.',
    h1: 'Credit card processing effective rate', eyebrow: 'Payment fees',
    lede: 'Your effective rate is every processing fee on one statement divided by your card sales for that month. It is the one number you can compare across processors.',
    sections: [
      {h: 'Find it on your statement', steps: [
        'Take one full monthly statement.',
        'Add every processing fee: interchange, network, markup, monthly and equipment fees.',
        'Divide by gross card sales for the same month.',
        'Multiply by 100 for a percentage.']},
      {h: 'Then look inside it', p: [
        'Interchange and network fees are set by the card networks. The processor’s markup and monthly fees are the part you can negotiate. Ratecheck splits the fees you know and shows what is left unclassified, which is often where to ask questions.']}],
    faq: [
      ['What is a good effective rate?', 'It depends on your card mix, ticket size and how cards are taken. Compare quotes on your own statement rather than against a general average.'],
      ['Why is my effective rate higher than my quoted rate?', 'Quoted rates often leave out per-transaction fees, monthly charges and higher-cost cards. The effective rate includes everything.'],
      ['Do I need to upload my statement?', 'No. You type the totals, and the numbers stay on your device.']],
    related: ['compare-credit-card-processing-quotes', 'check-vendor-invoices-for-overcharges']},
  {slug: 'compare-credit-card-processing-quotes', tool: 'fees', calc: 'fees',
    title: 'Compare Credit Card Processing Quotes on Your Own Numbers',
    description: 'Price a processor quote against last month’s card sales and transactions to see what you would really save. Free calculator and report.',
    h1: 'Compare credit card processing quotes', eyebrow: 'Payment fees',
    lede: 'A lower headline rate can still cost more. Run the quote on the same month of sales and transaction count you just paid for.',
    sections: [
      {h: 'An apples-to-apples comparison', steps: [
        'Use one recent statement: card sales, transaction count and total fees.',
        'Price the quote: sales × rate + transactions × per-transaction fee + monthly charges.',
        'Subtract from what you paid. Positive means the quote costs less.',
        'Check contract terms: termination fees, equipment and chargeback fees.']},
      {h: 'The full comparison', p: [
        'Ratecheck shows your effective rate free. The $19 report adds the quote’s monthly and 12-month difference, plus a workbook at 80%, 100% and 120% of your activity.']}],
    faq: [
      ['Is flat-rate or interchange-plus cheaper?', 'It depends on your card mix and volume. Price both on your own statement to see.'],
      ['Should I include monthly fees?', 'Yes. Include every recurring charge in both your current cost and the quote.']],
    related: ['credit-card-processing-effective-rate']},
  {slug: 'find-duplicate-vendor-payments', tool: 'dup',
    title: 'How to Find Duplicate Vendor Payments in Excel',
    description: 'Find invoices paid twice by matching vendor, invoice number and amount, including invoice numbers typed differently. Free preview in your browser.',
    h1: 'Find duplicate vendor payments', eyebrow: 'Accounts payable',
    lede: 'Most duplicate payments are the same invoice entered twice with a small difference, like INV-104 and 104. Exact-match filters miss them.',
    sections: [
      {h: 'Do it in Excel', steps: [
        'Export paid bills with vendor, invoice number, amount and payment ID.',
        'Make a helper column that strips spaces, dashes and prefixes from invoice numbers.',
        'Sort by vendor, cleaned invoice number and amount.',
        'Flag rows where all three match but the payment ID differs.',
        'Pull the originals before you ask the vendor for a refund.']},
      {h: 'Or let Paircheck do the matching', p: [
        'Paircheck normalizes invoice numbers, matches vendor and exact amount, counts repeated export rows once and holds credits for manual review. The preview shows what it found, and the $19 report gives you the evidence spreadsheet and PDF.']}],
    faq: [
      ['Are matches confirmed overpayments?', 'No. They are leads to check against the original bills and payments.'],
      ['What should I exclude first?', 'Partial payments, recurring invoices and reversals, which can look like duplicates.'],
      ['Is my data uploaded?', 'No. Files stay on your device.']],
    related: ['check-vendor-invoices-for-overcharges', 'three-way-match-invoices-purchase-orders-receipts']},
  {slug: 'recipe-cost-per-serving', tool: 'food', calc: 'food',
    title: 'Recipe Cost per Serving Calculator (Free)',
    description: 'Work out what each portion costs from the packs you buy, then the menu price for your target food cost. Free calculator and spreadsheet.',
    h1: 'Recipe cost per serving', eyebrow: 'Food costing',
    lede: 'Cost per serving = what the batch costs ÷ portions it makes. The trick is costing each ingredient from the pack you actually buy.',
    sections: [
      {h: 'Cost each ingredient', steps: [
        'Note the pack price and pack size, like $12 for 1 kg.',
        'Note how much the recipe uses, in the same unit.',
        'Adjust for yield: trimmed produce or cooked-down meat leaves less usable weight.',
        'Ingredient cost = pack price × used ÷ (pack size × yield).',
        'Add every ingredient, then divide by portions.']},
      {h: 'Faster with Platewise', p: [
        'Platewise converts units for you, applies yield and gives the menu price for your target food cost. There is also a free food cost spreadsheet if you prefer Excel.']}],
    faq: [
      ['What is a good food cost percentage?', 'Many restaurants aim for roughly 28% to 35%, but the right target depends on your concept and prices. Set yours from your own margins.'],
      ['Should I include oil, salt and garnish?', 'Yes. Add small items as batch extras so every plate carries its share.']],
    related: ['menu-price-from-food-cost-percentage']},
  {slug: 'menu-price-from-food-cost-percentage', tool: 'food', calc: 'food',
    title: 'How to Price a Menu Item from Food Cost Percentage',
    description: 'Menu price = cost per portion ÷ target food cost. Free calculator, worked example and the mistakes that make dishes lose money.',
    h1: 'Price a menu item from food cost percentage', eyebrow: 'Menu pricing',
    lede: 'If a plate costs $2.06 and you target 30% food cost, the menu price is $2.06 ÷ 0.30 = $6.88. Try yours below.',
    sections: [
      {h: 'The method', steps: [
        'Cost the recipe per portion.',
        'Choose your target food cost percentage.',
        'Divide cost per portion by the target.',
        'Round to a price that suits your menu.',
        'Check the current food cost of dishes already on the menu.']},
      {h: 'Common mistakes', p: [
        'Using recipe weight instead of purchased weight, forgetting trim loss, and leaving out sauces and garnish all make a plate look cheaper than it is. Platewise costs from the packs you buy and applies yield, so the price holds up.']}],
    faq: [
      ['How do I calculate food cost percentage?', 'Food cost % = cost per portion ÷ menu price × 100.'],
      ['Does food cost include labor?', 'No. Labor, overhead and tax are separate.']],
    related: ['recipe-cost-per-serving']},
  {slug: 'how-much-paint-for-a-room', tool: 'paint', calc: 'paint',
    title: 'How Much Paint Do I Need for a Room? Free Calculator',
    description: 'Gallons = wall area × coats ÷ coverage, plus a little waste. Enter your room size for a quick answer, then price the job if you paint for a living.',
    h1: 'How much paint do I need for a room?', eyebrow: 'Paint calculator',
    lede: 'Wall area is the room’s perimeter times its height, less doors and windows. Multiply by coats, divide by the coverage on the can, and round up.',
    sections: [
      {h: 'Work it out', steps: [
        'Perimeter = 2 × (length + width).',
        'Wall area = perimeter × wall height.',
        'Subtract doors and windows. About 20 ft² per door and 15 ft² per window is a common allowance.',
        'Multiply by the number of coats.',
        'Divide by coverage per gallon, often around 350 ft². Add about 10% and round up.']},
      {h: 'Painting for clients?', p: [
        'Coat & Co. turns the same wall measurements into a priced proposal with labor, materials and markup, and prints it with your business name. Your cost breakdown stays private. It prices walls and measured ceilings, not trim, doors or cabinets.']}],
    faq: [
      ['How many gallons for a 12 × 12 room?', 'With 8 ft walls, two coats and about 40 ft² of doors and windows, that is 344 ft² of wall. At 350 ft² per gallon plus 10% waste, buy 3 gallons.'],
      ['Does this include the ceiling?', 'No. The calculator covers walls. Measure the ceiling separately as length × width.'],
      ['Primer too?', 'Count primer as its own coat if you need one, using the primer’s coverage.']],
    related: ['how-to-price-an-interior-painting-job', 'how-many-boxes-of-flooring-do-i-need']},
  {slug: 'how-to-price-an-interior-painting-job', tool: 'paint', calc: 'paint',
    title: 'How to Price an Interior Painting Job',
    description: 'Price interior painting from wall area: paint, labor hours, prep and markup. A clear method plus a proposal tool for painters.',
    h1: 'How to price an interior painting job', eyebrow: 'Painting estimates',
    lede: 'A painting price is materials plus labor plus your markup. Every part starts from the wall area.',
    sections: [
      {h: 'Build the price', steps: [
        'Measure wall area per room, less openings.',
        'Paint: area × coats × (1 + waste) ÷ coverage, rounded up, × price per gallon.',
        'Labor: area × coats ÷ your square feet per hour, plus prep hours, × your hourly cost.',
        'Add other costs such as tape, plastic and travel.',
        'Add markup on direct cost, then tax if it applies.']},
      {h: 'Send it as a proposal', p: [
        'Coat & Co. does this math for each room and prints a client proposal without your private costs. It is $29 once.']}],
    faq: [
      ['How many square feet can a painter do per hour?', 'It varies with prep, surface and crew. Use your own past jobs. The tool starts at 125 ft² per hour so you can change it.'],
      ['Should markup be on cost or on price?', 'Coat & Co. adds markup to direct cost. If you think in margin, convert: a 25% markup is a 20% margin.'],
      ['Does Coat & Co. price trim, doors or cabinets?', 'No. It prices walls from room sizes, and ceilings when you add them as a measured area. Price trim, doors and cabinets separately.']],
    related: ['how-much-paint-for-a-room', 'how-to-price-a-house-cleaning-job']},
  {slug: 'how-to-price-a-house-cleaning-job', tool: 'cleaning', calc: 'cleaning',
    title: 'How to Price a House Cleaning Job (Free Calculator)',
    description: 'Price a cleaning job from worker-hours, pay, supplies and the margin you want to keep. Free calculator and printable quote template.',
    h1: 'How to price a house cleaning job', eyebrow: 'Cleaning quotes',
    lede: 'Price = your cost ÷ (1 − margin). Cost is worker-hours × pay, plus supplies and travel.',
    sections: [
      {h: 'Step by step', steps: [
        'Estimate hours on site and the number of cleaners.',
        'Worker-hours = hours × cleaners.',
        'Labor cost = worker-hours × what you pay per hour.',
        'Add supplies and travel.',
        'Divide by (1 − margin). For 35% margin, divide by 0.65. Round up.']},
      {h: 'Deep clean vs recurring', p: [
        'A first deep clean takes longer than a recurring visit. Sweepquote prices both from the same home, with add-ons, and prints a quote you can send. It is free, with an optional Pro upgrade.']}],
    faq: [
      ['Should I charge by the hour or a flat rate?', 'Clients usually prefer a flat price. Work it out from hours as above so the flat price covers your cost and margin.'],
      ['What margin should a cleaning business keep?', 'It depends on your costs. Use the calculator to see the price at the margin you need.']],
    related: ['how-to-quote-a-deep-clean', 'how-to-price-an-interior-painting-job']},
  {slug: 'how-to-quote-a-deep-clean', tool: 'cleaning', calc: 'cleaning',
    title: 'How to Quote a Deep Clean for a New Client',
    description: 'Quote a first deep clean without underpricing: extra time, add-ons and a recurring price after. Free calculator and quote template.',
    h1: 'How to quote a deep clean', eyebrow: 'Cleaning quotes',
    lede: 'The first visit to a new home always takes longer. Price it separately so the recurring rate stays fair to both of you.',
    sections: [
      {h: 'What to add for a first clean', steps: [
        'Extra time for build-up in kitchens and bathrooms.',
        'Add-ons such as inside the oven, fridge or windows, priced separately.',
        'Travel and supplies.',
        'A recurring price for the visits after, based on shorter time.']},
      {h: 'Quote both in one go', p: [
        'Sweepquote prices the first deep clean and recurring visits for the same home and prints a client-ready quote.']}],
    faq: [
      ['How much more should a deep clean cost?', 'Estimate the extra hours rather than adding a fixed percentage. Homes vary a lot.'],
      ['Can I quote by square footage?', 'Yes. Sweepquote can price by crew time or by square footage.']],
    related: ['how-to-price-a-house-cleaning-job']},
  {slug: 'fix-audio-drift-between-podcast-tracks', tool: 'podcast',
    title: 'Fix Audio Drift Between Two Podcast Tracks',
    description: 'Why separate recorders drift out of sync and how to line them up again. Check the offset and drift free, then download aligned WAVs.',
    h1: 'Fix audio drift between two podcast tracks', eyebrow: 'Podcast editing',
    lede: 'Two recorders rarely run at exactly the same speed. A clap lines up the start, then the words slide apart over the episode.',
    sections: [
      {h: 'What causes drift', p: [
        'Each device has its own clock. A tiny speed difference adds up over 30 minutes, so the second track lands earlier or later as the episode goes on. Moving the track fixes the start but not the end.']},
      {h: 'How Podcast Sync fixes it', steps: [
        'Choose the reference recording and the recording to adjust.',
        'The tool matches loudness patterns in several windows.',
        'It measures the start offset and the steady drift.',
        'Listen to the aligned preview with headphones.',
        'Download two aligned WAV tracks and a timing report for $9.']}],
    faq: [
      ['Which recordings work?', 'Two recordings of the same conversation with shared audible sound, such as a camera track and an external mic. Isolated speakers with no shared sound will not match.'],
      ['Can it fix cuts or dropped sections?', 'No. It corrects a constant speed difference. Use unedited files.'],
      ['Which files and lengths?', 'WAV or MP3, 12 seconds to 30 minutes, up to 180 MB per file. Processing stays in your browser.']],
    related: []},
  {slug: 'convert-bank-statement-pdf-to-excel', tool: 'bank',
    title: 'Convert a Bank Statement PDF to Excel (Free Preview)',
    description: 'Turn a text-based bank statement PDF into Excel and a QuickBooks CSV, balanced against the statement. Free preview. Exports from $9.',
    h1: 'Convert a bank statement PDF to Excel', eyebrow: 'Bookkeeping',
    lede: 'Copying statement lines by hand is slow and easy to get wrong. A converter reads the lines, and the balance check tells you nothing was missed.',
    sections: [
      {h: 'Check before you import', steps: [
        'Convert the statement.',
        'Enter the opening and closing balance from the statement.',
        'Make sure the transactions reconcile to the difference.',
        'Check signs, year boundaries and wrapped descriptions.',
        'Import the CSV into your books and check for duplicates.']},
      {h: 'What Ledgerpath reads today', p: [
        'Ledgerpath offers a free preview. It reads English text PDFs with US dates, a description and one signed amount column, optionally followed by a balance. It does not read scanned statements, and statements with separate debit and credit columns are not supported yet.']}],
    faq: [
      ['Does it work with scanned statements?', 'No. It needs a text-based PDF, the kind you download from online banking.'],
      ['Can I import the result into QuickBooks Online?', 'Yes. Map Date, Description and Amount for a bank account and use MM/DD/YYYY.'],
      ['Is my statement uploaded?', 'No. Files stay on your device.']],
    related: ['find-duplicate-vendor-payments']},
  {slug: 'how-to-fill-out-wh-347', tool: 'wh347',
    title: 'How to Fill Out Form WH-347 (Certified Payroll)',
    description: 'A plain guide to the WH-347 certified payroll form and a free builder that drafts it from your weekly hours. The official signs it.',
    h1: 'How to fill out form WH-347', eyebrow: 'Certified payroll',
    lede: 'WH-347 is the Department of Labor’s optional form for weekly certified payroll on federally funded construction. Every week gets one report.',
    sections: [
      {h: 'What goes on it', steps: [
        'Project, contract and payroll number, and the week ending date.',
        'Each worker’s classification, hours per day, rate and fringe benefits.',
        'Gross pay, deductions and net pay.',
        'Page 2: the statement of compliance, signed by the certifying official.']},
      {h: 'Draft it faster', p: [
        'Weekform builds an unsigned draft on the official form from your weekly hours. It supports up to eight journeyworkers, one classification each, with cash fringes. For apprentices, several classifications or benefit plans, use the official form directly. Weekform is a free beta.']}],
    faq: [
      ['Who signs the WH-347?', 'The contractor’s certifying official signs the statement of compliance on page 2. Weekform leaves the signature to them.'],
      ['Where is the official form?', 'On the Department of Labor’s Wage and Hour Division website. Weekform uses the January 2025 form and instructions.'],
      ['Does it need full Social Security numbers?', 'No. Weekform does not take full SSNs.']],
    related: []}
];

// Comparison pages. Every fact about the other product cites its source and the date checked.
export const alternatives = [
  {slug: 'planswift-alternative', other: 'PlanSwift', tools: ['electrical', 'plumbing', 'hvac', 'sprinkler', 'floor'],
    title: 'PlanSwift Alternative for Quick Symbol Counts | $29 per Project',
    description: 'Need counts from PDF plans without an annual license? Compare PlanSwift with browser-based takeoff counters priced per project.',
    h1: 'A PlanSwift alternative for quick counts',
    lede: 'PlanSwift is a full takeoff and estimating program. If you mainly need device and fixture counts from PDF plans, a per-project counter may cost far less.',
    rows: [
      ['Price', 'Listed from $2,000 per year, flat rate, on Capterra.', '$29 per project for exports. Counting is free to preview.'],
      ['Where it runs', 'Windows. The vendor says it can run on a Mac only through Windows via Boot Camp or a virtual machine.', 'In your browser on Windows or Mac.'],
      ['What it does', 'Takeoff and estimating software. See PlanSwift’s site for features.', 'Symbol counts for electrical, plumbing, HVAC and fire sprinkler, plus area and boxes in Floorline.'],
      ['Best for', 'Estimators doing full takeoffs every day.', 'Contractors who bid a few jobs a month and mostly need counts.']],
    sources: [['PlanSwift pricing on Capterra', 'https://www.capterra.com/p/70808/PlanSwift/pricing/'], ['Can I install PlanSwift on a Mac? (ConstructConnect help)', 'https://constructconnect-help.atlassian.net/wiki/spaces/PSUPPORT/pages/49119507']],
    when: 'Stay with PlanSwift if you need linear runs, assemblies and a full estimating database. Try our counters if counts are most of your takeoff.'},
  {slug: 'bluebeam-alternative', other: 'Bluebeam Revu', tools: ['compare', 'electrical', 'plumbing'],
    title: 'Bluebeam Alternative for Plan Comparison and Counts',
    description: 'Compare Bluebeam Revu plans with pay-per-use tools for overlaying drawing revisions and counting symbols on PDF plans.',
    h1: 'A Bluebeam alternative for overlays and counts',
    lede: 'Bluebeam Revu is a complete PDF markup platform for construction teams. If you only need to compare revisions or count symbols now and then, paying per job may suit you better.',
    rows: [
      ['Price', 'Basics $260, Core $330, Complete $440 per user per year, billed annually.', 'Blueprint Compare $19 per report. Takeoff counters $29 per project. Free previews.'],
      ['Where it runs', 'Desktop app on Windows, plus Bluebeam on web and mobile.', 'In your browser on Windows or Mac.'],
      ['Scope', 'A PDF markup and collaboration platform for construction. See Bluebeam’s site for features.', 'Two jobs: overlay two drawing revisions, and count symbols on PDF plans.'],
      ['Best for', 'Teams who mark up and share drawings every day.', 'Subs and small contractors who need these two jobs occasionally.']],
    sources: [['Bluebeam pricing', 'https://www.bluebeam.com/pricing/']],
    when: 'Choose Bluebeam if your team works in it daily. Use ours for occasional revision checks and counts without a yearly seat.'},
  {slug: 'docuclipper-alternative', other: 'DocuClipper', tools: ['bank'],
    title: 'DocuClipper Alternative for Simple Bank Statements',
    description: 'Compare DocuClipper with Ledgerpath, a converter that turns simple text-based bank statement PDFs into Excel and a QuickBooks CSV.',
    h1: 'A DocuClipper alternative for simple statements',
    lede: 'DocuClipper is a paid bank statement converter with monthly plans. Ledgerpath offers a free preview for simple text-based statements. Here is how they differ.',
    rows: [
      ['Price', 'Monthly plans from $29 for 60 pages. 14-day free trial.', 'Free preview. $9 per statement or $29/month for 30.'],
      ['Statements it reads', 'See DocuClipper’s site for supported banks and formats.', 'English text PDFs with US dates and one signed amount column. No scans, no separate debit and credit columns yet.'],
      ['Exports', 'See DocuClipper’s site for formats.', 'Excel and a QuickBooks Online CSV, after a balance check.'],
      ['Best for', 'Bookkeepers converting many statements from many banks.', 'Small businesses with simple statements who want a checked export.']],
    sources: [['DocuClipper pricing', 'https://www.docuclipper.com/pricing']],
    when: 'If your statements are scanned or split debits and credits into two columns, Ledgerpath will not read them yet. Try it first on one statement; it costs nothing.'},
  {slug: 'draftable-alternative-for-drawings', other: 'Draftable', tools: ['compare'],
    title: 'Draftable Alternative for Comparing Drawings and Plans',
    description: 'Draftable compares documents. Blueprint Compare overlays construction drawings to show added and removed lines. Compare price and fit.',
    h1: 'A Draftable alternative for drawings',
    lede: 'Draftable is built for comparing documents such as contracts and reports. For architectural and engineering drawings, an overlay that shows moved lines is often clearer.',
    rows: [
      ['Price', 'Compare Basic $129 per user per year. Free 5-day trial.', '$19 per report. Free preview.'],
      ['Built for', 'Word, PDF, PowerPoint, Excel and text documents.', 'PDF line drawings such as plans and sections.'],
      ['How changes show', 'See Draftable’s site.', 'Overlay: red for removed lines, teal for added, numbered change areas.'],
      ['Best for', 'Legal and document-heavy teams.', 'Contractors checking plan revisions before rebidding.']],
    sources: [['Draftable pricing', 'https://draftable.com/pricing']],
    when: 'Use Draftable for text documents. Use Blueprint Compare when the change is in the drawing itself.'},
  {slug: 'meez-alternative-for-recipe-costing', other: 'meez', tools: ['food'],
    title: 'meez Alternative for Recipe Costing | $19 Once',
    description: 'Compare meez with Platewise, a one-time $19 recipe cost and menu price calculator. Free preview and free food cost spreadsheet.',
    h1: 'A meez alternative for recipe costing',
    lede: 'meez is a recipe management platform for kitchens. If you mainly need to cost recipes and set menu prices, a one-time calculator may be enough.',
    rows: [
      ['Price', 'Starter from $19 a month billed annually, $24 billed monthly. 14-day free trial.', '$19 once. Free preview.'],
      ['Scope', 'Recipe management, scaling, organization and costing.', 'Recipe costing from pack prices with yield, and menu price at your target food cost.'],
      ['Exports', 'See meez’s site.', 'Printable recipe cards and editable Excel workbooks.'],
      ['Best for', 'Kitchens managing many recipes and a team.', 'Owners and chefs who want to cost a menu without a subscription.']],
    sources: [['meez pricing', 'https://www.getmeez.com/pricing']],
    when: 'Pick meez if you need recipe management for a team. Pick Platewise for costing and pricing without a monthly bill.'},
  {slug: 'paintscout-alternative', other: 'PaintScout', tools: ['paint'],
    title: 'PaintScout Alternative for Painting Estimates | $29 Once',
    description: 'Compare PaintScout with Coat & Co., a one-time $29 painting estimate calculator that prints client proposals. Free preview.',
    h1: 'A PaintScout alternative for painting estimates',
    lede: 'PaintScout is a sales and operations platform for painting companies. If you need priced room-by-room proposals without a subscription, a one-time tool may do.',
    rows: [
      ['Price', 'Sales plan $99 a month billed annually, $119 billed monthly. Team seats $20 per user per month.', '$29 once. Free preview.'],
      ['Scope', 'A sales platform for painting companies, with an operations add-on.', 'Wall painting from room sizes, ceilings as a measured area, paint, labor, markup and a client proposal PDF. Trim, doors and cabinets are not priced.'],
      ['Best for', 'Painting companies with sales teams and crews.', 'Owner-operators who quote a few jobs a week.']],
    sources: [['PaintScout pricing', 'https://www.paintscout.com/pricing']],
    when: 'Choose PaintScout to run a growing painting company. Choose Coat & Co. to price and send proposals for a one-time $29.'}
];

// Embeddable calculators: id from calc.mjs, the guide the credit link points to.
export const embeds = [
  {id: 'paint', name: 'Paint calculator', guide: 'how-much-paint-for-a-room', height: 520},
  {id: 'floor', name: 'Flooring box calculator', guide: 'how-many-boxes-of-flooring-do-i-need', height: 470},
  {id: 'food', name: 'Menu price calculator', guide: 'menu-price-from-food-cost-percentage', height: 470},
  {id: 'fees', name: 'Card processing rate calculator', guide: 'credit-card-processing-effective-rate', height: 560},
  {id: 'cleaning', name: 'Cleaning price calculator', guide: 'how-to-price-a-house-cleaning-job', height: 470},
  {id: 'order', name: 'Materials order calculator', guide: 'electrical-takeoff-from-pdf-plans', height: 420}
];
