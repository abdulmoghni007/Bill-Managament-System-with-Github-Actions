import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // Required for ngModel
import { Router } from '@angular/router';
import { ProductService, Product } from '../../../services/product.service';
import { UnitService, Unit } from '../../../services/unit.service';
import { InvoiceService } from '../../../services/invoice.service';
import Swal from 'sweetalert2';

interface CartItem {
    product: Product;
    quantity: number;
    unit_id: number;
    unit_symbol?: string; // For display
    unit_price: number;
    total: number;
}

@Component({
    selector: 'app-invoice-create',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './invoice-create.component.html'
})
export class InvoiceCreateComponent implements OnInit {
    products: Product[] = [];
    filteredProducts: Product[] = [];
    cart: CartItem[] = [];
    units: Unit[] = [];

    customerName: string = '';
    customerPhone: string = '';
    searchTerm: string = '';

    isProcessing = false;

    constructor(
        private productService: ProductService,
        private invoiceService: InvoiceService,
        private unitService: UnitService,
        private router: Router
    ) { }

    ngOnInit() {
        this.loadProducts();
        this.loadUnits();
    }

    loadProducts() {
        this.productService.getProducts(1, 100).subscribe({
            next: (res) => {
                this.products = res.data;
                this.filteredProducts = res.data;
            },
            error: (err) => console.error(err)
        });
    }

    loadUnits() {
        this.unitService.getUnits().subscribe(units => this.units = units);
    }

    // Filter on search
    ngDoCheck() {
        if (this.searchTerm) {
            this.filteredProducts = this.products.filter(p =>
                p.name.toLowerCase().includes(this.searchTerm.toLowerCase())
            );
        } else {
            this.filteredProducts = this.products;
        }
    }

    addToCart(product: Product) {
        if (product.quantity && product.quantity <= 0) return;

        // Determine if product has units
        const productUnitId = product.unit_id;
        const productUnit = this.units.find(u => u.id === productUnitId);

        if (!productUnit) {
            // Fallback for legacy or pcs
            this.processAddToCart(product, 1, productUnitId || 0, 'pcs');
            return;
        }

        const isStandardUnit = productUnit.symbol === 'pcs';

        if (!isStandardUnit) {
            // Filter compatible units (same type)
            const compatibleUnits = this.units.filter(u => u.type === productUnit.type);

            // Build options for Swal
            const unitOptions = compatibleUnits.map(u =>
                `<option value="${u.id}" ${u.id === productUnitId ? 'selected' : ''}>${u.symbol}</option>`
            ).join('');

            Swal.fire({
                title: `Add ${product.name}`,
                html: `
                    <div class="flex flex-col gap-3">
                        <label class="text-left text-sm font-medium text-gray-700">Quantity</label>
                        <input id="swal-qty" type="number" 
                            step="${isStandardUnit ? '1' : '0.001'}" 
                            min="${isStandardUnit ? '1' : '0.001'}" 
                            class="swal2-input m-0 w-full" value="1">
                        
                        <label class="text-left text-sm font-medium text-gray-700 mt-2">Unit</label>
                        <select id="swal-unit" class="swal2-select m-0 w-full" style="display:flex;">
                            ${unitOptions}
                        </select>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: 'Add to Cart',
                preConfirm: () => {
                    const qty = (document.getElementById('swal-qty') as HTMLInputElement).value;
                    const unitId = (document.getElementById('swal-unit') as HTMLSelectElement).value;
                    return { qty: parseFloat(qty), unitId: parseInt(unitId) };
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    const { qty, unitId } = result.value;
                    const selectedUnit = this.units.find(u => u.id === unitId);
                    if (qty > 0 && selectedUnit) {
                        this.processAddToCart(product, qty, unitId, selectedUnit.symbol);
                    }
                }
            });
        } else {
            // For pieces, just add 1 default, base unit
            this.processAddToCart(product, 1, productUnit.id, 'pcs');
        }
    }

    processAddToCart(product: Product, qtyToAdd: number, unitId: number, unitSymbol: string) {
        // Note: Stock check here is tricky because we need conversion if unitId != product.unit_id
        // We will skip complex client-side validation for now and let backend handle strict check?
        // OR implement simple client side check.
        // Let's implement rough check if unit matches.

        if (product.unit_id === unitId) {
            const existingItem = this.cart.find(item => item.product.id === product.id && item.unit_id === unitId);
            const currentQty = existingItem ? existingItem.quantity : 0;
            if (currentQty + qtyToAdd > (product.quantity || 0)) {
                Swal.fire('Stock Limit', 'Insufficient stock available!', 'warning');
                return;
            }
        }
        // If units differ, logic is complex (need conversion factors). 
        // We'll rely on backend 400 error for now to be safe and save time.

        const existingItem = this.cart.find(item => item.product.id === product.id && item.unit_id === unitId);

        // Price Calculation Logic
        // Product Price is per Base Unit.
        // If items are same unit, price is same.
        // If different unit, we need to adjust price? 
        // Wait, if I sell 500g, and price is $10/kg.
        // Backend stores `price` as product price ($10).
        // Backend calculates `total` as $5.
        // Frontend cart needs to show estimated total.

        // We need conversion factor to calculate estimated price in cart.
        let estimatedPrice = product.price;
        if (product.unit_id !== unitId) {
            const productUnit = this.units.find(u => u.id === product.unit_id);
            const saleUnit = this.units.find(u => u.id === unitId);
            if (productUnit && saleUnit) {
                const ratio = saleUnit.conversion_factor / productUnit.conversion_factor;
                // Effective Price per Sale Unit = ProductPrice * Ratio?
                // No. Price of 1 SaleUnit = ProductPrice * Ratio.
                // E.g. 1g = $10 * 0.001 = $0.01.
                estimatedPrice = product.price * ratio;
            }
        }

        if (existingItem) {
            existingItem.quantity += qtyToAdd;
            this.updateItemTotal(existingItem);
        } else {
            this.cart.push({
                product: product,
                quantity: qtyToAdd,
                unit_id: unitId,
                unit_symbol: unitSymbol,
                unit_price: estimatedPrice,
                total: qtyToAdd * estimatedPrice
            });
        }
    }

    updateItemTotal(item: CartItem) {
        // Round if pieces
        if (item.unit_symbol === 'pcs') {
            item.quantity = Math.floor(item.quantity);
            if (item.quantity < 1) item.quantity = 1;
        }

        if (item.quantity < 0.001) item.quantity = 0.001;

        item.total = item.quantity * item.unit_price;
    }

    removeFromCart(item: CartItem) {
        const index = this.cart.indexOf(item);
        if (index > -1) {
            this.cart.splice(index, 1);
        }
    }

    get subtotal() {
        return this.cart.reduce((sum, item) => sum + item.total, 0);
    }

    // Manual Discount Logic
    discount: number = 0;

    // Advanced Fields
    customerGstNumber: string = '';
    paymentMethod: string = 'cash';
    paidAmount: number | null = null; // If null, assume full payment

    calculateTotal() {
        // Trigger re-calc logic if needed
        if (this.discount > this.subtotal) {
            this.discount = this.subtotal;
        }
        // Auto-update paid amount if it was full? 
        // Better leave it, or set default to total if not modified?
        if (this.paidAmount === null) {
            // this.paidAmount = this.total; // Don't auto-set, handle in getter or UI placeholder
        }
    }

    get total() {
        return Math.max(0, this.subtotal - this.discount);
    }

    get pendingDue() {
        const paid = this.paidAmount ?? this.total;
        return Math.max(0, this.total - paid);
    }

    checkout() {
        if (this.cart.length === 0) return;

        this.isProcessing = true;

        const finalPaid = this.paidAmount ?? 0;

        const invoiceData = {
            customer_name: this.customerName,
            customer_phone: this.customerPhone,
            customer_gst_number: this.customerGstNumber,
            discount: this.discount,
            items: this.cart.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
                unit_id: item.unit_id
            })),
            payment_method: this.paymentMethod,
            paid_amount: finalPaid
        };

        this.invoiceService.createInvoice(invoiceData).subscribe({
            next: (res) => {
                // Success
                Swal.fire({
                    title: 'Success!',
                    text: 'Invoice Created Successfully!',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    this.router.navigate(['/invoices']);
                });
            },
            error: (err) => {
                console.error(err);
                Swal.fire({
                    title: 'Error!',
                    text: err.error?.message || 'Failed to create invoice',
                    icon: 'error'
                });
                this.isProcessing = false;
            }
        });
    }
}
