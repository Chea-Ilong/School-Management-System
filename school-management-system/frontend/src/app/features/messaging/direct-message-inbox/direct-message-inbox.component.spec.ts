import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DirectMessageInboxComponent } from './direct-message-inbox.component';

describe('DirectMessageInboxComponent', () => {
  let component: DirectMessageInboxComponent;
  let fixture: ComponentFixture<DirectMessageInboxComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DirectMessageInboxComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DirectMessageInboxComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
