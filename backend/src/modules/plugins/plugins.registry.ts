export interface TrustedPluginManifest {
  key: 'welcome_banner' | 'discount_code';
  name: string;
  description: string;
  version: string;
  hook: 'home.top' | 'checkout.payment_extra';
}

export const TRUSTED_PLUGINS: TrustedPluginManifest[] = [
  {
    key: 'welcome_banner',
    name: 'Welcome Banner',
    description: 'Hiển thị thanh thông báo Freeship 500K & mã COZY10 trên đầu trang chủ.',
    version: '3.0.0',
    hook: 'home.top',
  },
  {
    key: 'discount_code',
    name: 'Discount Code',
    description: 'Hiển thị danh sách mã giảm giá đang hoạt động ở trang thanh toán.',
    version: '3.0.0',
    hook: 'checkout.payment_extra',
  },
];

export function renderHomeTopBanner(enabledKeys: string[]): { text: string; code: string } | null {
  if (!enabledKeys.includes('welcome_banner')) return null;
  return {
    text: '🎉 Miễn phí vận chuyển cho mọi đơn từ 500.000 ₫ · Nhập mã giảm thêm 10%',
    code: 'COZY10',
  };
}
