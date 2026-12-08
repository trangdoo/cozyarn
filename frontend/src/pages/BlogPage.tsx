import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { httpRequest } from '@/lib/http';

interface BlogCategoryDto {
  id: string;
  slug: string;
  name: string;
  color: string | null;
}

interface BlogPostDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  categorySlug: string;
  author: string | null;
  readTime: number;
  featured: boolean;
  likesCount: number;
}

export function BlogPage() {
  const [searchParams] = useSearchParams();
  const activeCat = searchParams.get('category') || '';

  const catsQuery = useQuery({
    queryKey: ['blog', 'categories'],
    queryFn: () => httpRequest<BlogCategoryDto[]>('/blog/categories'),
  });

  const postsQuery = useQuery({
    queryKey: ['blog', 'posts', activeCat],
    queryFn: () =>
      httpRequest<BlogPostDto[]>(
        activeCat ? `/blog/posts?category=${encodeURIComponent(activeCat)}` : '/blog/posts',
      ),
  });

  const categories = catsQuery.data ?? [];
  const posts = postsQuery.data ?? [];
  const featured = !activeCat ? posts.find((p) => p.featured) || posts[0] : null;

  return (
    <section className="blog-page">
      <div className="blog-page__inner">
        <header className="blog-hero">
          <span className="section-chip">Blog CozyYarn</span>
          <h1 className="blog-hero__title">Nơi những sợi len kể chuyện</h1>
          <p className="blog-hero__sub">
            Hướng dẫn kỹ thuật, mẫu đan đẹp, kinh nghiệm chăm sóc đồ len và câu chuyện của những người mê handmade.
          </p>
        </header>

        {featured && (
          <Link to={`/blog/${featured.slug}`} className="blog-featured">
            <div className="blog-featured__image">
              <img src={featured.cover || '/images/5.jpg'} alt={featured.title} />
              <span className="blog-featured__badge">Bài nổi bật</span>
            </div>
            <div className="blog-featured__body">
              <span className="blog-cat-chip">{featured.categorySlug}</span>
              <h2>{featured.title}</h2>
              <p>{featured.excerpt}</p>
              <div className="blog-meta">
                <span>{featured.author || 'CozyYarn Studio'}</span>
                <span className="blog-meta__dot">•</span>
                <span>{featured.readTime} phút đọc</span>
              </div>
            </div>
          </Link>
        )}

        <div className="blog-layout">
          <aside className="blog-sidebar">
            <div className="blog-sidebar__card">
              <h3>Danh mục</h3>
              <ul className="blog-cat-list">
                <li>
                  <Link to="/blog" className={`blog-cat-link${!activeCat ? ' is-active' : ''}`}>
                    Tất cả bài viết
                  </Link>
                </li>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/blog?category=${cat.slug}`}
                      className={`blog-cat-link${activeCat === cat.slug ? ' is-active' : ''}`}
                    >
                      <span className="blog-cat-dot" />
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="blog-sidebar__card blog-sidebar__card--promo">
              <h3>Ưu đãi người đọc blog</h3>
              <p>
                Nhập mã <strong>COZY10</strong> giảm 10% cho đơn từ 100.000 ₫ dành cho bạn đọc blog thân thiết.
              </p>
              <Link to="/shop" className="cart-btn cart-btn--primary">
                Mua sắm ngay
              </Link>
            </div>
          </aside>

          <div className="blog-grid">
            {posts.map((post, idx) => (
              <Link key={post.id} to={`/blog/${post.slug}`} className="blog-card">
                <div className="blog-card__img">
                  <img
                    src={post.cover || (idx % 2 === 0 ? '/images/5.jpg' : '/images/6.jpg')}
                    alt={post.title}
                  />
                </div>
                <div className="blog-card__body">
                  <span className="blog-cat-chip">{post.categorySlug}</span>
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                  <div className="blog-meta">
                    <span>{post.author || 'CozyYarn'}</span>
                    <span className="blog-meta__dot">•</span>
                    <span>{post.readTime} phút đọc</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
