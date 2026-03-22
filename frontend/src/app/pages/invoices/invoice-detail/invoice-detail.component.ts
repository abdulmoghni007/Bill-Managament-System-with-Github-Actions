import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { InvoiceService } from '../../../services/invoice.service';
import Swal from 'sweetalert2';

@Component({
    selector: 'app-invoice-detail',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './invoice-detail.component.html'
})
export class InvoiceDetailComponent implements OnInit {
    invoice: any = null;

    constructor(
        private route: ActivatedRoute,
        private invoiceService: InvoiceService
    ) { }

    ngOnInit() {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadInvoice(+id);
        }
    }

    loadInvoice(id: number) {
        this.invoiceService.getInvoice(id).subscribe({
            next: (res) => this.invoice = res,
            error: (err) => console.error(err)
        });
    }

    returnItem(item: any) {
        if (this.invoice.status === 'cancelled') {
            Swal.fire('Error', 'Cannot return items from a cancelled invoice.', 'error');
            return;
        }

        const maxReturn = item.quantity - (item.returned_quantity || 0);
        if (maxReturn <= 0) {
            Swal.fire('Info', 'All items already returned.', 'info');
            return;
        }

        // Calculate max possible refund (remaining quantity * unit price)
        // Note: This assumes simple logic. If discount was applied, actual paid amount might be less.
        // But for validation, unit price * qty is a safe upper bound for "value of goods".
        const maxRefundValue = maxReturn * item.price;

        const unitSymbol = item.unit?.symbol || 'pcs';

        Swal.fire({
            title: 'Return Item',
            html: `
                <div class="mb-4 text-left">
                    <label class="block text-sm font-medium text-gray-700">Quantity (Max: ${maxReturn} ${unitSymbol})</label>
                    <input id="swal-input1" class="swal2-input" type="number" min="0.001" max="${maxReturn}" step="0.001" value="1" placeholder="Qty">
                </div>
                <div class="text-left">
                    <label class="block text-sm font-medium text-gray-700">Refund Amount (Max: ₹${maxRefundValue})</label>
                    <input id="swal-input2" class="swal2-input" type="number" min="0" step="0.01" value="${item.price}" placeholder="Amount">
                    <p class="text-xs text-gray-500 mt-1">Adjust if you are refunding a different amount than the unit price.</p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Process Return',
            showLoaderOnConfirm: true,
            preConfirm: () => {
                const qtyInput = document.getElementById('swal-input1') as HTMLInputElement;
                const amtInput = document.getElementById('swal-input2') as HTMLInputElement;

                const returnQty = parseFloat(qtyInput.value);
                const refundAmount = parseFloat(amtInput.value);

                if (!returnQty || returnQty <= 0 || returnQty > maxReturn) {
                    Swal.showValidationMessage(`Invalid quantity (1-${maxReturn})`);
                    return false;
                }

                if (isNaN(refundAmount) || refundAmount < 0) {
                    Swal.showValidationMessage('Invalid refund amount');
                    return false;
                }

                return this.invoiceService.returnItem(this.invoice.id, item.id, returnQty, refundAmount).toPromise()
                    .catch(error => {
                        Swal.showValidationMessage(`Request failed: ${error.error?.message || error}`);
                    });
            },
            allowOutsideClick: () => !Swal.isLoading()
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Returned!',
                    text: 'Item returned and invoice updated successfully.',
                    icon: 'success'
                });
                this.loadInvoice(this.invoice.id);
            }
        });
    }

    printInvoice() {
        window.print();
    }
}
