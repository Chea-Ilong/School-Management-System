import { Component, OnInit } from '@angular/core';

interface ParentInvoice {
  id: number;
  title: string;
  amount: number;
  status: 'Pending' | 'Paid';
}

@Component({
  selector: 'app-financials',
  standalone: true,
  imports: [],
  template: `
    <div class='financials-container'>
      <h2>Financials</h2>
      <div class='invoices-list'>
        <h3>My Invoices</h3>
        <ul>
          @for (inv of invoices; track inv) {
<li>
            {{ inv.title }} - USD {{ inv.amount }} - {{ inv.status }}
            @if (inv.status !== "Paid") {
<button (click)='payInvoice(inv)'>Pay Now</button>
}
          </li>
}
        </ul>
      </div>
    </div>
  `
})
export class FinancialsComponent implements OnInit {
  invoices: ParentInvoice[] = [];
  
  ngOnInit() {
    this.invoices = [{ id: 1, title: 'Tuition Fee Q1', amount: 500, status: 'Pending' }];
  }
  
  payInvoice(inv: ParentInvoice): void {
    inv.status = 'Paid';
    alert('Payment successful for ' + inv.title);
  }
}

