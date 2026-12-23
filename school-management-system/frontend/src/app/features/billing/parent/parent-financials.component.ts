import { Component, inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { InvoiceService, PaymentService } from "../data";
import { Invoice } from "../data/invoice";
import { Payment } from "../data/payment";
import { ToastService } from "../../../core/services/toast.service";

@Component({
  selector: "app-parent-financials",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./parent-financials.component.html"
})
export class ParentFinancialsComponent implements OnInit {
  invoiceService = inject(InvoiceService);
  paymentService = inject(PaymentService);
  private readonly toast = inject(ToastService);

  activeTab: "invoices" | "payments" = "invoices";
  error = "";
  
  invoices: Invoice[] = [];
  payments: Payment[] = [];

  invoicePage = 1;
  paymentPage = 1;
  limit = 10;
  hasMoreInvoices = true;
  hasMorePayments = true;
  payingInvoiceId: string | null = null;

  ngOnInit() {
    this.loadData();
  }

  loadData(append = false) {
    this.error = "";
    if (this.activeTab === "invoices") {
      if (!append) {
        this.invoicePage = 1;
        this.invoices = [];
        this.hasMoreInvoices = true;
      }

      this.invoiceService.getParentInvoices({ page: this.invoicePage, limit: this.limit }).subscribe({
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

      this.paymentService.getParentPayments({ page: this.paymentPage, limit: this.limit }).subscribe({
        next: (data) => {
          this.payments = append ? [...this.payments, ...data] : data;
          this.hasMorePayments = data.length === this.limit;
        },
        error: () => (this.error = "Failed to load payments")
      });
    }
  }

  switchTab(tab: "invoices" | "payments") {
    this.activeTab = tab;
    this.loadData();
  }

  loadMore() {
    if (this.activeTab === 'invoices' && this.hasMoreInvoices) {
      this.invoicePage += 1;
      this.loadData(true);
      return;
    }

    if (this.activeTab === 'payments' && this.hasMorePayments) {
      this.paymentPage += 1;
      this.loadData(true);
    }
  }

  // A payment already recorded against this invoice, in any state. Without this the
  // Pay Now button stayed visible after paying and each click inserted another row.
  hasPaymentFor(invoice: Invoice): boolean {
    return this.payments.some((payment) => payment.invoice_id === invoice.id);
  }

  payNow(invoice: Invoice) {
    if (this.payingInvoiceId || this.hasPaymentFor(invoice)) {
      return;
    }

    this.payingInvoiceId = invoice.id;

    // status is deliberately not sent: the server records a parent-submitted payment
    // as 'pending' and an admin (or a real gateway) settles it, which is what flips
    // the invoice to 'paid'.
    this.paymentService
      .createPayment({
        invoice_id: invoice.id,
        amount: invoice.amount,
        payment_method: 'stripe',
        payment_date: new Date().toISOString(),
        transaction_id: `mock_${Date.now()}`
      })
      .subscribe({
        next: () => {
          this.payingInvoiceId = null;
          this.toast.success('Payment sent, awaiting confirmation');
          this.activeTab = 'payments';
          this.loadData();
        },
        error: () => {
          this.payingInvoiceId = null;
          this.toast.error('The payment did not go through');
        }
      });
  }
}
