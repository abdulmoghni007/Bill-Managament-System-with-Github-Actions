import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ProductService, Product } from '../../../services/product.service';

@Component({
    selector: 'app-product-history',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './product-history.component.html'
})
export class ProductHistoryComponent implements OnInit {
    logs: any[] = [];
    product: Product | undefined;
    productId!: number;

    constructor(
        private route: ActivatedRoute,
        private productService: ProductService
    ) { }

    ngOnInit() {
        this.productId = +this.route.snapshot.paramMap.get('id')!;
        this.loadProduct();
        this.loadHistory();
    }

    loadProduct() {
        this.productService.getProduct(this.productId).subscribe(res => {
            this.product = res;
        });
    }

    loadHistory() {
        this.productService.getHistory(this.productId).subscribe({
            next: (res) => {
                this.logs = res.data;
            },
            error: (err) => console.error(err)
        });
    }
}
