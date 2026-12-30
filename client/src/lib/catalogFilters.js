const match = (text, pattern) => String(text || '').match(pattern)?.[0];
const size = value => match(value, /\d+\s*(?:GB|TB)\b/i)?.replace(/\s/g, '').toUpperCase();

export function hardware(product) {
  const s = product.specs || {};
  const type = product.categorySlug;
  const fields = {};
  const screen = s['Màn hình'] || s['Kích thước'];
  const cpu = s.CPU || s.Chip;
  if (type === 'laptop' || type === 'smartphone') {
    const memory = String(s['Bộ nhớ'] || product.name).split('/');
    fields['Bộ xử lý'] = match(cpu, /Apple [AM]\d+(?: Pro| Max)?|Intel Core (?:Ultra \d|i\d)|AMD Ryzen (?:AI )?\d|Snapdragon \d+ Gen \d+/i)
      || cpu?.split(' (')[0];
    fields.RAM = size(s.RAM) || (memory.length === 2 ? size(memory[0]) : undefined);
    fields[type === 'laptop' ? 'Ổ cứng' : 'Bộ nhớ trong'] =
      size(s['Ổ cứng'] || s.SSD || s.HDD || memory.at(-1));
    fields['Card đồ họa'] = match(s.GPU, /(?:RTX|GTX)\s*\d+(?: Ti)?|Intel Iris Xe|Apple M\d+/i) || s.GPU;
    fields['Camera chính'] = match(s['Camera sau'] || s.Camera, /\d+\s*MP/i);
    fields['Hệ điều hành'] = s['Hệ điều hành'];
  }
  if (['laptop','monitor','smartphone','wearable'].includes(type)) {
    const diagonal = match(screen || product.name, /\d+(?:[.,]\d+)?\s*(?:inch|"|mm)/i);
    fields['Kích thước màn hình'] = diagonal?.replace(/\s*(inch|")/i,'″').replace(/\s*mm/i,' mm');
    fields['Tần số quét'] = match(s['Tần số quét'] || screen, /\d+\s*Hz/i)?.replace(/\s/g,'');
    fields['Loại màn hình'] = match(screen, /AMOLED|OLED|Liquid Retina|IPS|Mini LED|LCD|VA\b/i);
    fields['Độ phân giải'] = match(s['Độ phân giải'] || screen, /Full HD|FHD\+?|[23458]K|QHD/i);
  }
  if (type === 'audio' || type === 'accessory') {
    const kind = s['Loại'] || product.name;
    fields['Loại thiết bị'] = /in-ear/i.test(kind) ? 'Tai nghe nhét tai'
      : /over-ear|chụp tai/i.test(kind) ? 'Tai nghe chụp tai'
      : match(kind, /Chuột|Bàn phím|Sạc|Loa/i) || s['Loại'];
    fields['Chống ồn'] = /ANC/i.test(s['Chống ồn']) ? 'ANC' : s['Chống ồn'];
    fields['Kết nối'] = match(s['Kết nối'], /Bluetooth/i);
    fields['Công suất'] = match(s['Công suất'], /\d+\s*W/i);
    fields['Cảm biến'] = match(s['Cảm biến'], /\d+\s*DPI/i);
  }
  fields['Kháng nước'] = match(s['Kháng nước'], /IP\d+|\d+\s*m\b/i);
  return Object.fromEntries(Object.entries(fields).filter(([,v]) => v));
}

export function hardwareOptions(products) {
  const groups = new Map();
  for (const product of products) {
    for (const [key,value] of Object.entries(hardware(product))) {
      if (!groups.has(key)) groups.set(key,new Set());
      groups.get(key).add(value);
    }
  }
  return Array.from(groups, ([key,values]) => [key, [...values].sort((a,b) =>
    a.localeCompare(b,'vi',{numeric:true}))]);
}

export function matchesFilters(product, range, selected) {
  if (product.price < (range?.min ?? 0) || product.price > (range?.max ?? Infinity)) return false;
  const values = hardware(product);
  return Object.entries(selected).every(([key,choices]) => choices.includes(values[key]));
}

export function toggleChoice(selected, key, value) {
  const next = {...selected};
  const choices = selected[key] || [];
  next[key] = choices.includes(value) ? choices.filter(v => v !== value) : [...choices,value];
  if (!next[key].length) delete next[key];
  return next;
}
