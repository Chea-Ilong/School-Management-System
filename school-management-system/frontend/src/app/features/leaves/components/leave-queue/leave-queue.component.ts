import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LeaveService, LeaveRequest } from '../../data';
import { SessionService } from '../../../../core/services/session.service';
import { ToastService } from '../../../../core/services/toast.service';
import { LoadingSkeletonComponent } from '../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { StudentsApi } from '../../../students/data/students.api';

@Component({
  selector: 'app-leave-queue',
  standalone: true,
  imports: [CommonModule, FormsModule, LoadingSkeletonComponent],
  host: { '(document:keydown.escape)': 'closeRejectModal()' },
  templateUrl: './leave-queue.component.html',
  styleUrls: ['./leave-queue.component.css']
})
export class LeaveQueueComponent implements OnInit {
  private readonly leaveService = inject(LeaveService);
  private readonly studentsApi = inject(StudentsApi);
  private readonly toast = inject(ToastService);

  // The API only lets admins review; teachers get a read-only list.
  readonly canReview = inject(SessionService).role === 'admin';

  private studentCodes = new Map<string, string>();
  leaveRequests: LeaveRequest[] = [];
  loading = true;
  error = '';
  rejectionReason = '';
  selectedLeaveId: string | null = null;

  ngOnInit() {
    this.loadLeaveRequests();
    // Labels only: without them the queue still works and shows a generic name.
    this.studentsApi.listSummaries().then(
      (students) => (this.studentCodes = new Map(students.map((row) => [row.id, row.student_code]))),
      () => undefined
    );
  }

  requesterLabel(request: LeaveRequest): string {
    if (!request.student_id) return 'Staff request';
    return this.studentCodes.get(request.student_id) || 'Student';
  }

  loadLeaveRequests() {
    this.loading = true;
    this.leaveService.getLeaveRequests().subscribe({
      next: (data) => {
        this.leaveRequests = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load leave requests';
        this.loading = false;
      }
    });
  }

  approveLeave(id: string) {
    if (!confirm('Approve this leave request?')) return;
    
    this.leaveService.updateLeaveRequest(id, { status: 'approved' }).subscribe({
      next: () => {
        this.toast.success('Leave request approved');
        this.loadLeaveRequests();
      },
      error: () => {
        this.toast.error('Failed to approve the leave request');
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
        this.toast.success('Leave request rejected');
        this.closeRejectModal();
        this.loadLeaveRequests();
      },
      error: () => {
        this.toast.error('Failed to reject the leave request');
      }
    });
  }
}
