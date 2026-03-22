import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CompanyService, Company } from '../../../services/company.service';
import Swal from 'sweetalert2';

@Component({
    selector: 'app-company-list',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './company-list.component.html',
    styles: [``]
})
export class CompanyListComponent implements OnInit {
    companies: Company[] = [];
    filteredCompanies: Company[] = [];
    isLoading = false;

    filters = {
        name: '',
        contact: '', // search email or phone
        date: ''
    };

    constructor(private companyService: CompanyService) { }

    ngOnInit() {
        this.loadCompanies();
    }

    loadCompanies() {
        this.isLoading = true;
        this.companyService.getCompanies().subscribe({
            next: (response) => {
                this.companies = response.data;
                this.filteredCompanies = response.data;
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Failed to load companies', err);
                this.isLoading = false;
            }
        });
    }

    applyFilters() {
        this.filteredCompanies = this.companies.filter(item => {
            const matchName = (item.name || '').toLowerCase().includes(this.filters.name.toLowerCase());
            const matchContact = (item.email || '').toLowerCase().includes(this.filters.contact.toLowerCase()) ||
                (item.phone || '').includes(this.filters.contact);
            const matchDate = (item.created_at || '').includes(this.filters.date);

            return matchName && matchContact && matchDate;
        });
    }

    deleteCompany(id: number) {
        Swal.fire({
            title: 'Delete Company?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!'
        }).then((result) => {
            if (result.isConfirmed) {
                this.companyService.deleteCompany(id).subscribe({
                    next: () => {
                        this.loadCompanies();
                        Swal.fire(
                            'Deleted!',
                            'Company has been deleted.',
                            'success'
                        );
                    },
                    error: (err) => {
                        console.error('Failed to delete company', err);
                        Swal.fire(
                            'Error!',
                            'Failed to delete company.',
                            'error'
                        );
                    }
                });
            }
        });
    }
}
