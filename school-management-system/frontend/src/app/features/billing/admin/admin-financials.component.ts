import { Component, inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { InvoiceService, PaymentService } from "../data";
import { Invoice } from "../data/invoice";
import { Payment } from "../data/payment";
import { ToastService } from "../../../core/services/toast.service";
import { UsersApi } from "../../users/data/users.api";
import { UserRow } from "../../users/data/users.types";

@Component({
  selector: "app-admin-financials",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./admin-financials.component.html"
})
export class AdminFinancialsComponent implements OnInit {
  invoiceService = inject(InvoiceService);
  paymentService = inject(PaymentService);
  private readonly toast = inject(ToastService);
  private readonly usersApi = inject(UsersApi);

  activeTab: "invoices" | "payments" = "invoices";
  error = "";
  
  invoices: Invoice[] = [];
  payments: Payment[] = [];

  // Pagination states
  invoicePage = 1;
  paymentPage = 1;
  limit = 10;
  hasMoreInvoices = true;
  hasMorePayments = true;

  newInvoice: Partial<Invoice> = {
    user_id: '',
    title: '',
    amount: 0,
    due_date: '',
    description: '',
    status: 'pending'
  };

  isCreatingInvoice = false;
  billableUsers: UserRow[] = [];

  ngOnInit() {
    this.loadData();
    void this.loadBillableUsers();
  }

  get canCreateInvoice(): boolean {
    const { user_id, title, amount, due_date } = this.newInvoice;
    return Boolean(user_id && title && amount && due_date);
  }

  private async loadBillableUsers(): Promise<void> {
    try {
      const users = await this.usersApi.list();
      this.billableUsers = users.filter((user) => user.role === "student" || user.role === "parent");
    } catch {
      this.toast.error("Failed to load the people you can invoice");
    }
  }

  loadData(append = false) {
    this.error = "";
    if (this.activeTab === "invoices") {
      if (!append) {
        this.invoicePage = 1;
        this.invoices = [];
        this.hasMoreInvoices = true;
      }
      this.invoiceService.getInvoices({ page: this.invoicePage, limit: this.limit }).subscribe({
        next: (data) => {
          this.invoices = append ? [...this.invoices, ...data] : data;
          this.hasMoreInvoices = data.length === this.limit;
        },
        error: () => (this.error = "Failed to load invoices")
      });
    } else {
      if (!append) {
        this.paymentPage = 1;
        this.payments = [];
        this.hasMorePayments = true;
      }
      this.paymentService.getPayments({ page: this.paymentPage, limit: this.limit }).subscribe({
        next: (data) => {
          this.payments = append ? [...this.payments, ...data] : data;
          this.hasMorePayments = data.length === this.limit;
        },
        error: () => (this.error = "Failed to load payments")
      });
    }
  }

  loadMore() {
    if (this.activeTab === "invoices" && this.hasMoreInvoices) {
      this.invoicePage++;
      this.loadData(true);
    } else if (this.activeTab === "payments" && this.hasMorePayments) {
      this.paymentPage++;
      this.loadData(true);
    }
  }

  switchTab(tab: "invoices" | "payments") {
    this.activeTab = tab;
    this.loadData();
  }

  createInvoice() {
    if (!this.canCreateInvoice) {
      return;
    }

    this.isCreatingInvoice = true;
    this.invoiceService.createInvoice(this.newInvoice).subscribe({
      next: () => {
        this.isCreatingInvoice = false;
        this.newInvoice = {
          user_id: '',
          title: '',
          amount: 0,
          due_date: '',
          description: '',
          status: 'pending'
        };
        this.toast.success('Invoice created');
        this.switchTab('invoices');
      },
      error: () => {
        this.isCreatingInvoice = false;
        this.toast.error('Failed to create the invoice');
      }
    });
  }
}
