<?php

namespace App\Services\Agent\Tools;

use App\Models\Product;
use App\Services\Agent\AgentContext;
use App\Services\ProductService;

class DeleteProductTool implements AgentTool
{
    use HasToolScopes;

    protected function scopes(): array
    {
        return ['admin'];
    }

    public function __construct(private readonly ProductService $products) {}

    public function name(): string
    {
        return 'delete_product';
    }

    public function description(): string
    {
        return 'Admin xóa sản phẩm theo slug hoặc id.';
    }

    public function parameters(): array
    {
        return [
            'type'       => 'object',
            'properties' => [
                'slug'       => ['type' => 'string'],
                'product_id' => ['type' => 'integer'],
                'confirmed'  => ['type' => 'boolean', 'description' => 'Admin xác nhận xóa'],
            ],
            'required'   => ['confirmed'],
        ];
    }

    public function adminOnly(): bool
    {
        return true;
    }

    public function execute(array $args, AgentContext $ctx): array
    {
        if (!$ctx->isAdmin()) {
            return ['ok' => false, 'error' => 'Chỉ admin mới xóa được sản phẩm.'];
        }

        if (empty($args['confirmed'])) {
            return ['ok' => false, 'error' => 'Cần xác nhận rõ ràng (confirmed=true) trước khi xóa sản phẩm.'];
        }

        $product = null;
        if (!empty($args['product_id'])) {
            $product = Product::find((int) $args['product_id']);
        } elseif (!empty($args['slug'])) {
            $product = Product::where('slug', trim((string) $args['slug']))->first();
        }

        if (!$product) {
            return ['ok' => false, 'error' => 'Không tìm thấy sản phẩm. Cung cấp slug hoặc product_id.'];
        }

        $name = $product->name;
        $slug = $product->slug;
        $this->products->delete($product);

        return [
            'ok'   => true,
            'data' => [
                'deleted' => true,
                'name'    => $name,
                'slug'    => $slug,
            ],
        ];
    }
}
