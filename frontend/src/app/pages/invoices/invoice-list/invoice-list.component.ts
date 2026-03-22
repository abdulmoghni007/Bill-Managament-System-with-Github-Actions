import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { InvoiceService } from '../../../services/invoice.service';
import Swal from 'sweetalert2';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { InvoiceActionRendererComponent } from '../../../components/invoice-action-renderer.component';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-invoice-list',
    standalone: true,
    imports: [CommonModule, RouterModule, AgGridAngular, FormsModule],
    templateUrl: './invoice-list.component.html'
})
export class InvoiceListComponent implements OnInit {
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
            headerName: 'Total',
            sortable: true,
            filter: 'agNumberColumnFilter',
            type: 'rightAligned',
            valueFormatter: (params) => '₹' + (params.value ? params.value.toLocaleString('en-IN') : '0'),
            width: 120
        },
        { field: 'payment_method', headerName: 'Method', sortable: true, filter: true, width: 100, cellStyle: { textTransform: 'capitalize' } },
        {
            field: 'status',
            headerName: 'Status',
            sortable: true,
            filter: true,
            width: 120,
            cellRenderer: (params: any) => {
                const status = params.value;
                let colorClass = 'bg-gray-100 text-gray-800';
                if (status === 'paid') colorClass = 'bg-green-100 text-green-800';
                else if (status === 'unpaid') colorClass = 'bg-red-100 text-red-800';
                else if (status === 'partial') colorClass = 'bg-yellow-100 text-yellow-800';
                else if (status === 'cancelled') colorClass = 'bg-gray-100 text-gray-500';

                return `<span class="px-2 py-1 rounded-full text-xs font-bold ${colorClass}" style="text-transform: capitalize;">${status}</span>`;
            }
        },
        {
            headerName: 'Actions',
            cellRenderer: InvoiceActionRendererComponent,
            width: 180,
            sortable: false,
            filter: false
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
        this.loadInvoices();
    }

    onGridReady(params: GridReadyEvent) {
        this.gridApi = params.api;
        this.gridApi.sizeColumnsToFit();
    }

    @HostListener('window:resize')
    onResize() {
        if (this.gridApi) {
            this.gridApi.sizeColumnsToFit();
        }
    }

    onSearch() {
        if (this.gridApi) {
            this.gridApi.setGridOption('quickFilterText', this.searchText);
        }
    }

    loadInvoices() {
        this.isLoading = true;
        this.invoiceService.getInvoices(1, { per_page: -1 }).subscribe({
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

    cancelInvoice(id: number) {
        Swal.fire({
            title: 'Are you sure?',
            text: "Do you want to cancel this invoice? Stock will be reverted.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, cancel it!'
        }).then((result) => {
            if (result.isConfirmed) {
                this.invoiceService.cancelInvoice(id).subscribe({
                    next: () => {
                        Swal.fire('Cancelled!', 'Invoice has been cancelled.', 'success');
                        this.loadInvoices();
                    },
                    error: (err) => {
                        Swal.fire('Error', err.error?.message || 'Failed to cancel invoice', 'error');
                    }
                });
            }
        });
    }
}
