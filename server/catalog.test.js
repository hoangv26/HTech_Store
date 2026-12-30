import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

test('catalog, used listings, branch pricing and isolated stock', async t => {
  process.env.NODE_ENV = 'test';
  const {db} = await import('./src/db.js');
  assert.equal(db.prepare('PRAGMA database_list').get().file, '');
  const {seedDatabase} = await import('./src/seed.js');
  seedDatabase();
  seedDatabase();
  const app = express();
  app.use(express.json());
  for (const route of ['products','orders','auth']) {
    app.use('/'+route,(await import('./src/routes/'+route+'.js')).default);
  }
  const server = app.listen(0,'127.0.0.1');
  t.after(() => { server.close(); db.close(); });
  await new Promise(resolve => server.once('listening',resolve));
  const url = 'http://127.0.0.1:'+server.address().port;
  const get = async path => (await fetch(url+path)).json();
  const send = (path,body,method='POST',token='') => fetch(url+path,{
    method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),
  });
  const phones = await get('/products?condition=new&category=smartphone');
  assert.equal(phones.products.length,2000);
  assert.equal(phones.brands.length,20);
  const groups = db.prepare('SELECT category_id,brand,count(*) n FROM products GROUP BY category_id,brand').all();
  assert.equal(groups.length,42);
  assert.ok(groups.every(g=>g.n===100));
  const {smartSearch} = await import('./src/ai/engine.js');
  for (const q of ['ip 16','ip16','iPhone 16','ip 16 pro max','ip16pm']) {
    const {results} = smartSearch(q);
    assert.ok(results.length > 1);
    assert.ok(results.every(p=>p.categorySlug==='smartphone' && p.name.includes(q.includes('m')?'iPhone 16 Pro Max':'iPhone 16')));
  }
  assert.equal(smartSearch('ip 99').results.length,0);
  const p = phones.products.find(row => row.brand === 'Apple');
  const branch = p.inventory.find(row => row.condition === 'new' && row.stock > 0);
  const endpoint = '/products/'+p.id+'/used';
  const data = {storeId:branch.storeId,price:12340000,stock:1,warrantyNote:'Test'};
  assert.equal((await send(endpoint,data,'PUT')).status,401);
  const {token} = await (await send('/auth/login',{email:'admin@techpulse.vn',password:'admin123'})).json();
  assert.equal((await send(endpoint,data,'PUT',token)).status,200);
  const path = '/products?condition=used&sort=newest&store='+branch.storeSlug;
  const used = (await get(path)).products[0];
  assert.equal(used.id,p.id);
  assert.equal(used.price,data.price);
  const exact = await get(path+'&minPrice='+data.price+'&maxPrice='+data.price);
  assert.ok(exact.products.some(row => row.id === p.id));
  const below = await get(path+'&maxPrice='+(data.price-1));
  assert.ok(!below.products.some(row => row.id === p.id));
  const item = {productId:p.id,quantity:1,condition:'used',store:branch.storeSlug,expectedPrice:data.price};
  const order = items => send('/orders',{customerName:'Test',customerPhone:'0000000000',shippingAddress:'Test',items});
  assert.equal((await order([item,item])).status,400);
  assert.equal((await order([{...item,expectedPrice:1}])).status,400);
  const response = await order([item,{...item,condition:'new',expectedPrice:branch.price}]);
  const result = await response.json();
  assert.equal(response.status,201,JSON.stringify(result));
  assert.equal(result.order.totalAmount,branch.price+data.price);
  assert.ok(!(await get(path)).products.some(row => row.id === p.id));
  const after = (await get('/products/'+p.id)).product.inventory;
  assert.equal(after.find(row => row.condition === 'new' && row.storeId === branch.storeId).stock,branch.stock-1);
});
