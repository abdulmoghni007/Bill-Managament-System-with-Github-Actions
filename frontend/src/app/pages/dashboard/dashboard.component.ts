import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService } from '../../services/dashboard.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
    stats: any = {
        today_sales: 0,
        month_sales: 0,
        today_invoices: 0,
        low_stock_count: 0,
        total_due: 0,
        overdue_amount: 0
    };

    chart: any;

    constructor(private dashboardService: DashboardService) { }

    ngOnInit() {
        this.loadStats();
    }

    loadStats() {
        this.dashboardService.getStats().subscribe({
            next: (res) => {
                this.stats = res;
                this.initChart(res.chart);
            },
            error: (err) => console.error(err)
        });
    }

    initChart(chartData: any) {
        const ctx = document.getElementById('salesChart') as HTMLCanvasElement;
        if (!ctx) return;

        // Destroy existing if any (hmr)
        if (this.chart) this.chart.destroy();

        // Create Gradient
        const gradient = ctx.getContext('2d')?.createLinearGradient(0, 0, 0, 400);
        gradient?.addColorStop(0, 'rgba(79, 70, 229, 0.4)'); // Indigo top
        gradient?.addColorStop(1, 'rgba(79, 70, 229, 0.0)'); // Transparent bottom

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [{
                    label: 'Daily Sales',
                    data: chartData.data,
                    borderColor: '#4f46e5',
                    backgroundColor: gradient,
                    borderWidth: 3,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#4f46e5',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.4 // Smooth curve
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
                        bodyColor: '#e5e7eb',
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: function (context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(context.parsed.y);
                                }
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false }, // Cleaner look
                        ticks: { font: { size: 11 } }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: '#f3f4f6' },
                        ticks: {
                            callback: function (value) {
                                return '₹' + value;
                            }
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index',
                },
            }
        });
    }

    exportReport() {
        if (!this.stats?.chart) return;

        const headers = ['Date', 'Sales (₹)'];
        const rows = this.stats.chart.labels.map((label: string, index: number) => {
            return [label, this.stats.chart.data[index]];
        });

        let csvContent = 'data:text/csv;charset=utf-8,';
        csvContent += headers.join(',') + '\r\n';

        rows.forEach((rowArray: any[]) => {
            const row = rowArray.join(',');
            csvContent += row + '\r\n';
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', 'sales_report_last_7_days.csv');
        document.body.appendChild(link); // Required for FF
        link.click();
        document.body.removeChild(link);
    }
}
