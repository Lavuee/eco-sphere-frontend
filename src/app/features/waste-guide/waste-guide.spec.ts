import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WasteGuide } from './waste-guide';

describe('WasteGuide', () => {
  let component: WasteGuide;
  let fixture: ComponentFixture<WasteGuide>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WasteGuide]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WasteGuide);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
