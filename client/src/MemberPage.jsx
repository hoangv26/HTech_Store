import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { apiFetch, formatVnd, getToken } from './lib/api';

export default function MemberPage({ onGoStore }) {
  const [tiers, setTiers] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [redeemMsg, setRedeemMsg] = useState('');
  const [issuedCode, setIssuedCode] = useState('');
  const [copied, setCopied] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const tRes = await apiFetch('/api/member/tiers');
      setTiers(tRes.tiers || []);
      setRewards(tRes.rewards || []);
      if (getToken()) {
        const mRes = await apiFetch('/api/member/me');
        setMember(mRes.member);
      } else {
        setMember(null);
      }
    } catch {
      setMember(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'HTech Member — Hạng thành viên & Ưu đãi';
    loadData();
  }, []);

  const handleRedeem = async (rewardId) => {
    setRedeemMsg('');
    setIssuedCode('');
    try {
      const res = await apiFetch('/api/member/redeem', {
        method: 'POST',
        body: JSON.stringify({ rewardId }),
      });
      setMember(res.member);
      setIssuedCode(res.code);
      setRedeemMsg(`Đổi thành công ${res.reward.title}. Dùng mã này trong giỏ hàng!`);
    } catch (err) {
      setRedeemMsg(err.message);
    }
  };

  const handleCopy = () => {
    if (!issuedCode) return;
    navigator.clipboard?.writeText(issuedCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onGoStore?.();
            }}
            className="flex items-center gap-2 font-bold text-lg text-slate-900"
          >
            <img src="/htech.svg" width="36" height="32" alt="" />
            <span>H<b>Tech</b> Member</span>
          </a>
          <button
            onClick={onGoStore}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Về cửa hàng
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hạng thành viên & Ưu đãi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tự động tích điểm, giảm giá trực tiếp mỗi đơn và đổi voucher tại hệ thống HTech.
          </p>
        </div>

        {/* Member Status Card */}
        {loading ? (
          <div className="p-8 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
            Đang tải thông tin thành viên...
          </div>
        ) : member ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">{member.email}</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5">
                  {member.name} · <span className="text-slate-600 font-semibold">Hạng {member.tier.name}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Đang hưởng giảm thêm <strong>{member.tier.discountPercent}%</strong> mỗi đơn · Tích điểm <strong>{member.tier.pointsRate}%</strong>
                </div>
              </div>
              <div className="flex items-center gap-6 shrink-0">
                <div>
                  <div className="text-xs text-slate-500">Điểm tích lũy</div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">{member.points}</div>
                </div>
                <div className="h-10 w-px bg-slate-200" />
                <div>
                  <div className="text-xs text-slate-500">Tổng chi tiêu</div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums">
                    {formatVnd(member.totalSpent)}
                  </div>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div>
              <div className="flex justify-between text-xs text-slate-600 mb-1.5">
                <span>Tiến độ thăng hạng</span>
                <span>
                  {member.nextTier
                    ? `Còn ${formatVnd(member.remainingToNext)} để lên hạng ${member.nextTier.name}`
                    : 'Bạn đã đạt hạng cao nhất'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all"
                  style={{ width: `${member.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-base font-semibold text-slate-900">
                Bạn chưa đăng nhập tài khoản thành viên
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Quay lại cửa hàng và đăng nhập (demo: <strong>khach@techpulse.vn / 123456</strong> — hạng Vàng, 450 điểm) để xem điểm và đổi mã giảm giá.
              </p>
            </div>
            <button
              onClick={onGoStore}
              className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Về trang chủ đăng nhập
            </button>
          </div>
        )}

        {/* Redeem Points */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Đổi điểm lấy mã giảm giá</h2>

          {redeemMsg && (
            <div className="p-3.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span>{redeemMsg}</span>
              {issuedCode && (
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded border border-slate-300 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Đã chép' : issuedCode}
                </button>
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            {rewards.map((rw) => {
              const canRedeem = member && member.points >= rw.points;
              return (
                <div
                  key={rw.id}
                  className="p-5 bg-white rounded-xl border border-slate-200 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">{rw.points} điểm</div>
                    <div className="text-base font-bold text-slate-900 mt-1">{rw.title}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Áp dụng đơn từ {formatVnd(rw.minOrderAmount)}
                    </div>
                  </div>
                  <button
                    disabled={!canRedeem}
                    onClick={() => handleRedeem(rw.id)}
                    className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    {member ? (canRedeem ? 'Đổi ngay' : 'Chưa đủ điểm') : 'Cần đăng nhập'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tier Comparison Table */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Quyền lợi theo từng hạng</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {tiers.map((t) => {
              const isCurrent = member?.tier?.id === t.id;
              return (
                <div
                  key={t.id}
                  className={`p-5 rounded-xl bg-white border space-y-3 ${
                    isCurrent ? 'border-slate-900' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">{t.name}</h3>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold text-slate-900">Hiện tại</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {t.minSpent === 0 ? 'Đăng ký miễn phí' : `Từ ${formatVnd(t.minSpent)}`}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    {t.perks.map((p) => (
                      <div key={p} className="flex gap-1.5">
                        <span className="text-slate-400">•</span>
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
