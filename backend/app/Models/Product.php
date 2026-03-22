<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'category_id',
        'name',
        'description',
        'price',
        'quantity',
        'unit', // Keeping for backward compatibility or direct symbol storage
        'unit_id', // New FK
        'sku',
        'alert_quantity',
        'image',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'quantity' => 'float',
        'alert_quantity' => 'integer'
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function unitRel()
    {
        return $this->belongsTo(Unit::class, 'unit_id');
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
