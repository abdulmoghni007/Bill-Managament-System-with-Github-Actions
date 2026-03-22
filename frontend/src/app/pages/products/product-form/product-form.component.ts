import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ProductService } from '../../../services/product.service';
import { CategoryService, Category } from '../../../services/category.service';
import { UnitService, Unit } from '../../../services/unit.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './product-form.component.html',
  styles: [``]
})
export class ProductFormComponent implements OnInit {
  productForm: FormGroup;
  isEditMode = false;
  productId: number | null = null;
  isLoading = false;
  categories: Category[] = [];
  units: Unit[] = [];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryService,
    private unitService: UnitService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      category_id: ['', Validators.required],
      price: ['', [Validators.required, Validators.min(0)]],
      quantity: [0, [Validators.required, Validators.min(0)]],
      unit_id: ['', Validators.required],
      sku: [''],
      description: ['']
    });
  }

  ngOnInit() {
    this.loadCategories();
    this.loadUnits();
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.productId = +params['id'];
        this.loadProduct(this.productId);
      }
    });
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe(cats => this.categories = cats);
  }

  loadUnits() {
    this.unitService.getUnits().subscribe(units => this.units = units);
  }

  loadProduct(id: number) {
    this.isLoading = true;
    this.productService.getProduct(id).subscribe({
      next: (data) => {
        // Map unit_id if it exists, else we might need to handle legacy data if any
        // Backend migration should have populated unit_id.
        this.productForm.patchValue(data);
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  onSubmit() {
    if (this.productForm.invalid) return;
    this.isLoading = true;
    const data = this.productForm.value;

    const req = this.isEditMode
      ? this.productService.updateProduct(this.productId!, data)
      : this.productService.createProduct(data);

    req.subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/products']);
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }
}
