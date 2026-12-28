/* K-Shop Pass — English sentence templates.
   The English page copy is the HTML source; only the sentences the calculators
   build at runtime live here, so every language resolves them the same way. */
(window.I18N = window.I18N || {}).en = {
  doc: {
    title: 'Korea Tax Refund, Sizes & Discount Calculator — K-Shop Pass',
    desc: 'Korea tax refund, Korean shoe and clothing sizes, and discount and split calculators for shopping in Korea — free, in 7 languages.'
  },
  msg: {
    rateHint: 'KRW per 1 {cur}',
    footInstant: 'Under ₩1,000,000 per purchase. Show your passport at checkout.',
    footAirport: 'No cap at the airport. A downtown counter refunds up to ₩6,000,000 per receipt and holds about 110% of the refund on your card until you leave.',
    sub: '{home} · {pct} of what you paid',
    subNone: 'Under the ₩15,000 minimum — nothing to claim',
    statusInstant: 'Instant discount at checkout',
    statusAirport: 'Refund at the airport or a downtown counter',
    save: 'You save {saved}',
    rowVatRef: 'VAT included (for reference)',
    rowVatRemoved: 'VAT removed',
    bandUp: '₩6,000,000 and up',
    typeFirst: 'Type the number printed on your receipt to see what comes back.',
    belowMin: 'A receipt under ₩15,000 gets no refund. Add {gap} to reach ₩15,000 and you get {refund} back.',
    instantOver: 'At ₩1,000,000 or more, checkout can’t refund it — claim at the airport or a downtown counter instead. The amount is the same.',
    downtownOver: 'Above ₩6,000,000 only the airport handles it; a downtown counter stops at ₩6,000,000 per receipt.',
    nextStep: 'Spend {gap} more and the refund rises to {refund} (+{diff}).',
    topBand: 'At ₩6,000,000 and above, the refund is 90% of the VAT, rounded down to the nearest ₩100 — the best rate in the table.',
    normal: 'You keep {refund} of the {vat} VAT inside the price — {pct} of what you paid.',
    shoeLabel: 'Foot length', shoeHint: 'US or EU size? Match it in the table below.', shoeUnit: 'mm',
    topLabel: 'Korean size', topWomanHint: '85 = XS · 105 = XL', topManHint: '90 = XS · 110 = XL', topUnit: 'KR',
    shoeFoot: 'Add 10–15 mm to your foot for a comfortable fit. US and EU numbers differ by up to half a size between brands.',
    topFoot: 'The number is the chest measurement in centimetres, not a body size. 44 / 55 / 66 are the old women’s labels.',
    resShoe: '{n} mm Korean size', resWoman: 'Korean {n} · women', resMan: 'Korean {n} · men',
    shoeInsight: 'A {n} mm Korean shoe is a {cm} cm Japanese shoe — both are foot length. The US and EU numbers are estimates — brands can differ by half a size.',
    womanInsight: 'A Korean {n} is cut for a {n} cm chest: an international {intl}, and {legacy} on the old Korean label.',
    manInsight: 'A Korean {n} is cut for a {n} cm chest: an international {intl}.',
    shoeRange: 'Enter 200–320 mm. Outside that range the conversion doesn’t work.',
    snap: 'Korean tops come in steps of 5 — showing the nearest, {n}.',
    legacyLine: 'Old Korean label {legacy} · cut for a {kr} cm chest',
    thKRmm: 'KR (mm)', thKR: 'KR', thUSW: 'US W', thUSM: 'US M', thEU: 'EU', thJP: 'Japan (cm)', thJPtop: 'Japan',
    thIntl: 'Int’l', thLegacy: 'Old label', thUS: 'US',
    tableTitle: 'See full size table',
    tableShoe: 'Converted from foot length with the straight-line formula used above.',
    tableWoman: 'Korean women’s tops with the old 44–88 labels. Common equivalences, not a standard.',
    tableMan: 'Korean men’s tops, numbered by chest circumference.',
    cUSW: 'US women', cUSM: 'US men', cEU: 'EU', cJP: 'Japan', cIntl: 'Int’l', cUS: 'US',
    discK: 'Discount ({d}%)', capDisc: 'after {d}% off', capNone: 'no discount',
    t3sub: '{home} · you save {saved}',
    t3split: 'Split {n} ways: {each} each, about {eachHome}.',
    t3one: 'One person pays {total}, about {home}.',
    t3vat: 'Removing VAT takes off {vat}, the 10% inside the price.'
  }
};
