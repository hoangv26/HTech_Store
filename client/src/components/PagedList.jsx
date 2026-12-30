import {useState} from 'react';

export default function PagedList({items, size = 24, children}) {
  const [index,setIndex] = useState(0);
  const pages = Math.ceil(items.length / size);
  const page = Math.min(index, Math.max(0,pages-1));
  function change(event,next) {
    const top = event.currentTarget.closest('.paged-list');
    setIndex(next);
    top.scrollIntoView({block:'start'});
  }
  return <div className="paged-list scroll-mt-32">
    {children(items.slice(page*size,(page+1)*size))}
    {pages > 1 && <nav className="page-links" aria-label="Trang sản phẩm">
      <button disabled={!page} onClick={e => change(e,page-1)}>Trước</button>
      {Array.from({length:pages},(_,i) => {
        if (i && i < pages-1 && Math.abs(i-page)>1) return Math.abs(i-page) === 2 ? <span key={i}>…</span> : null;
        return <button key={i} aria-current={page === i ? 'page' : undefined} onClick={e => change(e,i)}>{i+1}</button>;
      })}
      <button disabled={page === pages-1} onClick={e => change(e,page+1)}>Sau</button>
    </nav>}
  </div>;
}
