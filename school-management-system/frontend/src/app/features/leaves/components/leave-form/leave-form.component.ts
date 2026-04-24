import { Component, inject } from '@angular/core';

import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { LeaveService } from '../../services';
import { Router } from '@angular/router';

@Component({
  selector: 'app-leave-form',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './leave-form.component.html',
  styleUrls: ['./leave-form.component.css']
})
export class LeaveFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly leaveService = inject(LeaveService);
  private readonly router = inject(Router);

  leaveForm = this.fb.group({
    studentId: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    reason: ['', Validators.required],
    doctorNoteUrl: ['']
  });

  isSubmitting = false;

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
          this.router.navigate(['/parent']);
        },
        error: (err: unknown) => {
          console.error(err);
          this.isSubmitting = false;
        }
      });
    }
  }
}

