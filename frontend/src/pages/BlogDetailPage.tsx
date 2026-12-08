import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { httpRequest } from '@/lib/http';

interface BlogPostDetail {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  categorySlug: string;
  author: string | null;
  readTime: number;
  sections: Array<{ heading?: string; title?: string; body?: string }> | null;
}

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const postQuery = useQuery({
    queryKey: ['blog', 'post', slug],
    queryFn: () => httpRequest<BlogPostDetail>(`/blog/posts/${slug}`),
    enabled: Boolean(slug),
  });

  if (postQuery.isPending) {
    return <div style={{ maxWidth: 860, margin: '60px auto', padding: '0 24px' }}>Đang tải bài viết...</div>;
  }

  const post = postQuery.data;
  if (!post) {
    return <div style={{ maxWidth: 860, margin: '60px auto', padding: '0 24px' }}>Không tìm thấy bài viết.</div>;
  }

  return (
    <section className="blog-page">
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 24px' }}>
        <Link to="/blog" className="cart-btn cart-btn--ghost" style={{ marginBottom: 20, display: 'inline-block' }}>
          ← Quay lại Blog
        </Link>
        <article
          style={{
            background: '#fff',
            border: '1px solid #f5d6e3',
            borderRadius: 24,
            padding: 32,
          }}
        >
          <span className="blog-cat-chip">{post.categorySlug}</span>
          <h1 style={{ fontSize: 30, fontWeight: 800, margin: '12px 0' }}>{post.title}</h1>
          <p style={{ color: '#9e7588', marginBottom: 24 }}>
            {post.author || 'CozyYarn Studio'} · {post.readTime} phút đọc
          </p>
          <img
            src={post.cover || '/images/5.jpg'}
            alt={post.title}
            style={{ width: '100%', maxHeight: 380, objectFit: 'cover', borderRadius: 16, marginBottom: 24 }}
          />
          <p style={{ fontSize: 16, lineHeight: 1.8, marginBottom: 24 }}>{post.excerpt}</p>
          {(post.sections || []).map((s, idx) => (
            <div key={idx} style={{ marginBottom: 22 }}>
              {(s.heading || s.title) && (
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{s.heading || s.title}</h2>
              )}
              {s.body && <p style={{ fontSize: 15, lineHeight: 1.8, color: '#6b4456' }}>{s.body}</p>}
            </div>
          ))}
        </article>
      </div>
    </section>
  );
}
