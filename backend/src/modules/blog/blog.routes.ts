import { Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../database/pool';
import { requireAuth } from '../../middleware/auth';
import { NotFoundError } from '../../shared/errors';

function parseJson(val: unknown) {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  }
  return val ?? null;
}

export function createBlogRouter(): Router {
  const router = Router();

  router.get('/categories', async (_req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id, slug, name, color FROM blog_categories ORDER BY name ASC',
      );
      res.json(rows.map((r) => ({ id: String(r.id), slug: r.slug, name: r.name, color: r.color })));
    } catch (err) {
      next(err);
    }
  });

  router.get('/posts', async (req, res, next) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const where = category ? "WHERE status = 'published' AND category_slug = ?" : "WHERE status = 'published'";
      const params = category ? [category] : [];

      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT p.*, (SELECT COUNT(*) FROM blog_likes bl WHERE bl.blog_post_id = p.id) AS likes_count
         FROM blog_posts p
         ${where}
         ORDER BY p.featured DESC, p.created_at DESC
         LIMIT 20`,
        params,
      );

      res.json(
        rows.map((p) => ({
          id: String(p.id),
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          cover: p.cover,
          categorySlug: p.category_slug,
          author: p.author,
          readTime: Number(p.read_time),
          featured: Boolean(p.featured),
          tags: parseJson(p.tags),
          sections: parseJson(p.sections),
          likesCount: Number(p.likes_count ?? 0),
        })),
      );
    } catch (err) {
      next(err);
    }
  });

  router.get('/posts/:slug', async (req, res, next) => {
    try {
      const [rows] = await getPool().execute<RowDataPacket[]>(
        `SELECT p.*, (SELECT COUNT(*) FROM blog_likes bl WHERE bl.blog_post_id = p.id) AS likes_count
         FROM blog_posts p
         WHERE p.slug = ? AND p.status = 'published'
         LIMIT 1`,
        [req.params.slug],
      );
      const p = rows[0];
      if (!p) throw new NotFoundError('Không tìm thấy bài viết.');

      res.json({
        id: String(p.id),
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        cover: p.cover,
        categorySlug: p.category_slug,
        author: p.author,
        readTime: Number(p.read_time),
        featured: Boolean(p.featured),
        tags: parseJson(p.tags),
        sections: parseJson(p.sections),
        likesCount: Number(p.likes_count ?? 0),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/posts/:slug/like', requireAuth, async (req, res, next) => {
    try {
      const [pRows] = await getPool().execute<RowDataPacket[]>(
        'SELECT id FROM blog_posts WHERE slug = ? LIMIT 1',
        [req.params.slug],
      );
      if (!pRows[0]) throw new NotFoundError('Không tìm thấy bài viết.');
      const postId = String(pRows[0].id);

      const [existing] = await getPool().execute<RowDataPacket[]>(
        'SELECT id FROM blog_likes WHERE user_id = ? AND blog_post_id = ? LIMIT 1',
        [req.user!.id, postId],
      );
      let liked = false;
      if (existing[0]) {
        await getPool().execute('DELETE FROM blog_likes WHERE id = ?', [existing[0].id]);
      } else {
        await getPool().execute('INSERT INTO blog_likes (user_id, blog_post_id) VALUES (?, ?)', [
          req.user!.id,
          postId,
        ]);
        liked = true;
      }

      const [countRows] = await getPool().execute<RowDataPacket[]>(
        'SELECT COUNT(*) AS cnt FROM blog_likes WHERE blog_post_id = ?',
        [postId],
      );
      res.json({ liked, totalLikes: Number(countRows[0]?.cnt ?? 0) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
