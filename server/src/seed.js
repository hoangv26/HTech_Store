import { extendCatalog } from './catalogSeed.js';
import { db, initSchema, setSetting } from './db.js';
import { hashPassword } from './auth.js';

const categories = [
  { slug: 'laptop', name: 'Laptop', icon: 'laptop', description: 'Laptop học tập, văn phòng, lập trình & gaming' },
  { slug: 'smartphone', name: 'Điện thoại', icon: 'smartphone', description: 'Smartphone flagship & tầm trung chính hãng' },
  { slug: 'audio', name: 'Tai nghe & Loa', icon: 'headphones', description: 'Tai nghe chống ồn, true wireless & loa Bluetooth' },
  { slug: 'monitor', name: 'Màn hình', icon: 'monitor', description: 'Màn hình 4K đồ họa, văn phòng & gaming tần số quét cao' },
  { slug: 'accessory', name: 'Phụ kiện', icon: 'keyboard', description: 'Bàn phím cơ, chuột không dây, sạc nhanh GaN' },
  { slug: 'wearable', name: 'Đồng hồ thông minh', icon: 'watch', description: 'Smartwatch theo dõi sức khỏe & thể thao' },
];

const products = [
  {
    sku: 'TP-LT-001',
    name: 'MacBook Air M3 13 inch 16GB/512GB',
    slug: 'macbook-air-m3-13-16-512',
    brand: 'Apple',
    category: 'laptop',
    price: 27990000,
    original_price: 30990000,
    stock: 14,
    rating: 4.9,
    reviews_count: 128,
    image_url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Siêu mỏng nhẹ 1.24kg, chip Apple M3 mạnh mẽ, pin 18 giờ lý tưởng cho lập trình & văn phòng.',
    description: 'MacBook Air M3 mang đến hiệu năng vượt trội trong thiết kế nhôm nguyên khối không quạt hoàn toàn yên tĩnh. RAM 16GB đáp ứng mượt mà lập trình web/mobile, chỉnh sửa ảnh, đa nhiệm hàng chục tab Chrome và thời lượng pin cả ngày.',
    specs: { CPU: 'Apple M3 8-core', RAM: '16GB Unified', 'Ổ cứng': '512GB SSD', 'Màn hình': '13.6" Liquid Retina', Pin: 'Lên đến 18 giờ', 'Trọng lượng': '1.24 kg' },
    tags: 'laptop,apple,m3,lap trinh,van phong,hoc tap,gon nhe,pin trau,code,ultrabook,sang tao',
    featured: 1,
  },
  {
    sku: 'TP-LT-002',
    name: 'ASUS ROG Zephyrus G14 OLED RTX 4060',
    slug: 'asus-rog-zephyrus-g14-oled-rtx4060',
    brand: 'ASUS',
    category: 'laptop',
    price: 38990000,
    original_price: 42990000,
    stock: 7,
    rating: 4.9,
    reviews_count: 64,
    image_url: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Laptop gaming & đồ họa gọn nhẹ, màn OLED 3K 120Hz chuẩn màu, RTX 4060 chiến mọi tựa game AAA.',
    description: 'ROG Zephyrus G14 cân bằng hoàn hảo giữa sức mạnh gaming, làm đồ họa 3D/video 4K và tính di động chỉ 1.5kg. Màn hình Nebula OLED siêu sắc nét.',
    specs: { CPU: 'AMD Ryzen 9 8945HS', GPU: 'RTX 4060 8GB', RAM: '16GB LPDDR5X', 'Ổ cứng': '1TB SSD', 'Màn hình': '14" OLED 3K 120Hz', 'Trọng lượng': '1.5 kg' },
    tags: 'laptop,asus,gaming,do hoa,edit video,3d,rtx,oled,ai,manh me,lap trinh',
    featured: 1,
  },
  {
    sku: 'TP-LT-003',
    name: 'Lenovo ThinkPad E14 Gen 5 Core i5',
    slug: 'lenovo-thinkpad-e14-gen5-i5',
    brand: 'Lenovo',
    category: 'laptop',
    price: 16490000,
    original_price: 18490000,
    stock: 22,
    rating: 4.7,
    reviews_count: 91,
    image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Bàn phím gõ sướng nhất phân khúc, bền bỉ chuẩn quân đội, tối ưu cho sinh viên & lập trình viên.',
    description: 'ThinkPad E14 Gen 5 nổi bật với độ bền cao, bàn phím hành trình sâu cực êm cho người gõ code và soạn thảo văn bản nhiều. Dễ nâng cấp RAM và SSD.',
    specs: { CPU: 'Intel Core i5-1335U', RAM: '16GB DDR4', 'Ổ cứng': '512GB SSD', 'Màn hình': '14" FHD+ IPS', 'Cổng kết nối': 'USB-C, HDMI, RJ45', 'Trọng lượng': '1.41 kg' },
    tags: 'laptop,lenovo,thinkpad,lap trinh,van phong,sinh vien,hoc tap,ben bi,duoi 20 trieu,tam trung',
    featured: 0,
  },
  {
    sku: 'TP-LT-004',
    name: 'Acer Nitro V 15 Gaming RTX 3050',
    slug: 'acer-nitro-v15-rtx3050',
    brand: 'Acer',
    category: 'laptop',
    price: 17990000,
    original_price: 20490000,
    stock: 15,
    rating: 4.6,
    reviews_count: 112,
    image_url: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Gaming quốc dân dưới 20 triệu, màn 144Hz mượt mà, tản nhiệt kép ổn định.',
    description: 'Acer Nitro V 15 là lựa chọn cực tốt cho học sinh, sinh viên kỹ thuật muốn một chiếc laptop vừa học tập/đồ họa cơ bản vừa chơi Valorant, LOL, GTA V mượt mà.',
    specs: { CPU: 'Intel Core i5-13420H', GPU: 'RTX 3050 6GB', RAM: '16GB DDR5', 'Ổ cứng': '512GB SSD', 'Màn hình': '15.6" FHD 144Hz', 'Trọng lượng': '2.1 kg' },
    tags: 'laptop,acer,gaming,sinh vien,gia re,duoi 20 trieu,144hz,do hoa co ban,rtx',
    featured: 0,
  },
  {
    sku: 'TP-LT-005',
    name: 'Dell XPS 13 9340 Ultra 7 32GB',
    slug: 'dell-xps-13-9340-ultra7',
    brand: 'Dell',
    category: 'laptop',
    price: 34990000,
    original_price: 37990000,
    stock: 5,
    rating: 4.8,
    reviews_count: 37,
    image_url: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Ultrabook Windows đẳng cấp, viền siêu mỏng, RAM 32GB xử lý đa nhiệm & AI cục bộ mượt mà.',
    description: 'Dell XPS 13 9340 sử dụng chip Intel Core Ultra 7 tích hợp NPU tăng tốc AI, thiết kế CNC tinh xảo dành cho doanh nhân và kỹ sư phần mềm.',
    specs: { CPU: 'Intel Core Ultra 7 155H', RAM: '32GB LPDDR5X', 'Ổ cứng': '1TB SSD', 'Màn hình': '13.4" FHD+ 120Hz', NPU: 'Intel AI Boost', 'Trọng lượng': '1.19 kg' },
    tags: 'laptop,dell,xps,doanh nhan,van phong,lap trinh,ai,gon nhe,cao cap,32gb',
    featured: 1,
  },
  {
    sku: 'TP-SP-001',
    name: 'iPhone 16 Pro 256GB Titan Sa Mạc',
    slug: 'iphone-16-pro-256gb',
    brand: 'Apple',
    category: 'smartphone',
    price: 29490000,
    original_price: 31990000,
    stock: 18,
    rating: 4.9,
    reviews_count: 215,
    image_url: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Chip A18 Pro, camera telephoto 5x, quay 4K 120fps và nút Camera Control chuyên nghiệp.',
    description: 'iPhone 16 Pro mang khung viền Titan siêu bền, hiệu năng dẫn đầu với A18 Pro, tối ưu sẵn cho các tính năng Apple Intelligence và chụp ảnh thiếu sáng xuất sắc.',
    specs: { 'Màn hình': '6.3" OLED 120Hz', Chip: 'Apple A18 Pro', Camera: '48MP + 48MP + 12MP (5x)', 'Bộ nhớ': '256GB', Pin: 'Quay video 27 giờ', 'Kháng nước': 'IP68' },
    tags: 'dien thoai,smartphone,apple,iphone,chup anh dep,quay video,flagship,cao cap,pin tot',
    featured: 1,
  },
  {
    sku: 'TP-SP-002',
    name: 'Samsung Galaxy S24 Ultra 12GB/256GB',
    slug: 'samsung-galaxy-s24-ultra-256',
    brand: 'Samsung',
    category: 'smartphone',
    price: 25990000,
    original_price: 29990000,
    stock: 11,
    rating: 4.9,
    reviews_count: 174,
    image_url: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Tích hợp Galaxy AI toàn diện, bút S Pen tiện lợi, camera 200MP zoom quang học ấn tượng.',
    description: 'Galaxy S24 Ultra là trợ thủ công việc và sáng tạo nội dung hàng đầu với Circle to Search, phiên dịch cuộc gọi trực tiếp, màn hình phẳng chống chói Gorilla Armor.',
    specs: { 'Màn hình': '6.8" AMOLED 2X 120Hz', Chip: 'Snapdragon 8 Gen 3', Camera: '200MP + 50MP + 12MP + 10MP', Pin: '5000mAh / Sạc 45W', 'Đặc biệt': 'Bút S Pen & Galaxy AI' },
    tags: 'dien thoai,smartphone,samsung,android,galaxy ai,chup anh dep,zoom,but s pen,pin trau,flagship',
    featured: 1,
  },
  {
    sku: 'TP-SP-003',
    name: 'Xiaomi 14T 5G 12GB/512GB Leica',
    slug: 'xiaomi-14t-5g-512',
    brand: 'Xiaomi',
    category: 'smartphone',
    price: 12490000,
    original_price: 13990000,
    stock: 25,
    rating: 4.7,
    reviews_count: 89,
    image_url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Ống kính Leica chụp đêm nghệ thuật, màn 144Hz siêu mượt, sạc nhanh 67W trong tầm giá 12 triệu.',
    description: 'Xiaomi 14T mang chất ảnh Leica đặc trưng xuống phân khúc tầm trung cùng bộ nhớ lớn 512GB và loạt tính năng AI chỉnh sửa ảnh thông minh.',
    specs: { 'Màn hình': '6.67" AMOLED 144Hz', Chip: 'Dimensity 8300-Ultra', Camera: '50MP Leica', Pin: '5000mAh / Sạc 67W', 'Bộ nhớ': '12GB / 512GB' },
    tags: 'dien thoai,smartphone,xiaomi,android,chup anh dep,leica,tam trung,duoi 15 trieu,pin trau,gaming',
    featured: 0,
  },
  {
    sku: 'TP-SP-004',
    name: 'Samsung Galaxy A55 5G 8GB/128GB',
    slug: 'samsung-galaxy-a55-5g',
    brand: 'Samsung',
    category: 'smartphone',
    price: 8990000,
    original_price: 9990000,
    stock: 30,
    rating: 4.6,
    reviews_count: 143,
    image_url: 'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Khung kim loại chắc chắn, pin 5000mAh dùng 2 ngày, kháng nước IP67 bền bỉ.',
    description: 'Galaxy A55 5G là smartphone tầm giá dưới 10 triệu đáng mua cho nhu cầu học tập, làm việc, xem phim và chụp ảnh hàng ngày ổn định lâu dài.',
    specs: { 'Màn hình': '6.6" Super AMOLED 120Hz', Chip: 'Exynos 1480', Camera: '50MP OIS', Pin: '5000mAh', 'Kháng nước': 'IP67' },
    tags: 'dien thoai,smartphone,samsung,duoi 10 trieu,gia re,pin trau,ben bi,sinh vien,hoc tap',
    featured: 0,
  },
  {
    sku: 'TP-AU-001',
    name: 'Sony WH-1000XM5 Chống Ồn Chủ Động',
    slug: 'sony-wh-1000xm5',
    brand: 'Sony',
    category: 'audio',
    price: 6990000,
    original_price: 8490000,
    stock: 16,
    rating: 4.9,
    reviews_count: 198,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Chống ồn ANC số 1 cho văn phòng & máy bay, chất âm Hi-Res ấm áp, pin 30 giờ.',
    description: 'Sony WH-1000XM5 trang bị 8 micro và 2 bộ xử lý lọc ồn vượt trội, kết nối đa điểm cùng lúc 2 thiết bị (laptop + điện thoại) cực tiện khi làm việc.',
    specs: { 'Loại': 'Over-ear Wireless', 'Chống ồn': 'ANC thông minh 8 micro', Pin: '30 giờ (sạc nhanh 3 phút = 3 giờ)', 'Kết nối': 'Bluetooth 5.2, Đa điểm', 'Trọng lượng': '250g' },
    tags: 'tai nghe,audio,sony,chong on,anc,di lam,van phong,nghe nhac,pin trau,cao cap',
    featured: 1,
  },
  {
    sku: 'TP-AU-002',
    name: 'Apple AirPods Pro 2 USB-C',
    slug: 'apple-airpods-pro-2-usbc',
    brand: 'Apple',
    category: 'audio',
    price: 5690000,
    original_price: 6190000,
    stock: 28,
    rating: 4.9,
    reviews_count: 245,
    image_url: 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Nhỏ gọn nhét túi, chống ồn gấp đôi, âm thanh thích ứng hoàn hảo cho hệ sinh thái Apple.',
    description: 'AirPods Pro 2 thế hệ cổng USB-C với chip H2 cho khả năng khử ồn ấn tượng, chế độ Xuyên âm tự nhiên và khả năng chuyển đổi tức thì giữa MacBook, iPhone.',
    specs: { 'Loại': 'In-ear True Wireless', 'Chống ồn': 'ANC chip H2', Pin: '6 giờ (30 giờ kèm hộp)', 'Kháng nước': 'IP54', 'Sạc': 'USB-C / MagSafe' },
    tags: 'tai nghe,audio,apple,airpods,chong on,gon nhe,the thao,di lam,nho gon',
    featured: 1,
  },
  {
    sku: 'TP-AU-003',
    name: 'Soundcore Liberty 4 NC',
    slug: 'soundcore-liberty-4-nc',
    brand: 'Anker',
    category: 'audio',
    price: 1690000,
    original_price: 2190000,
    stock: 35,
    rating: 4.7,
    reviews_count: 116,
    image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Chống ồn ngon bổ rẻ dưới 2 triệu, hỗ trợ LDAC, pin tổng lên đến 50 giờ.',
    description: 'Lựa chọn tai nghe chống ồn tiết kiệm nhất cho sinh viên và nhân viên văn phòng, dễ dàng tùy chỉnh EQ qua ứng dụng.',
    specs: { 'Loại': 'In-ear True Wireless', 'Chống ồn': 'Adaptive ANC 2.0', Pin: '10 giờ (50 giờ kèm hộp)', Codec: 'LDAC / AAC / SBC' },
    tags: 'tai nghe,audio,anker,soundcore,chong on,gia re,duoi 2 trieu,sinh vien,pin trau',
    featured: 0,
  },
  {
    sku: 'TP-MN-001',
    name: 'LG UltraFine 27UP850K 27" 4K USB-C',
    slug: 'lg-ultrafine-27up850k-4k',
    brand: 'LG',
    category: 'monitor',
    price: 10990000,
    original_price: 12490000,
    stock: 10,
    rating: 4.8,
    reviews_count: 74,
    image_url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Độ phân giải 4K sắc nét chuẩn màu 95% DCI-P3, cấp nguồn 90W qua một sợi cáp USB-C duy nhất.',
    description: 'Rất lý tưởng cho lập trình viên, designer và người dùng MacBook/laptop mỏng nhẹ nhờ kết nối gọn gàng 1 dây truyền hình ảnh + sạc 90W.',
    specs: { 'Kích thước': '27 inch IPS', 'Độ phân giải': '4K UHD (3840x2160)', 'Màu sắc': '95% DCI-P3, HDR400', 'Cổng kết nối': 'USB-C 90W, HDMI, DP', 'Chân đế': 'Xoay dọc 90°' },
    tags: 'man hinh,monitor,lg,4k,do hoa,lap trinh,van phong,usb-c,chuan mau,code',
    featured: 1,
  },
  {
    sku: 'TP-MN-002',
    name: 'AOC 24G4 24" FHD 180Hz Fast IPS',
    slug: 'aoc-24g4-180hz-ips',
    brand: 'AOC',
    category: 'monitor',
    price: 3490000,
    original_price: 3990000,
    stock: 20,
    rating: 4.7,
    reviews_count: 132,
    image_url: 'https://images.unsplash.com/photo-1586210579191-33b45e38fa2c?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Tần số quét 180Hz phản hồi 0.5ms siêu mượt cho game FPS và làm việc hàng ngày giá tốt.',
    description: 'AOC 24G4 đem lại hiệu năng/giá thành cực cao với tấm nền Fast IPS màu sắc tươi tắn, chân đế công thái học nâng hạ linh hoạt.',
    specs: { 'Kích thước': '24 inch Fast IPS', 'Độ phân giải': 'Full HD', 'Tần số quét': '180Hz', 'Phản hồi': '0.5ms MPRT', 'Tính năng': 'G-Sync Compatible' },
    tags: 'man hinh,monitor,aoc,gaming,180hz,gia re,duoi 5 trieu,ips,fps',
    featured: 0,
  },
  {
    sku: 'TP-AC-001',
    name: 'Bàn phím cơ Keychron K2 Pro Wireless',
    slug: 'keychron-k2-pro-wireless',
    brand: 'Keychron',
    category: 'accessory',
    price: 2290000,
    original_price: 2690000,
    stock: 24,
    rating: 4.8,
    reviews_count: 95,
    image_url: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Layout 75% gọn gàng, hỗ trợ QMK/VIA, chuyển đổi nhanh macOS & Windows.',
    description: 'Keychron K2 Pro là chiếc bàn phím cơ quốc dân cho dân code và văn phòng với keycap PBT double-shot, hot-swap dễ thay switch và pin 4000mAh.',
    specs: { Layout: '75% (84 phím)', 'Kết nối': 'Bluetooth 5.1 / USB-C', Switch: 'Hot-swap (Brown/Red)', Keycap: 'PBT Double-shot', 'Tương thích': 'macOS & Windows' },
    tags: 'phu kien,ban phim co,keyboard,keychron,lap trinh,van phong,khong day,setup',
    featured: 0,
  },
  {
    sku: 'TP-AC-002',
    name: 'Chuột Logitech MX Master 3S',
    slug: 'logitech-mx-master-3s',
    brand: 'Logitech',
    category: 'accessory',
    price: 2190000,
    original_price: 2590000,
    stock: 19,
    rating: 4.9,
    reviews_count: 210,
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Công thái học ôm tay, click siêu êm giảm 90% tiếng ồn, cuộn vô cực MagSpeed.',
    description: 'Chuột làm việc số 1 cho lập trình viên, editor và nhân viên văn phòng. Cảm biến 8000 DPI dùng được cả trên mặt kính, chuyển mượt giữa 3 máy tính.',
    specs: { 'Cảm biến': '8000 DPI Darkfield', 'Nút bấm': 'Quiet Clicks', Pin: '70 ngày / Sạc USB-C', 'Kết nối': 'Bluetooth / Logi Bolt (3 thiết bị)' },
    tags: 'phu kien,chuot,mouse,logitech,van phong,lap trinh,cong thai hoc,im lang,khong day',
    featured: 1,
  },
  {
    sku: 'TP-AC-003',
    name: 'Sạc nhanh Anker Nano II GaN 65W',
    slug: 'anker-nano-ii-65w-gan',
    brand: 'Anker',
    category: 'accessory',
    price: 890000,
    original_price: 1090000,
    stock: 42,
    rating: 4.8,
    reviews_count: 158,
    image_url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80',
    short_desc: '1 củ sạc duy nhất cho laptop, điện thoại và tai nghe — nhỏ gọn mang đi công tác.',
    description: 'Công nghệ GaN II giúp giảm kích thước củ sạc đến 50% mà vẫn đảm bảo nhiệt độ mát mẻ, sạc nhanh chuẩn PD 65W an toàn tuyệt đối.',
    specs: { 'Công suất': '65W PD (2 USB-C + 1 USB-A)', 'Công nghệ': 'GaN II', 'Tương thích': 'MacBook, iPhone, Samsung, iPad' },
    tags: 'phu kien,sac nhanh,anker,gan,duoi 1 trieu,du lich,van phong,usb-c',
    featured: 0,
  },
  {
    sku: 'TP-WR-001',
    name: 'Apple Watch Series 10 GPS 42mm',
    slug: 'apple-watch-series-10-42mm',
    brand: 'Apple',
    category: 'wearable',
    price: 10490000,
    original_price: 11290000,
    stock: 12,
    rating: 4.8,
    reviews_count: 84,
    image_url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80',
    short_desc: 'Mỏng nhất lịch sử Apple Watch, màn OLED góc rộng sáng hơn, sạc nhanh 80% trong 30 phút.',
    description: 'Theo dõi giấc ngủ, nhịp tim, ECG và bài tập luyện hàng ngày chính xác. Tích hợp thông báo thông minh và kháng nước 50m cho bơi lội.',
    specs: { 'Màn hình': 'OLED góc rộng', 'Tính năng': 'ECG, SpO2, theo dõi giấc ngủ', 'Kháng nước': '50m', 'Sạc': 'Nhanh 80% / 30 phút' },
    tags: 'dong ho,smartwatch,wearable,apple,the thao,suc khoe,chay bo,cao cap',
    featured: 0,
  },
];

export function seedDatabase() {
  initSchema();

  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (slug, name, icon, description) VALUES (?, ?, ?, ?)'
    );
    for (const c of categories) {
      insertCat.run(c.slug, c.name, c.icon, c.description);
    }
  }

  const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (prodCount === 0) {
    const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const insertProd = db.prepare(`
      INSERT INTO products (
        sku, name, slug, brand, category_id, price, original_price, stock,
        rating, reviews_count, image_url, short_desc, description, specs_json, tags, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of products) {
      const cat = getCatId.get(p.category);
      if (!cat) continue;
      insertProd.run(
        p.sku,
        p.name,
        p.slug,
        p.brand,
        cat.id,
        p.price,
        p.original_price,
        p.stock,
        p.rating,
        p.reviews_count,
        p.image_url,
        p.short_desc,
        p.description,
        JSON.stringify(p.specs),
        p.tags,
        p.featured
      );
    }
  }

  const adminEmail = 'admin@techpulse.vn';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)'
    ).run('Quản trị viên TechPulse', adminEmail, hashPassword('admin123'), 'admin', '0901234567', 'Q.1, TP. Hồ Chí Minh');
  }

  const customerEmail = 'khach@techpulse.vn';
  let customer = db.prepare('SELECT id FROM users WHERE email = ?').get(customerEmail);
  if (!customer) {
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role, phone, address, points, total_spent, member_tier) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('Nguyễn Minh Anh', customerEmail, hashPassword('123456'), 'customer', '0912345678', 'Cầu Giấy, Hà Nội', 450, 30180000, 'gold');
    customer = { id: Number(info.lastInsertRowid) };
  } else {
    // Ensure existing demo customer has realistic member points for preview
    const cRow = db.prepare('SELECT points, total_spent FROM users WHERE id = ?').get(customer.id);
    if (cRow && cRow.total_spent === 0 && cRow.points === 0) {
      db.prepare("UPDATE users SET points = 450, total_spent = 30180000, member_tier = 'gold' WHERE id = ?").run(customer.id);
    }
  }

  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  if (orderCount === 0) {
    const p1 = db.prepare('SELECT id, name, price FROM products WHERE sku = ?').get('TP-LT-001');
    const p2 = db.prepare('SELECT id, name, price FROM products WHERE sku = ?').get('TP-AC-002');
    const p3 = db.prepare('SELECT id, name, price FROM products WHERE sku = ?').get('TP-AU-001');
    const p4 = db.prepare('SELECT id, name, price FROM products WHERE sku = ?').get('TP-SP-003');

    const insertOrder = db.prepare(`
      INSERT INTO orders (order_code, user_id, customer_name, customer_phone, customer_email, shipping_address, payment_method, status, total_amount, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    if (p1 && p2) {
      const o1 = insertOrder.run(
        'TP-2026-0001',
        customer.id,
        'Nguyễn Minh Anh',
        '0912345678',
        customerEmail,
        'Số 12 Duy Tân, Cầu Giấy, Hà Nội',
        'BANKING',
        'delivered',
        p1.price + p2.price,
        '2026-12-26 10:15:00'
      );
      insertItem.run(Number(o1.lastInsertRowid), p1.id, p1.name, p1.price, 1, p1.price);
      insertItem.run(Number(o1.lastInsertRowid), p2.id, p2.name, p2.price, 1, p2.price);
    }

    if (p3) {
      const o2 = insertOrder.run(
        'TP-2026-0002',
        null,
        'Trần Quốc Bảo',
        '0987654321',
        'baotran@example.com',
        '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
        'COD',
        'shipping',
        p3.price,
        '2026-12-28 14:40:00'
      );
      insertItem.run(Number(o2.lastInsertRowid), p3.id, p3.name, p3.price, 1, p3.price);
    }

    if (p4) {
      const o3 = insertOrder.run(
        'TP-2026-0003',
        null,
        'Lê Thu Hà',
        '0933445566',
        'halethu@example.com',
        '18 Nguyễn Văn Linh, Hải Châu, Đà Nẵng',
        'COD',
        'pending',
        p4.price,
        '2026-12-30 09:20:00'
      );
      insertItem.run(Number(o3.lastInsertRowid), p4.id, p4.name, p4.price, 1, p4.price);
    }
  }

  // Default AI settings
  const defaultSettings = {
    ai_provider: process.env.AI_PROVIDER || 'auto',
    gemini_model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    openai_model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    store_name: 'TechPulse AI',
    assistant_name: 'Pulse AI',
  };
  for (const [k, v] of Object.entries(defaultSettings)) {
    const exists = db.prepare('SELECT key FROM settings WHERE key = ?').get(k);
    if (!exists) setSetting(k, v);
  }

  // Seed store locations (branches)
  const storeCount = db.prepare('SELECT COUNT(*) as count FROM stores').get().count;
  if (storeCount === 0) {
    const insertStore = db.prepare(
      'INSERT INTO stores (slug, name, city, address, phone, open_hours) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const seedStores = [
      ['hn', 'TechPulse Hà Nội (Cầu Giấy)', 'Hà Nội', 'Số 12 Duy Tân, Cầu Giấy, Hà Nội', '02471001234', '08:30 - 21:30'],
      ['hcm', 'TechPulse TP.HCM (Quận 1)', 'TP. Hồ Chí Minh', '45 Lê Lợi, Bến Nghé, Quận 1, TP.HCM', '02871005678', '08:30 - 22:00'],
      ['dn', 'TechPulse Đà Nẵng (Hải Châu)', 'Đà Nẵng', '18 Nguyễn Văn Linh, Hải Châu, Đà Nẵng', '02367100999', '08:30 - 21:00'],
    ];
    for (const s of seedStores) {
      insertStore.run(...s);
    }
  }

  // Seed per-store & per-condition inventory (new, used, warranty_return)
  const invCount = db.prepare('SELECT COUNT(*) as count FROM product_store_stock').get().count;
  if (invCount === 0) {
    const allStores = db.prepare('SELECT id, slug FROM stores ORDER BY id ASC').all();
    const allProds = db
      .prepare(
        `SELECT p.id, p.price, p.stock, c.slug as category_slug
         FROM products p JOIN categories c ON p.category_id = c.id`
      )
      .all();

    const insertInv = db.prepare(
      `INSERT OR IGNORE INTO product_store_stock (product_id, store_id, condition, price, stock, warranty_note)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    const roundPrice = (v) => Math.round(v / 10000) * 10000;

    for (const p of allProds) {
      for (let sIdx = 0; sIdx < allStores.length; sIdx++) {
        const st = allStores[sIdx];
        const baseStock = Math.max(0, Math.floor(p.stock / 3) + ((p.id + sIdx) % 3));
        // Slight regional price diff for realism (HCM/HN standard, DN slight promo occasionally)
        const regionalDiff = sIdx === 2 && p.id % 4 === 0 ? -100000 : 0;

        // Hàng mới 100%
        const newPrice = Math.max(100000, p.price + regionalDiff);
        const newStock = (p.id + sIdx) % 9 === 0 ? 0 : Math.max(1, baseStock);
        insertInv.run(p.id, st.id, 'new', newPrice, newStock, 'Mới 100% nguyên seal • BH chính hãng 12–24T');

        // Hàng cũ (Like New 98–99%) — skip some accessories
        if (p.category_slug !== 'accessory' || p.id % 2 === 0) {
          const usedPrice = roundPrice(p.price * 0.8) + regionalDiff;
          const usedStock = (p.id + sIdx) % 2 === 0 ? (p.id % 3) + 1 : 0;
          insertInv.run(p.id, st.id, 'used', usedPrice, usedStock, 'Cũ đẹp 98–99% • Đã test kỹ • BH 6 tháng');
        }

        // Hàng đổi trả bảo hành / Trưng bày
        const retPrice = roundPrice(p.price * 0.72) + regionalDiff;
        const retStock = (p.id * 2 + sIdx) % 3 === 0 ? 1 : 0;
        insertInv.run(p.id, st.id, 'warranty_return', retPrice, retStock, 'Hàng đổi trả BH / trưng bày • 1 đổi 1 30 ngày');
      }
    }
  }

  // Seed promo coupons
  extendCatalog(db);
  const couponCount = db.prepare('SELECT COUNT(*) as count FROM coupons').get().count;
  if (couponCount === 0) {
    const insertCoupon = db.prepare(
      `INSERT INTO coupons (
        code, title, description, discount_type, discount_value, max_discount, min_order_amount, usage_limit, active, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    const seedCoupons = [
      ['TECHPULSE10', 'Giảm 10% đơn công nghệ', 'Áp dụng cho đơn từ 5.000.000₫, giảm tối đa 1.000.000₫.', 'percent', 10, 1000000, 5000000, 100, '2027-12-31'],
      ['WELCOME200', 'Chào bạn mới -200K', 'Giảm thẳng 200.000₫ cho đơn hàng từ 1.500.000₫.', 'fixed', 200000, null, 1500000, 200, '2027-12-31'],
      ['HSSV500', 'Ưu đãi Học sinh – Sinh viên', 'Giảm ngay 500.000₫ cho laptop & điện thoại từ 8.000.000₫.', 'fixed', 500000, null, 8000000, 150, '2027-12-31'],
      ['PHUKIEN15', 'Giảm 15% phụ kiện & tai nghe', 'Đơn từ 500.000₫, giảm tối đa 300.000₫.', 'percent', 15, 300000, 500000, 300, '2027-12-31'],
    ];
    for (const c of seedCoupons) {
      insertCoupon.run(...c);
    }
  }
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replaceAll('\\', '/')}`) {
  seedDatabase();
  console.log('Seed completed successfully.');
}
