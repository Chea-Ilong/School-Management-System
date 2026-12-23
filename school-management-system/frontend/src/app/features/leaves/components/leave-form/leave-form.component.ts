import { Component, OnInit, inject } from '@angular/core';

import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LeaveService } from '../../data';
import { Router } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { ParentsApi } from '../../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../../parents/data/parents.types';

@Component({
  selector: 'app-leave-form',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './leave-form.component.html',
  styleUrls: ['./leave-form.component.css']
})
export class LeaveFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly leaveService = inject(LeaveService);
  private readonly router = inject(Router);
  private readonly parentsApi = inject(ParentsApi);
  private readonly toast = inject(ToastService);

  children: ParentLinkedStudentRow[] = [];

  leaveForm = this.fb.group({
    studentId: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    reason: ['', Validators.required],
    doctorNoteUrl: ['']
  });

  isSubmitting = false;

  async ngOnInit(): Promise<void> {
    try {
      this.children = await this.parentsApi.listMyChildren();
      if (this.children.length === 1) {
        this.leaveForm.patchValue({ studentId: this.children[0].id });
      }
    } catch {
      this.toast.error('Failed to load your children');
    }
  }

  onSubmit() {
    if (this.leaveForm.valid) {
      this.isSubmitting = true;
      const formValue = this.leaveForm.value;
      this.leaveService.createLeaveRequest({
        student_id: (formValue.studentId || undefined) as string | undefined,
        start_date: (formValue.startDate || '') as string,
        end_date: (formValue.endDate || '') as string,
        reason: (formValue.reason || '') as string,
        doctor_note_url: (formValue.doctorNoteUrl || undefined) as string | undefined
      }).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.toast.success('Leave request sent');
          this.router.navigate(['/parent']);
        },
        error: () => {
          this.toast.error('Failed to send the leave request');
          this.isSubmitting = false;
        }
      });
    }
  }
}

