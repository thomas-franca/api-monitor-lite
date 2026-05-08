import { FormBuilder, Validators } from '@angular/forms';
import { httpUrlValidator } from './monitor-form.validators';

describe('monitor form validation', () => {
  it('accepts the default monitor settings', () => {
    const fb = new FormBuilder().nonNullable;
    const form = fb.group({
      name: ['Example API', [Validators.required, Validators.minLength(2)]],
      url: ['https://example.com/health', [Validators.required, httpUrlValidator]],
      expectedStatusCode: [200, [Validators.required, Validators.min(100), Validators.max(599)]],
      intervalMinutes: [5, [Validators.required, Validators.min(1), Validators.max(1440)]],
      timeoutSeconds: [10, [Validators.required, Validators.min(1), Validators.max(60)]],
      isActive: [true],
    });

    expect(form.valid).toBeTrue();
  });

  it('rejects URLs without http or https protocol', () => {
    const fb = new FormBuilder().nonNullable;
    const form = fb.group({
      url: ['tefsdfdsfsdfs', [Validators.required, httpUrlValidator]],
    });

    expect(form.valid).toBeFalse();
    expect(form.controls.url.hasError('httpUrl')).toBeTrue();
  });
});
