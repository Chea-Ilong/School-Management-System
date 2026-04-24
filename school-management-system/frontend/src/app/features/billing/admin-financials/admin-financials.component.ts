import { Component, inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { InvoiceService, PaymentService } from "../services";
import { Invoice } from "../../../core/models/invoice";
import { Payment } from "../../../core/models/payment";

@Component({
  selector: "app-admin-financials",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./admin-financials.component.html"
})
export class AdminFinancialsComponent implements OnInit {
  invoiceService = inject(InvoiceService);
  paymentService = inject(PaymentService);

  activeTab: "invoices" | "payments" = "invoices";
  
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

  ngOnInit() {
    this.loadData();
  }

  loadData(append = false) {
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
        error: (err) => console.error("Error fetching invoices", err)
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
        error: (err) => console.error("Error fetching payments", err)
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
    if (!this.newInvoice.user_id || !this.newInvoice.title || !this.newInvoice.amount || !this.newInvoice.due_date) {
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
        this.switchTab('invoices');
      },
      error: (error) => {
        this.isCreatingInvoice = false;
        console.error('Error creating invoice', error);
      }
    });
  }
}
