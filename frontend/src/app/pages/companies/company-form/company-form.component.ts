import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CompanyService } from '../../../services/company.service';

@Component({
    selector: 'app-company-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './company-form.component.html',
    styles: [``]
})
export class CompanyFormComponent implements OnInit {
    companyForm: FormGroup;
    isEditMode = false;
    companyId: number | null = null;
    isLoading = false;
    errorMessage = '';

    constructor(
        private fb: FormBuilder,
        private companyService: CompanyService,
        private router: Router,
        private route: ActivatedRoute
    ) {
        this.companyForm = this.fb.group({
            name: ['', Validators.required],
            email: ['', [Validators.required, Validators.email]],
            phone: [''],
            address: ['']
        });
    }

    ngOnInit() {
        this.route.params.subscribe(params => {
            if (params['id']) {
                this.isEditMode = true;
                this.companyId = +params['id'];
                this.loadCompany(this.companyId);
            }
        });
    }

    loadCompany(id: number) {
        this.isLoading = true;
        this.companyService.getCompany(id).subscribe({
            next: (company) => {
                this.companyForm.patchValue(company);
                this.isLoading = false;
            },
            error: (err) => {
                this.errorMessage = 'Failed to load company details';
                this.isLoading = false;
                console.error(err);
            }
        });
    }

    onSubmit() {
        if (this.companyForm.invalid) return;

        this.isLoading = true;
        this.errorMessage = '';
        const companyData = this.companyForm.value;

        const request = this.isEditMode
            ? this.companyService.updateCompany(this.companyId!, companyData)
            : this.companyService.createCompany(companyData);

        request.subscribe({
            next: () => {
                this.isLoading = false;
                this.router.navigate(['/companies']);
            },
            error: (err) => {
                this.isLoading = false;
                if (err.status === 422) {
                    this.errorMessage = 'Validation failed. Email might already be taken.';
                } else {
                    this.errorMessage = 'An unexpected error occurred.';
                }
                console.error(err);
            }
        });
    }
}
