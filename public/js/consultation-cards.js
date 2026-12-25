(function () {
  'use strict';

  const form = document.getElementById('consultation-lead-form');
  if (!form) return;
  const english = document.documentElement.lang.startsWith('en');
  const message = (fa, en) => english ? en : fa;

  const cards = Array.from(document.querySelectorAll('[data-service-card]'));
  const selectedBox = document.querySelector('[data-selected-service]');
  const selectedLabel = document.querySelector('[data-selected-service-label]');
  const serviceInput = form.elements.services;
  const startedAtInput = document.getElementById('consultation-form-started-at');
  const status = document.getElementById('consultation-form-status');
  const success = document.querySelector('[data-consultation-success]');
  const submit = document.getElementById('consultation-submit');
  const submitLabel = submit.querySelector('[data-consultation-submit-label]');
  const spinner = submit.querySelector('[data-consultation-spinner]');
  const nameInput = form.elements.fullName;
  const mobileInput = form.elements.mobile;
  const defaultSubmitLabel = submitLabel.textContent;
  let selectedService = '';
  let selectedServiceLabel = '';

  const showStatus = (message) => {
    status.textContent = message;
    status.hidden = !message;
  };

  const clearErrors = () => {
    showStatus('');
    form.querySelectorAll('[data-error-for]').forEach((element) => { element.textContent = ''; });
    form.querySelectorAll('[aria-invalid="true"]').forEach((element) => { element.removeAttribute('aria-invalid'); });
  };

  const showFieldErrors = (fields) => {
    Object.entries(fields || {}).forEach(([field, message]) => {
      const error = form.querySelector(`[data-error-for="${field}"]`);
      const input = form.elements[field];
      if (error) error.textContent = english ? ({ fullName: 'Enter your full name.', mobile: 'Enter a valid mobile number including the country code.' }[field] || 'Please check this field.') : message;
      if (input) input.setAttribute('aria-invalid', 'true');
    });
  };

  const markFormStarted = () => {
    if (!startedAtInput.value) startedAtInput.value = String(Date.now());
  };

  const setSelection = (card) => {
    selectedService = card.dataset.service;
    selectedServiceLabel = card.dataset.serviceLabel;
    serviceInput.value = selectedService;
    selectedLabel.textContent = selectedServiceLabel;
    selectedBox.hidden = false;
    cards.forEach((item) => item.setAttribute('aria-pressed', String(item === card)));
    form.hidden = false;
    markFormStarted();
    window.setTimeout(() => nameInput.focus(), 0);
  };

  const readUtm = () => {
    const params = new URLSearchParams(window.location.search);
    const mapping = { utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign', utmContent: 'utm_content' };
    return Object.fromEntries(Object.entries(mapping).map(([field, queryName]) => [field, params.get(queryName) || '']));
  };

  cards.forEach((card) => card.addEventListener('click', () => setSelection(card)));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    markFormStarted();

    if (!selectedService) {
      showStatus(message('لطفاً ابتدا موضوع مشاوره را انتخاب کنید.', 'Please choose a consultation topic first.'));
      cards[0]?.focus();
      return;
    }
    if (!nameInput.checkValidity() || !mobileInput.checkValidity()) {
      const invalid = [nameInput, mobileInput].find((input) => !input.checkValidity());
      invalid?.reportValidity();
      showStatus(message('لطفاً نام و شماره موبایل را کامل و صحیح وارد کنید.', 'Please enter your name and mobile number.'));
      return;
    }

    const utm = readUtm();
    const payload = {
      fullName: nameInput.value.trim(),
      mobile: mobileInput.value.trim(),
      companyName: '',
      email: '',
      services: [selectedService],
      projectStage: 'idea',
      description: message(`درخواست ${selectedServiceLabel} از صفحه مشاوره رایگان`, `${selectedServiceLabel} request from the free consultation form`),
      locale: english ? 'en' : 'fa',
      formStartedAt: Number(startedAtInput.value),
      website: form.elements.website.value,
      ...utm,
    };

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submitLabel.textContent = message('در حال ارسال…', 'Sending…');
    spinner.hidden = false;

    try {
      const response = await fetch('/api/elecomp/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok) {
        showFieldErrors(result.fields);
        showStatus(response.status === 429
          ? message('تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.', 'Too many requests. Please try again shortly.')
          : message('ارسال درخواست انجام نشد. لطفاً اطلاعات را بررسی و دوباره تلاش کنید.', 'Your request could not be submitted. Please check your details and try again.'));
        return;
      }

      form.hidden = true;
      selectedBox.hidden = true;
      success.hidden = false;
      success.focus();
    } catch (error) {
      showStatus(message('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت را بررسی و دوباره تلاش کنید.', 'Could not connect to the server. Please check your connection and try again.'));
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submitLabel.textContent = defaultSubmitLabel;
      spinner.hidden = true;
    }
  });
}());
