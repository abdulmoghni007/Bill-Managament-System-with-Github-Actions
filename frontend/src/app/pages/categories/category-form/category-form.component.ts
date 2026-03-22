import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CategoryService } from '../../../services/category.service';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './category-form.component.html',
  styles: [``]
})
export class CategoryFormComponent implements OnInit {
  categoryForm: FormGroup;
  isEditMode = false;
  categoryId: number | null = null;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private categoryService: CategoryService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.categoryForm = this.fb.group({
      name: ['', Validators.required],
      description: ['']
    });
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.categoryId = +params['id'];
        this.loadCategory(this.categoryId);
      }
    });
  }

  loadCategory(id: number) {
    this.isLoading = true;
    this.categoryService.getCategory(id).subscribe({
      next: (data) => {
        this.categoryForm.patchValue(data);
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  onSubmit() {
    if (this.categoryForm.invalid) return;
    this.isLoading = true;
    const data = this.categoryForm.value;

    const req = this.isEditMode
      ? this.categoryService.updateCategory(this.categoryId!, data)
      : this.categoryService.createCategory(data);

    req.subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/categories']);
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }
}
