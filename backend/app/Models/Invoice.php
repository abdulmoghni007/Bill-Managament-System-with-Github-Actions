<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'shop_id',
        'user_id',
        'customer_name',
        'customer_phone',
        'total_amount',
        'discount',
        'tax',
        'final_amount',
        'payment_method',
        'status',
        'invoice_number',
        'customer_gst_number',
        'paid_amount',
        'due_amount',
        'due_date'
    ];

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments()
    {
        return $this->hasMany(InvoicePayment::class)->latest();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
