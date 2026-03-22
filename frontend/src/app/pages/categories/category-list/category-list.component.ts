import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CategoryService, Category } from '../../../services/category.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './category-list.component.html',
  styles: [``]
})
export class CategoryListComponent implements OnInit {
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  isLoading = false;

  filters = {
    name: '',
    description: '',
    date: ''
  };

  constructor(private categoryService: CategoryService) { }

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.isLoading = true;
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.filteredCategories = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load categories', err);
        this.isLoading = false;
      }
    });
  }

  applyFilters() {
    this.filteredCategories = this.categories.filter(item => {
      const matchName = (item.name || '').toLowerCase().includes(this.filters.name.toLowerCase());
      const matchDesc = (item.description || '').toLowerCase().includes(this.filters.description.toLowerCase());
      const matchDate = (item.created_at || '').includes(this.filters.date);

      return matchName && matchDesc && matchDate;
    });
  }

  deleteCategory(id: number) {
    Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.categoryService.deleteCategory(id).subscribe({
          next: () => {
            this.loadCategories();
            Swal.fire('Deleted!', 'Category has been deleted.', 'success');
          },
          error: (err) => {
            console.error('Failed to delete', err);
            Swal.fire('Error!', 'Failed to delete category.', 'error');
          }
        });
      }
    });
  }
}
