(function () {
    'use strict';

    const form = document.getElementById('elecomp-lead-form');
    if (!form) return;

    const alertBox = document.getElementById('form-alert');
    const successState = document.getElementById('form-success');
    const submitButton = document.getElementById('submit-button');
    const submitLabel = submitButton?.querySelector('[data-elecomp-submit-label]');
    const submitSpinner = submitButton?.querySelector('[data-elecomp-submit-spinner]');
    const startedAtInput = document.getElementById('form-started-at');
    let formStarted = false;

    const track = (eventName) => {
        const payload = { event: eventName };
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(payload);
        if (typeof window.gtag === 'function') window.gtag('event', eventName);
        window.dispatchEvent(new CustomEvent('nickweb:analytics', { detail: payload }));
    };

    const showAlert = (message) => {
        alertBox.textContent = message;
        alertBox.hidden = false;
    };

    const clearErrors = () => {
        alertBox.hidden = true;
        alertBox.textContent = '';
        form.querySelectorAll('.field-error').forEach((element) => { element.textContent = ''; });
        form.querySelectorAll('[aria-invalid="true"]').forEach((element) => { element.removeAttribute('aria-invalid'); });
    };

    const showFieldErrors = (fields) => {
        Object.entries(fields || {}).forEach(([field, message]) => {
            const error = form.querySelector(`[data-error-for="${field}"]`);
            if (error && field !== 'formStartedAt') error.textContent = message;
            const input = form.querySelector(`[name="${field}"]`);
            if (input && field !== 'services') input.setAttribute('aria-invalid', 'true');
        });
    };

    const markFormStarted = () => {
        if (formStarted) return;
        formStarted = true;
        startedAtInput.value = String(Date.now());
        track('elecomp_form_start');
    };

    track('elecomp_landing_view');
    document.querySelectorAll('[data-track="elecomp_cta_click"]').forEach((link) => {
        link.addEventListener('click', () => track('elecomp_cta_click'));
    });
    form.addEventListener('focusin', markFormStarted, { once: true });
    form.addEventListener('change', markFormStarted, { once: true });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearErrors();
        markFormStarted();

        const formData = new FormData(form);
        const services = formData.getAll('services');
        if (!services.length) {
            showFieldErrors({ services: 'حداقل یک مورد را انتخاب کنید.' });
            showAlert('لطفاً نیاز اصلی پروژه را انتخاب کنید.');
            const firstService = form.querySelector('input[name="services"]');
            if (firstService) firstService.focus();
            track('elecomp_form_error');
            return;
        }

        const payload = {
            fullName: formData.get('fullName'),
            mobile: formData.get('mobile'),
            companyName: formData.get('companyName'),
            email: formData.get('email'),
            services,
            projectStage: formData.get('projectStage'),
            description: formData.get('description'),
            utmSource: formData.get('utm_source'),
            utmMedium: formData.get('utm_medium'),
            utmCampaign: formData.get('utm_campaign'),
            utmContent: formData.get('utm_content'),
            formStartedAt: formData.get('form_started_at'),
            website: formData.get('website'),
        };

        submitButton.disabled = true;
        submitButton.setAttribute('aria-busy', 'true');
        if (submitLabel) submitLabel.textContent = 'در حال ارسال…';
        if (submitSpinner) submitSpinner.hidden = false;
        track('elecomp_form_submit');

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
                showAlert(response.status === 429 ? 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.' : 'ارسال درخواست انجام نشد. لطفاً اطلاعات را بررسی و دوباره تلاش کنید.');
                track('elecomp_form_error');
                return;
            }

            form.hidden = true;
            successState.hidden = false;
            successState.focus();
            track('elecomp_form_success');
        } catch (error) {
            showAlert('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت را بررسی و دوباره تلاش کنید.');
            track('elecomp_form_error');
        } finally {
            submitButton.disabled = false;
            submitButton.removeAttribute('aria-busy');
            if (submitLabel) submitLabel.textContent = 'ارسال درخواست مشاوره';
            if (submitSpinner) submitSpinner.hidden = true;
        }
    });
}());
