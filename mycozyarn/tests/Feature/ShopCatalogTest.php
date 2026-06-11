<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShopCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_shop_index_loads_from_database(): void
    {
        $this->seed();

        $response = $this->get(route('shop.index'));
        $response->assertOk();
        $response->assertSee(Category::first()->name, false);
    }

    public function test_authenticated_user_can_view_cart(): void
    {
        $this->seed();
        $user = User::where('email', 'user@cozyyarn.vn')->first();

        $response = $this->actingAs($user)->get(route('cart.index'));
        $response->assertOk();
    }

    public function test_blog_index_loads_from_database(): void
    {
        $this->seed();

        $response = $this->get(route('blog.index'));
        $response->assertOk();
        $response->assertSee('Bắt đầu với móc len', false);
    }
}
