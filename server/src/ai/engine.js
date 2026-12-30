import { db, formatProduct, getSetting } from '../db.js';

export function normalizeVi(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount || 0)) + '₫';
}

export function loadAllProducts() {
  const rows = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name as category_name
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ORDER BY p.featured DESC, p.rating DESC, p.id DESC`
    )
    .all();
  return rows.map(formatProduct);
}

const CATEGORY_KEYWORDS = {
  laptop: ['laptop', 'may tinh xach tay', 'macbook', 'ultrabook', 'notebook', 'thinkpad', 'xps', 'zephyrus', 'nitro', 'may tinh'],
  smartphone: ['dien thoai', 'smartphone', 'iphone', 'samsung', 'galaxy', 'xiaomi', 'phone', 'android', 'ios', 'dt'],
  audio: ['tai nghe', 'headphone', 'earphone', 'earbuds', 'airpods', 'loa', 'audio', 'sony', 'chong on', 'anc', 'true wireless'],
  monitor: ['man hinh', 'monitor', 'screen', '4k', '180hz', '144hz', 'ips', 'lg', 'aoc'],
  accessory: ['phu kien', 'ban phim', 'keyboard', 'chuot', 'mouse', 'sac', 'charger', 'gan', 'keychron', 'logitech', 'cu sac', 'setup'],
  wearable: ['dong ho', 'smartwatch', 'apple watch', 'watch', 'wearable', 'deo tay'],
};



const USE_CASE_LABELS = {
  'lap trinh': 'lập trình',
  gaming: 'gaming',
  'van phong': 'văn phòng',
  'hoc tap': 'học tập',
  'chup anh dep': 'chụp ảnh đẹp',
  'chong on': 'chống ồn',
  'pin trau': 'pin trâu',
  'gon nhe': 'gọn nhẹ',
  'do hoa': 'đồ họa',
  'the thao': 'thể thao',
};

const CATEGORY_LABELS = {
  laptop: 'Laptop / Máy tính',
  smartphone: 'Điện thoại',
  audio: 'Tai nghe & Loa',
  monitor: 'Màn hình',
  accessory: 'Phụ kiện',
  wearable: 'Đồng hồ thông minh',
};

const USE_CASE_KEYWORDS = {
  'lap trinh': ['lap trinh', 'code', 'dev', 'developer', 'it', 'ky su', 'phan mem', 'programming'],
  gaming: ['gaming', 'game', 'choi game', 'fps', 'valorant', 'lol', 'gta', 'rtx', '144hz', '180hz'],
  'van phong': ['van phong', 'di lam', 'lam viec', 'office', 'excel', 'word', 'doanh nhan', 'meeting'],
  'hoc tap': ['hoc tap', 'sinh vien', 'hoc sinh', 'sv', 'di hoc', 'truong'],
  'chup anh dep': ['chup anh', 'camera', 'quay video', 'selfie', 'leica', 'zoom', 'chup dem'],
  'chong on': ['chong on', 'anc', 'loc on', 'im lang', 'may bay', 'di lam'],
  'pin trau': ['pin trau', 'pin lau', 'pin tot', 'ca ngay', 'battery'],
  'gon nhe': ['gon nhe', 'mong nhe', 'nho gon', 'mang di', 'du lich', 'cong tac'],
  'do hoa': ['do hoa', 'edit video', 'thiet ke', 'design', '3d', 'chuan mau', 'photoshop', 'premiere'],
  'the thao': ['the thao', 'chay bo', 'tap gym', 'suc khoe', 'boi', 'ngu'],
};

function parseUnitMultiplier(unit = '') {
  const u = normalizeVi(unit);
  if (['trieu', 'tr', 'm', 'cu'].includes(u)) return 1_000_000;
  if (['nghin', 'ngan', 'k'].includes(u)) return 1_000;
  return 1_000_000;
}

export function parseBudget(rawQuery) {
  const q = normalizeVi(rawQuery);
  let minPrice = null;
  let maxPrice = null;

  // Range: "tu 10 den 20 trieu", "10 - 15tr"
  const rangeMatch = q.match(/(?:tu\s+)?(\d+(?:[.,]\d+)?)\s*(trieu|tr|m|cu|k|nghin|ngan)?\s*(?:den|-|toi)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|m|cu|k|nghin|ngan)/);
  if (rangeMatch) {
    const unit2 = rangeMatch[4];
    const mult2 = parseUnitMultiplier(unit2);
    const mult1 = rangeMatch[2] ? parseUnitMultiplier(rangeMatch[2]) : mult2;
    minPrice = Math.round(parseFloat(rangeMatch[1].replace(',', '.')) * mult1);
    maxPrice = Math.round(parseFloat(rangeMatch[3].replace(',', '.')) * mult2);
    return { minPrice, maxPrice };
  }

  // Under / Max: "duoi 20 trieu", "< 15tr", "toi da 10 trieu", "khong qua 5tr"
  const maxMatch = q.match(/(?:duoi|<=|<|toi da|khong qua|nho hon|re hon|it hon)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|m|cu|k|nghin|ngan)/);
  if (maxMatch) {
    maxPrice = Math.round(parseFloat(maxMatch[1].replace(',', '.')) * parseUnitMultiplier(maxMatch[2]));
    return { minPrice, maxPrice };
  }

  // Over / Min: "tren 25 trieu", "> 10tr", "toi thieu 5 trieu"
  const minMatch = q.match(/(?:tren|>=|>|toi thieu|tu|lon hon)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|m|cu|k|nghin|ngan)/);
  if (minMatch) {
    minPrice = Math.round(parseFloat(minMatch[1].replace(',', '.')) * parseUnitMultiplier(minMatch[2]));
    return { minPrice, maxPrice };
  }

  // Around: "khoang 15 trieu", "tam 10tr"
  const aroundMatch = q.match(/(?:khoang|tam|gan|quanh)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|m|cu|k|nghin|ngan)/);
  if (aroundMatch) {
    const target = parseFloat(aroundMatch[1].replace(',', '.')) * parseUnitMultiplier(aroundMatch[2]);
    minPrice = Math.round(target * 0.72);
    maxPrice = Math.round(target * 1.25);
    return { minPrice, maxPrice };
  }

  return { minPrice, maxPrice };
}

export function analyzeIntent(rawQuery) {
  const norm = normalizeVi(rawQuery);
  const { minPrice, maxPrice } = parseBudget(rawQuery);

  const detectedCategories = [];
  for (const [slug, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (kws.some((kw) => norm.includes(kw))) {
      detectedCategories.push(slug);
    }
  }

  const detectedBrands = db.prepare('SELECT DISTINCT brand FROM products').all()
    .map(row => normalizeVi(row.brand)).filter(b => (' ' + norm + ' ').includes(' ' + b + ' '));

  const detectedUseCases = [];
  for (const [label, kws] of Object.entries(USE_CASE_KEYWORDS)) {
    if (kws.some((kw) => norm.includes(kw))) {
      detectedUseCases.push(label);
    }
  }

  let sort = 'relevance';
  if (/(re nhat|gia re|tiet kiem|ngon bo re)/.test(norm)) sort = 'price_asc';
  else if (/(cao cap|tot nhat|xin nhat|dat nhat|flagship|manh nhat)/.test(norm)) sort = 'price_desc';
  else if (/(ban chay|noi bat|pho bien|hot)/.test(norm)) sort = 'rating_desc';

  const stopWords = new Set([
    'tim', 'cho', 'toi', 'minh', 'em', 'anh', 'chi', 'can', 'muon', 'mua', 'mot', 'chiec',
    'cai', 'san', 'pham', 'nao', 'tot', 'nhat', 'phu', 'hop', 'voi', 'duoi', 'tren', 'tu',
    'den', 'khoang', 'tam', 'gia', 'trieu', 'tr', 'la', 'va', 'co', 'khong', 'duoc', 'goi',
    'y', 'tu', 'van', 'giup', 'nhe', 'a', 'oi', 'hay', 'xem', 'so', 'sanh', 'giua',
  ]);
  const tokens = norm
    .split(' ')
    .filter((t) => t.length >= 2 && !stopWords.has(t) && !/^\d+$/.test(t));

  const isCompare = /(so sanh|khac gi|nen chon|hay la)/.test(norm);
  const isPolicyQuestion = /(bao hanh|giao hang|ship|doi tra|tra gop|thanh toan|dia chi|cua hang)/.test(norm);

  return {
    rawQuery,
    norm,
    minPrice,
    maxPrice,
    categories: detectedCategories,
    brands: detectedBrands,
    useCases: detectedUseCases,
    sort,
    tokens,
    isCompare,
    isPolicyQuestion,
  };
}

export function scoreProducts(products, intent, preferBudgetStrict = false) {
  const scored = products.map((product) => {
    let score = 0;
    const reasons = [];

    const haystack = normalizeVi(
      `${product.name} ${product.brand} ${product.categoryName} ${product.shortDesc} ${product.description} ${product.tags.join(' ')} ${Object.values(product.specs || {}).join(' ')}`
    );
    const nameNorm = normalizeVi(product.name);

    // Category match
    if (intent.categories.length > 0) {
      if (intent.categories.includes(product.categorySlug)) {
        score += 35;
        reasons.push(`Đúng danh mục ${product.categoryName}`);
      } else {
        score -= 18;
      }
    }

    // Brand match
    if (intent.brands.length > 0) {
      if (intent.brands.includes(normalizeVi(product.brand))) {
        score += 30;
        reasons.push(`Thương hiệu ${product.brand}`);
      }
    }

    // Use case match
    for (const uc of intent.useCases) {
      const kws = USE_CASE_KEYWORDS[uc] || [uc];
      const matches = kws.some((k) => haystack.includes(k)) || product.tags.some((t) => normalizeVi(t).includes(uc));
      if (matches) {
        score += 22;
        reasons.push(`Phù hợp ${USE_CASE_LABELS[uc] || uc}`);
      }
    }

    // Token match
    let tokenHits = 0;
    for (const token of intent.tokens) {
      if (nameNorm.includes(token)) {
        score += 14;
        tokenHits += 1;
      } else if (haystack.includes(token)) {
        score += 6;
        tokenHits += 1;
      }
    }
    if (tokenHits > 0 && reasons.length === 0) {
      reasons.push('Khớp từ khóa tìm kiếm');
    }

    // Price fit
    if (intent.maxPrice !== null) {
      if (product.price <= intent.maxPrice) {
        score += 18;
        reasons.push(`Trong ngân sách ≤ ${formatVnd(intent.maxPrice)}`);
      } else if (preferBudgetStrict) {
        score -= 50;
      } else if (product.price <= intent.maxPrice * 1.15) {
        score += 2;
        reasons.push('Nhỉnh hơn ngân sách một chút');
      } else {
        score -= 30;
      }
    }
    if (intent.minPrice !== null) {
      if (product.price >= intent.minPrice) {
        score += 10;
      } else {
        score -= 22;
      }
    }

    // Quality boost
    if (product.featured) score += 4;
    score += product.rating;
    if (product.stock <= 0) score -= 40;

    return {
      product,
      score,
      reasons: [...new Set(reasons)].slice(0, 3),
    };
  });

  scored.sort((a, b) => {
    if (intent.sort === 'price_asc') return a.product.price - b.product.price;
    if (intent.sort === 'price_desc') return b.product.price - a.product.price;
    if (intent.sort === 'rating_desc') return b.product.rating - a.product.rating;
    return b.score - a.score;
  });

  return scored;
}

export function smartSearch(rawQuery) {
  const products = loadAllProducts();
  const q = String(rawQuery || '').trim();
  if (!q) {
    return {
      query: q,
      intent: null,
      summary: 'Hiển thị tất cả sản phẩm nổi bật',
      results: products,
    };
  }

  const intent = analyzeIntent(q);
  const term = normalizeVi(q);
  const phone = term.match(/\b(?:iphone|ip)[\s-]*(\d{1,2}|se|xr|xs|x|air)(?!\d)\s*(pro\s*max|pm|pro|plus|mini|e\b)?/);
  if ((phone || /\biphone\b/.test(term)) && !/\b(op lung|bao da|kinh cuong luc|cap sac|phu kien)\b/.test(term)) {
    const version = phone?.[2]?.replace(/\s/g,'').replace(/^pm$/,'promax');
    const storage = term.match(/\b(\d+)\s*(gb|tb)\b/)?.[0].replace(/\s/g,'');
    const results = products.filter(p => {
      if (p.categorySlug !== 'smartphone' || p.brand !== 'Apple') return false;
      const name = normalizeVi(p.name);
      const model = name.match(/\biphone\s*(\d+|se|xr|xs|x|air)\s*(pro\s*max|pro|plus|mini|e\b)?/);
      return model && (!phone || model[1] === phone[1])
        && (!version || model[2]?.replace(/\s/g,'') === version)
        && (!storage || name.replace(/\s/g,'').includes(storage))
        && (intent.maxPrice == null || p.price <= intent.maxPrice)
        && (intent.minPrice == null || p.price >= intent.minPrice);
    });
    return {query:q, intent:{...intent,brands:['apple'],categories:['smartphone']},
      summary:'Chỉ hiển thị dòng iPhone phù hợp với từ khóa.', results};
  }
  const scored = scoreProducts(products, intent, false);
  const filtered = scored.filter((item) => item.score >= 12);
  const finalItems = (filtered.length > 0 ? filtered : scored.slice(0, 4)).map((item) => ({
    ...item.product,
    matchReasons: item.reasons,
    matchScore: Math.min(99, Math.max(40, Math.round(item.score))),
  }));

  const parts = [];
  if (intent.categories.length > 0) parts.push(`Danh mục: ${intent.categories.join(', ')}`);
  if (intent.brands.length > 0) parts.push(`Hãng: ${intent.brands.map((b) => b.toUpperCase()).join(', ')}`);
  if (intent.useCases.length > 0) parts.push(`Nhu cầu: ${intent.useCases.join(', ')}`);
  if (intent.maxPrice !== null) parts.push(`Giá ≤ ${formatVnd(intent.maxPrice)}`);
  if (intent.minPrice !== null) parts.push(`Giá ≥ ${formatVnd(intent.minPrice)}`);

  const summary =
    parts.length > 0
      ? `AI hiểu nhu cầu của bạn → ${parts.join(' • ')}`
      : `AI tìm thấy ${finalItems.length} sản phẩm phù hợp với "${q}"`;

  return {
    query: q,
    intent,
    summary,
    results: finalItems,
  };
}

export function getRecommendations({ sessionId = '', userId = null, productId = null, limit = 6 } = {}) {
  const products = loadAllProducts();
  if (products.length === 0) return { reason: '', items: [] };

  // Product-to-product recommendations
  if (productId) {
    const current = products.find((p) => p.id === Number(productId));
    if (current) {
      const others = products.filter((p) => p.id !== current.id);
      const ranked = others
        .map((p) => {
          let score = 0;
          if (p.categorySlug === current.categorySlug) score += 30;
          if (p.brand === current.brand) score += 15;
          const tagOverlap = p.tags.filter((t) => current.tags.includes(t)).length;
          score += tagOverlap * 8;
          const priceRatio = Math.min(p.price, current.price) / Math.max(p.price, current.price);
          score += priceRatio * 10;
          return { ...p, score, matchReasons: [p.categorySlug === current.categorySlug ? 'Cùng danh mục' : 'Gợi ý phối kèm'] };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      return {
        reason: `Sản phẩm tương tự & phù hợp với ${current.name}`,
        items: ranked,
      };
    }
  }

  // Personalized from user_events
  let events = [];
  if (userId) {
    events = db
      .prepare(
        `SELECT event_type, category_slug, brand, price, query, product_id
         FROM user_events WHERE user_id = ? ORDER BY id DESC LIMIT 40`
      )
      .all(userId);
  } else if (sessionId) {
    events = db
      .prepare(
        `SELECT event_type, category_slug, brand, price, query, product_id
         FROM user_events WHERE session_id = ? ORDER BY id DESC LIMIT 40`
      )
      .all(sessionId);
  }

  if (events.length === 0) {
    return {
      reason: 'Sản phẩm nổi bật được khách hàng yêu thích nhất',
      items: products.slice(0, limit).map((p) => ({ ...p, matchReasons: ['Bán chạy & đánh giá cao'] })),
    };
  }

  const catScores = {};
  const brandScores = {};
  const viewedIds = new Set();
  const prices = [];

  for (const ev of events) {
    const w = ev.event_type === 'add_to_cart' ? 4 : ev.event_type === 'view' ? 2 : 1.5;
    if (ev.category_slug) catScores[ev.category_slug] = (catScores[ev.category_slug] || 0) + w;
    if (ev.brand) brandScores[ev.brand] = (brandScores[ev.brand] || 0) + w;
    if (ev.price) prices.push(Number(ev.price));
    if (ev.product_id) viewedIds.add(ev.product_id);
  }

  const avgPrice = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const topCat = Object.entries(catScores).sort((a, b) => b[1] - a[1])[0]?.[0];

  const ranked = products
    .map((p) => {
      let score = p.rating * 2 + (p.featured ? 4 : 0);
      const reasons = [];
      if (catScores[p.categorySlug]) {
        score += catScores[p.categorySlug] * 6;
        reasons.push(`Bạn đang quan tâm ${p.categoryName}`);
      }
      if (brandScores[p.brand]) {
        score += brandScores[p.brand] * 4;
        reasons.push(`Thương hiệu ${p.brand} bạn thích`);
      }
      if (avgPrice) {
        const ratio = Math.min(p.price, avgPrice) / Math.max(p.price, avgPrice);
        score += ratio * 8;
      }
      if (viewedIds.has(p.id)) score -= 5;
      return { ...p, score, matchReasons: reasons.slice(0, 2) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const catName = topCat
    ? products.find((p) => p.categorySlug === topCat)?.categoryName || topCat
    : '';
  return {
    reason: catName
      ? `AI cá nhân hóa dựa trên sở thích ${catName} gần đây của bạn`
      : 'AI gợi ý riêng cho bạn dựa trên lịch sử khám phá',
    items: ranked,
  };
}

function getEffectiveProvider() {
  const configured = getSetting('ai_provider', process.env.AI_PROVIDER || 'auto');
  const geminiKey = getSetting('gemini_api_key', '') || process.env.GEMINI_API_KEY || '';
  const openaiKey = getSetting('openai_api_key', '') || process.env.OPENAI_API_KEY || '';

  if (configured === 'local') return { provider: 'local', key: '' };
  if (configured === 'gemini' && geminiKey) return { provider: 'gemini', key: geminiKey };
  if (configured === 'openai' && openaiKey) return { provider: 'openai', key: openaiKey };

  // auto mode
  if (geminiKey) return { provider: 'gemini', key: geminiKey };
  if (openaiKey) return { provider: 'openai', key: openaiKey };
  return { provider: 'local', key: '' };
}

export function getAiStatus() {
  const { provider } = getEffectiveProvider();
  const configuredMode = getSetting('ai_provider', 'auto');
  return {
    activeProvider: provider,
    configuredMode,
    hasGeminiKey: Boolean(getSetting('gemini_api_key', '') || process.env.GEMINI_API_KEY),
    hasOpenaiKey: Boolean(getSetting('openai_api_key', '') || process.env.OPENAI_API_KEY),
    geminiModel: getSetting('gemini_model', process.env.GEMINI_MODEL || 'gemini-2.5-flash'),
    openaiModel: getSetting('openai_model', process.env.OPENAI_MODEL || 'gpt-4o-mini'),
    assistantName: getSetting('assistant_name', 'Pulse AI'),
  };
}

function buildSystemPrompt(products, intent) {
  if (products.length > 60) products = scoreProducts(products,intent,false).slice(0,60).map(item => item.product);
  const catalogLines = products
    .map((p) => {
      const topSpecs = Object.entries(p.specs || {})
        .slice(0, 5)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      return `[ID:${p.id}] ${p.name} | Hãng: ${p.brand} | Loại: ${p.categoryName} | Giá: ${formatVnd(p.price)} | Kho: ${p.stock} | Thông số: ${topSpecs} | Mô tả: ${p.shortDesc}`;
    })
    .join('\n');

  return `Bạn là HTech AI — chuyên viên tư vấn bán hàng công nghệ/điện tử tại HTech.
Hãy trả lời bằng tiếng Việt tự nhiên, thông minh, chi tiết và trung thực như một chuyên viên thực thụ.
Chỉ giới thiệu sản phẩm có thật trong danh mục dưới đây. Nếu khách hỏi ngoài danh mục hoặc hỏi nối tiếp ("con này", "mẫu 1", "dùng làm gì", "so sánh"), hãy bám sát ngữ cảnh hội thoại trước đó.
Nếu khách muốn thao tác giỏ hàng (thêm sản phẩm vào giỏ, mở giỏ hàng), hãy trả thêm trường "action".

Luôn trả về JSON thuần đúng định dạng (không bọc markdown):
{
  "reply": "Nội dung tư vấn rõ ràng, tự nhiên (xuống dòng bằng \\n)",
  "productIds": [1, 2],
  "action": null,
  "suggestions": ["Câu hỏi gợi ý 1", "Câu hỏi gợi ý 2", "Câu hỏi gợi ý 3"]
}
Trong đó "action" có thể là:
- {"type": "add_to_cart", "productId": <id>}
- {"type": "open_cart"}
- {"type": "filter_category", "categorySlug": "laptop|smartphone|audio|monitor|accessory|wearable"}
- hoặc null nếu chỉ tư vấn.

DANH MỤC SẢN PHẨM HIỆN CÓ:
${catalogLines}

Chính sách HTech: Bảo hành chính hãng 12–24 tháng, giao nhanh nội thành 2h (HN, TP.HCM, Đà Nẵng), miễn phí ship đơn từ 1.000.000₫, hỗ trợ đổi trả 15–30 ngày, trả góp 0% thẻ tín dụng, hỗ trợ COD & chuyển khoản. Mã giảm giá: TECHPULSE10 (-10% đơn từ 5tr), WELCOME200 (-200K đơn từ 1.5tr), HSSV500 (-500K đơn từ 8tr), PHUKIEN15 (-15% phụ kiện từ 500K).`;
}

function parseAiJson(rawText = '') {
  const cleaned = String(rawText || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return cleaned ? { reply: cleaned, productIds: [], suggestions: [] } : null;
  }
}

async function callGemini(apiKey, model, systemPrompt, history, userMessage) {
  const contents = [];
  for (const msg of history.slice(-8)) {
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    });
  }
  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.5,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini API ${res.status}: ${errBody.slice(0, 220)}`);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return parseAiJson(text);
}

async function callOpenAI(apiKey, model, systemPrompt, history, userMessage) {
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const msg of history.slice(-6)) {
    messages.push({ role: msg.role, content: msg.content });
  }
  messages.push({ role: 'user', content: userMessage });

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return JSON.parse(text);
}

function runLocalAssistant(userMessage, products, contextProductId = null, history = []) {
  const intent = analyzeIntent(userMessage);
  const norm = intent.norm;
  const productMap = new Map(products.map((p) => [p.id, p]));

  // Gather multi-turn context from recent history
  let lastProductIds = [];
  let lastCategory = '';
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (m.role === 'assistant' && lastProductIds.length === 0 && m.product_ids_json) {
      try {
        const parsed = JSON.parse(m.product_ids_json);
        if (Array.isArray(parsed) && parsed.length > 0) lastProductIds = parsed.map(Number);
      } catch {
        // ignore
      }
    }
    if (!lastCategory && m.role === 'user') {
      const prevIntent = analyzeIntent(m.content || '');
      if (prevIntent.categories.length > 0) lastCategory = prevIntent.categories[0];
    }
  }
  const lastProducts = lastProductIds.map((id) => productMap.get(id)).filter(Boolean);

  // Greeting
  if (/^(chao|hi+|hello+|hey+|xin chao|alo+|e bot|e ai|oi)\b/.test(norm) && intent.tokens.length <= 3) {
    return {
      reply:
        'Chào bạn! Mình là **Pulse AI** — trợ lý bán hàng của TechPulse AI.\nBạn có thể nhờ mình tìm máy theo ngân sách, so sánh 2 mẫu, hoặc gõ thẳng *"thêm mẫu 1 vào giỏ"* hay *"mở giỏ hàng"* để mình thao tác giúp nhé!',
      productIds: products.filter((p) => p.featured).slice(0, 3).map((p) => p.id),
      suggestions: [
        'Laptop lập trình dưới 20 triệu',
        'Điện thoại chụp ảnh đẹp',
        'Bạn làm được những gì?',
      ],
    };
  }

  // Identity / capabilities
  if (/(ban la ai|may la ai|ten gi|lam duoc gi|giup duoc gi|co the lam gi|huong dan)/.test(norm)) {
    return {
      reply:
        'Mình là **Pulse AI**, trợ lý mua sắm tích hợp trực tiếp vào web:\n• **Tư vấn & lọc theo ngân sách:** VD *"laptop lập trình dưới 20 triệu"*\n• **So sánh sản phẩm:** VD *"so sánh iPhone 16 Pro và S24 Ultra"*\n• **Thao tác giỏ hàng ngay trong chat:** VD *"thêm mẫu 1 vào giỏ"*, *"mua cái rẻ hơn"*, *"mở giỏ hàng"*\n• **Trả lời chính sách:** bảo hành, giao hàng, đổi trả.',
      productIds: [],
      suggestions: [
        'Laptop lập trình dưới 20 triệu',
        'Tai nghe chống ồn đi làm',
        'Chính sách bảo hành & đổi trả',
      ],
    };
  }

  // Thanks / casual acknowledgement
  if (/^(cam on|cam on nhe|thanks|thank you|ok|oki|okay|duoc roi|ngon|hay qua|tuyet|tam biet|bye)\b/.test(norm)) {
    const isThanks = /(cam on|thanks|thank)/.test(norm);
    return {
      reply: isThanks
        ? 'Không có chi! Nếu cần tư vấn thêm cấu hình, so sánh sản phẩm hay mở giỏ hàng để đặt mua, cứ nhắn mình nhé.'
        : 'Oki nha! Bạn muốn mình thêm sản phẩm nào vào giỏ, so sánh thêm mẫu khác, hay tìm theo mức giá nào nữa?',
      productIds: [],
      suggestions: [
        lastProducts.length > 0 ? 'Thêm mẫu 1 vào giỏ' : 'Laptop bán chạy nhất',
        'Mở giỏ hàng',
        'Tai nghe chống ồn dưới 2 triệu',
      ],
    };
  }

  // Action: Open cart / checkout
  if (/(mo gio|xem gio|gio hang|thanh toan|chot don|dat hang ngay)/.test(norm)) {
    return {
      reply: 'Mình đã mở **giỏ hàng** cho bạn rồi đó! Bạn kiểm tra lại số lượng rồi bấm **Tiến hành đặt hàng** nhé.',
      productIds: [],
      action: { type: 'open_cart' },
      suggestions: [
        'Gợi ý phụ kiện đi kèm',
        'Chính sách giao hàng',
      ],
    };
  }

  // Action: Add to cart via chat
  if (/(them vao gio|cho vao gio|mua cai|mua mau|chon mau|chot con|lay cai|lay mau|them mau|them con|them cai)/.test(norm)) {
    let target = null;
    if (/(mau 1|so 1|cai dau|con dau|dau tien|mau dau)/.test(norm)) target = lastProducts[0];
    else if (/(mau 2|so 2|thu hai|thu 2|cai 2)/.test(norm)) target = lastProducts[1];
    else if (/(mau 3|so 3|thu ba|thu 3|cai 3)/.test(norm)) target = lastProducts[2];
    else if (/(re hon|re nhat|tiet kiem)/.test(norm) && lastProducts.length > 0) {
      target = [...lastProducts].sort((a, b) => a.price - b.price)[0];
    } else if (/(xin hon|cao cap|dat hon)/.test(norm) && lastProducts.length > 0) {
      target = [...lastProducts].sort((a, b) => b.price - a.price)[0];
    } else if (contextProductId && /(nay|san pham nay|may nay|cai nay)/.test(norm)) {
      target = productMap.get(Number(contextProductId));
    } else if (lastProducts.length > 0 && intent.tokens.length <= 4) {
      target = lastProducts[0];
    } else {
      const s = scoreProducts(products, intent, false);
      if (s[0]?.score >= 18) target = s[0].product;
    }

    if (target) {
      if (target.stock <= 0) {
        return {
          reply: `Tiếc quá, **${target.name}** hiện đang tạm hết hàng. Mình có thể gợi ý mẫu tương đương còn hàng cho bạn nhé!`,
          productIds: products.filter((p) => p.categorySlug === target.categorySlug && p.stock > 0).slice(0, 2).map((p) => p.id),
          suggestions: ['Thêm mẫu 1 vào giỏ', 'Gợi ý mẫu khác'],
        };
      }
      return {
        reply: `Đã thêm **${target.name}** (${formatVnd(target.price)}) vào giỏ hàng giúp bạn! Bạn muốn **mở giỏ hàng** thanh toán ngay hay tìm thêm phụ kiện đi kèm?`,
        productIds: [target.id],
        action: { type: 'add_to_cart', productId: target.id },
        suggestions: ['Mở giỏ hàng', 'Gợi ý phụ kiện đi kèm', 'Tiếp tục xem sản phẩm khác'],
      };
    }
  }

  // Policy / warranty / shipping
  if (intent.isPolicyQuestion && intent.categories.length === 0) {
    return {
      reply:
        'Thông tin chính sách tại **TechPulse AI**:\n• **Bảo hành:** Chính hãng 12–24 tháng tùy dòng máy.\n• **Giao hàng:** Miễn phí ship cho đơn từ 1.000.000₫, giao nhanh nội thành trong 2 giờ.\n• **Đổi trả:** 1 đổi 1 trong 15 ngày nếu phát sinh lỗi từ nhà sản xuất.\n• **Thanh toán:** Hỗ trợ COD (kiểm tra hàng khi nhận) và chuyển khoản ngân hàng.',
      productIds: [],
      suggestions: [
        'Gợi ý laptop bán chạy nhất',
        'Tai nghe chống ồn dưới 2 triệu',
        'Chuột công thái học văn phòng',
      ],
    };
  }

  // Focused on the current or last-discussed product (handles natural follow-ups like "con này dùng được những tác vụ gì")
  const activeProduct =
    (contextProductId ? productMap.get(Number(contextProductId)) : null) ||
    lastProducts[0] ||
    null;

  const isPronounFollowUp = /(con nay|em nay|chiec nay|san pham nay|may nay|cai nay|mau nay|\bno\b)/.test(norm);
  const isUseCaseQuestion = /(tac vu|dung de|dung duoc|lam duoc|lam gi|chay duoc|phu hop|choi game|edit video|do hoa|lap trinh|code|van phong|hoc tap)/.test(norm);
  const isSpecQuestion = /(thong so|cau hinh|pin|sac|man hinh|trong luong|nang bao nhieu|cong ket noi|camera|gia bao nhieu|con hang|co hang|danh gia|nen mua|uu diem|nhuoc diem)/.test(norm);

  if (activeProduct && (isPronounFollowUp || isUseCaseQuestion || (contextProductId && isSpecQuestion)) && intent.categories.length === 0) {
    const sp = activeProduct.specs || {};
    const specVal = (...keys) => {
      for (const k of keys) {
        const hit = Object.entries(sp).find(([ek]) => normalizeVi(ek).includes(k));
        if (hit) return hit[1];
      }
      return '';
    };

    if (isUseCaseQuestion) {
      let useCases = [];
      if (activeProduct.categorySlug === 'laptop') {
        const cpu = specVal('cpu', 'chip');
        const ram = specVal('ram');
        const gpu = specVal('gpu', 'do hoa');
        const hasBigRam = /24gb|32gb|64gb/i.test(ram);
        const hasGpu = /rtx|radeon|16 nhan|20 nhan|pro|max/i.test(`${cpu} ${gpu}`);
        useCases = [
          `**Lập trình & Dev:** ${hasBigRam ? 'chạy mượt Docker, máy ảo, nhiều tab trình duyệt, IDE và AI cục bộ.' : 'đáp ứng tốt lập trình web/app, VS Code và đa nhiệm văn phòng.'}`,
          `**Đồ họa & Dựng video:** ${hasGpu ? 'xử lý tốt Photoshop, Lightroom, Figma, Premiere/CapCut 4K và thiết kế nặng.' : 'ổn cho chỉnh ảnh cơ bản, Canva, Figma và cắt ghép video Full HD.'}`,
          `**Văn phòng & Học tập:** Word, Excel nặng, họp trực tuyến mượt mà, pin tốt để mang đi làm cả ngày.`,
          `**Gaming:** ${/rtx/i.test(gpu) ? 'chiến mượt các tựa game eSports & AAA nhờ GPU rời ' + gpu + '.' : 'chơi ổn game nhẹ/eSports cơ bản; nếu ưu tiên game nặng hãy chọn dòng có RTX rời.'}`,
        ];
      } else if (activeProduct.categorySlug === 'smartphone') {
        useCases = [
          '**Chụp ảnh & Quay video:** ghi hình sắc nét, chụp đêm tốt, phù hợp làm nội dung TikTok/Reels.',
          '**Công việc & Giải trí:** đa nhiệm mượt, lướt web, xem phim HDR và họp video ổn định.',
          '**Chơi game:** đáp ứng tốt các tựa game mobile phổ biến nhờ chip xử lý mạnh.',
        ];
      } else if (activeProduct.categorySlug === 'audio') {
        useCases = [
          '**Làm việc & Di chuyển:** lọc ồn hiệu quả tại văn phòng, quán cà phê hay trên máy bay.',
          '**Nghe nhạc & Gọi họp:** âm thanh chi tiết, micro đàm thoại rõ ràng.',
        ];
      } else if (activeProduct.categorySlug === 'monitor') {
        useCases = [
          '**Lập trình & Văn phòng:** không gian hiển thị rộng, chữ sắc nét, làm việc nhiều cửa sổ thoải mái.',
          '**Thiết kế & Giải trí:** màu sắc trung thực, xem phim và chỉnh ảnh mượt mà.',
        ];
      } else {
        useCases = [activeProduct.shortDesc || 'Phù hợp sử dụng hàng ngày cho công việc và giải trí.'];
      }

      return {
        reply: `Với **${activeProduct.name}** (${formatVnd(activeProduct.price)}), máy đáp ứng rất tốt các tác vụ sau:\n${useCases.map((u) => `• ${u}`).join('\n')}\n\nBạn có muốn mình **so sánh với mẫu khác** hoặc **thêm máy này vào giỏ hàng** không?`,
        productIds: [activeProduct.id],
        suggestions: [
          'Thêm mẫu 1 vào giỏ',
          'Có mẫu nào rẻ hơn không?',
          `So sánh ${activeProduct.brand} với hãng khác`,
        ],
      };
    }

    const specsList = Object.entries(sp)
      .slice(0, 6)
      .map(([k, v]) => `• **${k}:** ${v}`)
      .join('\n');
    const alternatives = products
      .filter((p) => p.id !== activeProduct.id && p.categorySlug === activeProduct.categorySlug)
      .slice(0, 2);
    return {
      reply: `Về **${activeProduct.name}** (${formatVnd(activeProduct.price)}):\n${activeProduct.shortDesc}\n\n**Thông số nổi bật:**\n${specsList}\n\nTình trạng kho: ${activeProduct.stock > 0 ? `Còn ${activeProduct.stock} sản phẩm, sẵn sàng giao ngay.` : 'Tạm hết hàng.'} Bạn có thể gõ "thêm máy này vào giỏ" hoặc hỏi tiếp về pin, màn hình, tác vụ nhé!`,
      productIds: [activeProduct.id, ...alternatives.map((a) => a.id)],
      suggestions: [
        'Con này dùng được những tác vụ gì?',
        'Thêm mẫu 1 vào giỏ',
        'Có mẫu nào rẻ hơn không?',
      ],
    };
  }

  // Follow-up narrowing: inherit previous category if user says e.g. "dưới 20 triệu" or "rẻ hơn"
  if (intent.categories.length === 0 && lastCategory && (intent.maxPrice || intent.minPrice || /(re hon|khac|nhe hon|pin|tot hon|them mau)/.test(norm))) {
    intent.categories = [lastCategory];
  }

  // Ask for longer battery life ("pin trâu hơn", "pin lâu nhất")
  if (/(pin trau|pin lau|pin tot|pin khoe|thoi luong pin)/.test(norm)) {
    const targetCat = intent.categories[0] || lastProducts[0]?.categorySlug || lastCategory || '';
    const pool = targetCat
      ? products.filter((p) => p.categorySlug === targetCat && p.stock > 0)
      : products.filter((p) => p.stock > 0);

    const batteryScoreOf = (p) => {
      const spText = Object.entries(p.specs || {})
        .filter(([k]) => /pin|battery|sạc/i.test(k))
        .map(([, v]) => String(v))
        .join(' ');
      const hoursMatch = spText.match(/(\d+)\s*(?:giờ|gio|h\b)/i);
      const mahMatch = spText.match(/(\d{4,5})\s*mAh/i);
      const whMatch = spText.match(/(\d+(?:\.\d+)?)\s*Wh/i);
      let val = 0;
      if (hoursMatch) val += Number(hoursMatch[1]) * 10;
      if (mahMatch) val += Number(mahMatch[1]) / 100;
      if (whMatch) val += Number(whMatch[1]) * 2;
      if (p.tags.some((t) => normalizeVi(t).includes('pin trau'))) val += 25;
      // Realistic laptop battery intuition when specs lack hours
      if (p.categorySlug === 'laptop') {
        if (/macbook/i.test(p.name)) val += 140;
        else if (/xps|thinkpad|pavilion/i.test(p.name)) val += 75;
        else if (/rog|nitro|katana|rtx/i.test(p.name)) val += 20;
      }
      return {
        score: val,
        label: spText || (p.categorySlug === 'laptop' && /macbook/i.test(p.name)
          ? 'Tối ưu năng lượng chip Apple Silicon'
          : p.categorySlug === 'laptop' && /rtx/i.test(JSON.stringify(p.specs || {}))
            ? 'GPU rời tiêu thụ điện cao hơn, nên mang kèm sạc'
            : 'Thời lượng sử dụng tốt trong tầm giá'),
      };
    };

    const ranked = pool
      .map((p) => ({ product: p, bat: batteryScoreOf(p) }))
      .sort((a, b) => b.bat.score - a.bat.score)
      .slice(0, 3);

    if (ranked.length > 0) {
      const catLabel = targetCat ? CATEGORY_LABELS[targetCat] || targetCat : 'sản phẩm';
      const lines = ranked.map(
        (r, i) =>
          `${i + 1}. **${r.product.name}** — ${formatVnd(r.product.price)}\n   • *Pin:* ${r.bat.label}`
      );
      const top = ranked[0].product;
      return {
        reply: `Phân tích thời lượng pin trong nhóm **${catLabel}** tại HTech:\n${lines.join('\n')}\n\n**Kết luận:** Nếu ưu tiên mang đi làm/học cả ngày ít phải cắm sạc, **${top.name}** là lựa chọn pin bền nhất trong danh sách này. Bạn muốn so sánh thêm về trọng lượng hay giá bán không?`,
        productIds: ranked.map((r) => r.product.id),
        suggestions: [
          'Thêm mẫu 1 vào giỏ',
          'So sánh mẫu 1 và mẫu 2',
          'Có mẫu nào rẻ hơn không?',
        ],
      };
    }
  }

  // Ask for cheaper alternatives than last shown
  if (/(re hon|mau nao re|tiet kiem hon)/.test(norm) && lastProducts.length > 0) {
    const minShown = Math.min(...lastProducts.map((p) => p.price));
    const cat = lastProducts[0].categorySlug;
    const cheaper = products
      .filter((p) => p.categorySlug === cat && p.price < minShown && p.stock > 0)
      .sort((a, b) => a.price - b.price)
      .slice(0, 3);
    if (cheaper.length > 0) {
      return {
        reply: `Dưới đây là các mẫu **${cheaper[0].categoryName}** tiết kiệm hơn so với gợi ý trước:\n${cheaper.map((p, i) => `${i + 1}. **${p.name}** — ${formatVnd(p.price)}`).join('\n')}\n\nBạn muốn mình thêm mẫu nào vào giỏ?`,
        productIds: cheaper.map((p) => p.id),
        suggestions: ['Thêm mẫu 1 vào giỏ', 'So sánh mẫu 1 và mẫu 2', 'Mở giỏ hàng'],
      };
    }
  }

  // Strictly honor explicitly requested categories (never return a mouse when user asked for a laptop!)
  const candidatePool =
    intent.categories.length > 0
      ? products.filter((p) => intent.categories.includes(p.categorySlug))
      : products;
  const poolToScore = candidatePool.length > 0 ? candidatePool : products;

  // Score products with budget awareness
  const scored = scoreProducts(poolToScore, intent, Boolean(intent.maxPrice));
  const withinBudget = intent.maxPrice ? scored.filter((s) => s.product.price <= intent.maxPrice) : scored;
  const picked = (withinBudget.length > 0 ? withinBudget : scored.slice().sort((a, b) => a.product.price - b.product.price)).slice(0, 3);
  const topProducts = picked.map((s) => s.product);

  // Comparison mode
  if (intent.isCompare && topProducts.length >= 2) {
    const [a, b] = topProducts;
    const diffPrice = Math.abs(a.price - b.price);
    const cheaper = a.price <= b.price ? a : b;
    return {
      reply: `So sánh nhanh **${a.name}** vs **${b.name}**:\n• **Giá:** ${formatVnd(a.price)} vs ${formatVnd(b.price)} (chênh lệch ${formatVnd(diffPrice)}).\n• **${a.name}:** ${a.shortDesc}\n• **${b.name}:** ${b.shortDesc}\n\nGợi ý: Nếu ưu tiên tiết kiệm chi phí, hãy chọn **${cheaper.name}**. Bạn gõ *"thêm cái rẻ hơn vào giỏ"* là mình thao tác luôn nhé!`,
      productIds: [a.id, b.id],
      suggestions: [
        'Thêm cái rẻ hơn vào giỏ',
        'Thêm mẫu 1 vào giỏ',
        'Có mẫu nào pin trâu hơn không?',
      ],
    };
  }

  // Trade-in / upgrade
  if (/(thu cu|doi moi|len doi|ban may cu|dinh gia)/.test(norm)) {
    return {
      reply:
        'HTech có hỗ trợ **thu cũ đổi mới** và trợ giá lên đời đến **1.500.000₫** (miễn phí chuyển dữ liệu tại cửa hàng).\nBạn mở mục **Thu cũ** trên thanh menu (hoặc vào `/thu-cu`) để tự ước tính giá máy cũ và đặt lịch kiểm tra nhé!',
      productIds: [],
      suggestions: ['Có mã giảm giá nào không?', 'Trả góp 0% như thế nào?', 'Địa chỉ cửa hàng ở đâu?'],
    };
  }

  // Installment
  if (/(tra gop|gop 0|gop thang|tra truoc)/.test(norm)) {
    return {
      reply:
        'Bạn có thể **trả góp 0%** qua thẻ tín dụng (3, 6, 9, 12 tháng) hoặc trả góp qua công ty tài chính (chỉ cần CCCD, duyệt nhanh tại quầy).\nBấm vào bất kỳ sản phẩm nào → chọn nút **Trả góp 0%** để xem số tiền góp mỗi tháng và đăng ký ngay nhé!',
      productIds: [],
      suggestions: ['Thu cũ đổi mới', 'Có mã giảm giá nào không?', 'Laptop lập trình dưới 20 triệu'],
    };
  }

  // Coupons / promos
  if (/(ma giam gia|voucher|khuyen mai|uu dai|giam gia)/.test(norm)) {
    return {
      reply:
        'Các mã giảm giá đang mở tại **HTech**:\n• **TECHPULSE10** — giảm 10% (tối đa 1 triệu) đơn từ 5 triệu\n• **WELCOME200** — giảm 200K đơn từ 1.5 triệu\n• **HSSV500** — giảm 500K cho HSSV đơn từ 8 triệu\n• **PHUKIEN15** — giảm 15% phụ kiện từ 500K\n\nBạn nhập trực tiếp trong **Giỏ hàng** hoặc mở mục **Ưu đãi** trên menu để sao chép nhanh nhé!',
      productIds: [],
      suggestions: ['Mở giỏ hàng', 'Ưu đãi thành viên Member', 'Chính sách bảo hành'],
    };
  }

  // Member / loyalty points
  if (/(member|thanh vien|tich diem|doi diem|hang vang|hang bac|kim cuong)/.test(norm)) {
    return {
      reply:
        'Chương trình **HTech Member** tự động tích điểm và giảm thêm trực tiếp mỗi đơn:\n• **Bạc** (từ 10tr): giảm thêm **1%** · freeship mọi đơn\n• **Vàng** (từ 30tr): giảm thêm **2%** · ưu tiên bảo hành\n• **Kim cương** (từ 60tr): giảm thêm **3%** · đổi trả 30 ngày\n\nBạn bấm mục **Member** trên thanh menu (`/member`) để xem điểm và đổi voucher nhé!',
      productIds: [],
      suggestions: ['Có mã giảm giá nào không?', 'Thu cũ đổi mới', 'Laptop bán chạy nhất'],
    };
  }

  // Regular product consultation
  const hasStrongMatch = picked.some((s) => s.score >= 16);
  if (!hasStrongMatch) {
    const replies = [
      'Mình chưa rõ bạn đang tìm gì nè. Bạn đang muốn xem **máy nào**, tầm **bao nhiêu tiền**, hay cần hỗ trợ **trả góp / thu cũ / mã giảm giá**? Cứ nhắn ngắn gọn thôi là mình lọc giúp ngay!',
      'Ý này hơi ngắn nên mình chưa đoán chuẩn được. Bạn nói thêm chút nha — ví dụ *"laptop học IT tầm 18tr"*, *"iPhone cũ còn hàng Hà Nội"*, hoặc *"đổi máy cũ lên đời"* nhé!',
      'Để mình tư vấn đúng hơn, bạn cho mình biết **nhu cầu** (học tập, code, gaming, chụp ảnh...) và **mức giá** dự kiến nha. Hoặc chọn nhanh một mục bên dưới:',
    ];
    const reply = replies[Math.floor(Math.random() * replies.length)];
    return {
      reply,
      productIds: [],
      suggestions: [
        'Laptop lập trình dưới 20 triệu',
        'Có mã giảm giá nào không?',
        'Thu cũ đổi mới',
      ],
    };
  }

  const lines = topProducts.map(
    (p, idx) => `${idx + 1}. **${p.name}** — ${formatVnd(p.price)} (${picked[idx].reasons[0] || p.shortDesc})`
  );

  let intro = 'Mình lọc ra 3 mẫu hợp nhất với nhu cầu của bạn nè:';
  if (intent.maxPrice && withinBudget.length === 0) {
    const catText = intent.categories.length > 0
      ? CATEGORY_LABELS[intent.categories[0]] || intent.categories[0]
      : 'sản phẩm';
    const minAvailable = Math.min(...topProducts.map((p) => p.price));
    intro = `Hiện tại cửa hàng **chưa có ${catText} dưới ${formatVnd(intent.maxPrice)}** (mẫu **${catText}** giá thấp nhất hiện từ **${formatVnd(minAvailable)}**).\nDưới đây là các mẫu **${catText}** gần ngân sách nhất (bạn cũng có thể xem bản **Hàng cũ 99%** hoặc **Đổi trả BH** rẻ hơn 20–28%):`;
  } else if (intent.maxPrice) {
    intro = `Với ngân sách **≤ ${formatVnd(intent.maxPrice)}**, đây là những lựa chọn tối ưu nhất hiện có:`;
  }

  return {
    reply: `${intro}\n${lines.join('\n')}\n\nBạn có thể gõ "thêm mẫu 1 vào giỏ", "so sánh mẫu 1 và 2", hoặc bấm trực tiếp nút **Thêm** bên dưới!`,
    productIds: topProducts.map((p) => p.id),
    action: intent.categories.length === 1 && /(tat ca|danh muc|loc)/.test(norm)
      ? { type: 'filter_category', categorySlug: intent.categories[0] }
      : null,
    suggestions: [
      'Thêm mẫu 1 vào giỏ',
      'Có mẫu nào rẻ hơn không?',
      `So sánh ${topProducts[0].brand} và ${topProducts[1]?.brand || 'mẫu khác'}`,
    ],
  };
}

export async function handleChat({ sessionId, userId = null, message, contextProductId = null }) {
  const products = loadAllProducts();
  const productMap = new Map(products.map((p) => [p.id, p]));

  // Ensure session exists
  const existingSession = db.prepare('SELECT id FROM chat_sessions WHERE id = ?').get(sessionId);
  if (!existingSession) {
    const title = String(message || 'Tư vấn mua sắm').slice(0, 48);
    db.prepare('INSERT INTO chat_sessions (id, user_id, title) VALUES (?, ?, ?)').run(sessionId, userId, title);
  } else {
    db.prepare("UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?").run(sessionId);
  }

  const history = db
    .prepare('SELECT role, content, product_ids_json FROM chat_messages WHERE session_id = ? ORDER BY id ASC LIMIT 20')
    .all(sessionId);

  // Store user message
  db.prepare('INSERT INTO chat_messages (session_id, role, content, provider) VALUES (?, ?, ?, ?)').run(
    sessionId,
    'user',
    message,
    'user'
  );

  // Log event for personalization
  const intent = analyzeIntent(message);
  db.prepare(
    `INSERT INTO user_events (session_id, user_id, event_type, category_slug, brand, query, price)
     VALUES (?, ?, 'chat', ?, ?, ?, ?)`
  ).run(
    sessionId,
    userId,
    intent.categories[0] || '',
    intent.brands[0] || '',
    message,
    intent.maxPrice || null
  );

  const { provider, key } = getEffectiveProvider();
  let usedProvider = 'local';
  let result = null;

  if (provider === 'gemini' && key) {
    try {
      const model = getSetting('gemini_model', process.env.GEMINI_MODEL || 'gemini-2.5-flash');
      result = await callGemini(key, model, buildSystemPrompt(products, intent), history, message);
      usedProvider = 'gemini';
    } catch (err) {
      console.warn('Gemini fallback to local AI:', err.message);
    }
  } else if (provider === 'openai' && key) {
    try {
      const model = getSetting('openai_model', process.env.OPENAI_MODEL || 'gpt-4o-mini');
      result = await callOpenAI(key, model, buildSystemPrompt(products, intent), history, message);
      usedProvider = 'openai';
    } catch (err) {
      console.warn('OpenAI fallback to local AI:', err.message);
    }
  }

  if (!result || !result.reply) {
    result = runLocalAssistant(message, products, contextProductId, history);
    usedProvider = 'local';
  }

  const validProductIds = Array.isArray(result.productIds)
    ? result.productIds.map(Number).filter((id) => productMap.has(id)).slice(0, 4)
    : [];
  const recommendedProducts = validProductIds.map((id) => productMap.get(id));

  db.prepare(
    `INSERT INTO chat_messages (session_id, role, content, product_ids_json, provider)
     VALUES (?, 'assistant', ?, ?, ?)`
  ).run(sessionId, result.reply, JSON.stringify(validProductIds), usedProvider);

  return {
    reply: result.reply,
    products: recommendedProducts,
    action: result.action || null,
    suggestions: Array.isArray(result.suggestions) ? result.suggestions.slice(0, 3) : [],
    provider: usedProvider,
    sessionId,
  };
}
