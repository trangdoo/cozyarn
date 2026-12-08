import { SupportedLocale } from '@cozyarn/contracts';

export const I18N_MESSAGES: Record<
  SupportedLocale,
  {
    nav: { home: string; shop: string; blog: string; about: string; contact: string; search: string; login: string; cart: string };
  }
> = {
  vi: {
    nav: { home: 'Trang chủ', shop: 'Cửa hàng', blog: 'Blog', about: 'Về chúng tôi', contact: 'Liên hệ', search: 'Tìm kiếm', login: 'Đăng nhập', cart: 'Giỏ hàng' },
  },
  en: {
    nav: { home: 'Home', shop: 'Shop', blog: 'Blog', about: 'About', contact: 'Contact', search: 'Search', login: 'Login', cart: 'Cart' },
  },
  ja: {
    nav: { home: 'ホーム', shop: 'ショップ', blog: 'ブログ', about: '私たちについて', contact: 'お問い合わせ', search: '検索', login: 'ログイン', cart: 'カート' },
  },
  ko: {
    nav: { home: '홈', shop: '상점', blog: '블로그', about: '소개', contact: '문의', search: '검색', login: '로그인', cart: '장바구니' },
  },
  th: {
    nav: { home: 'หน้าแรก', shop: 'ร้านค้า', blog: 'บล็อก', about: 'เกี่ยวกับเรา', contact: 'ติดต่อ', search: 'ค้นหา', login: 'เข้าสู่ระบบ', cart: 'ตะกร้า' },
  },
  zh: {
    nav: { home: '首页', shop: '商店', blog: '博客', about: '关于我们', contact: '联系我们', search: '搜索', login: '登录', cart: '购物车' },
  },
};

export const CURRENCY_META: Record<
  string,
  { symbol: string; rate: number; decimals: number; before: boolean }
> = {
  VND: { symbol: '₫', rate: 1, decimals: 0, before: false },
  USD: { symbol: '$', rate: 0.00004, decimals: 2, before: true },
  EUR: { symbol: '€', rate: 0.000037, decimals: 2, before: true },
  JPY: { symbol: '¥', rate: 0.006, decimals: 0, before: true },
};

export function formatDisplayCurrency(amountVnd: number, currency = 'VND'): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.VND;
  const val = amountVnd * meta.rate;
  const formatted = new Intl.NumberFormat(currency === 'VND' ? 'vi-VN' : 'en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(val);
  return meta.before ? `${meta.symbol}${formatted}` : `${formatted} ${meta.symbol}`;
}
