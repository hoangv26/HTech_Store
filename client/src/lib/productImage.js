import demoImages from './demoImages.json';

export function productImage(product) {
  const original = demoImages[product.slug];
  return original && product.imageUrl?.split('?')[0] === original
    ? `/${product.slug}.jpg`
    : product.imageUrl;
}
