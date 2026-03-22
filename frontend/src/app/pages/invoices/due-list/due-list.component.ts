import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvoiceService } from '../../../services/invoice.service';
import Swal from 'sweetalert2';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { DueActionRendererComponent } from '../../../components/due-action-renderer.component';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-due-list',
    standalone: true,
    imports: [CommonModule, FormsModule, AgGridAngular],
    templateUrl: './due-list.component.html'
})
export class DueListComponent implements OnInit {
    rowData: any[] = [];
    gridApi!: GridApi;
    isLoading = false;
    searchText = '';

    // Column Definitions
    colDefs: ColDef[] = [
        { field: 'invoice_number', headerName: 'Invoice #', sortable: true, filter: true, width: 140 },
        {
            field: 'created_at',
            headerName: 'Date',
            sortable: true,
            filter: 'agDateColumnFilter',
            filterParams: {
                maxNumConditions: 1,
                buttons: ['reset', 'apply'],
                comparator: (filterLocalDateAtMidnight: Date, cellValue: string) => {
                    const dateAsString = cellValue;
                    if (dateAsString == null) return -1;
                    const cellDate = new Date(dateAsString);
                    cellDate.setHours(0, 0, 0, 0);
                    if (filterLocalDateAtMidnight.getTime() === cellDate.getTime()) return 0;
                    if (cellDate < filterLocalDateAtMidnight) return -1;
                    if (cellDate > filterLocalDateAtMidnight) return 1;
                    return 0;
                }
            },
            valueFormatter: (params) => {
                if (!params.value) return '';
                return new Date(params.value).toLocaleDateString();
            },
            width: 120
        },
        { field: 'customer_name', headerName: 'Customer', sortable: true, filter: true, flex: 1 },
        {
            field: 'final_amount',
            headerName: 'Total Bill',
            sortable: true,
            filter: 'agNumberColumnFilter',
            type: 'rightAligned',
            valueFormatter: (params) => '₹' + (params.value ? params.value.toLocaleString('en-IN') : '0'),
            width: 120
        },
        {
            field: 'paid_amount',
            headerName: 'Paid',
            sortable: true,
            filter: 'agNumberColumnFilter',
            type: 'rightAligned',
            valueFormatter: (params) => '₹' + (params.value ? params.value.toLocaleString('en-IN') : '0'),
            width: 120,
            cellClass: 'text-green-600 font-medium'
        },
        {
            field: 'due_amount',
            headerName: 'Due Amount',
            sortable: true,
            filter: 'agNumberColumnFilter',
            type: 'rightAligned',
            valueFormatter: (params) => '₹' + (params.value ? params.value.toLocaleString('en-IN') : '0'),
            width: 120,
            cellClass: 'text-red-600 font-bold'
        },
        {
            field: 'status',
            headerName: 'Status',
            sortable: true,
            filter: true,
            width: 120,
            cellRenderer: (params: any) => {
                const status = params.value;
                let colorClass = 'bg-gray-100 text-gray-800';
                if (status === 'partial') colorClass = 'bg-yellow-100 text-yellow-800';
                else if (status === 'unpaid') colorClass = 'bg-red-100 text-red-800';

                return `<span class="px-2 py-1 rounded-full text-xs font-bold ${colorClass}" style="text-transform: capitalize;">${status}</span>`;
            }
        },
        {
            headerName: 'Action',
            cellRenderer: DueActionRendererComponent,
            width: 120,
            sortable: false,
            filter: false,
            cellStyle: { textAlign: 'center' }
        }
    ];

    defaultColDef: ColDef = {
        resizable: true,
        floatingFilter: true,
        flex: 1,
        minWidth: 120
    };

    context: any;

    constructor(private invoiceService: InvoiceService) {
        this.context = { componentParent: this };
    }

    ngOnInit(): void {
        this.loadDueInvoices();
    }

    onGridReady(params: GridReadyEvent) {
        this.gridApi = params.api;
    }

    onSearch() {
        if (this.gridApi) {
            this.gridApi.setGridOption('quickFilterText', this.searchText);
        }
    }

    loadDueInvoices() {
        this.isLoading = true;
        // Fetch ALL DUE invoices
        this.invoiceService.getInvoices(1, { per_page: -1, due_gt_zero: true }).subscribe({
            next: (res) => {
                this.rowData = Array.isArray(res) ? res : res.data;
                this.isLoading = false;
            },
            error: (err) => {
                console.error(err);
                this.isLoading = false;
            }
        });
    }

    openPaymentModal(invoice: any) {
        Swal.fire({
            title: `Settle Payment for #${invoice.invoice_number}`,
            html: `
        <div class="text-left mb-4">
          <p><strong>Customer:</strong> ${invoice.customer_name}</p>
          <p><strong>Total Due:</strong> <span class="text-red-500 font-bold">₹${invoice.due_amount}</span></p>
        </div>
        <input type="number" id="pay-amount" class="swal2-input" placeholder="Enter Amount" value="${invoice.due_amount}" max="${invoice.due_amount}">
        <select id="pay-method" class="swal2-select w-full">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="online">Online</option>
        </select>
        <input type="text" id="pay-notes" class="swal2-input" placeholder="Notes (Optional)">
      `,
            showCancelButton: true,
            confirmButtonText: 'Record Payment',
            preConfirm: () => {
                const amount = (document.getElementById('pay-amount') as HTMLInputElement).value;
                const method = (document.getElementById('pay-method') as HTMLSelectElement).value;
                const notes = (document.getElementById('pay-notes') as HTMLInputElement).value;

                if (!amount || parseFloat(amount) <= 0) {
                    Swal.showValidationMessage('Please enter a valid amount');
                }
                if (parseFloat(amount) > parseFloat(invoice.due_amount)) {
                    Swal.showValidationMessage('Amount exceeds due amount');
                }

                return { amount: parseFloat(amount), payment_method: method, notes: notes };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                this.processPayment(invoice.id, result.value);
            }
        });
    }

    processPayment(invoiceId: number, data: any) {
        this.invoiceService.addPayment(invoiceId, data).subscribe({
            next: (res) => {
                Swal.fire('Success', 'Payment recorded successfully', 'success');
                this.loadDueInvoices(); // Refresh list
            },
            error: (err) => {
                Swal.fire('Error', err.error?.message || 'Failed to record payment', 'error');
            }
        });
    }
}
