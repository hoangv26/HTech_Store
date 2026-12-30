import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatVnd } from '../lib/api';

const promos = {
  left: [
    {slug:'sony-wh-1000xm5', image:'/side-0.jpg', label:'Sony', model:'WH-1000XM5', highlights:["Chống ồn 8 micro","Pin 30 giờ"], color:'#6036c6', bg:'#ecddff'},
    {slug:'samsung-galaxy-s24-ultra-256', image:'/side-2.jpg', label:'Samsung Galaxy', model:'S24 Ultra', highlights:["Camera 200 MP","Bút S Pen"], color:'#184893', bg:'#bfdbfa'},
    {slug:'logitech-mx-master-3s', image:'/side-4.jpg', label:'Logitech', model:'MX Master 3S', highlights:["Cảm biến 8.000 DPI","Pin 70 ngày"], color:'#814909', bg:'#fcedbe'},
  ],
  right: [
    {slug:'apple-watch-series-10-42mm', image:'/side-1.jpg', label:'Apple Watch', model:'Series 10', highlights:["Màn hình OLED","Sạc 80% trong 30 phút"], color:'#006b61', bg:'#cef6ed'},
    {slug:'apple-airpods-pro-2-usbc', image:'/side-3.jpg', label:'Apple', model:'AirPods Pro 2', highlights:["Chống ồn chủ động","Sạc USB-C, MagSafe"], color:'#a21743', bg:'#fbd6de'},
    {slug:'macbook-air-m3-13-16-512', image:'/side-5.jpg', label:'Apple', model:'MacBook Air M3', highlights:["RAM 16 GB","SSD 512 GB"], color:'#5235ae', bg:'#e1d5fc'},
  ],
};

export default function SidePromos({products, onView}) {
  const [step, setStep] = useState(0);
  const available = new Map(products.filter(p => p.activeCondition === 'new' && p.stock > 0)
    .map(p => [p.slug, p]));
  const sides = Object.entries(promos).map(([side, items]) => ({
    side, slides: items.filter(item => available.has(item.slug)),
  }));
  const rotating = sides.some(({slides}) => slides.length > 1);

  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => setStep(prev => prev + 1), 5000);
    return () => clearInterval(timer);
  }, [rotating]);

  return <aside aria-label="Sản phẩm quảng bá" className="side-promos">
    {sides.map(({side, slides}) => slides.length > 0 && (
      <div key={side} className={'promo-stack promo-' + side}>
        {slides.map((slot, index) => {
          const current = slides[(step + index) % slides.length];
          const product = available.get(current.slug);
          const saving = product.originalPrice - product.price;
          return (
            <button key={slot.slug} style={{'--ink':current.color, backgroundColor:current.bg}}
              onClick={() => onView(product)}>
              {slides.map(item => <img key={item.slug} src={item.image} alt=""
                style={{opacity: item === current ? 1 : 0}}/>)}
              <span className="promo-name">
                {current.label}<b>{current.model}</b>
                <span className="promo-specs">
                  {current.highlights.map(text => <span key={text}>{text}</span>)}
                </span>
              </span>
              <span className="promo-price">
                {saving > 0 && <small>Giảm {formatVnd(saving)}</small>}
                {formatVnd(product.price)}
                <span>Xem ngay <ArrowRight size={14}/></span>
              </span>
            </button>
          );
        })}
      </div>
    ))}
  </aside>;
}
