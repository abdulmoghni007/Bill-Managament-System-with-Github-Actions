import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { UnitService, Unit } from '../../../services/unit.service';
import Swal from 'sweetalert2';

@Component({
    selector: 'app-unit-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './unit-form.component.html'
})
export class UnitFormComponent implements OnInit {
    unitForm: FormGroup;
    isEditMode = false;
    unitId: number | null = null;
    isSubmitting = false;

    constructor(
        private fb: FormBuilder,
        private unitService: UnitService,
        private route: ActivatedRoute,
        private router: Router
    ) {
        this.unitForm = this.fb.group({
            name: ['', Validators.required],
            symbol: ['', Validators.required],
            type: ['weight', Validators.required],
            conversion_factor: [1, [Validators.required, Validators.min(0.0001)]],
            is_base: [false]
        });
    }

    ngOnInit() {
        this.unitId = Number(this.route.snapshot.paramMap.get('id'));
        if (this.unitId) {
            this.isEditMode = true;
            this.loadUnit(this.unitId);
        }
    }

    loadUnit(id: number) {
        this.unitService.getUnits().subscribe(units => {
            const unit = units.find(u => u.id === id);
            if (unit) {
                this.unitForm.patchValue(unit);
            }
        });
    }

    onSubmit() {
        if (this.unitForm.invalid) return;

        this.isSubmitting = true;
        const unitData: Unit = this.unitForm.value;

        if (this.isEditMode && this.unitId) {
            this.unitService.updateUnit(this.unitId, unitData).subscribe({
                next: () => {
                    Swal.fire('Success', 'Unit updated successfully', 'success');
                    this.router.navigate(['/units']);
                },
                error: (err) => {
                    Swal.fire('Error', err.error?.message || 'Update failed', 'error');
                    this.isSubmitting = false;
                }
            });
        } else {
            this.unitService.createUnit(unitData).subscribe({
                next: () => {
                    Swal.fire('Success', 'Unit created successfully', 'success');
                    this.router.navigate(['/units']);
                },
                error: (err) => {
                    Swal.fire('Error', err.error?.message || 'Creation failed', 'error');
                    this.isSubmitting = false;
                }
            });
        }
    }
}
