<?php

namespace App\Services\Agent\Tools;

use App\Services\Agent\AgentContext;
use App\Services\ProductService;

class CreateProductTool implements AgentTool
{
    use HasToolScopes;

    protected function scopes(): array
    {
        return ['admin'];
    }

    public function __construct(private readonly ProductService $products) {}

    public function name(): string
    {
        return 'create_product';
    }

    public function description(): string
    {
        return 'Admin thêm sản phẩm mới vào database.';
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'name'          => ['type' => 'string'],
                'category_slug' => ['type' => 'string'],
                'price'         => ['type' => 'integer'],
                'quantity'      => ['type' => 'integer'],
                'shortDesc'     => ['type' => 'string'],
                'desc'          => ['type' => 'string'],
                'unit'          => ['type' => 'string'],
                'image'         => ['type' => 'string'],
                'tag'           => ['type' => 'string'],
                'status'        => ['type' => 'string'],
                'confirmed'     => ['type' => 'boolean', 'description' => 'Admin xác nhận tạo SP'],
            ],
            'required'   => ['name', 'category_slug', 'price', 'quantity', 'confirmed'],
        ];
    }

    public function adminOnly(): bool
    {
        return true;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        if (!$ctx->isAdmin()) {
            return ['ok' => false, 'error' => 'Chỉ admin mới thêm được sản phẩm.'];
        }

        if (empty($args['confirmed'])) {
            return ['ok' => false, 'error' => 'Cần admin xác nhận (confirmed=true) trước khi tạo sản phẩm.'];
        }

        $price = (int) ($args['price'] ?? 0);
        $qty   = (int) ($args['quantity'] ?? 0);
        if ($price < 1000 || $price > 100_000_000) {
            return ['ok' => false, 'error' => 'Giá phải từ 1.000 đến 100.000.000 ₫.'];
        }
        if ($qty < 0 || $qty > 100_000) {
            return ['ok' => false, 'error' => 'Số lượng tồn phải từ 0 đến 100.000.'];
        }

        $name = trim((string) ($args['name'] ?? ''));
        $cat  = trim((string) ($args['category_slug'] ?? ''));
        if ($name === '' || $cat === '') {
            return ['ok' => false, 'error' => 'Cần tên sản phẩm và category_slug (vd: len-soi).'];
        }

        try {
            $product = $this->products->create([
                'name'          => $name,
                'category_slug' => $cat,
                'price'         => (int) ($args['price'] ?? 0),
                'quantity'      => (int) ($args['quantity'] ?? 0),
                'shortDesc'     => (string) ($args['shortDesc'] ?? $args['short_desc'] ?? mb_substr($name, 0, 120)),
                'desc'          => (string) ($args['desc'] ?? $args['description'] ?? ''),
                'unit'          => (string) ($args['unit'] ?? 'cuộn'),
                'image'         => (string) ($args['image'] ?? '/images/1.jpg'),
                'tag'           => (string) ($args['tag'] ?? ''),
                'status'        => (string) ($args['status'] ?? 'active'),
            ]);

            $product->load('category');
            $categorySlug = $product->category?->slug ?? $cat;

            return [
                'ok'   => true,
                'data' => [
                    'id'       => $product->id,
                    'name'     => $product->name,
                    'slug'     => $product->slug,
                    'category' => $categorySlug,
                    'price'    => (int) $product->price,
                    'url'      => "/admin/san-pham/{$categorySlug}/{$product->slug}/chi-tiet",
                ],
            ];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }
}
