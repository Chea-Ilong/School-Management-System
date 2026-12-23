import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminFinancialsComponent } from './admin-financials.component';

describe('AdminFinancialsComponent', () => {
  let component: AdminFinancialsComponent;
  let fixture: ComponentFixture<AdminFinancialsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminFinancialsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminFinancialsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
