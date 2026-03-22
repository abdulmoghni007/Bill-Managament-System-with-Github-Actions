import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-invoice-action-renderer',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="flex gap-2 items-center h-full">
      <button (click)="view()" class="px-2 py-1 text-xs font-medium text-indigo-600 bg-indigo-50 rounded hover:bg-indigo-100 border border-indigo-200">
        View
      </button>
      <button *ngIf="canCancel" (click)="cancel()" class="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 rounded hover:bg-red-100 border border-red-200">
        Cancel
      </button>
      <span *ngIf="isCancelled" class="text-xs text-gray-400 italic">Cancelled</span>
    </div>
  `,
    styles: []
})
export class InvoiceActionRendererComponent implements ICellRendererAngularComp {
    params: any;
    canCancel = false;
    isCancelled = false;

    constructor(private router: Router) { }

    agInit(params: ICellRendererParams): void {
        this.params = params;
        const status = params.data.status;
        this.isCancelled = status === 'cancelled';
        this.canCancel = !this.isCancelled;
    }

    refresh(params: ICellRendererParams): boolean {
        this.params = params;
        return true;
    }

    view() {
        if (this.params.data && this.params.data.id) {
            // Navigate using Router
            this.router.navigate(['/invoices', this.params.data.id]);
        }
    }

    cancel() {
        if (this.params.context && this.params.context.componentParent) {
            this.params.context.componentParent.cancelInvoice(this.params.data.id);
        }
    }
}
