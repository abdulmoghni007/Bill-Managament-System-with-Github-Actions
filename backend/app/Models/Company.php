<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Company extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'email',
        'phone',
        'address',
        'logo',
        'invoice_prefix',
        'invoice_starting_number',
        'last_invoice_sequence',
        'terms_and_conditions',
        'footer_notes',
        'gst_number'
    ];

    public function shops()
    {
        return $this->hasMany(Shop::class);
    }

    public function users()
    {
        return $this->hasMany(User::class);
    }
}
