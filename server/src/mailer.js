import nodemailer from 'nodemailer';
import { getSetting } from './db.js';

function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount || 0)) + '₫';
}

export function getSmtpConfig() {
  return {
    host: getSetting('smtp_host', '') || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(getSetting('smtp_port', '') || process.env.SMTP_PORT || 587),
    user: getSetting('smtp_user', '') || process.env.SMTP_USER || '',
    pass: getSetting('smtp_pass', '') || process.env.SMTP_PASS || '',
    from: getSetting('smtp_from', '') || process.env.SMTP_FROM || '',
  };
}

function getTransporter() {
  const { host, port, user, pass } = getSmtpConfig();
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export function isSmtpConfigured() {
  const { host, user, pass } = getSmtpConfig();
  return Boolean(host && user && pass);
}

export function buildOrderEmailHtml(order) {
  const itemRows = (order.items || [])
    .map(
      (it) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;">
            ${it.productName} <span style="color:#64748b;">× ${it.quantity}</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;text-align:right;font-weight:600;">
            ${formatVnd(it.subtotal)}
          </td>
        </tr>`
    )
    .join('');

  return `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
    <h2 style="margin:0 0 6px;font-size:20px;">Xác nhận đơn hàng ${order.orderCode}</h2>
    <p style="margin:0 0 20px;font-size:14px;color:#475569;">
      Cảm ơn <strong>${order.customerName}</strong> đã đặt hàng tại <strong>HTech</strong>. Đơn hàng của bạn đang chờ xác nhận.
    </p>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;line-height:1.6;">
      <div><strong>Người nhận:</strong> ${order.customerName} (${order.customerPhone})</div>
      <div><strong>Địa chỉ:</strong> ${order.shippingAddress}</div>
      <div><strong>Thanh toán:</strong> ${order.paymentMethod === 'BANKING' ? 'Chuyển khoản ngân hàng' : 'Thanh toán khi nhận hàng (COD)'}</div>
      ${order.note ? `<div><strong>Ghi chú:</strong> ${order.note}</div>` : ''}
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      <thead>
        <tr>
          <th style="text-align:left;padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;text-transform:uppercase;">Sản phẩm</th>
          <th style="text-align:right;padding-bottom:8px;border-bottom:1px solid #cbd5e1;font-size:12px;color:#64748b;text-transform:uppercase;">Thành tiền</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div style="font-size:14px;line-height:1.8;">
      <div style="display:flex;justify-content:space-between;">
        <span style="color:#64748b;">Tạm tính:</span>
        <span>${formatVnd(order.subtotal ?? order.totalAmount)}</span>
      </div>
      ${
        order.discountAmount > 0
          ? `<div style="display:flex;justify-content:space-between;color:#059669;">
               <span>Giảm giá${order.couponCode ? ` (${order.couponCode})` : ''}:</span>
               <span>-${formatVnd(order.discountAmount)}</span>
             </div>`
          : ''
      }
      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:700;padding-top:8px;border-top:1px solid #e2e8f0;margin-top:6px;">
        <span>Tổng thanh toán:</span>
        <span>${formatVnd(order.totalAmount)}</span>
      </div>
      ${
        order.earnedPoints > 0
          ? `<div style="margin-top:10px;font-size:12px;color:#475569;">Bạn đã tích lũy thêm <strong>+${order.earnedPoints} điểm</strong> HTech Member.</div>`
          : ''
      }
    </div>

    <p style="margin:24px 0 0;padding-top:14px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      Hỗ trợ đơn hàng: 0247 100 1234 · HTech (Hà Nội · TP.HCM · Đà Nẵng)
    </p>
  </div>`;
}

export async function sendOrderConfirmationEmail(order) {
  const to = String(order.customerEmail || '').trim();
  if (!to) {
    return { sent: false, mode: 'no_email', message: 'Khách không nhập email.' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.log(
      `[MAIL PREVIEW] Order ${order.orderCode} -> ${to} | Total: ${formatVnd(order.totalAmount)} (chưa cấu hình SMTP trong server/.env)`
    );
    return {
      sent: false,
      mode: 'preview',
      message: 'Chưa cấu hình SMTP trong server/.env nên email chỉ được ghi log tại server.',
    };
  }

  try {
    const cfg = getSmtpConfig();
    const from = cfg.from || cfg.user;
    await transporter.sendMail({
      from: `"HTech Store" <${from}>`,
      to,
      subject: `[HTech] Xác nhận đơn hàng ${order.orderCode}`,
      html: buildOrderEmailHtml(order),
    });
    return { sent: true, mode: 'smtp', message: `Đã gửi email xác nhận tới ${to}.` };
  } catch (err) {
    console.error('[MAIL ERROR]', err.message);
    return { sent: false, mode: 'error', message: `Gửi email thất bại: ${err.message}` };
  }
}

export async function sendTestEmail(toEmail) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('Chưa nhập đủ SMTP Host, Email gửi và Mật khẩu ứng dụng.');
  }
  const cfg = getSmtpConfig();
  const from = cfg.from || cfg.user;
  await transporter.sendMail({
    from: `"HTech Store" <${from}>`,
    to: toEmail,
    subject: '[HTech] Kiểm tra gửi email thành công',
    html: '<div style="font-family:sans-serif;padding:16px;"><h3>Kết nối email HTech thành công!</h3><p>Từ giờ đơn hàng mới sẽ tự động gửi email xác nhận tới khách.</p></div>',
  });
  return { ok: true, to: toEmail };
}
