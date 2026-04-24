import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ParentFinancialsComponent } from './parent-financials.component';

describe('ParentFinancialsComponent', () => {
  let component: ParentFinancialsComponent;
  let fixture: ComponentFixture<ParentFinancialsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ParentFinancialsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ParentFinancialsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
