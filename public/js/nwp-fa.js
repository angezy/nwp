(() => {
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navigation = document.querySelector('[data-primary-nav]');

  if (navToggle && navigation) {
    navToggle.addEventListener('click', () => {
      const isOpen = navigation.dataset.open === 'true';
      navigation.dataset.open = String(!isOpen);
      navToggle.setAttribute('aria-expanded', String(!isOpen));
    });
    navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      navigation.dataset.open = 'false';
      navToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  const form = document.querySelector('[data-project-review-form]');
  if (!form) return;

  const steps = Array.from(form.querySelectorAll('[data-form-step]'));
  const previous = form.querySelector('[data-form-prev]');
  const next = form.querySelector('[data-form-next]');
  const submit = form.querySelector('[data-form-submit]');
  const progressLabel = document.querySelector('[data-form-progress]');
  const progressBar = document.querySelector('[data-progress-bar]');
  const status = form.querySelector('[data-form-status]');
  const success = document.querySelector('[data-form-success]');
  let activeStep = 0;

  const showStatus = (message, state = 'error') => {
    status.hidden = false;
    status.dataset.state = state;
    status.textContent = message;
  };
  const clearStatus = () => {
    status.hidden = true;
    status.textContent = '';
    delete status.dataset.state;
  };
  const setStep = (index) => {
    activeStep = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, stepIndex) => { step.hidden = stepIndex !== activeStep; });
    previous.hidden = activeStep === 0;
    next.hidden = activeStep === steps.length - 1;
    submit.hidden = activeStep !== steps.length - 1;
    progressLabel.textContent = `${activeStep + 1} از ${steps.length}`;
    progressBar.style.width = `${((activeStep + 1) / steps.length) * 100}%`;
    clearStatus();
    const heading = steps[activeStep].querySelector('legend');
    if (heading) heading.focus?.();
  };
  const validateStep = () => {
    const fields = Array.from(steps[activeStep].querySelectorAll('input:not([type="hidden"]), textarea, select'));
    const invalid = fields.find((field) => !field.disabled && !field.checkValidity());
    if (!invalid) return true;
    invalid.reportValidity();
    return false;
  };

  const query = new URLSearchParams(window.location.search);
  const utmMapping = { utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign', utmContent: 'utm_content' };
  Object.entries(utmMapping).forEach(([inputName, queryName]) => {
    const input = form.elements[inputName];
    if (input) input.value = query.get(queryName) || '';
  });
  form.elements.formStartedAt.value = String(Date.now());

  previous.addEventListener('click', () => setStep(activeStep - 1));
  next.addEventListener('click', () => { if (validateStep()) setStep(activeStep + 1); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateStep()) return;
    clearStatus();
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    const get = (name) => form.elements[name]?.value?.trim() || '';
    const payload = {
      fullName: get('fullName'), email: get('email'), companyName: get('companyName'),
      service: form.querySelector('input[name="service"]:checked')?.value || '',
      websiteUrl: get('websiteUrl'), mainProblem: get('mainProblem'), requiredFeatures: get('requiredFeatures'),
      targetMarket: get('targetMarket'), budgetRange: get('budgetRange'), timeline: get('timeline'),
      preferredContact: get('preferredContact'), consent: form.elements.consent.checked,
      website: get('website'), formStartedAt: Number(get('formStartedAt')),
      utmSource: get('utmSource'), utmMedium: get('utmMedium'), utmCampaign: get('utmCampaign'), utmContent: get('utmContent'),
    };
    try {
      const response = await fetch('/api/project-reviews', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        if (response.status === 429) throw new Error('تعداد تلاش‌ها زیاد است. لطفاً چند دقیقه بعد دوباره امتحان کنید.');
        if (result.fields) {
          const message = Object.values(result.fields).find((value) => value !== 'invalid');
          throw new Error(message || 'لطفاً اطلاعات فرم را بررسی کنید.');
        }
        throw new Error('ثبت درخواست فعلاً ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.');
      }
      form.hidden = true;
      success.hidden = false;
      success.focus();
      document.dispatchEvent(new CustomEvent('nwp:lead-success', { detail: { form: 'project_review', duplicate: Boolean(result.duplicate) } }));
    } catch (error) {
      showStatus(error.message || 'ثبت درخواست با مشکل روبه‌رو شد.');
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
    }
  });
  setStep(0);
})();
