// Illustrative configurations for the local HTech demo, grouped by product family.
const families = {
  smartphone: {
    Apple:'18 Pro|17 Pro Max|17 Pro|17|16 Pro Max|16 Pro|16 Plus|16|16e|15 Pro Max|15 Pro|15 Plus|15|14 Pro Max|14 Pro|14 Plus|14|13 Pro Max|13 Pro|13 mini|13|12 Pro Max|12 Pro|12 mini|12|11 Pro Max|11 Pro|11|SE 3',
    Samsung:'Galaxy S25 Ultra|Galaxy S25|Galaxy Z Flip6|Galaxy A56|Galaxy A36|Galaxy A16',
    Xiaomi:'15 Ultra|14 Ultra|14T Pro|Redmi Note 14 Pro|Redmi Note 14|Redmi 14C',
    OPPO:'Find X8 Pro|Find X8|Reno13 Pro|Reno13|Reno12 F|A60',
    vivo:'X200 Pro|X100|V50|V40 Pro|Y100|Y28',
    realme:'GT 7 Pro|GT 6|14 Pro|13 Plus|C75|C65',
    HONOR:'Magic7 Pro|Magic6 Pro|200 Pro|X9c|X8b|X7c',
    Google:'Pixel 9 Pro XL|Pixel 9 Pro|Pixel 9a|Pixel 8 Pro|Pixel 8|Pixel 7a',
    OnePlus:'13|13R|12R|11|Nord 4|Nord CE 4',
    Nothing:'Phone (3a) Pro|Phone (3a)|Phone (2a) Plus|Phone (2)|Phone (1)',
    POCO:'F7 Ultra|F6 Pro|X7 Pro|X7|M6 Pro|C75',
    Motorola:'Razr 50 Ultra|Edge 50 Ultra|Edge 50 Fusion|Moto G85|Moto G55',
    Infinix:'Zero 40|GT 20 Pro|Note 40 Pro|Hot 50 Pro|Hot 50',
    TECNO:'Phantom V Flip|Camon 30 Pro|Pova 6 Pro|Spark 30 Pro|Spark 20',
    Huawei:'Pura 70 Ultra|Pura 70 Pro|Mate 60 Pro|Nova 12|Nova 11',
    ASUS:'ROG Phone 9 Pro|ROG Phone 9|ROG Phone 8 Pro|Zenfone 11 Ultra|Zenfone 10',
    Sony:'Xperia 1 VII|Xperia 1 V|Xperia 5 V|Xperia 10 VI|Xperia 10 V',
    HMD:'Fusion|Pulse Pro|Pulse Plus|Pulse|Aura',
    ZTE:'Nubia Z70 Ultra|Nubia Z60 Ultra|Nubia Neo 3|Blade V50|Blade A75',
    Nokia:'XR21|X30|G60|G50|G22',
  },
  laptop:{
    Apple:'MacBook Pro M5 14|MacBook Pro M4 16|MacBook Air M4 15|MacBook Air M3 13|MacBook Air M2 13',
    ASUS:'ROG Strix G16|TUF Gaming A15|Zenbook 14|Vivobook 16|ExpertBook B1',
    Lenovo:'Legion 5|LOQ 15|ThinkPad T14|Yoga Slim 7|IdeaPad Slim 3',
    Acer:'Predator Helios 16|Nitro 5|Swift Go 14|Aspire 5|Aspire Lite',
    Dell:'Alienware M16|G15|XPS 14|Latitude 5440|Inspiron 15',
    MSI:'Raider 16|Sword 15|Prestige 14|Modern 15|Modern 14',
    HP:'OMEN 16|Victus 15|Spectre x360|Envy 16|Pavilion 15',
  },
  monitor:{LG:'UltraGear|UltraFine|MyView|UltraWide|Ergo',AOC:'AGON|Gaming G4|Gaming G2|Q Series|Essential',Samsung:'Odyssey G7|Odyssey G5|ViewFinity S8|Smart Monitor M7|Essential S3',Dell:'Alienware|UltraSharp|Pro Plus|S Series|E Series'},
  wearable:{Apple:'Watch Series 10|Watch Series 9|Watch Series 8|Watch Series 7|Watch SE',Garmin:'Fenix 7|Venu 3|Forerunner 965|Forerunner 255|Vivoactive 5',Samsung:'Galaxy Watch7|Galaxy Watch6 Classic|Galaxy Watch6|Galaxy Watch5|Galaxy Watch4'},
  audio:{Apple:'AirPods Pro 2|AirPods Pro|AirPods 4|AirPods 3|AirPods 2',Sony:'WH-1000XM6|WH-1000XM5|WH-1000XM4|ULT Wear|WH-CH720N',Anker:'Soundcore Liberty 4 Pro|Soundcore Liberty 4|Soundcore Space A40|Soundcore P40i|Soundcore Life P3',JBL:'Boombox 3|Xtreme 4|Charge 5|Flip 6|Go 4',Bose:'QuietComfort Ultra|QuietComfort 45|QuietComfort 35|Headphones 700|QuietComfort SC'},
  accessory:{Anker:'Prime|Nano II|Nano III|PowerPort|PowerIQ',Keychron:'Q1|K8 Pro|K6|K2|K3',Logitech:'MX Master 4|MX Master 3S|MX Anywhere 3S|G Pro X|M650'},
};

function variant(category,brand,model,i,n) {
  const apple = brand === 'Apple';
  const color = ['Đen','Trắng','Xanh','Bạc','Hồng'][n%5];
  const pack = Math.floor(n/5);
  let name = brand+' '+model;
  let specs, image, price;
  if (category === 'smartphone' && apple) {
    const gen = parseInt(model) || 13;
    const pro = model.includes('Pro');
    const se = model.startsWith('SE');
    const storage = gen >= 17 || (gen >= 15 && model.includes('Max')) ? ['256GB','512GB','1TB'] :
      gen < 13 || se ? ['64GB','128GB','256GB'] : ['128GB','256GB','512GB'];
    const gb = storage[n%3];
    const shade = n < 3 ? 'Đen' : 'Trắng';
    const chip = gen+2-(gen===14 && !pro || gen===15 && !pro ? 1 : 0);
    name = 'iPhone '+model+' '+gb+' '+shade;
    specs = {Chip:'Apple A'+chip+(pro && gen>=15?' Pro':''),'Bộ nhớ':gb,
      RAM:(gen>=17?12:gen>=16 || (pro && gen===15)?8:gen>=14 || pro && gen>=12?6:4)+'GB',
      'Màn hình':(se?'4.7 inch LCD':(model.includes('mini')?'5.4':/Max|Plus/.test(model)?gen>=16 && pro?'6.9':'6.7':gen>=17 || gen===16 && pro?'6.3':'6.1')+' inch OLED')+(gen>=17 || pro && gen>=13?' 120Hz':' 60Hz'),
      'Hệ điều hành':'iOS','Màu':shade};
    image = gen===18 ? '/catalog/33.jpg' : gen===16 && pro ? '/iphone-16-pro-256gb.jpg' :
      '/catalog/ip-'+(se?8:gen===17 && pro?7:gen-11)+'.jpg';
    price = (se?4290:4990+(gen-11)*3100+(pro?5400:0)+(model.includes('Max')?2400:0))+(n%3)*2500;
  } else if (category === 'smartphone') {
    const tier = ['ASUS','Sony','Google','Huawei'].includes(brand)?2:['Nokia','HMD','TECNO','Infinix'].includes(brand)?0:1;
    const step = Math.max(0,tier-(i>=4?1:0))+pack;
    const ram = [4,6,8,12,16,16][step]+'GB';
    const gb = ['64GB','128GB','256GB','256GB','512GB','1TB'][step];
    const chip = brand==='Google'?'Tensor G'+(4-Math.floor(i/3)):brand==='Huawei'?'Kirin 9000':
      ['Helio G85','Dimensity 6100','Snapdragon 7 Gen 3','Snapdragon 8 Gen 3'][Math.max(0,Math.min(3,tier+1-Math.floor(i/2)))];
    specs = {Chip:chip,'Bộ nhớ':ram+'/'+gb,RAM:ram,'Màn hình':i>=4?'6.7 inch LCD 90Hz':'6.6 inch AMOLED 120Hz',
      'Hệ điều hành':brand==='Huawei'?'HarmonyOS':'Android','Màu':color};
    name += ' '+ram+'/'+gb+' '+color;
    price = [2490,4190,7990][tier]+(5-i)*[460,1500,2500][tier]+pack*890;
  } else if (category === 'laptop') {
    const ram = [16,16,24,32,32][n%5]+'GB';
    const disk = ['512GB','1TB','1TB','1TB','2TB'][n%5];
    const cpu = apple?'Apple '+model.match(/M\d/)[0]:['Intel Core i9','AMD Ryzen 7','Intel Core Ultra 7','Intel Core i7','Intel Core i5'][i];
    specs = {CPU:cpu,RAM:ram,SSD:disk,GPU:apple?cpu:['RTX 4070','RTX 4060','Intel Arc','Intel Iris Xe','Intel Iris Xe'][i],
      'Màn hình':apple?model.slice(-2)+' inch Liquid Retina': ['16 inch IPS 165Hz','15.6 inch IPS 144Hz','14 inch OLED 90Hz','16 inch IPS 60Hz','15.6 inch IPS 60Hz'][i],
      'Hệ điều hành':apple?'macOS':'Windows 11','Gói':['Tiêu chuẩn','Túi chống sốc','Chuột không dây','Hub USB-C'][pack]};
    name += ' '+ram+'/'+disk+' · '+specs['Gói'];
    price = (apple?16990:11990)+(4-i)*6300+n%5*2600+pack*300;
  } else if (category === 'monitor') {
    const screen = [24,27,28,32,34][n%5]+' inch';
    const res = ['FHD','QHD','4K','4K'][pack];
    const hz = [100,144,60,144][pack]+'Hz';
    specs = {'Kích thước':screen,'Độ phân giải':res,'Tần số quét':hz,'Màn hình':screen+(i%2?' VA ':' IPS ')+hz};
    name += ' '+screen+' '+res+' '+hz;
    price = 2490+(4-i)*800+n%5*500+pack*1700;
  } else if (category === 'wearable') {
    const band = ['Silicone','Vải','Da','Thép'][pack];
    specs = {'Kích thước':(apple?[42,41,41,41,40]:[45,43,46,42,40])[i]+' mm','Dây':band,'Màu dây':color,'Kháng nước':'50m'};
    name += ' · Dây '+band+' '+color;
    price = 3490+(4-i)*1500+pack*250;
  } else {
    const speaker = brand==='JBL';
    const kind = category==='audio'?speaker?'Loa':['Bose','Sony'].includes(brand)?'Over-ear':'In-ear':
      brand==='Anker'?'Sạc':brand==='Keychron'?'Bàn phím':'Chuột';
    const option = kind==='Sạc'?['30W','45W','65W','100W']:kind==='Bàn phím'?['Red','Brown','Blue','Banana']:
      kind==='Chuột'?['Lót S','Lót M','Lót L','Lót XL']:['Vải','Da','Silicone','Chống sốc'];
    const key = kind==='Sạc'?'Công suất':kind==='Bàn phím'?'Switch':kind==='Chuột'?'Lót chuột':'Túi bảo vệ';
    specs = {'Loại':kind,[key]:option[pack],'Màu phụ kiện':color,'Kết nối':kind==='Sạc'?'USB-C':'Bluetooth'};
    if (kind==='Over-ear'||model.includes('AirPods Pro')) specs['Chống ồn']='ANC';
    name += ' · '+(key==='Lót chuột'?'':key+' ')+option[pack]+' '+color;
    price = (category==='audio'?1290:390)+(4-i)*(category==='audio'?1150:410)+pack*150;
  }
  return {name,specs,image,price:price*1000};
}

export function seedVariants(db) {
  const key = 'htech_variants_v1';
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('SELECT 1 FROM settings WHERE key=?').get(key)) {
      const rows = db.prepare('SELECT p.*, c.slug category FROM products p JOIN categories c ON c.id=p.category_id ORDER BY p.id').all();
      const stores = db.prepare('SELECT id FROM stores ORDER BY id').all();
      const add = db.prepare(`INSERT INTO products
        (sku,name,slug,brand,category_id,price,stock,image_url,short_desc,description,specs_json,tags,rating)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0)`);
      const stock = db.prepare(`INSERT INTO product_store_stock
        (product_id,store_id,condition,price,stock,warranty_note) VALUES (?,?,?,?,?,?)`);
      const names = new Set(rows.map(p=>p.name.toLowerCase()));
      const groups = [];
      for (const [category,brands] of Object.entries(families)) {
        for (const [brand,list] of Object.entries(brands)) {
          const sources = rows.filter(p=>p.category===category && p.brand===brand);
          if (sources.length) groups.push({category,brand,sources,models:list.split('|'),count:sources.length});
        }
      }
      for (let round=0;round<100;round++) {
        for (const group of groups) {
          const {category,brand,models,sources,count} = group;
          if (count>=100) continue;
          const i = round%models.length;
          const n = Math.floor(round/models.length);
          const {name,specs,image,price} = variant(category,brand,models[i],i,n);
          if (names.has(name.toLowerCase())) continue;
          names.add(name.toLowerCase());
          const source = sources[i%sources.length];
          const url = image || (source.image_url.startsWith('/') ? source.image_url : '/'+source.slug+'.jpg');
          const sku = 'HT-V-'+category+'-'+brand+'-'+round;
          const desc = 'Dữ liệu mẫu · '+Object.values(specs).slice(0,4).join(' · ');
          const id = add.run(sku,name,sku.toLowerCase(),brand,source.category_id,price,stores.length*2,url,
            desc,name+'. Giá, cấu hình và hình ảnh minh họa.',JSON.stringify(specs),[category,brand,name].join(',')).lastInsertRowid;
          stores.forEach(({id:store},j)=>{
            stock.run(id,store,'new',price,2,'Hàng mới • Bảo hành 12 tháng');
            if ((round+source.id)%4===0 && j===round%stores.length)
              stock.run(id,store,'used',Math.round(price*.75/10000)*10000,1,'Đã qua sử dụng • Bảo hành 6 tháng');
          });
          group.count++;
        }
      }
      db.prepare("INSERT INTO settings (key,value) VALUES (?,'1')").run(key);
    }
    db.exec('COMMIT');
  } catch(error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

