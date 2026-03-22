import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService, Product } from '../../../services/product.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './product-list.component.html'
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  isLoading = false;

  filters = {
    search: '',
    category: '',
    price: '',
    stock: '',
    startDate: '',
    endDate: ''
  };

  // Modal State
  showRestockModal = false;
  selectedProduct: Product | null = null;
  restockQuantity: number = 1;
  restockReason: string = 'restock';
  restockNotes: string = '';

  constructor(private productService: ProductService) { }

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.isLoading = true;
    this.productService.getProducts(
      1, 100,
      this.filters.search,
      this.filters.category,
      this.filters.price,
      this.filters.stock,
      this.filters.startDate,
      this.filters.endDate
    ).subscribe({
      next: (response) => {
        this.products = response.data;
        this.filteredProducts = response.data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  onFilterChange() {
    this.loadProducts();
  }

  deleteProduct(id: number) {
    if (confirm('Are you sure?')) {
      this.productService.deleteProduct(id).subscribe({
        next: () => this.loadProducts(),
        error: (err) => console.error(err)
      });
    }
  }

  openRestockModal(product: Product) {
    this.selectedProduct = product;
    this.restockQuantity = 1;
    this.restockReason = 'restock';
    this.restockNotes = '';
    this.showRestockModal = true;
  }

  closeRestockModal() {
    this.showRestockModal = false;
    this.selectedProduct = null;
  }

  submitRestock() {
    if (!this.selectedProduct || !this.selectedProduct.id) return;
    if (this.restockQuantity < 1) return;

    this.productService.addStock(
      this.selectedProduct.id,
      this.restockQuantity,
      this.restockReason,
      this.restockNotes
    ).subscribe({
      next: (res) => {
        alert('Stock updated successfully');
        this.closeRestockModal();
        this.loadProducts(); // Reload to see new quantity
      },
      error: (err) => {
        console.error(err);
        alert('Failed to update stock');
      }
    });
  }
}
