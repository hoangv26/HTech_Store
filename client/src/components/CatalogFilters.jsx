import { useMemo, useRef, useState } from 'react';
import { Cpu, SlidersHorizontal, X, Check, Wallet } from 'lucide-react';
import PriceFilter from './PriceFilter';
import { hardwareOptions, matchesFilters, toggleChoice } from '../lib/catalogFilters';

export default function CatalogFilters({products, category, range, selected, onApply}) {
  const dialog = useRef(null);
  const [draft,setDraft] = useState(null);
  const options = useMemo(() => draft ? hardwareOptions(products) : [], [draft !== null,products]);
  const count = Object.values(selected).flat().length + Number(!!range);
  const matches = draft ? products.filter(p => matchesFilters(p,draft.range,draft.selected)).length : 0;
  function open() {
    setDraft({range,selected});
    dialog.current.showModal();
  }
  return <>
    <button className="open-filters" aria-haspopup="dialog" onClick={open}>
      <SlidersHorizontal size={17}/> Bộ lọc {count > 0 && <b>{count}</b>}
    </button>
    <dialog className="filter-dialog" aria-label="Bộ lọc sản phẩm" ref={dialog}
      onClose={() => setDraft(null)} onClick={e => {if(e.target === e.currentTarget) dialog.current.close();}}>
      {draft && <div className="filter-sheet">
        <header><h3>Bộ lọc sản phẩm</h3><button aria-label="Đóng bộ lọc" onClick={() => dialog.current.close()}><X size={21}/></button></header>
        <div className="filter-body">
          <h4><Wallet size={19}/> Giá bán</h4>
          <PriceFilter category={category} value={draft.range} onChange={range => setDraft({...draft,range})}/>
          {!!options.length && <h4><Cpu size={19}/> Phần cứng</h4>}
          {options.map(([key,values]) => <fieldset key={key}>
            <legend>{key}</legend>
            <div>{values.map(value => {
              const checked = draft.selected[key]?.includes(value) || false;
              return <button key={value} aria-pressed={checked}
                onClick={() => setDraft({...draft,selected:toggleChoice(draft.selected,key,value)})}>
                {checked && <Check size={14}/>}{value}
              </button>;
            })}</div>
          </fieldset>)}
        </div>
        <footer>
          <button onClick={() => setDraft({range:null,selected:{}})}>Đặt lại</button>
          <button disabled={!matches || (draft.range?.max != null && draft.range.min > draft.range.max)}
            onClick={() => {onApply(draft.range,draft.selected); dialog.current.close();}}>
            {matches ? 'Xem ' + matches + ' sản phẩm' : 'Không có kết quả'}
          </button>
        </footer>
      </div>}
    </dialog>
  </>;
}
