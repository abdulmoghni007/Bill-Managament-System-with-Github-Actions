import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user.service';

@Component({
    selector: 'app-user-list',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    templateUrl: './user-list.component.html'
})
export class UserListComponent implements OnInit {
    users: any[] = [];
    filteredUsers: any[] = [];

    filters = {
        name: '',
        role: '',
        company: ''
    };

    constructor(private userService: UserService) { }

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.userService.getUsers().subscribe({
            next: (res) => {
                this.users = res.data;
                this.filteredUsers = res.data;
            },
            error: (err) => console.error(err)
        });
    }

    applyFilters() {
        this.filteredUsers = this.users.filter(user => {
            const matchName = (user.name || '').toLowerCase().includes(this.filters.name.toLowerCase()) ||
                (user.email || '').toLowerCase().includes(this.filters.name.toLowerCase());

            const roleName = user.roles && user.roles[0] ? user.roles[0].name : '';
            const matchRole = roleName.toLowerCase().includes(this.filters.role.toLowerCase());

            const companyName = user.company ? user.company.name : 'All Companies';
            const matchCompany = companyName.toLowerCase().includes(this.filters.company.toLowerCase());

            return matchName && matchRole && matchCompany;
        });
    }
}
