import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-due-action-renderer',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="flex justify-center items-center h-full">
      <button (click)="settle()" 
        class="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors">
        Settle
      </button>
    </div>
  `,
    styles: []
})
export class DueActionRendererComponent implements ICellRendererAngularComp {
    params: any;

    agInit(params: ICellRendererParams): void {
        this.params = params;
    }

    refresh(params: ICellRendererParams): boolean {
        this.params = params;
        return true;
    }

    settle() {
        if (this.params.context && this.params.context.componentParent) {
            this.params.context.componentParent.openPaymentModal(this.params.data);
        }
    }
}
