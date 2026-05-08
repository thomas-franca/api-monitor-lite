import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthComponent } from './auth.component';

describe('AuthComponent', () => {
  let fixture: ComponentFixture<AuthComponent>;
  let component: AuthComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [provideHttpClient(), provideRouter([]), provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('starts in login mode', () => {
    expect(component.mode).toBe('login');
  });

  it('requires a valid email and password', () => {
    component.form.patchValue({ email: 'bad-email', password: 'short' });

    expect(component.form.valid).toBeFalse();
  });

  it('requires a name in register mode', () => {
    component.switchMode();
    component.form.patchValue({
      name: '',
      email: 'user@example.com',
      password: 'password123',
    });

    expect(component.form.valid).toBeFalse();
  });
});
