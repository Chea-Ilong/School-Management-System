import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppUser } from '../../../../core/models/user.model';
import { DirectMessage, DirectMessageUser } from '../../data';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { toInitials } from '../../../../shared/utils/initials';

@Component({
  selector: 'app-message-thread',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './message-thread.component.html'
})
export class MessageThreadComponent implements OnChanges, AfterViewChecked {
  initials(name?: string | null): string {
    return toInitials(name);
  }

  @Input() messages: DirectMessage[] = [];
  @Input() currentUser: AppUser | null = null;
  @Input() activeUser: DirectMessageUser | null = null;
  @Output() sendMessage = new EventEmitter<string>();
  @Output() back = new EventEmitter<void>();

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef<HTMLElement>;

  threadMessages: DirectMessage[] = [];
  newMessage = '';
  private scrollToBottomNeeded = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['messages'] || changes['activeUser'] || changes['currentUser']) {
      this.filterThread();
    }
  }

  ngAfterViewChecked(): void {
    if (this.scrollToBottomNeeded) {
      this.scrollToBottom();
      this.scrollToBottomNeeded = false;
    }
  }

  filterThread(): void {
    if (!this.activeUser || !this.currentUser || !this.messages) {
      this.threadMessages = [];
      return;
    }
    const activeUser = this.activeUser;
    const currentUser = this.currentUser;

    this.threadMessages = this.messages
      .filter((message) =>
        (message.sender_id === currentUser.id && message.receiver_id === activeUser.id) ||
        (message.sender_id === activeUser.id && message.receiver_id === currentUser.id)
      )
      .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

    this.scrollToBottomNeeded = true;
  }

  onSend(): void {
    if (this.newMessage.trim()) {
      this.sendMessage.emit(this.newMessage.trim());
      this.newMessage = '';
    }
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch {
      return;
    }
  }
}
