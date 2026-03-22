import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CompanyService } from '../../../services/company.service';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
    selector: 'app-company-settings',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './company-settings.component.html',
    styles: []
})
export class CompanySettingsComponent implements OnInit {
    settingsForm: FormGroup;
    isLoading = false;
    companyId: number | null = null;

    constructor(
        private fb: FormBuilder,
        private companyService: CompanyService,
        private authService: AuthService,
        private router: Router
    ) {
        this.settingsForm = this.fb.group({
            invoice_prefix: ['INV', [Validators.maxLength(10)]],
            invoice_starting_number: [1, [Validators.min(1)]],
            gst_number: ['', [Validators.maxLength(20)]],
            terms_and_conditions: [''],
            footer_notes: ['']
        });
    }

    ngOnInit(): void {

        // Get user company
        this.authService.currentUser$.subscribe((user: any) => {
            if (user && user.company_id) {
                this.companyId = user.company_id;
                this.loadCompanySettings();
            }
        });
    }

    loadCompanySettings() {
        if (!this.companyId) return;
        this.isLoading = true;
        this.companyService.getCompany(this.companyId).subscribe({
            next: (company: any) => {
                this.settingsForm.patchValue({
                    invoice_prefix: company.invoice_prefix,
                    invoice_starting_number: company.invoice_starting_number,
                    gst_number: company.gst_number,
                    terms_and_conditions: company.terms_and_conditions,
                    footer_notes: company.footer_notes
                });
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Failed to load settings', err);
                this.isLoading = false;
            }
        });
    }

    onSubmit() {
        if (this.settingsForm.invalid) return;

        this.isLoading = true;
        this.companyService.updateSettings(this.settingsForm.value).subscribe({
            next: (res) => {
                this.isLoading = false;
                Swal.fire({
                    icon: 'success',
                    title: 'Settings Updated',
                    text: 'Company invoice settings have been saved.',
                    timer: 1500,
                    showConfirmButton: false
                });
            },
            error: (err) => {
                this.isLoading = false;
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Failed to update settings.'
                });
            }
        });
    }
}
