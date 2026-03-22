import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DueList } from './due-list';

describe('DueList', () => {
  let component: DueList;
  let fixture: ComponentFixture<DueList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DueList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DueList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
