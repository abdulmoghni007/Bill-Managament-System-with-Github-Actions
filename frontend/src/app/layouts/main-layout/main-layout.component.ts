import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CompanyService, Company } from '../../services/company.service';

@Component({
    selector: 'app-main-layout',
    standalone: true,
    imports: [CommonModule, RouterOutlet, RouterModule, FormsModule], // RouterModule for routerLink, FormsModule for ngModel
    templateUrl: './main-layout.component.html',
    styles: [``]
})
export class MainLayoutComponent implements OnInit {
    isSidebarClosed = false;
    isMobile = false;
    companies: Company[] = [];
    selectedCompanyId: number | null = null;
    currentUser: any = null;

    constructor(
        private authService: AuthService,
        private companyService: CompanyService
    ) {
        this.checkScreenSize();
        window.addEventListener('resize', () => this.checkScreenSize());
    }

    ngOnInit() {
        this.loadCurrentUser();
        if (this.isSuperAdmin) {
            this.loadCompanies();
        }

        // Sync with DB: Fetch current user to get their saved company_id
        this.authService.getUser().subscribe(user => {
            if (user && user.company_id) {
                // If DB has a company, update local state
                this.companyService.setSelectedCompanyId(user.company_id);
            }
        });

        this.companyService.selectedCompanyId$.subscribe(id => {
            this.selectedCompanyId = id;
        });
    }

    loadCurrentUser() {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            this.currentUser = JSON.parse(userStr);
            // Check if user is super admin
            this.isSuperAdmin = this.currentUser?.roles?.[0]?.name === 'super_admin';
        }
    }

    get isSuperAdmin(): boolean {
        return this.currentUser?.roles?.[0]?.name === 'super_admin';
    }

    set isSuperAdmin(value: boolean) {
        // Setter for the property
    }

    get canManageUsers(): boolean {
        const role = this.currentUser?.roles?.[0]?.name;
        return role === 'super_admin' || role === 'shop_manager';
    }

    loadCompanies() {
        this.companyService.getAllCompanies().subscribe({
            next: (data) => {
                this.companies = data;
            },
            error: (err) => console.error(err)
        });
    }

    onCompanySelect(id: number | null) {
        if (id) {
            // Save to DB
            this.companyService.setCompany(id).subscribe({
                next: (updatedUser) => {
                    this.companyService.setSelectedCompanyId(id);
                    this.authService.updateUser(updatedUser);
                    // Reload to apply context everywhere
                    window.location.reload();
                },
                error: (err) => console.error('Failed to set company', err)
            });
        }
    }

    toggleSidebar() {
        this.isSidebarClosed = !this.isSidebarClosed;
    }

    checkScreenSize() {
        this.isMobile = window.innerWidth < 768;
        if (this.isMobile) {
            this.isSidebarClosed = true;
        } else {
            this.isSidebarClosed = false;
        }
    }

    logout() {
        this.authService.logout();
    }
}
