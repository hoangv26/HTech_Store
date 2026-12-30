import { seedVariants } from './variantSeed.js';
// Demo catalog. The numeric key also identifies the local packshot.
const phones = [
  ['OPPO','Reno12',256,9490,'Bạc','chân dung'],
  ['vivo','V40',256,11490,'Tím','chụp ảnh'],
  ['realme','13 Pro',256,7990,'Vàng','chân dung'],
  ['HONOR','200',256,9990,'Trắng','chân dung'],
  ['Google','Pixel 9',128,16490,'Xanh lá','chụp ảnh'],
  ['OnePlus','12',512,18490,'Xanh lục','chơi game'],
  ['Nothing','Phone (2a)',256,8490,'Trắng','giải trí'],
  ['POCO','X6 Pro',512,8990,'Vàng','chơi game'],
  ['Motorola','Edge 50 Pro',512,12490,'Tím','chụp ảnh'],
  ['Infinix','Note 40',256,5290,'Vàng','giải trí'],
  ['TECNO','Camon 30',256,4990,'Đen','chụp ảnh'],
  ['Huawei','Pura 70',256,17990,'Hồng','chụp ảnh'],
  ['ASUS','ROG Phone 8',256,21990,'Đen','chơi game'],
  ['Sony','Xperia 1 VI',256,25990,'Xanh rêu','quay phim'],
  ['HMD','Skyline',256,9490,'Hồng','chụp ảnh'],
  ['ZTE','nubia Neo 2',256,4990,'Vàng','chơi game'],
  ['Apple','iPhone 15',128,15990,'Xanh dương','quay phim'],
  ['Samsung','Galaxy S23',256,12990,'Đen','chụp ảnh'],
  ['Xiaomi','Redmi Note 13',128,3990,'Xanh ngọc','giải trí'],
  ['OPPO','Reno11 F',256,6990,'Hồng','chân dung'],
  ['vivo','V30',256,9490,'Tím','chụp ảnh'],
  ['realme','C67',128,3690,'Bạc','học tập'],
  ['Nokia','G42',128,3490,'Xanh','liên lạc'],
  ['Xiaomi','13T',256,9790,'Đen','quay phim'],
];

const products = [
  ...phones.map(([brand, model, size, price, color, use]) => [
    'smartphone', brand, `${model} ${size}GB`, price,
    { 'Bộ nhớ': size + 'GB', 'Màu sắc': color },
    `Phiên bản màu ${color.toLowerCase()}, phù hợp cho nhu cầu ${use}.`,
  ]),
  ['laptop','HP','Pavilion 14',14990,{RAM:'16GB',SSD:'512GB'},'Laptop 14 inch dành cho học tập và văn phòng.'],
  ['laptop','MSI','Katana 15',23990,{RAM:'16GB',SSD:'1TB'},'Laptop gaming với bàn phím có đèn nền.'],
  ['audio','JBL','Flip 6',2390,{'Loại':'Loa Bluetooth','Màu':'Đen'},'Loa di động gọn nhẹ cho chuyến đi cuối tuần.'],
  ['audio','Bose','QuietComfort',6790,{'Loại':'Chụp tai','Kết nối':'Bluetooth'},'Tai nghe chống ồn cho công việc và di chuyển.'],
  ['monitor','Samsung','Odyssey G5 27 inch',5590,{'Kích thước':'27 inch','Kiểu':'Màn cong'},'Màn hình cong cho góc chơi game.'],
  ['monitor','Dell','UltraSharp U2723QE',10990,{'Kích thước':'27 inch','Độ phân giải':'4K'},'Màn hình 4K cho thiết kế và làm việc đa cửa sổ.'],
  ['wearable','Samsung','Galaxy Watch7',5190,{'Kích thước':'40 mm','Màu':'Xanh'},'Đồng hồ thông minh theo dõi vận động hằng ngày.'],
  ['wearable','Garmin','Forerunner 265',8990,{'Màn hình':'AMOLED','Màu':'Đen'},'Đồng hồ GPS hỗ trợ luyện tập chạy bộ.'],
];

const arrivals = [
  ['smartphone','Apple','iPhone 18 Pro 256GB',34990,{'Chip':'A20 Pro','Màu':'Đỏ Burgundy','Bộ nhớ':'256GB'},'Quay video Dolby Vision 4K ở tốc độ 120 fps.'],
  ['laptop','Apple','MacBook Pro M6 14 inch',44990,{'Chip':'Apple M6','Màn hình':'14 inch'},'Màn hình 14 inch, gọn nhẹ khi di chuyển giữa nhà và văn phòng.'],
  ['laptop','ASUS','ROG Zephyrus G14 2026',115990,{'GPU':'RTX 5080','Màn hình':'OLED 3K 120Hz','RAM':'32GB'},'Laptop gaming 14 inch cho chơi game và sáng tạo nội dung.'],
  ['accessory','Logitech','MX Master 4',2990,{'Loại':'Chuột không dây','Màu':'Than chì'},'Chuột công thái học với phản hồi xúc giác và phím tắt Actions Ring.'],
];

export function extendCatalog(db) {
  seedBatch(db, 'htech_demo_catalog_v1', products, 0, true);
  seedBatch(db, 'htech_demo_arrivals_v1', arrivals, 32, false);
  seedVariants(db);
}

function seedBatch(db, key, batch, offset, includeUsed) {
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('SELECT 1 FROM settings WHERE key=?').get(key)) {
      const stores = db.prepare('SELECT id FROM stores ORDER BY id').all();
      const insert = db.prepare(`INSERT INTO products
        (sku,name,slug,brand,category_id,price,stock,image_url,short_desc,description,specs_json,tags,rating)
        VALUES (?,?,?,?,(SELECT id FROM categories WHERE slug=?),?,?,?,?,?,?,?,0)
        ON CONFLICT DO NOTHING`);
      const stock = db.prepare(`INSERT INTO product_store_stock
        (product_id,store_id,condition,price,stock,warranty_note) VALUES (?,?,?,?,?,?)`);
      batch.forEach(([category,brand,model,amount,specs,desc], index) => {
        const i = offset+index;
        const name = brand + ' ' + model;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
        if (db.prepare('SELECT 1 FROM products WHERE name=? COLLATE NOCASE').get(name)) return;
        const price = amount * 1000;
        const result = insert.run('HT-DEMO-' + (i+1),name,slug,brand,category,price,4*stores.length,
          '/catalog/' + (i+1) + '.jpg',desc,name + '. ' + desc,JSON.stringify(specs),[category,brand,model,desc].join(','));
        if (!result.changes) return;
        stores.forEach(({id}, j) => {
          stock.run(result.lastInsertRowid,id,'new',price,4,'Hàng mới • Bảo hành 12 tháng');
          if (includeUsed && (i+j)%3 === 0 && i%5 !== 0) {
            stock.run(result.lastInsertRowid,id,'used',Math.round(price*0.75/10000)*10000,1,'Đã qua sử dụng • Bảo hành 6 tháng');
          }
        });
      });
      db.prepare("INSERT INTO settings (key,value) VALUES (?,'1')").run(key);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
