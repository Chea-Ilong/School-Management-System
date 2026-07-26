import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppUser } from '../../../../core/models/user.model';
import { DirectMessage, DirectMessageUser } from '../../services';
import { toInitials } from '../../../../shared/utils/initials';

interface ConversationItem {
  user: DirectMessageUser;
  lastMessage: DirectMessage;
}

@Component({
  selector: 'app-conversation-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './conversation-list.component.html'
})
export class ConversationListComponent implements OnChanges {
  initials(name?: string | null): string {
    return toInitials(name);
  }

  @Input() messages: DirectMessage[] = [];
  @Input() currentUser: AppUser | null = null;
  @Input() activeUserId: string | null = null;
  @Output() selectUser = new EventEmitter<DirectMessageUser>();

  conversations: ConversationItem[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['messages'] || changes['currentUser']) {
      this.extractConversations();
    }
  }

  extractConversations(): void {
    if (!this.currentUser || !this.messages) return;
    const currentUser = this.currentUser;
    const usersMap = new Map<string, ConversationItem>();

    this.messages.forEach((msg) => {
      const otherId = msg.sender_id === currentUser.id ? msg.receiver_id : msg.sender_id;
      const otherUser = msg.sender_id === currentUser.id ? msg.receiver : msg.sender;

      if (!usersMap.has(otherId)) {
        usersMap.set(otherId, {
          user: otherUser || { id: otherId, full_name: 'Unknown User', role: 'unknown' },
          lastMessage: msg
        });
      } else {
        const existing = usersMap.get(otherId);
        if (!existing) {
          return;
        }
        const existingDate = new Date(existing.lastMessage.created_at || 0).getTime();
        const msgDate = new Date(msg.created_at || 0).getTime();
        if (msgDate > existingDate) {
          usersMap.set(otherId, { ...existing, lastMessage: msg });
        }
      }
    });

    this.conversations = Array.from(usersMap.values()).sort((a, b) => {
      return new Date(b.lastMessage.created_at || 0).getTime() - new Date(a.lastMessage.created_at || 0).getTime();
    });
  }

  onSelectUser(user: DirectMessageUser): void {
    this.selectUser.emit(user);
  }
}
