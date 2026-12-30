import PagedList from './PagedList';
import { useState, useEffect } from 'react';
import { apiFetch, formatVnd } from '../lib/api';
import { productImage } from '../lib/productImage';

export default function UsedInventory({ products, refresh, notify }) {
  const [stores, setStores] = useState([]);
  const [branch, setBranch] = useState('');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/api/stores').then(({stores}) => {
      setStores(stores);
      setBranch(stores[0]?.slug || '');
    }).catch(err => notify(err.message));
  }, []);

  const store = stores.find(s => s.slug === branch);
  const rows = products.filter(p =>
    [p.name,p.brand,p.sku].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  ).map(product => ({
    product,
    entry: product.inventory.find(row => row.storeSlug === branch && row.condition === 'used'),
  })).sort((a,b) => (b.entry?.stock || 0) - (a.entry?.stock || 0));

  async function save(event, product) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await apiFetch('/api/products/' + product.id + '/used', {
        method: 'PUT',
        body: JSON.stringify({storeId:store.id, price:Number(data.get('price')),
          stock:Number(data.get('stock')), warrantyNote:data.get('note')}),
      });
      await refresh();
      notify('Đã cập nhật hàng cũ tại ' + store.city);
    } catch (err) { notify(err.message); }
    finally { setSaving(false); }
  }

  return <section className="bg-white rounded-2xl p-5 border border-slate-200">
    <h2 className="text-xl font-bold">Kho hàng cũ</h2>
    <p className="mt-2 text-sm text-slate-600">Chọn chi nhánh rồi lưu từng mẫu. Đặt số lượng bằng 0 để ngừng bán tại chi nhánh đó.</p>
    <div className="flex gap-3 flex-wrap my-5">
      <select className="border border-slate-200 p-2 rounded-lg" aria-label="Chi nhánh" value={branch} onChange={e => setBranch(e.target.value)}>
        {stores.map(s => <option key={s.slug} value={s.slug}>{s.city}</option>)}
      </select>
      <input className="flex-1 min-w-0 border border-slate-200 rounded-lg px-3 py-2" placeholder="Tìm theo tên, hãng hoặc SKU" value={query} onChange={e => setQuery(e.target.value)}/>
    </div>
    {store && <PagedList key={branch+query} items={rows}>{page => page.map(({product:p,entry}) =>
      <form key={branch + ':' + p.id + ':' + entry?.listedAt} onSubmit={e => save(e,p)}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_90px_1.5fr_auto] items-center border-t border-slate-100 py-4 text-xs">
        <div className="flex items-center gap-2">
          <img src={productImage(p)} alt="" className="size-14 object-contain"/>
          <div><b>{p.name}</b><p className="mt-1 text-slate-500">Giá mới {formatVnd(p.price)}</p></div>
        </div>
        <label>Giá cũ (₫)<input className="block w-full p-2 border border-slate-200 rounded-lg mt-1" type="number" name="price" min="1" required defaultValue={entry?.price}/></label>
        <label>Số lượng<input className="block w-full p-2 border border-slate-200 rounded-lg mt-1" type="number" name="stock" min="0" required defaultValue={entry?.stock ?? 0}/></label>
        <label>Tình trạng và bảo hành<input className="block w-full p-2 border border-slate-200 rounded-lg mt-1" name="note" maxLength={250} defaultValue={entry?.warrantyNote || ''}/></label>
        <button className="bg-indigo-600 text-white font-bold py-2.5 px-4 rounded-lg disabled:opacity-50" disabled={saving}>Lưu</button>
      </form>)}</PagedList>}
    {!rows.length && <p>Không tìm thấy sản phẩm.</p>}
  </section>;
}
