import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import { env } from '../config/env';

async function seed(): Promise<void> {
  const conn = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
  });

  try {
    const adminHash = await bcrypt.hash('admin123456', 12);
    const userHash = await bcrypt.hash('user123456', 12);

    await conn.execute(
      `INSERT INTO users (name, email, password, role, status, phone)
       VALUES (?, ?, ?, 'admin', 'active', '0901234567')
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      ['CozyYarn Admin', 'admin@cozyarn.vn', adminHash],
    );

    await conn.execute(
      `INSERT INTO users (name, email, password, role, status, phone, address)
       VALUES (?, ?, ?, 'user', 'active', '0987654321', 'Quận 1, TP. Hồ Chí Minh')
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      ['Nguyễn Minh Anh', 'khachhang@cozyarn.vn', userHash],
    );

    const categories = [
      ['Len Sợi Tự Nhiên', 'len-soi', 'Len milk cotton, len merino mềm mịn an toàn.', 'Bán chạy', '/images/1.jpg'],
      ['Kim Đan & Kim Móc', 'kim-moc', 'Kim móc cán silicone công thái học.', 'Dụng cụ', '/images/3.jpg'],
      ['Bộ Kit DIY', 'kit-diy', 'Set đầy đủ len, kim, bông nhồi và chart.', 'Mới bắt đầu', '/images/4.jpg'],
      ['Phụ Kiện Handmade', 'phu-kien', 'Mắt thú an toàn, cúc gỗ, tag da.', 'Phụ kiện', '/images/2.jpg'],
    ];

    for (const [name, slug, description, tag, image] of categories) {
      await conn.execute(
        `INSERT INTO categories (name, slug, description, tag, image)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), tag = VALUES(tag), image = VALUES(image)`,
        [name, slug, description, tag, image],
      );
    }

    const [catRows] = await conn.query<mysql.RowDataPacket[]>('SELECT id, slug FROM categories');
    const catMap = new Map<string, number>(catRows.map((r) => [String(r.slug), Number(r.id)]));

    const products = [
      {
        cat: 'len-soi',
        name: 'Len Milk Cotton 125g Mềm Mịn',
        slug: 'len-milk-cotton-125g',
        shortDesc: 'Sợi 2.5mm mềm êm, không xù, phù hợp móc thú bông và khăn.',
        desc: 'Len Milk Cotton 125g gồm 80% cotton sữa và 20% sợi cashmere nhân tạo, giữ form tốt.',
        price: 35000,
        oldPrice: 42000,
        stock: 120,
        unit: 'cuộn',
        tag: 'Bestseller',
        variants: [
          { label: 'Kem sữa', color: '#F5EFE6', stock: 45 },
          { label: 'Hồng phấn', color: '#F2C6C2', stock: 35 },
          { label: 'Xanh bơ', color: '#B5C99A', stock: 40 },
        ],
        sizes: ['125g'],
        features: ['Sợi 2.5mm dễ móc', 'An toàn cho da bé', '48 màu pastel'],
      },
      {
        cat: 'len-soi',
        name: 'Len Merino Wool 100% Cao Cấp',
        slug: 'len-merino-wool-cao-cap',
        shortDesc: 'Len lông cừu Merino tự nhiên giữ ấm vượt trội, nhẹ và thoáng khí.',
        desc: 'Dòng len Merino 100% nhập khẩu, thích hợp đan khăn choàng và áo cardigan.',
        price: 135000,
        oldPrice: 155000,
        stock: 48,
        unit: 'cuộn',
        tag: 'Premium',
        variants: [
          { label: 'Nâu hạt dẻ', color: '#8D6E63', stock: 20 },
          { label: 'Xám tro', color: '#9E9E9E', stock: 28 },
        ],
        sizes: ['50g', '100g'],
        features: ['100% Merino tự nhiên', 'Không gây ngứa', 'Giữ nhiệt tốt'],
      },
      {
        cat: 'kim-moc',
        name: 'Bộ Kim Móc Cán Silicone Ergonomic (9 Size)',
        slug: 'bo-kim-moc-can-silicone-9-size',
        shortDesc: 'Đầu kim nhôm mạ trơn mượt từ 2.0mm đến 6.0mm, cán cầm êm.',
        desc: 'Bộ 9 cây kim móc cán silicone thiết kế công thái học giảm mỏi cổ tay.',
        price: 165000,
        oldPrice: 190000,
        stock: 35,
        unit: 'bộ',
        tag: 'Hot',
        variants: [{ label: 'Pastel Mix', color: '#E8B4A0', stock: 35 }],
        sizes: ['2.0mm - 6.0mm'],
        features: ['9 kích cỡ thông dụng', 'Tặng túi vải canvas', 'Đầu kim chống tưa'],
      },
      {
        cat: 'kit-diy',
        name: 'Kit DIY Móc Gấu Bông Cozy Bear',
        slug: 'kit-diy-moc-gau-bong-cozy-bear',
        shortDesc: 'Đầy đủ len milk cotton, kim móc 3.0mm, bông nhồi và video hướng dẫn.',
        desc: 'Bộ kit dành cho người mới bắt đầu kèm chart tiếng Việt và QR video chi tiết.',
        price: 189000,
        oldPrice: 220000,
        stock: 60,
        unit: 'bộ',
        tag: 'Newbie',
        variants: [
          { label: 'Gấu Nâu Trà Sữa', color: '#C69C6D', stock: 35 },
          { label: 'Gấu Kem Vanilla', color: '#F3E5AB', stock: 25 },
        ],
        sizes: ['Cao ~18cm'],
        features: ['Đầy đủ nguyên liệu', 'Video tiếng Việt', 'Quà tặng ý nghĩa'],
      },
    ];

    for (let idx = 0; idx < products.length; idx++) {
      const p = products[idx];
      const thumb = `/images/${(idx % 6) + 1}.jpg`;
      await conn.execute(
        `INSERT INTO products
          (category_id, name, slug, short_desc, description, price, old_price, stock_quantity, unit, tag, thumbnail, variants, sizes, features, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
         ON DUPLICATE KEY UPDATE price = VALUES(price), stock_quantity = VALUES(stock_quantity), thumbnail = VALUES(thumbnail)`,
        [
          catMap.get(p.cat) ?? null,
          p.name,
          p.slug,
          p.shortDesc,
          p.desc,
          p.price,
          p.oldPrice,
          p.stock,
          p.unit,
          p.tag,
          thumb,
          JSON.stringify(p.variants),
          JSON.stringify(p.sizes),
          JSON.stringify(p.features),
        ],
      );
    }

    await conn.execute(
      `INSERT INTO coupons (code, type, \`value\`, min_order, max_uses, active)
       VALUES ('COZY10', 'percent', 10, 100000, 100, 1), ('FREESHIP25', 'fixed', 25000, 0, 200, 1)
       ON DUPLICATE KEY UPDATE active = VALUES(active)`,
    );

    await conn.execute(
      `INSERT INTO blog_categories (slug, name, color)
       VALUES ('huong-dan', 'Hướng dẫn đan móc', '#c06c52'), ('meo-hay', 'Mẹo chọn len', '#2d8a6e')
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    );

    await conn.execute(
      `INSERT INTO blog_posts (slug, title, excerpt, category_slug, author, read_time, featured, tags, sections, status)
       VALUES (?, ?, ?, 'huong-dan', 'CozyYarn Studio', 5, 1, ?, ?, 'published')
       ON DUPLICATE KEY UPDATE title = VALUES(title)`,
      [
        'cach-chon-len-cho-nguoi-moi-bat-dau',
        'Cách chọn len và kim móc chuẩn cho người mới bắt đầu',
        'Bí quyết chọn cỡ sợi, len Milk Cotton và size kim móc cho sản phẩm đầu tay.',
        JSON.stringify(['newbie', 'milk-cotton', 'kim-moc']),
        JSON.stringify([
          {
            heading: '1. Ưu tiên sợi 2.5mm - 3.0mm',
            body: 'Len Milk Cotton 125g sợi tròn đều, dễ nhìn mũi và ít tách sợi.',
          },
        ]),
      ],
    );

    await conn.execute(
      `INSERT INTO knowledge_documents (type, slug, locale, title, content_md)
       VALUES
        ('policy', 'doi-tra', 'vi', 'Chính sách đổi trả CozyYarn', 'Đổi trả miễn phí trong 7 ngày nếu sản phẩm lỗi NSX hoặc giao sai màu.'),
        ('policy', 'van-chuyen', 'vi', 'Chính sách vận chuyển', 'Phí ship 25.000 ₫. Miễn phí vận chuyển cho đơn từ 500.000 ₫ hoặc từ 10 sản phẩm.'),
        ('faq', 'thanh-toan-vietqr', 'vi', 'Thanh toán VietQR xác nhận bao lâu?', 'Hệ thống SePay tự động đối soát đúng số tiền và nội dung DH{id} trong 5–15 giây.')
       ON DUPLICATE KEY UPDATE title = VALUES(title), content_md = VALUES(content_md)`,
    );

    await conn.execute(
      `INSERT INTO app_settings (\`group\`, \`key\`, \`value\`)
       VALUES ('appearance', 'active_theme', '"cozy"')
       ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`)`,
    );

    console.log('Seed CozyYarn V3 (Raw SQL) completed successfully.');
  } finally {
    await conn.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
