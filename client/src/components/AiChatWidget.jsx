import { brandText } from '../lib/brand';
import { productImage } from '../lib/productImage';
import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  ShoppingCart,
  Bot,
  Trash2,
} from 'lucide-react';
import { apiFetch, formatVnd, getSessionId } from '../lib/api';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Xin chào! Mình là **HTech AI** — trợ lý tư vấn công nghệ thông minh.\nHãy nói cho mình biết nhu cầu hoặc ngân sách của bạn, mình sẽ gợi ý sản phẩm phù hợp nhất nhé!',
  products: [],
  suggestions: [
    'Laptop lập trình dưới 20 triệu',
    'Điện thoại chụp ảnh đẹp',
    'Tai nghe chống ồn đi làm',
  ],
  provider: 'local',
};

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={j} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <em key={j} className="italic text-slate-600">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <span key={j}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function AiChatWidget({
  open,
  onToggle,
  initialPrompt,
  onClearInitialPrompt,
  contextProductId,
  onAddToCart,
  onViewProduct,
  onOpenCart,
  onFilterCategory,
  hideLauncher = false,
}) {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState({ activeProvider: 'local' });
  const endRef = useRef(null);

  useEffect(() => {
    apiFetch('/api/ai/status')
      .then((res) => setAiStatus(res))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, open]);

  const sendMessage = async (textToSend, overrideProductId = null) => {
    const clean = String(textToSend || '').trim();
    if (!clean || loading) return;

    const userMsg = { id: 'u_' + Date.now(), role: 'user', content: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: clean,
          sessionId: getSessionId(),
          contextProductId: overrideProductId || contextProductId || null,
        }),
      });
      const recommended = res.products || [];
      // Execute interactive UI actions returned by HTech AI
      if (res.action?.type === 'add_to_cart') {
        const target = recommended.find((p) => p.id === res.action.productId) || recommended[0];
        if (target) onAddToCart?.(target);
      } else if (res.action?.type === 'open_cart') {
        onOpenCart?.();
      } else if (res.action?.type === 'filter_category' && res.action.categorySlug) {
        onFilterCategory?.(res.action.categorySlug);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: 'a_' + Date.now(),
          role: 'assistant',
          content: res.reply,
          products: recommended,
          suggestions: res.suggestions || [],
          provider: res.provider || 'local',
        },
      ]);
      setAiStatus((prev) => ({ ...prev, activeProvider: res.provider || prev.activeProvider }));
    } catch (err) {
      const isNetworkErr = /failed to fetch|network/i.test(err.message || '');
      setMessages((prev) => [
        ...prev,
        {
          id: 'e_' + Date.now(),
          role: 'assistant',
          content: isNetworkErr
            ? 'Không kết nối được tới server AI (`http://localhost:3001`). Bạn hãy mở terminal và chạy **`npm run dev:server`** trước rồi thử nhắn lại nhé!'
            : `Xin lỗi, có lỗi xảy ra: ${err.message}`,
          products: [],
          suggestions: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt) {
      sendMessage(initialPrompt, contextProductId);
      onClearInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  const providerBadge =
    aiStatus.activeProvider === 'gemini'
      ? 'Gemini Live'
      : aiStatus.activeProvider === 'openai'
        ? 'OpenAI Live'
        : 'Smart Local AI';

  return (
    <>
      {/* Floating Button (hidden when unified dock is used) */}
      {!open && !hideLauncher && (
        <button
          onClick={() => onToggle(true)}
          aria-label="Mở HTech AI" className="fixed bottom-4 right-4 z-40 flex items-center gap-2 p-2.5 sm:pr-4 rounded-full bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 transition"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
            <Sparkles className="w-4 h-4" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-indigo-600" />
          </span>
          <div className="hidden sm:block text-left leading-tight">
            <div className="text-xs font-extrabold">HTech AI</div>
            <div className="text-[10px] text-indigo-100">Tư vấn chọn máy</div>
          </div>
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-[400px] h-[580px] max-h-[82vh] bg-white rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden animate-fade-in-up">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-sky-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  HTech AI
                  <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-semibold">
                    {providerBadge}
                  </span>
                </div>
                <div className="text-[11px] text-indigo-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                  Sẵn sàng tư vấn 24/7
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMessages([INITIAL_MESSAGE])}
                className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
                title="Làm mới hội thoại"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onToggle(false)}
                className="p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-sm'
                  }`}
                >
                  {renderFormattedText(msg.role === 'user' ? msg.content : brandText(msg.content))}
                </div>

                {/* Embedded product cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 p-2 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 transition shadow-xs"
                      >
                        <button
                          onClick={() => onViewProduct(p)}
                          className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-pointer"
                        >
                          <img src={productImage(p)} alt={p.name} className="w-full h-full object-contain" />
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            onClick={() => onViewProduct(p)}
                            className="text-left text-[11px] font-bold text-slate-900 hover:text-indigo-600 line-clamp-1 cursor-pointer block"
                          >
                            {p.name}
                          </button>
                          <div className="text-xs font-extrabold text-indigo-600 mt-0.5">
                            {formatVnd(p.price)}
                          </div>
                        </div>
                        <button
                          disabled={p.stock <= 0}
                          onClick={() => onAddToCart(p)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:bg-slate-200 text-white text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          Thêm
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Suggestions */}
                {msg.suggestions && msg.suggestions.length > 0 && msg.id === messages[messages.length - 1].id && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.suggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => sendMessage(s)}
                        className="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-[11px] font-medium transition cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white border border-slate-200 flex items-center gap-1.5 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                </div>
                <span>HTech AI đang phân tích...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ví dụ: tìm laptop code dưới 20 triệu..."
              className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-10 h-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
