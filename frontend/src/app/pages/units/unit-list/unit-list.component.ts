import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UnitService, Unit } from '../../../services/unit.service';
import Swal from 'sweetalert2';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-unit-list',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './unit-list.component.html'
})
export class UnitListComponent implements OnInit {
    units: Unit[] = [];
    loading = true;

    constructor(private unitService: UnitService) { }

    ngOnInit() {
        this.loadUnits();
    }

    loadUnits() {
        this.loading = true;
        this.unitService.getUnits().subscribe({
            next: (data) => {
                this.units = data;
                this.loading = false;
            },
            error: (err) => {
                console.error(err);
                this.loading = false;
            }
        });
    }

    deleteUnit(id: number) {
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!'
        }).then((result) => {
            if (result.isConfirmed) {
                this.unitService.deleteUnit(id).subscribe({
                    next: () => {
                        Swal.fire('Deleted!', 'Unit has been deleted.', 'success');
                        this.loadUnits();
                    },
                    error: (err) => {
                        Swal.fire('Error', err.error?.message || 'Failed to delete unit.', 'error');
                    }
                });
            }
        });
    }
}
