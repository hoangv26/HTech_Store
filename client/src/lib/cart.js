export const conditionLabel = {new:'Hàng mới',used:'Hàng cũ',warranty_return:'Đổi trả bảo hành'};

export function cartKey(p) {
  return [p.id,p.activeCondition || 'new',p.activeStoreSlug || 'all'].join(':');
}
