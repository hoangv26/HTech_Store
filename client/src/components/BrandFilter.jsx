import {useState} from 'react';
const symbols = new Set(['apple','google','hp','dell','lg','motorola','oneplus','xiaomi','msi','huawei','jbl']);
const png = new Set(['hmd','keychron','logitech','nothing','poco','realme','tecno']);
const svg = new Set(['acer','anker','aoc','asus','bose','garmin','honor','infinix','lenovo','nokia','oppo','samsung','sony','vivo','zte']);
const priority = ['Apple','Samsung','Xiaomi','OPPO','vivo','realme','HONOR','Google'];
const rank = name => priority.includes(name) ? priority.indexOf(name) : priority.length;

export default function BrandFilter({brands, value, onChange, category}) {
  const [expanded,setExpanded] = useState(false);
  const ordered = [...brands].sort((a,b) => rank(a)-rank(b));
  return <div className={expanded ? "brand-grid expanded" : "brand-grid"} role="group" aria-label="Lọc theo hãng">
    <button aria-pressed={value === 'all'} onClick={() => onChange('all')}>Tất cả hãng</button>
    {ordered.map(brand => {
      const key = brand.toLowerCase();
      const symbol = symbols.has(key);
      const hasImage = symbol || png.has(key) || svg.has(key);
      const label = category === 'smartphone' && key === 'apple' ? 'iPhone' : brand;
      return <button key={brand} title={brand} aria-label={brand} aria-pressed={value === brand}
        onClick={() => onChange(brand)}>
        {hasImage && <img alt="" className={symbol ? 'brand-symbol' : 'brand-word'}
          src={'/brands/' + key + (png.has(key) ? '.png' : '.svg')}
          onError={e => {e.currentTarget.hidden = true;}}/>}
        <span className={hasImage && !symbol ? 'brand-alt' : ''}>{label}</span>
      </button>;
    })}
    {brands.length > 8 && <button className="more-brands" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Thu gọn' : 'Xem thêm'}
    </button>}
  </div>;
}
