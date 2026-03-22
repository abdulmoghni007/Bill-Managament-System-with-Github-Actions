import { Component, NgZone, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { SeoService } from '../../services/seo.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
    loginForm: FormGroup;
    isLoading = false;
    errorMessage = '';

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private ngZone: NgZone,
        private seoService: SeoService
    ) {
        this.loginForm = this.fb.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required]]
        });
    }

    ngOnInit() {
        this.seoService.updateTitle('Login — AFIS ERP');
        this.seoService.updateMetaTags(
            'Login to AFIS ERP to manage your business billing, inventory, and reports efficiently.',
            'ERP Login, AFIS ERP, Billing System Login',
            'https://erp.afislabs.store/auth/login'
        );
    }

    onSubmit() {
        if (this.loginForm.invalid) return;

        this.isLoading = true;
        this.errorMessage = '';

        this.authService.login(this.loginForm.value).subscribe({
            next: () => {
                this.isLoading = false;
                // Redirect to Dashboard
                console.log('Login successful');
                this.ngZone.run(() => {
                    this.router.navigate(['/dashboard'])
                        .then(success => console.log('Navigation success:', success))
                        .catch(err => console.error('Navigation error:', err));
                });
            },
            error: (err) => {
                this.isLoading = false;
                this.errorMessage = 'Invalid credentials. Please try again.';
                console.error('Login failed', err);
            }
        });
    }
}
