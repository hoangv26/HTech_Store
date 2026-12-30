import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mouse, Laptop, Smartphone } from 'lucide-react';
import { formatVnd } from '../lib/api';

const campaigns = [
  {
    slug:'apple-iphone-18-pro-256gb', image:'/hero-33.jpg', icon:Smartphone,
    title:'iPhone 18 Pro', category:'Đỏ Burgundy',
    description:'Chip A20 Pro. Quay video 4K Dolby Vision 120 fps.',
    accent:'#a21743', background:'#fad6e5',
  },
  {
    slug:'apple-macbook-pro-m6-14-inch', image:'/hero-34.jpg', icon:Laptop,
    title:'MacBook Pro M6', category:'MacBook Pro 14 inch',
    description:'Sáng tạo ở bất cứ đâu cùng chip Apple M6.',
    accent:'#1456ad', background:'#cbe3fe',
  },
  {
    slug:'asus-rog-zephyrus-g14-2026', image:'/hero-35.jpg', icon:Laptop,
    title:'ROG Zephyrus G14', category:'ASUS Gaming 2026',
    description:'GeForce RTX 5080 và màn hình OLED 3K 120 Hz.',
    accent:'#603aeb', background:'#e8dbff',
  },
  {
    slug:'logitech-mx-master-4', image:'/hero-36.jpg', icon:Mouse,
    title:'MX Master 4', category:'Phụ kiện Logitech',
    description:'Cảm nhận từng thao tác với phản hồi xúc giác.',
    accent:'#00695f', background:'#d6f3ef',
  },
];

export default function PromoCarousel({ products, onView, tradeIn = false }) {
  const slides = campaigns.filter(c => (!tradeIn || c.icon !== Mouse) && products.some(p => p.slug === c.slug && p.activeCondition === 'new' && p.stock > 0));
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const start = useRef(null);
  const active = index % (count || 1);

  useEffect(() => {
    if (count < 2) return;
    const timer = setTimeout(() => setIndex((active + 1) % count), 5000);
    return () => clearTimeout(timer);
  }, [active, count]);

  if (!count) return null;
  const slide = slides[active];
  const product = products.find(p => p.slug === slide.slug);
  const Icon = slide.icon;

  function swipe(event) {
    if (!start.current || count < 2) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.current.clientX;
    const dy = touch.clientY - start.current.clientY;
    start.current = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy))) {
      setIndex((active + (dx < 0 ? 1 : -1) + count) % count);
    }
  }

  return (
    <section aria-label={tradeIn ? "Ưu đãi thu cũ đổi mới" : "Sản phẩm nổi bật"} className="spotlight"
      style={{ '--accent': slide.accent, backgroundColor: slide.background }}
      onTouchStart={e => { start.current = e.touches[0]; }} onTouchEnd={swipe}>
      {slides.map((item, i) => (
        <img key={item.slug} alt="" src={item.image} fetchPriority={i === 0 ? 'high' : 'low'}
          style={{opacity: active === i ? 1 : 0}}/>
      ))}
      <div className="hero-copy" aria-live="off">
        <div className="eyebrow"><Icon size={16}/> {tradeIn ? 'Thu cũ đổi mới' : slide.category}</div>
        <h1>{slide.title}</h1>
        <p>{tradeIn ? 'Định giá máy cũ, chuyển dữ liệu miễn phí tại cửa hàng.' : slide.description}</p>
        <div className="deal">
          {tradeIn ? 'Trợ giá ' + formatVnd(product.price >= 15000000 ? 1500000 : product.price >= 8000000 ? 800000 : 400000) : formatVnd(product.price)}
          {!tradeIn && product.originalPrice > product.price && <del>{formatVnd(product.originalPrice)}</del>}
        </div>
        <button onClick={() => onView(product)}>
          {tradeIn ? 'Định giá ngay' : 'Khám phá ngay'} <ArrowRight size={18}/>
        </button>
      </div>
      {count > 1 && (
        <div className="slide-controls">
          {slides.map((item, i) => (
            <button key={item.slug} aria-label={item.title} aria-pressed={i === active}
              onClick={() => setIndex(i)}><span/></button>
          ))}
        </div>
      )}
    </section>
  );
}

