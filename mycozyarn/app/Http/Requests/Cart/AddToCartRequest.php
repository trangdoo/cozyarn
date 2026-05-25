<?php

namespace App\Http\Requests\Cart;

use Illuminate\Foundation\Http\FormRequest;

class AddToCartRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'product_id' => 'required|integer|exists:products,id',
            'qty'        => 'nullable|integer|min:1|max:99',
            'variant'    => 'nullable|string|max:80',
            'size'       => 'nullable|string|max:30',
        ];
    }

    public function messages(): array
    {
        return [
            'product_id.required' => 'Thiếu sản phẩm.',
            'product_id.exists'   => 'Sản phẩm không tồn tại.',
            'qty.min'             => 'Số lượng tối thiểu là 1.',
            'qty.max'             => 'Số lượng tối đa là 99.',
        ];
    }
}
