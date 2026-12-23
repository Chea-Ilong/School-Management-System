import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ConversationListComponent } from '../components/conversation-list/conversation-list.component';
import { MessageThreadComponent } from '../components/message-thread/message-thread.component';
import { DirectMessageService, DirectMessage } from '../data';
import { SessionService } from '../../../core/services/session.service';
import { ApiService } from '../../../core/services/api.service';
import { AppUser } from '../../../core/models/user.model';
import { DirectMessageUser } from '../data/direct-message.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { toInitials } from '../../../shared/utils/initials';

interface ContactApiResponse {
  data?: DirectMessageUser[];
}

@Component({
  selector: 'app-direct-message-inbox',
  standalone: true,
  imports: [FormsModule, IconComponent, ConversationListComponent, MessageThreadComponent],
  templateUrl: './direct-message-inbox.component.html'
})
export class DirectMessageInboxComponent implements OnInit {
  initials(name?: string | null): string {
    return toInitials(name);
  }

  private messageService = inject(DirectMessageService);
  private sessionService = inject(SessionService);
  private apiService = inject(ApiService);

  activeConversationUser: DirectMessageUser | null = null;
  currentUser: AppUser | null = null;
  messages: DirectMessage[] = [];
  page = 1;
  limit = 20;
  hasMore = true;

  isNewMessageMode = false;
  allUsers: DirectMessageUser[] = [];
  searchTerm = '';

  ngOnInit(): void {
    this.currentUser = this.sessionService.state().appUser;
    if (this.currentUser) {
      this.loadMessages();
    }
  }

  loadMessages(append = false): void {
    if (!this.currentUser) {
      return;
    }

    if (!append) {
      this.page = 1;
      this.messages = [];
      this.hasMore = true;
    }
    this.messageService.getMessages({ page: this.page, limit: this.limit }).subscribe((msgs) => {
      this.messages = append ? [...this.messages, ...msgs] : msgs;
      this.hasMore = msgs.length === this.limit;
    });
  }

  loadMore(): void {
    if (this.hasMore) {
      this.page++;
      this.loadMessages(true);
    }
  }

  loadUsers(): void {
    this.apiService.get<DirectMessageUser[] | ContactApiResponse>('/direct-messages/contacts').subscribe((users) => {
      const rows = Array.isArray(users) ? users : (users.data || []);
      this.allUsers = rows.filter((user) => user.id !== this.currentUser?.id);
    });
  }

  startNewMessage(): void {
    this.isNewMessageMode = true;
    this.activeConversationUser = null;
    this.searchTerm = '';
    this.loadUsers();
  }

  cancelNewMessage(): void {
    this.isNewMessageMode = false;
    this.searchTerm = '';
  }

  get filteredUsers(): DirectMessageUser[] {
    if (!this.searchTerm) return this.allUsers;
    const term = this.searchTerm.toLowerCase();
    return this.allUsers.filter((user) =>
      (user.full_name || '').toLowerCase().includes(term) ||
      user.role.toLowerCase().includes(term)
    );
  }

  selectNewUser(user: DirectMessageUser): void {
    this.activeConversationUser = user;
    this.isNewMessageMode = false;
    this.searchTerm = '';
  }

  onSelectConversation(user: DirectMessageUser): void {
    this.activeConversationUser = user;
    this.isNewMessageMode = false;
    this.messageService.getConversation(user.id, { page: 1, limit: this.limit }).subscribe((msgs) => {
      this.messages = msgs;
      this.hasMore = msgs.length === this.limit;
      this.page = 1;
    });
  }

  onMessageSent(content: string): void {
    if (!this.activeConversationUser || !this.currentUser) return;
    const msg: Partial<DirectMessage> = {
      sender_id: this.currentUser.id,
      receiver_id: this.activeConversationUser.id,
      message_body: content,
      is_read: false
    };
    this.messageService.sendMessage(msg).subscribe({
      next: (newMsg) => {
        this.messages = [...this.messages, newMsg];
      }
    });
  }
}
