import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatVnd } from '@cozyarn/contracts';
import { useAuth } from '@/app/providers';
import { httpRequest } from '@/lib/http';

interface DashboardDto {
  completedRevenue: number;
  pendingRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalUsers: number;
  totalProducts: number;
  lowStockCount: number;
  topProducts: Array<{ productId: string | null; name: string; soldQty: number; revenue: number }>;
}

interface AdminOrderRow {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

interface TxRow {
  id: string;
  sepayId: string;
  amountIn: number;
  content: string;
  reconciliationStatus: string;
  reconciliationNote: string | null;
}

export function AdminDashboardPage() {
  const { user, showToast } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'overview' | 'orders' | 'users' | 'transactions'>('overview');

  const isAdmin = user?.role === 'admin';

  const dashQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => httpRequest<DashboardDto>('/admin/dashboard'),
    enabled: isAdmin,
  });

  const ordersQuery = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: () => httpRequest<AdminOrderRow[]>('/admin/orders'),
    enabled: isAdmin && tab === 'orders',
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => httpRequest<AdminUserRow[]>('/admin/users'),
    enabled: isAdmin && tab === 'users',
  });

  const txQuery = useQuery({
    queryKey: ['admin', 'transactions'],
    queryFn: () => httpRequest<TxRow[]>('/admin/transactions'),
    enabled: isAdmin && tab === 'transactions',
  });

  if (!isAdmin) {
    return (
      <section style={{ maxWidth: 680, margin: '64px auto', padding: '0 24px', textAlign: 'center' }}>
        <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 24, padding: 40 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Khu vực Quản trị CozyYarn</h1>
          <p style={{ color: '#9e7588', margin: '12px 0 24px' }}>
            Vui lòng đăng nhập bằng tài khoản Admin (<code>admin@cozyarn.vn</code>) để truy cập.
          </p>
          <Link to="/login" className="cart-btn cart-btn--primary">
            Đăng nhập Admin
          </Link>
        </div>
      </section>
    );
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    await httpRequest(`/orders/admin/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showToast(`Đã cập nhật đơn #DH${orderId} → ${status}`);
    await queryClient.invalidateQueries({ queryKey: ['admin'] });
  };

  const toggleUser = async (userId: string) => {
    await httpRequest(`/admin/users/${userId}/toggle-status`, { method: 'PATCH' });
    showToast('Đã cập nhật trạng thái tài khoản.');
    await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
  };

  const d = dashQuery.data;

  return (
    <section style={{ maxWidth: 1240, margin: '32px auto 72px', padding: '0 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <span className="section-chip">Admin Portal</span>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: '8px 0 0' }}>Quản trị CozyYarn V3</h1>
        </div>
        <div className="bs-tabs">
          {[
            { id: 'overview', label: 'Tổng quan' },
            { id: 'orders', label: 'Đơn hàng' },
            { id: 'users', label: 'Khách hàng' },
            { id: 'transactions', label: 'Đối soát SePay' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`bs-tab${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id as typeof tab)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && d && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 22 }}>
              <span style={{ fontSize: 12, color: '#9e7588' }}>Doanh thu hoàn tất (received)</span>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#e0588d', marginTop: 6 }}>
                {formatVnd(d.completedRevenue)}
              </div>
              <small style={{ color: '#9e7588' }}>Chờ xử lý: {formatVnd(d.pendingRevenue)}</small>
            </div>
            <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 22 }}>
              <span style={{ fontSize: 12, color: '#9e7588' }}>Tổng đơn hàng</span>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>{d.totalOrders}</div>
              <small style={{ color: '#9e7588' }}>Chờ xác nhận: {d.pendingOrders}</small>
            </div>
            <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 22 }}>
              <span style={{ fontSize: 12, color: '#9e7588' }}>Khách hàng</span>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>{d.totalUsers}</div>
            </div>
            <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 22 }}>
              <span style={{ fontSize: 12, color: '#9e7588' }}>Sản phẩm</span>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>{d.totalProducts}</div>
              <small style={{ color: '#e0588d' }}>Sắp hết hàng (≤5): {d.lowStockCount}</small>
            </div>
          </div>

          <div style={{ marginTop: 24, background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginTop: 0 }}>Top sản phẩm bán chạy</h2>
            {d.topProducts.length === 0 ? (
              <p style={{ color: '#9e7588', fontSize: 14 }}>Chưa có đơn hàng hoàn tất (status=received).</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2 }}>
                {d.topProducts.map((tp) => (
                  <li key={tp.name}>
                    <strong>{tp.name}</strong> — Đã bán {tp.soldQty} · {formatVnd(tp.revenue)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {tab === 'orders' && (
        <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 20, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f5d6e3', textAlign: 'left' }}>
                <th style={{ padding: 10 }}>Mã đơn</th>
                <th style={{ padding: 10 }}>Khách hàng</th>
                <th style={{ padding: 10 }}>Tổng tiền</th>
                <th style={{ padding: 10 }}>Thanh toán</th>
                <th style={{ padding: 10 }}>Trạng thái</th>
                <th style={{ padding: 10 }}>Cập nhật</th>
              </tr>
            </thead>
            <tbody>
              {(ordersQuery.data ?? []).map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid #fdf0f5' }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>#{o.orderCode}</td>
                  <td style={{ padding: 10 }}>{o.customerName} ({o.customerPhone})</td>
                  <td style={{ padding: 10, color: '#e0588d', fontWeight: 700 }}>{formatVnd(o.totalAmount)}</td>
                  <td style={{ padding: 10 }}>{o.paymentMethod.toUpperCase()} / {o.paymentStatus}</td>
                  <td style={{ padding: 10 }}>{o.status}</td>
                  <td style={{ padding: 10 }}>
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                      className="cf-input"
                      style={{ padding: '4px 10px' }}
                    >
                      {['pending', 'confirmed', 'shipping', 'delivered', 'received', 'cancelled', 'returned'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 20, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f5d6e3', textAlign: 'left' }}>
                <th style={{ padding: 10 }}>ID</th>
                <th style={{ padding: 10 }}>Họ tên</th>
                <th style={{ padding: 10 }}>Email</th>
                <th style={{ padding: 10 }}>Vai trò</th>
                <th style={{ padding: 10 }}>Trạng thái</th>
                <th style={{ padding: 10 }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {(usersQuery.data ?? []).map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid #fdf0f5' }}>
                  <td style={{ padding: 10 }}>#{u.id}</td>
                  <td style={{ padding: 10 }}>{u.name}</td>
                  <td style={{ padding: 10 }}>{u.email}</td>
                  <td style={{ padding: 10 }}>{u.role}</td>
                  <td style={{ padding: 10 }}>{u.status}</td>
                  <td style={{ padding: 10 }}>
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => toggleUser(u.id)}
                        className="cart-btn cart-btn--ghost"
                      >
                        {u.status === 'active' ? 'Khóa' : 'Mở khóa'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'transactions' && (
        <div style={{ background: '#fff', border: '1px solid #f5d6e3', borderRadius: 20, padding: 20, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f5d6e3', textAlign: 'left' }}>
                <th style={{ padding: 10 }}>SePay ID</th>
                <th style={{ padding: 10 }}>Số tiền vào</th>
                <th style={{ padding: 10 }}>Nội dung</th>
                <th style={{ padding: 10 }}>Đối soát</th>
                <th style={{ padding: 10 }}>Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {(txQuery.data ?? []).map((tx) => (
                <tr key={tx.id} style={{ borderBottom: '1px solid #fdf0f5' }}>
                  <td style={{ padding: 10 }}>{tx.sepayId}</td>
                  <td style={{ padding: 10, fontWeight: 700 }}>{formatVnd(tx.amountIn)}</td>
                  <td style={{ padding: 10 }}>{tx.content}</td>
                  <td style={{ padding: 10 }}>{tx.reconciliationStatus}</td>
                  <td style={{ padding: 10 }}>{tx.reconciliationNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
