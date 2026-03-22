import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../../../services/dashboard.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
    selector: 'app-sales-report',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './sales-report.component.html'
})
export class SalesReportComponent implements OnInit, OnDestroy {
    startDate: string = '';
    endDate: string = '';

    reportData: any[] = [];
    filteredData: any[] = [];
    summary: any = { total_sales: 0, count: 0 };

    // Column Filters
    filters = {
        id: '',
        date: '',
        customer: '',
        amount: ''
    };

    isGenerated = false;
    chart: any;

    constructor(
        private dashboardService: DashboardService,
        private cd: ChangeDetectorRef
    ) {
        // Default to this month
        const now = new Date();
        this.endDate = now.toISOString().split('T')[0];
        const start = new Date();
        start.setDate(1);
        this.startDate = start.toISOString().split('T')[0];
    }

    ngOnInit() { }

    ngOnDestroy() {
        if (this.chart) {
            this.chart.destroy();
        }
    }

    generateReport() {
        if (!this.startDate || !this.endDate) return;

        this.dashboardService.getCustomReport(this.startDate, this.endDate).subscribe({
            next: (res) => {
                this.reportData = res.data;
                this.summary = res.summary;
                this.applyFilters(); // Reset filters
                this.isGenerated = true;

                this.cd.detectChanges(); // Force DOM update

                // Init Chart
                setTimeout(() => this.initChart(res.chart), 50);
            },
            error: (err) => console.error(err)
        });
    }

    applyFilters() {
        this.filteredData = this.reportData.filter(item => {
            const matchId = (item.id + '').includes(this.filters.id);
            const matchDate = (item.created_at || '').includes(this.filters.date);
            const matchCustomer = (item.customer_name || '').toLowerCase().includes(this.filters.customer.toLowerCase());
            const matchAmount = (item.final_amount + '').includes(this.filters.amount);

            return matchId && matchDate && matchCustomer && matchAmount;
        });
    }

    initChart(chartData: any) {
        const ctx = document.getElementById('reportChart') as HTMLCanvasElement;
        if (!ctx) return;

        if (this.chart) this.chart.destroy();

        const gradient = ctx.getContext('2d')?.createLinearGradient(0, 0, 0, 400);
        gradient?.addColorStop(0, 'rgba(79, 70, 229, 0.4)');
        gradient?.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [{
                    label: 'Sales',
                    data: chartData.data,
                    borderColor: '#4f46e5',
                    backgroundColor: gradient,
                    borderWidth: 2,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#4f46e5',
                    pointRadius: 4,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1f2937',
                        titleColor: '#f3f4f6',
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (ctx) => '₹' + ctx.parsed.y
                        }
                    }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                    y: { beginAtZero: true, grid: { color: '#f3f4f6' } }
                }
            }
        });
    }
}
