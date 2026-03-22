import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';
import { CompanyService } from '../../../services/company.service';
import Swal from 'sweetalert2';

@Component({
    selector: 'app-user-form',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './user-form.component.html'
})
export class UserFormComponent implements OnInit {
    user: any = {
        name: '',
        email: '',
        password: '',
        role: '',
        company_id: null
    };

    availableRoles: any[] = [];
    companies: any[] = [];
    isSuperAdmin = false;
    companyRequired = false;
    isEditMode = false;
    userId: number | null = null;

    constructor(
        private userService: UserService,
        private authService: AuthService,
        private companyService: CompanyService,
        private router: Router,
        private route: ActivatedRoute
    ) { }

    ngOnInit() {
        this.determineRoles();
        this.loadCompaniesIfAdmin();
        this.checkEditMode();
    }

    checkEditMode() {
        this.route.params.subscribe(params => {
            if (params['id']) {
                this.isEditMode = true;
                this.userId = +params['id'];
                this.loadUserData(this.userId);
            }
        });
    }

    loadUserData(id: number) {
        this.userService.getUser(id).subscribe({
            next: (user) => {
                this.user = {
                    name: user.name,
                    email: user.email,
                    password: '', // Don't pre-fill password for security
                    role: user.roles?.[0]?.name || '',
                    company_id: user.company_id
                };
            },
            error: (err) => {
                console.error('Failed to load user:', err);
                Swal.fire({
                    title: 'Error!',
                    text: 'Failed to load user data',
                    icon: 'error',
                    confirmButtonColor: '#ef4444'
                });
            }
        });
    }

    determineRoles() {
        // Get current user from LocalStorage
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

        // Try to get role from Spatie roles array, or fallback to direct role property
        let userRole = currentUser.roles?.[0]?.name || currentUser.role;

        console.log('Current user:', currentUser);
        console.log('Detected role:', userRole);

        if (userRole === 'super_admin') {
            this.isSuperAdmin = true;
            this.availableRoles = [
                { label: 'Shop Manager', value: 'shop_manager' },
                { label: 'Shop Employee', value: 'shop_employee' },
                { label: 'Super Admin', value: 'super_admin' }
            ];
            this.companyRequired = true;
        } else if (userRole === 'shop_manager') {
            this.isSuperAdmin = false;
            this.availableRoles = [
                { label: 'Shop Employee', value: 'shop_employee' }
            ];
            if (!this.isEditMode) {
                this.user.role = 'shop_employee'; // Auto-select only for new users
            }
        } else {
            // Default fallback - show basic roles
            this.availableRoles = [
                { label: 'Shop Employee', value: 'shop_employee' }
            ];
        }
    }

    loadCompaniesIfAdmin() {
        if (this.isSuperAdmin) {
            this.companyService.getCompanies(1, 100).subscribe(res => {
                this.companies = res.data;
            });
        }
    }

    onSubmit() {
        if (this.isEditMode && this.userId) {
            // Update existing user
            this.updateUser();
        } else {
            // Create new user
            this.createUser();
        }
    }

    createUser() {
        this.userService.createUser(this.user).subscribe({
            next: (res) => {
                Swal.fire({
                    title: 'Success!',
                    text: 'User created successfully',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5'
                }).then(() => {
                    this.router.navigate(['/users']);
                });
            },
            error: (err) => {
                console.error(err);
                Swal.fire({
                    title: 'Error!',
                    text: err.error?.message || 'Failed to create user',
                    icon: 'error',
                    confirmButtonColor: '#ef4444'
                });
            }
        });
    }

    updateUser() {
        // Prepare update data - only send password if it's been changed
        const updateData: any = {
            name: this.user.name,
            email: this.user.email,
            role: this.user.role,
            company_id: this.user.company_id
        };

        // Only include password if user entered a new one
        if (this.user.password && this.user.password.trim() !== '') {
            updateData.password = this.user.password;
        }

        this.userService.updateUser(this.userId!, updateData).subscribe({
            next: (res) => {
                Swal.fire({
                    title: 'Success!',
                    text: 'User updated successfully',
                    icon: 'success',
                    confirmButtonColor: '#4f46e5'
                }).then(() => {
                    this.router.navigate(['/users']);
                });
            },
            error: (err) => {
                console.error(err);
                Swal.fire({
                    title: 'Error!',
                    text: err.error?.message || 'Failed to update user',
                    icon: 'error',
                    confirmButtonColor: '#ef4444'
                });
            }
        });
    }
}
