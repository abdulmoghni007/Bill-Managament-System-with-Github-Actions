<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Unit extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'symbol',
        'type',
        'conversion_factor',
        'is_base'
    ];

    protected $casts = [
        'conversion_factor' => 'decimal:4',
        'is_base' => 'boolean'
    ];

    public function products()
    {
        return $this->hasMany(Product::class);
    }

    public function invoiceItems()
    {
        return $this->hasMany(InvoiceItem::class);
    }
}
