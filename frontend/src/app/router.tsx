import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './layout';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AboutPage } from '@/pages/AboutPage';
import { BlogDetailPage } from '@/pages/BlogDetailPage';
import { BlogPage } from '@/pages/BlogPage';
import { CartPage } from '@/pages/CartPage';
import { ChatPage } from '@/pages/ChatPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { OrderSuccessPage } from '@/pages/OrderSuccessPage';
import { PolicyPage } from '@/pages/PolicyPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ShopPage } from '@/pages/ShopPage';
import { VietQrPage } from '@/pages/VietQrPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'shop', element: <ShopPage /> },
      { path: 'shop/:category', element: <ShopPage /> },
      { path: 'shop/:category/:product', element: <ProductDetailPage /> },
      { path: 'blog', element: <BlogPage /> },
      { path: 'blog/:slug', element: <BlogDetailPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'chinh-sach/:slug', element: <PolicyPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'gio-hang', element: <CartPage /> },
      { path: 'thanh-toan', element: <CheckoutPage /> },
      { path: 'thanh-toan/quet-qr/:id', element: <VietQrPage /> },
      { path: 'dat-hang-thanh-cong/:id', element: <OrderSuccessPage /> },
      { path: 'don-hang', element: <OrdersPage /> },
      { path: 'tin-nhan', element: <ChatPage /> },
      { path: 'admin', element: <AdminDashboardPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
