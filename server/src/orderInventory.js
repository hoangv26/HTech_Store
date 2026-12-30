const labels = {new:'Mới',used:'Hàng cũ',warranty_return:'Đổi trả bảo hành'};

// Resolve each line using database offers. Reserve a branch's stock only at its quoted price.
export function resolveItems(db, items) {
  const reserved = new Map();
  const offers = db.prepare(`SELECT i.id, i.price, i.stock, s.slug, s.city
    FROM product_store_stock i JOIN stores s ON s.id=i.store_id
    WHERE i.product_id=? AND i.condition=? ORDER BY i.price,i.id`);
  const lookup = db.prepare('SELECT id,name,price,stock FROM products WHERE id=?');
  return items.map(item => {
    const qty = Number(item?.quantity ?? 1);
    const condition = item?.condition ?? 'new';
    const store = item?.store || 'all';
    if (!Number.isSafeInteger(qty) || qty < 1 || typeof condition !== 'string' || !Object.hasOwn(labels,condition)) {
      throw Error('Số lượng hoặc tình trạng sản phẩm không hợp lệ.');
    }
    const product = lookup.get(Number(item.productId));
    if (!product) throw Error('Sản phẩm không còn tồn tại.');
    const rows = offers.all(product.id,condition);
    if (!rows.length && condition === 'new') rows.push({...product,id:null,slug:'all'});
    const candidates = rows.filter(r => r.stock > 0 && (store === 'all' || store === r.slug));
    const price = item.expectedPrice ?? candidates[0]?.price;
    const allocations = [];
    let left = qty;
    for (const row of candidates) {
      if (price !== row.price) continue;
      const key = row.id ?? 'product-' + product.id;
      const taken = reserved.get(key) || 0;
      const amount = Math.min(left, row.stock - taken);
      if (amount <= 0) continue;
      allocations.push({id:row.id, amount, city:row.city});
      reserved.set(key,taken+amount);
      left -= amount;
      if (!left) break;
    }
    if (left) throw Error(product.name + ' đã thay đổi giá hoặc không đủ hàng. Vui lòng chọn lại.');
    const cities = allocations.map(a => a.city).filter(Boolean).join(', ');
    return {productId:product.id, productName:[product.name,labels[condition],cities].filter(Boolean).join(' · '),
      condition, unitPrice:price, quantity:qty, subtotal:price*qty, allocations};
  });
}

export function deductInventory(db, item) {
  const deduct = db.prepare('UPDATE product_store_stock SET stock=stock-? WHERE id=? AND stock>=? AND price=?');
  for (const {id,amount} of item.allocations) {
    if (id && !deduct.run(amount,id,amount,item.unitPrice).changes) throw Error('Tồn kho đã thay đổi.');
  }
  if (item.condition === 'new') {
    if (item.allocations[0].id) {
      db.prepare(`UPDATE products SET stock=(SELECT SUM(stock) FROM product_store_stock
        WHERE product_id=? AND condition='new'),updated_at=datetime('now') WHERE id=?`).run(item.productId,item.productId);
    } else if (!db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=? AND price=?')
      .run(item.quantity,item.productId,item.quantity,item.unitPrice).changes) throw Error('Tồn kho đã thay đổi.');
  }
}
