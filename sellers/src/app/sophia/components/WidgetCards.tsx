import React, { useState } from 'react';
import Link from 'next/link';
import s from '../sophia.module.css';

interface Props {
  widget: any;
  isStreaming: boolean;
  poTransmitted: string | null;
  onSend: (msg: string) => void;
  onTransmitPO: (poNumber: string, supplier: string, itemName: string, total: number) => void;
}

function CopyButton({ text, label = 'Copy Link' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      style={{
        padding: '5px 10px',
        backgroundColor: copied ? 'rgba(34, 197, 94, 0.15)' : 'var(--hover-bg)',
        border: `1px solid ${copied ? 'rgba(34, 197, 94, 0.35)' : 'var(--border-color)'}`,
        borderRadius: '4px',
        color: copied ? '#22c55e' : 'var(--text-primary)',
        cursor: 'pointer',
        fontSize: '11px',
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        whiteSpace: 'nowrap',
        transition: 'all 0.15s ease'
      }}
    >
      <i className={`ph-bold ${copied ? 'ph-check' : 'ph-copy'}`} />
      {copied ? 'Copied!' : label}
    </button>
  );
}

export default function WidgetCards({ widget, isStreaming, poTransmitted, onSend, onTransmitPO }: Props) {
  if (!widget) return null;

  // ─── 1. TEAM INVITATION (CREATED / MANAGED) ───
  if (widget.type === 'team_invite') {
    const inv = widget.data;
    if (!inv) return null;

    const roleColors: Record<string, string> = {
      admin: '#8b5cf6',
      operations: '#06b6d4',
      support: '#f59e0b',
      analyst: '#6b7280'
    };
    const rColor = roleColors[inv.role?.toLowerCase()] || '#7A8C74';

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-paper-plane-tilt" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Team Member Invitation Created</span>
          </div>
          <span className={s.widgetBadge} style={{ backgroundColor: `${rColor}20`, color: rColor, borderColor: `${rColor}40` }}>
            {inv.role?.toUpperCase()}
          </span>
        </div>

        <div className={s.widgetBody}>
          <div className={s.widgetGrid} style={{ marginBottom: 12 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Invited Email</span>
              <span className={s.widgetStatValue} style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{inv.email}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Granted Role</span>
              <span className={s.widgetStatValue} style={{ color: rColor, fontWeight: 600 }}>{inv.role?.toUpperCase()}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Status</span>
              <span className={s.widgetStatValue} style={{ color: '#f59e0b', fontWeight: 600 }}>{(inv.status || 'PENDING').toUpperCase()}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Expires On</span>
              <span className={s.widgetStatValue} style={{ fontSize: 11 }}>{new Date(inv.expiresAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>

          {/* Copyable Link Box */}
          {inv.inviteLink && (
            <div style={{ marginTop: 10, padding: 10, backgroundColor: 'var(--hover-bg)', border: '1px solid var(--border-color)', borderRadius: 6 }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: 6 }}>
                Direct Copyable Invite Link
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="text"
                  readOnly
                  value={inv.inviteLink}
                  style={{
                    flex: 1,
                    padding: '6px 10px',
                    backgroundColor: 'var(--card-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                />
                <CopyButton text={inv.inviteLink} label="Copy Link" />
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Hey! Here is your invite link to join our store workspace on MySeller: ${inv.inviteLink}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '5px 10px',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    borderRadius: '4px',
                    color: '#22c55e',
                    fontSize: '11px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}
                  title="Share via WhatsApp"
                >
                  <i className="ph-bold ph-whatsapp-logo" /> WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>

        <div className={s.widgetFooter} style={{ display: 'flex', gap: 6 }}>
          <button disabled={isStreaming} onClick={() => onSend(`Revoke invite for ${inv.email}`)} className={s.btnSecondary} style={{ color: '#ef4444', fontSize: 11 }}>
            <i className="ph ph-trash" /> Revoke Invite
          </button>
          <Link href="/store/members" className={s.btnSecondary} style={{ fontSize: 11, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
            <i className="ph ph-users" /> View Team Members
          </Link>
        </div>
      </div>
    );
  }

  // ─── 2. TEAM INVITES LIST ───
  if (widget.type === 'team_invites_list') {
    const list = widget.data?.invites || widget.data || [];
    const roleColors: Record<string, string> = {
      admin: '#8b5cf6',
      operations: '#06b6d4',
      support: '#f59e0b',
      analyst: '#6b7280'
    };

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-users-three" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Team Member Invitations</span>
          </div>
          <span className={s.widgetBadge}>{list.length} Total</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className={s.widgetTable}>
            <thead>
              <tr>
                <th>Email Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Expires</th>
                <th style={{ textAlign: 'center' }}>Invite Link</th>
              </tr>
            </thead>
            <tbody>
              {list.map((inv: any, idx: number) => {
                const rColor = roleColors[inv.role?.toLowerCase()] || '#7A8C74';
                const statusColor = inv.status === 'ACCEPTED' ? '#22c55e' : inv.status === 'PENDING' ? '#f59e0b' : '#ef4444';

                return (
                  <tr key={idx}>
                    <td style={{ fontWeight: 500, fontSize: 12 }}>{inv.email}</td>
                    <td>
                      <span className={s.statusBadge} style={{ backgroundColor: `${rColor}20`, color: rColor, borderColor: `${rColor}40` }}>
                        {inv.role?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={s.statusBadge} style={{ backgroundColor: `${statusColor}20`, color: statusColor, borderColor: `${statusColor}40` }}>
                        {inv.status}
                      </span>
                    </td>
                    <td className={s.monoText} style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {inv.inviteLink ? (
                        <CopyButton text={inv.inviteLink} label="Copy Link" />
                      ) : (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>N/A</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ─── 3. SINGLE ORDER DETAILS & REFUND ───
  if (widget.type === 'single_order') {
    const o = widget.data;
    if (!o) return null;

    const isPaid = o.paymentStatus === 'paid';
    const isRefunded = o.paymentStatus === 'refunded';
    const isShipped = o.orderStatus === 'shipped';
    const isCancelled = o.orderStatus === 'cancelled';

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-receipt" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Order Details: {o.shortDisplayId || `#${o.orderId?.slice(-6).toUpperCase()}`}</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <span className={`${s.statusBadge} ${isPaid ? s.statusShipped : isRefunded ? s.statusPending : s.statusPending}`}>
              {o.paymentStatus?.toUpperCase()}
            </span>
            <span className={`${s.statusBadge} ${isShipped ? s.statusShipped : isCancelled ? s.statusPending : s.statusPending}`}>
              {o.orderStatus?.toUpperCase()}
            </span>
          </div>
        </div>

        <div className={s.widgetBody}>
          {/* Full Order ID */}
          <div style={{ marginBottom: 12, padding: '6px 10px', backgroundColor: 'var(--hover-bg)', border: '1px solid var(--border-color)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>Full ID: {o.orderId}</span>
            <CopyButton text={o.orderId} label="Copy Full ID" />
          </div>

          {/* Customer Grid */}
          <div className={s.widgetGrid} style={{ marginBottom: 14 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Customer</span>
              <span className={s.widgetStatValue} style={{ fontSize: 13, fontWeight: 600 }}>{o.customerName || 'Guest Customer'}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Contact Email</span>
              <span className={s.widgetStatValue} style={{ fontSize: 12, fontFamily: 'monospace' }}>{o.customerEmail || 'N/A'}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Phone Number</span>
              <span className={s.widgetStatValue} style={{ fontSize: 12, fontFamily: 'monospace' }}>{o.customerPhone || 'N/A'}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Payment Method</span>
              <span className={s.widgetStatValue} style={{ fontSize: 12 }}>{o.paymentMethod || 'M-Pesa / Card'}</span>
            </div>
          </div>

          {o.deliveryAddress && (
            <div style={{ marginBottom: 12, fontSize: 11, color: 'var(--text-muted)' }}>
              <i className="ph-fill ph-map-pin" style={{ color: 'var(--brand-500)', marginRight: 4 }} />
              <strong>Delivery:</strong> {o.deliveryAddress}
            </div>
          )}

          {/* Order Items Table */}
          {o.items && o.items.length > 0 && (
            <div style={{ marginTop: 8, marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Items Purchased</div>
              <table className={s.widgetTable}>
                <thead>
                  <tr>
                    <th>Item Title</th>
                    <th>Qty</th>
                    <th style={{ textAlign: 'right' }}>Price</th>
                    <th style={{ textAlign: 'right' }}>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {o.items.map((item: any, idx: number) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 500 }}>{item.productTitle || item.product?.title || 'Product'}</td>
                      <td className={s.monoText}>{item.quantity}</td>
                      <td className={s.monoText} style={{ textAlign: 'right' }}>Kes {Number(item.unitPrice || item.price).toLocaleString()}</td>
                      <td className={s.monoText} style={{ textAlign: 'right', fontWeight: 600 }}>Kes {Number(item.totalPrice || (item.quantity * Number(item.unitPrice || item.price))).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Refund Notice */}
          {o.refundInfo && (
            <div style={{ padding: '8px 12px', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 4, marginBottom: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#ef4444' }}>Refund Processed: Kes {Number(o.refundInfo.amountRefunded).toLocaleString()}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Reason: {o.refundInfo.reason}</div>
            </div>
          )}

          {/* Total Footer */}
          <div className={s.flexBetween} style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Total Amount</span>
            <span className={s.monoText} style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Kes {Number(o.totalAmount || o.refundAmount || 0).toLocaleString()}</span>
          </div>
        </div>

        <div className={s.widgetFooter} style={{ display: 'flex', gap: 6 }}>
          {o.orderStatus !== 'shipped' && o.orderStatus !== 'refunded' && (
            <button disabled={isStreaming} onClick={() => onSend(`Update order ${o.shortDisplayId || o.orderId} status to shipped`)} className={s.btnPrimary} style={{ fontSize: 11 }}>
              <i className="ph ph-truck" /> Mark Shipped
            </button>
          )}
          {o.paymentStatus === 'paid' && (
            <button disabled={isStreaming} onClick={() => onSend(`Refund order ${o.shortDisplayId || o.orderId}`)} className={s.btnSecondary} style={{ color: '#ef4444', fontSize: 11 }}>
              <i className="ph ph-arrow-counter-clockwise" /> Refund Order
            </button>
          )}
          <Link href={`/orders/${o.orderId}`} className={s.btnSecondary} style={{ fontSize: 11, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
            <i className="ph ph-arrow-square-out" /> Full Details
          </Link>
        </div>
      </div>
    );
  }

  // ─── 4. AUDIT LOGS (FILTERED BY MEMBER) ───
  if (widget.type === 'audit_logs') {
    const logs = widget.data?.logs || widget.data || [];
    const filterMember = widget.data?.filterApplied?.member;

    const typeColors: Record<string, string> = {
      warning: '#ef4444',
      info: '#3b82f6',
      success: '#22c55e',
      auth: '#8b5cf6'
    };

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-bold ph-shield-check" style={{ color: '#22c55e', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>
              Activity Audit Logs {filterMember ? `(Filtered: ${filterMember})` : ''}
            </span>
          </div>
          <span className={s.widgetBadge}>{logs.length} entries</span>
        </div>
        <div style={{ padding: 12, maxHeight: 300, overflowY: 'auto' }}>
          {logs.length === 0 ? (
            <div style={{ padding: '16px 0', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
              No audit log entries found matching filter criteria.
            </div>
          ) : (
            logs.map((log: any, i: number) => {
              const iconColor = typeColors[log.type?.toLowerCase()] || '#3b82f6';
              return (
                <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: `${iconColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <i className={`ph ${log.icon || 'ph-activity'}`} style={{ color: iconColor, fontSize: 14 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.3 }}>{log.title || log.action}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {log.memberName && (
                        <span>
                          Member: <strong style={{ color: 'var(--text-primary)' }}>{log.memberName}</strong> ({log.memberRole || 'User'})
                          {(log.device?.includes('Sophia') || log.title?.includes('Sophia')) && (
                            <span style={{ marginLeft: 6, padding: '2px 6px', borderRadius: 4, backgroundColor: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)', fontSize: 9, fontWeight: 700 }}>
                              ★ via Sophia AI
                            </span>
                          )}
                        </span>
                      )}
                      {log.device && !log.device.includes('Sophia') && <span>Device: <strong>{log.device}</strong></span>}
                      {log.ipAddress && <span>IP: <strong style={{ fontFamily: 'monospace' }}>{log.ipAddress}</strong></span>}
                    </div>
                  </div>
                  <span className={s.monoText} style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(log.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // ─── 4.5. ORGANIZATION NOTIFICATIONS LIST ───
  if (widget.type === 'notifications_list') {
    const { notifications = [], unreadCount = 0, total = 0 } = widget.data || {};

    const typeIcons: Record<string, string> = {
      purchase: 'ph-shopping-cart-simple',
      rating: 'ph-star',
      reply: 'ph-chat-text',
      campaign_accept: 'ph-megaphone',
      invite_receive: 'ph-paper-plane-tilt',
      code_use: 'ph-ticket',
      order_status: 'ph-package',
      system: 'ph-bell-ringing',
      message: 'ph-chat-circle-dots'
    };

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-bell" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Store Notifications</span>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {unreadCount > 0 && (
              <span className={s.statusBadge} style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
                {unreadCount} UNREAD
              </span>
            )}
            <span className={s.widgetBadge}>{total} Total</span>
          </div>
        </div>

        <div className={s.widgetBody} style={{ padding: 10, maxHeight: 320, overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <div style={{ padding: '20px 0', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
              No store notifications found.
            </div>
          ) : (
            notifications.map((n: any, idx: number) => {
              const iconClass = typeIcons[n.type] || 'ph-bell';
              return (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    marginBottom: 6,
                    backgroundColor: n.isRead ? 'var(--card-bg)' : 'var(--hover-bg)',
                    border: `1px solid ${n.isRead ? 'var(--border-color)' : 'rgba(122, 140, 116, 0.3)'}`,
                    borderRadius: 6,
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start'
                  }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: n.isRead ? 'var(--hover-bg)' : 'rgba(122, 140, 116, 0.15)', color: n.isRead ? 'var(--text-muted)' : 'var(--brand-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <i className={`ph ${iconClass}`} style={{ fontSize: 14 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-primary)' }}>{n.title}</span>
                      {!n.isRead && (
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#f59e0b' }} title="Unread" />
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>{n.body}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                      <span className={s.monoText} style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {new Date(n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {!n.isRead && (
                        <button
                          disabled={isStreaming}
                          onClick={() => onSend(`Mark notification "${n.id}" as read`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--brand-500)',
                            fontSize: 10,
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          Mark as Read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {unreadCount > 0 && (
          <div className={s.widgetFooter}>
            <button
              disabled={isStreaming}
              onClick={() => onSend('Mark all notifications as read')}
              className={s.btnPrimary}
              style={{ fontSize: 11 }}
            >
              <i className="ph ph-checks" /> Mark All as Read
            </button>
          </div>
        )}
      </div>
    );
  }

  // ─── 5. REVIEWS & RATINGS LIST ───
  if (widget.type === 'reviews_list') {
    const { totalReviews, productSummaries = [], reviews = [] } = widget.data || {};
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-star" style={{ color: '#f59e0b', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Product Ratings & Reviews</span>
          </div>
          <span className={s.widgetBadge}>{totalReviews || reviews.length} Reviews</span>
        </div>
        <div className={s.widgetBody}>
          {productSummaries.length > 0 && (
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 12 }}>
              {productSummaries.map((ps: any, idx: number) => (
                <div key={idx} style={{ padding: '8px 12px', backgroundColor: 'var(--hover-bg)', border: '1px solid var(--border-color)', borderRadius: 6, minWidth: 140 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }} className="truncate">{ps.productTitle}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <i className="ph-fill ph-star" style={{ color: '#f59e0b', fontSize: 12 }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{ps.averageRating}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>({ps.totalReviews})</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            {reviews.map((r: any, idx: number) => {
              const isReplied = r.status === 'replied' || r.replyComment;
              return (
                <div key={idx} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                  <div className={s.flexBetween} style={{ marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-primary)' }}>{r.reviewerName}</span>
                      <span className={s.monoText} style={{ fontSize: 10, color: '#f59e0b' }}>★ {r.rating}/5</span>
                    </div>
                    <span className={s.statusBadge} style={{ backgroundColor: isReplied ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)', color: isReplied ? '#22c55e' : '#f59e0b' }}>
                      {isReplied ? 'REPLIED' : 'REQUIRES REPLY'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-primary)', margin: '4px 0' }}>"{r.comment}"</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Product: {r.productTitle} • {new Date(r.createdAt).toLocaleDateString()}</div>
                  {r.replyComment && (
                    <div style={{ marginTop: 6, padding: '6px 10px', backgroundColor: 'var(--hover-bg)', borderLeft: '2px solid var(--brand-500)', fontSize: 11, color: 'var(--text-muted)' }}>
                      <strong>Seller Reply:</strong> "{r.replyComment}"
                    </div>
                  )}
                  {!isReplied && (
                    <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                      <button disabled={isStreaming} onClick={() => onSend(`Reply to review "${r.reviewId}": Thank you for your feedback!`)} className={s.btnSecondary} style={{ fontSize: 10, padding: '4px 8px' }}>
                        Reply to Review
                      </button>
                      <button disabled={isStreaming} onClick={() => onSend(`Get reviewer details for review ${r.reviewId}`)} className={s.btnSecondary} style={{ fontSize: 10, padding: '4px 8px' }}>
                        View Reviewer Orders
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ─── 6. REVIEWER DETAILS ───
  if (widget.type === 'reviewer_details') {
    const { reviewer, orders = [], reviews = [], totalSpent, totalOrders } = widget.data || {};
    if (!reviewer) return null;

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-user-circle" style={{ color: 'var(--brand-500)', fontSize: 18 }} />
            <span className={s.widgetHeaderTitle}>Customer Profile: {reviewer.name}</span>
          </div>
          <span className={s.statusBadge} style={{ backgroundColor: reviewer.isOnline ? 'rgba(34,197,94,0.15)' : 'rgba(107,114,128,0.15)', color: reviewer.isOnline ? '#22c55e' : '#6b7280' }}>
            {reviewer.isOnline ? 'ONLINE NOW' : 'OFFLINE'}
          </span>
        </div>
        <div className={s.widgetBody}>
          <div className={s.widgetGrid} style={{ marginBottom: 12 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Email</span>
              <span className={s.widgetStatValue} style={{ fontSize: 12 }}>{reviewer.email}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Total Orders</span>
              <span className={s.widgetStatValue}>{totalOrders} orders</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Total Lifetime Spend</span>
              <span className={s.widgetStatValue} style={{ color: 'var(--brand-500)', fontWeight: 700 }}>Kes {Number(totalSpent || 0).toLocaleString()}</span>
            </div>
          </div>

          {orders.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Purchase History ({orders.length})</div>
              <table className={s.widgetTable}>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Items</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o: any, idx: number) => (
                    <tr key={idx}>
                      <td className={s.monoText} style={{ fontSize: 11 }}>#{o.orderId.slice(-6).toUpperCase()}</td>
                      <td style={{ fontSize: 11 }}>{o.items?.map((i: any) => `${i.productTitle} x${i.quantity}`).join(', ')}</td>
                      <td><span className={s.statusBadge}>{o.paymentStatus?.toUpperCase()}</span></td>
                      <td className={s.monoText} style={{ textAlign: 'right' }}>Kes {Number(o.totalAmount).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className={s.widgetFooter}>
          <button disabled={isStreaming} onClick={() => onSend(`Start chat with reviewer ${reviewer.id}: Hello ${reviewer.name}, thank you for shopping with us!`)} className={s.btnPrimary} style={{ fontSize: 11 }}>
            <i className="ph ph-chat-circle-dots" /> Start Direct Chat
          </button>
        </div>
      </div>
    );
  }

  // ─── STORE HEALTH ───
  if (widget.type === 'store_health') {
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetBody}>
          <div className={s.widgetHeaderTitle} style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-activity" style={{ color: 'var(--brand-500)' }} /> Action Items
          </div>
          <div className={s.healthGrid}>
            <div className={s.healthCardAmber}>
              <div className={s.healthCardTop}>
                <i className="ph-fill ph-warning-circle" style={{ color: 'var(--status-pending-text)', fontSize: 18 }} />
                <span className={s.healthCardMono} style={{ color: 'var(--status-pending-text)' }}>1 SKU Affected</span>
              </div>
              <span className={s.healthCardTitle}>Low Inventory Alert</span>
              <span className={s.healthCardDesc}>Aura Ceramic Mug is down to 12 units. Expected to deplete in 48h.</span>
              <button disabled={isStreaming} onClick={() => onSend("Draft a purchase order for 150 units of the Aura Ceramic Mug.")} className={s.healthCardBtn}>
                Draft Supplier PO
              </button>
            </div>
            <div className={s.healthCardBlue}>
              <div className={s.healthCardTop}>
                <i className="ph-fill ph-ticket" style={{ color: 'var(--status-processing-text)', fontSize: 18 }} />
                <span className={s.healthCardMono} style={{ color: 'var(--status-processing-text)' }}>2 Tickets</span>
              </div>
              <span className={s.healthCardTitle}>Pending Support</span>
              <span className={s.healthCardDesc}>Inquiries regarding delayed shipping to Europe.</span>
              <button disabled={isStreaming} onClick={() => onSend("Draft replies to resolve customer shipping complaints.")} className={s.healthCardBtn}>
                Auto-Resolve
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── PURCHASE ORDER ───
  if (widget.type === 'purchase_order') {
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-file-text" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Purchase Order Draft</span>
          </div>
          <span className={s.widgetBadge}>{widget.poNumber}</span>
        </div>
        <div className={s.widgetBody}>
          <div className={s.flexBetween} style={{ marginBottom: 14 }}>
            <div>
              <span className={s.widgetStatLabel}>Supplier</span>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{widget.supplierName}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{widget.supplierEmail}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className={s.widgetStatLabel}>Total Amount</span>
              <div className={s.monoText} style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                Kes {widget.totalAmount?.toLocaleString()}
              </div>
            </div>
          </div>
          <table className={s.widgetTable}>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th style={{ textAlign: 'right' }}>Unit Price</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{widget.itemName}</td>
                <td className={s.monoText}>{widget.quantity}</td>
                <td className={s.monoText} style={{ textAlign: 'right' }}>Kes {widget.unitPrice?.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className={s.widgetFooter}>
          <button onClick={() => onSend(`Modify PO ${widget.poNumber} to 200 units.`)} disabled={poTransmitted === widget.poNumber || isStreaming} className={s.btnSecondary}>
            Edit Details
          </button>
          <button onClick={() => onTransmitPO(widget.poNumber, widget.supplierName, widget.itemName, widget.totalAmount)} disabled={poTransmitted === widget.poNumber || isStreaming} className={s.btnPrimary}>
            {poTransmitted === widget.poNumber ? (
              <><i className="ph-bold ph-check" /> Transmitted</>
            ) : (
              <><i className="ph-bold ph-paper-plane-tilt" /> Transmit Order</>
            )}
          </button>
        </div>
      </div>
    );
  }

  // ─── SINGLE PRODUCT ───
  if (widget.type === 'product') {
    const pPrice = Number(widget.data.price ?? widget.data.priceKes ?? 0);
    const pQty = Number(widget.data.quantity ?? widget.data.stock ?? 0);
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetBody}>
          <div className={s.flexBetween} style={{ marginBottom: 10 }}>
            <div>
              <span className={s.widgetStatLabel}>Product</span>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{widget.data.title}</div>
            </div>
            <span className={s.widgetBadge}>{widget.data.sku}</span>
          </div>
          <div className={s.widgetGrid}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Price</span>
              <span className={s.widgetStatValue}>Kes {pPrice.toLocaleString('en-KE')}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Stock Level</span>
              <span className={s.widgetStatValue}>{pQty} units</span>
            </div>
          </div>
          {widget.data.id && (
            <Link href={`/inventory/${widget.data.id}`} className={s.widgetLink}>
              View in Inventory
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ─── PRODUCTS LIST ───
  if (widget.type === 'products_list') {
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <span className={s.widgetHeaderTitle}>Catalog Items</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className={s.widgetTable}>
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Price</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {widget.data.map((prod: any, i: number) => {
                const itemPrice = Number(prod.price ?? prod.priceKes ?? 0);
                const itemStock = Number(prod.quantity ?? prod.stock ?? 0);
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{prod.title}</td>
                    <td className={s.monoText} style={{ fontSize: 11 }}>{prod.sku}</td>
                    <td className={s.monoText} style={itemStock <= 10 ? { color: 'var(--status-pending-text)', fontWeight: 700 } : {}}>
                      {itemStock}
                    </td>
                    <td className={s.monoText} style={{ textAlign: 'right' }}>Kes {itemPrice.toLocaleString('en-KE')}</td>
                    <td style={{ textAlign: 'center' }}>
                      <Link href={`/inventory/${prod.id}`} className={s.viewLink}>View</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ─── ORDERS LIST ───
  if (widget.type === 'orders_list') {
    const list = Array.isArray(widget.data) ? widget.data : (widget.data?.orders || [widget.data]);
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <span className={s.widgetHeaderTitle}>Orders</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className={s.widgetTable}>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map((ord: any, i: number) => (
                <tr key={i}>
                  <td className={s.monoText} style={{ fontSize: 11, fontWeight: 500 }}>#{ord.id?.slice(-6).toUpperCase()}</td>
                  <td>{ord.customerName || 'Walk-in Client'}</td>
                  <td>
                    <span className={`${s.statusBadge} ${ord.status === 'shipped' || ord.orderStatus === 'shipped' ? s.statusShipped : s.statusPending}`}>
                      {(ord.status || ord.orderStatus)?.toUpperCase()}
                    </span>
                  </td>
                  <td className={s.monoText} style={{ textAlign: 'right' }}>Kes {Number(ord.totalAmount).toLocaleString()}</td>
                  <td style={{ textAlign: 'center' }}>
                    <Link href={`/orders/${ord.id}`} className={s.viewLink}>Details</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ─── ORG DATA ───
  if (widget.type === 'org_data') {
    const orgMeta = widget.data.org?.metadata ? JSON.parse(widget.data.org.metadata) : {};
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetBody}>
          <div className={s.flexBetween} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 10, marginBottom: 12 }}>
            <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
              {widget.data.org?.name}
            </span>
            <span className={s.widgetBadge}>{(orgMeta.plan || 'free').toUpperCase()}</span>
          </div>
          <div className={s.widgetGrid}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Active Members</span>
              <span className={s.widgetStatValue}>{widget.data.org?.members?.length || 0}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Pending Invites</span>
              <span className={s.widgetStatValue}>{widget.data.invitations?.length || 0}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <Link href="/store/members" className={s.widgetLink} style={{ flex: 1 }}>Members</Link>
            <Link href="/store/profile" className={s.widgetLink} style={{ flex: 1 }}>Settings</Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── FINANCIALS ───
  if (widget.type === 'financials') {
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetBody}>
          <div className={s.widgetHeaderTitle} style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-chart-line-up" style={{ color: 'var(--brand-500)' }} /> Finance Summary
          </div>
          <div className={s.widgetGrid} style={{ marginBottom: 10 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Gross Sales</span>
              <span className={s.widgetStatValue}>Kes {Number(widget.data.grossSales).toLocaleString()}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Total Orders</span>
              <span className={s.widgetStatValue}>{widget.data.totalOrders}</span>
            </div>
          </div>
          <Link href="/wallet" className={s.widgetLinkBrand}>Open Wallet</Link>
        </div>
      </div>
    );
  }

  // ─── CALCULATOR ───
  if (widget.type === 'calculator') {
    return (
      <div className={s.calcCard}>
        <div className={s.calcHeader}>
          <span>Calculator</span>
          <i className="ph ph-cpu" />
        </div>
        <div className={s.calcExpr}>&gt; calculate {widget.data.expression}</div>
        <div className={s.calcResult}>= {widget.data.result}</div>
      </div>
    );
  }

  // ─── CATEGORIES LIST ───
  if (widget.type === 'categories_list') {
    const CATEGORY_ICONS: Record<string, string> = {
      apparel: 'ph-t-shirt',
      phones: 'ph-device-mobile',
      tvs: 'ph-television',
      sound_systems: 'ph-speaker-hifi',
      laptops: 'ph-laptop',
      home: 'ph-armchair',
      vehicles: 'ph-car',
      other_electronics: 'ph-plug',
      foodstuffs: 'ph-cookie',
      automotive: 'ph-wrench',
      beauty: 'ph-sparkles',
      agriculture: 'ph-plant',
      construction: 'ph-hammer',
      digital: 'ph-file-code',
      other: 'ph-dots-three-circle-vertical'
    };

    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-squares-four" style={{ color: 'var(--brand-500)', fontSize: 15 }} />
            <span className={s.widgetHeaderTitle}>Supported Categories</span>
          </div>
          <span className={s.widgetBadge}>{widget.data.categories?.length || 0} total</span>
        </div>
        <div className={s.widgetBody}>
          <div className={s.catGrid}>
            {widget.data.categories?.map((cat: any) => (
              <div key={cat.id} className={s.catChip}>
                <div className={s.catChipIcon}>
                  <i className={`ph ${CATEGORY_ICONS[cat.id] || 'ph-tag'}`} />
                </div>
                <div>
                  <div>{cat.name}</div>
                  <div className={s.catChipId}>{cat.id}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ─── PROMO CODE ───
  if (widget.type === 'promo_code') {
    const p = widget.data?.promo || widget.data;
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-ticket" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Promo Code: {p.code}</span>
          </div>
          <span className={s.widgetBadge}>
            {p.status}
          </span>
        </div>
        <div className={s.widgetBody}>
          <div className={s.widgetGrid} style={{ marginBottom: 12 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Buyer Discount</span>
              <span className={s.widgetStatValue}>
                {p.discountType === 'PERCENTAGE' ? `${p.discountValue}% Off` : `Kes ${Number(p.discountValue).toLocaleString()} Off`}
              </span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Influencer Payout</span>
              <span className={s.widgetStatValue}>
                {p.payoutType === 'PERCENTAGE' ? `${p.payoutValue}% Commission` : `Kes ${Number(p.payoutValue).toLocaleString()} Flat`}
              </span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Scope</span>
              <span className={s.widgetStatValue}>{p.scope === 'ALL' ? 'Storewide' : 'Specific Products'}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Max Uses</span>
              <span className={s.widgetStatValue}>{p.maxUses === 0 ? 'Unlimited' : `${p.usesCount || 0} / ${p.maxUses}`}</span>
            </div>
          </div>
        </div>
        <div className={s.widgetFooter} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {p.status === 'ACTIVE' && (
            <button disabled={isStreaming} onClick={() => onSend(`Pause promo code ${p.code}`)} className={s.btnSecondary} style={{ fontSize: 11 }}>
              <i className="ph ph-pause" /> Pause
            </button>
          )}
          {p.status === 'PAUSED' && (
            <button disabled={isStreaming} onClick={() => onSend(`Unpause promo code ${p.code}`)} className={s.btnPrimary} style={{ fontSize: 11 }}>
              <i className="ph ph-play" /> Unpause
            </button>
          )}
          {p.status !== 'VOIDED' && (
            <button disabled={isStreaming} onClick={() => onSend(`Void promo code ${p.code}`)} className={s.btnSecondary} style={{ color: '#ef4444', fontSize: 11 }}>
              <i className="ph ph-x-circle" /> Void Code
            </button>
          )}
          <button disabled={isStreaming} onClick={() => onSend(`Get stats for promo code ${p.code}`)} className={s.btnSecondary} style={{ fontSize: 11 }}>
            <i className="ph ph-chart-bar" /> Stats
          </button>
        </div>
      </div>
    );
  }

  // ─── PROMO LIST ───
  if (widget.type === 'promo_list') {
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-tag" style={{ color: 'var(--brand-500)', fontSize: 15 }} />
            <span className={s.widgetHeaderTitle}>Store Promo Codes</span>
          </div>
          <span className={s.widgetBadge}>{widget.data?.length || 0} Total</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className={s.widgetTable}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Influencer Payout</th>
                <th>Status</th>
                <th>Invite</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {widget.data?.map((p: any, idx: number) => (
                <tr key={idx}>
                  <td className={s.monoText} style={{ fontWeight: 700 }}>{p.code}</td>
                  <td>{p.discountType === 'PERCENTAGE' ? `${p.discountValue}%` : `Kes ${p.discountValue}`}</td>
                  <td>{p.payoutType === 'PERCENTAGE' ? `${p.payoutValue}%` : `Kes ${p.payoutValue}`}</td>
                  <td>
                    <span className={`${s.statusBadge} ${p.status === 'ACTIVE' ? s.statusShipped : p.status === 'PAUSED' ? s.statusPending : s.statusPending}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <span className={s.monoText} style={{ fontSize: 10 }}>{p.inviteStatus}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button disabled={isStreaming} onClick={() => onSend(`Get stats for promo code ${p.code}`)} className={s.viewLink}>
                      Stats
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ─── PROMO STATS ───
  if (widget.type === 'promo_stats') {
    const p = widget.data;
    return (
      <div className={s.widgetCard}>
        <div className={s.widgetHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-chart-line-up" style={{ color: 'var(--brand-500)', fontSize: 16 }} />
            <span className={s.widgetHeaderTitle}>Promo Analytics: {p.code}</span>
          </div>
          <span className={s.widgetBadge}>{p.status}</span>
        </div>
        <div className={s.widgetBody}>
          <div className={s.widgetGrid} style={{ marginBottom: 12 }}>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Total Redemptions</span>
              <span className={s.widgetStatValue}>{p.usesCount} uses</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Total Revenue</span>
              <span className={s.widgetStatValue}>Kes {Number(p.totalRevenue).toLocaleString()}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Discounts Awarded</span>
              <span className={s.widgetStatValue}>Kes {Number(p.totalDiscounts).toLocaleString()}</span>
            </div>
            <div className={s.widgetStat}>
              <span className={s.widgetStatLabel}>Influencer Payout</span>
              <span className={s.widgetStatValue}>Kes {Number(p.totalPayout).toLocaleString()}</span>
            </div>
          </div>
          <div className={s.flexBetween} style={{ fontSize: 11, color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
            <span>Invite Status: <strong>{p.inviteStatus}</strong></span>
            {p.influencerName && <span>Influencer: <strong>{p.influencerName}</strong></span>}
          </div>
        </div>
        <div className={s.widgetFooter} style={{ display: 'flex', gap: 6 }}>
          {p.status === 'ACTIVE' && (
            <button disabled={isStreaming} onClick={() => onSend(`Pause promo code ${p.code}`)} className={s.btnSecondary} style={{ fontSize: 11 }}>
              <i className="ph ph-pause" /> Pause
            </button>
          )}
          {p.status === 'PAUSED' && (
            <button disabled={isStreaming} onClick={() => onSend(`Unpause promo code ${p.code}`)} className={s.btnPrimary} style={{ fontSize: 11 }}>
              <i className="ph ph-play" /> Unpause
            </button>
          )}
          {p.status !== 'VOIDED' && (
            <button disabled={isStreaming} onClick={() => onSend(`Void promo code ${p.code}`)} className={s.btnSecondary} style={{ color: '#ef4444', fontSize: 11 }}>
              <i className="ph ph-x-circle" /> Void
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── ERROR CARD ───
  if (widget.type === 'tool_error') {
    return (
      <div className={s.errorCard}>
        <div className={s.errorHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i className="ph-fill ph-warning-octagon" style={{ fontSize: 16 }} />
            <span className={s.errorHeaderTitle}>Operation Failed</span>
          </div>
          <span className={s.widgetBadge}>{widget.data.attempts} attempts</span>
        </div>
        <div className={s.widgetBody} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className={s.flexBetween}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tool</span>
            <span className={s.monoText} style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>
              {widget.data.toolName}
            </span>
          </div>
          <div className={s.errorMessage}>
            {widget.data.message}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
