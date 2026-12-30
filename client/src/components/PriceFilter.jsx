const steps = {
  smartphone: [3, 5, 10, 15, 20],
  laptop: [10, 15, 20, 30],
  accessory: [0.5, 1, 2],
  audio: [1, 2, 5],
  monitor: [3, 5, 10],
  wearable: [2, 5, 10],
};
const format = n => n.toLocaleString('vi-VN');
const short = n => n < 1 ? n*1000 + ' nghìn' : format(n)+' triệu';
const field = n => n == null ? '' : format(n);


export default function PriceFilter({category, value, onChange}) {
  const points = steps[category] || [1, 3, 5, 10, 20];
  const ranges = [0,...points].map((start,i) => {
    const end = points[i];
    const label = !start ? 'Dưới '+short(end) : !end ? 'Từ '+short(start)
      : start < 1 ? short(start)+' – '+short(end) : format(start)+' – '+short(end);
    return {min:start*1e6, max:end ? end*1e6-1 : null,label};
  });
  function update(key,text) {
    const digits = text.replace(/\D/g,'').slice(0,12);
    const next = {...(value?.label === 'Tùy chọn' ? value : {min:null,max:null}),label:'Tùy chọn',[key]:digits ? Number(digits) : null};
    onChange(next.min == null && next.max == null ? null : next);
  }
  const custom = value?.label === 'Tùy chọn';
  return <div className="price-filter" role="group" aria-label="Khoảng giá">
    {ranges.map(range => <button key={range.label} aria-pressed={range.label === value?.label}
      onClick={() => onChange(range.label === value?.label ? null : range)}>{range.label}</button>)}
    <div className="price-inputs">
      <input inputMode="numeric" placeholder="Từ (₫)" aria-label="Giá thấp nhất" value={custom ? field(value.min) : ''} onChange={e => update('min',e.target.value)}/>
      <span>–</span>
      <input inputMode="numeric" placeholder="Đến (₫)" aria-label="Giá cao nhất" value={custom ? field(value.max) : ''} onChange={e => update('max',e.target.value)}/>
    </div>
    {value?.max != null && value.min > value.max && <span role="alert" className="text-xs text-rose-700">Giá thấp nhất phải nhỏ hơn hoặc bằng giá cao nhất.</span>}
  </div>;
}
