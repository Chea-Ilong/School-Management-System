import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveService, LeaveRequest } from '../../services';

@Component({
  selector: 'app-leave-queue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leave-queue.component.html',
  styleUrls: ['./leave-queue.component.css']
})
export class LeaveQueueComponent implements OnInit {
  private readonly leaveService = inject(LeaveService);
  
  leaveRequests: LeaveRequest[] = [];
  loading = true;
  error = '';
  rejectionReason = '';
  selectedLeaveId: string | null = null;

  ngOnInit() {
    this.loadLeaveRequests();
  }

  loadLeaveRequests() {
    this.loading = true;
    this.leaveService.getLeaveRequests().subscribe({
      next: (data) => {
        this.leaveRequests = data;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'Failed to load leave requests.';
        this.loading = false;
      }
    });
  }

  approveLeave(id: string) {
    if (!confirm('Are you sure you want to approve this leave request?')) return;
    
    this.leaveService.updateLeaveRequest(id, { status: 'approved' }).subscribe({
      next: () => {
        this.loadLeaveRequests();
      },
      error: (err) => {
        console.error(err);
        alert('Failed to approve leave request.');
      }
    });
  }

  openRejectModal(id: string) {
    this.selectedLeaveId = id;
    this.rejectionReason = '';
  }

  closeRejectModal() {
    this.selectedLeaveId = null;
    this.rejectionReason = '';
  }

  confirmReject() {
    if (!this.selectedLeaveId) return;
    
    // review_comment, not reason: reason holds the requester's own justification.
    this.leaveService.updateLeaveRequest(this.selectedLeaveId, {
      status: 'rejected',
      review_comment: this.rejectionReason
    }).subscribe({
      next: () => {
        this.closeRejectModal();
        this.loadLeaveRequests();
      },
      error: (err) => {
        console.error(err);
        alert('Failed to reject leave request.');
      }
    });
  }
}
