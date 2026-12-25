(() => {
  document.documentElement.classList.add('nwp-js');
  const english = document.documentElement.lang.startsWith('en');
  const message = (fa, en) => english ? en : fa;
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

  document.querySelectorAll('[data-primary-nav] details').forEach((menu) => {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      document.querySelectorAll('[data-primary-nav] details').forEach((other) => {
        if (other !== menu) other.open = false;
      });
    });
  });

  document.querySelectorAll('[data-current-year]').forEach((element) => { element.textContent = new Date().getFullYear(); });

  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const flowNotes = english ? {
    website: 'The website captures customer enquiries and information.',
    lead: 'Every enquiry can become a trackable lead.',
    crm: 'CRM gives your team visibility into customers and sales stages.',
    automation: 'Workflows organize repetitive tasks and notifications.',
    ai: 'AI works best with a focused, measurable use case.',
    data: 'APIs and data connect separate business tools.',
    infra: 'Infrastructure, security and maintenance support a reliable experience.',
  } : {
    website: 'وب‌سایت، نقطه ورود پیام، درخواست و داده مشتری است.',
    lead: 'هر درخواست می‌تواند به یک سرنخ قابل پیگیری تبدیل شود.',
    crm: 'CRM اطلاعات مشتری و مرحله فروش را برای تیم قابل دیدن می‌کند.',
    automation: 'گردش‌کارها کارهای تکراری و اعلان‌ها را منظم‌تر می‌کنند.',
    ai: 'AI باید به یک کاربرد واقعی، محدود و قابل ارزیابی متصل شود.',
    data: 'API و داده، ابزارهای پراکنده را به یک جریان قابل پیگیری نزدیک می‌کنند.',
    infra: 'زیرساخت، امنیت و نگهداری پایه‌ای برای تجربه پایدار هستند.',
  };
  const flowNote = document.querySelector('[data-flow-note]');
  document.querySelectorAll('[data-flow-node]').forEach((node) => {
    node.addEventListener('click', () => {
      document.querySelectorAll('[data-flow-node]').forEach((item) => item.classList.toggle('is-active', item === node));
      if (flowNote) flowNote.textContent = flowNotes[node.dataset.flowNode] || flowNotes.website;
    });
  });

  const diagnostic = document.querySelector('[data-diagnostic]');
  if (diagnostic) {
    const triggers = Array.from(diagnostic.querySelectorAll('[data-diagnostic-trigger]'));
    const titleOutput = diagnostic.querySelector('[data-diagnostic-title-output]');
    const textOutput = diagnostic.querySelector('[data-diagnostic-text-output]');
    const solutionOutput = diagnostic.querySelector('[data-diagnostic-solution-output]');
    const cta = diagnostic.querySelector('[data-diagnostic-cta]');
    const solutions = [
      'سایت و مسیر تبدیل', 'CRM + اتوماسیون پیگیری', 'اتصال سیستم‌ها و مدل داده', 'CRM و داشبورد فروش',
      'گزارش‌گیری و تحلیل عملکرد', 'اتوماسیون گردش‌کار', 'بازطراحی معماری و زیرساخت', 'AI متصل به فرآیند واقعی',
    ];
    const setDiagnostic = (trigger, index) => {
      triggers.forEach((item) => {
        const active = item === trigger;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      if (titleOutput) titleOutput.textContent = trigger.dataset.diagnosticTitle || '';
      if (textOutput) textOutput.textContent = trigger.dataset.diagnosticText || '';
      if (solutionOutput) solutionOutput.textContent = trigger.dataset.diagnosticSolution || (english ? 'Technical assessment' : solutions[index] || 'بررسی مسئله و معماری');
      if (cta && trigger.dataset.diagnosticService) cta.href = `${english ? '' : '/fa'}/services/${encodeURIComponent(trigger.dataset.diagnosticService)}`;
    };
    triggers.forEach((trigger, index) => trigger.addEventListener('click', () => setDiagnostic(trigger, index)));
    if (triggers[0]) setDiagnostic(triggers[0], 0);
  }

  const ecosystemDetails = english ? {
    website: ['Website', 'The starting point of a customer relationship. Capture useful information through pages and forms.'],
    lead: ['Lead', 'Track incoming enquiries across channels so follow-up and assignments stay visible.'],
    crm: ['CRM', 'Bring customer details, sales stages, activities and ownership together.'],
    sales: ['Sales', 'Give the sales team accurate information when they need to make decisions.'],
    operations: ['Operations', 'Organize orders, payments, support and internal work into trackable processes.'],
    ai: ['Practical AI', 'Connect assistance, search and classification to approved business data and workflows.'],
    automation: ['Automation', 'Organize data transfers, notifications, assignments and follow-ups with clear rules.'],
    api: ['API', 'Connect services through defined and traceable data flows.'],
    data: ['Data', 'A structured data model supports reporting, access control and future development.'],
  } : {
    website: ['وب‌سایت', 'نقطه شروع رابطه با مشتری است؛ صفحات، فرم‌ها و مسیرهای ورود باید اطلاعات لازم را به شکل قابل استفاده وارد سیستم کنند.'],
    lead: ['سرنخ', 'درخواست‌ها از کانال‌های مختلف می‌آیند. ثبت منظم آن‌ها، پیگیری و ارجاع را قابل مشاهده‌تر می‌کند.'],
    crm: ['CRM', 'اطلاعات مشتری، مرحله فروش، فعالیت‌ها و مسئول هر پیگیری در یک فضای قابل توسعه جمع می‌شوند.'],
    sales: ['فروش', 'وقتی داده درست در زمان درست در دسترس تیم فروش باشد، تصمیم‌گیری از حدس فاصله می‌گیرد.'],
    operations: ['عملیات', 'سفارش، پرداخت، پشتیبانی و کارهای داخلی باید به فرآیندهای مشخص و قابل بررسی تبدیل شوند.'],
    ai: ['AI کاربردی', 'دستیار، جست‌وجو یا طبقه‌بندی وقتی ارزش دارد که به داده مجاز و فرآیند واقعی سازمان متصل باشد.'],
    automation: ['اتوماسیون', 'انتقال داده، اعلان، ارجاع و پیگیری را می‌توان با قواعد روشن و کنترل خطا منظم‌تر کرد.'],
    api: ['API', 'اتصال رسمی بین سرویس‌ها، مسیر انتقال داده و خطا را از ابتدا قابل بررسی می‌کند.'],
    data: ['داده', 'مدل داده منظم، پایه گزارش‌گیری، دسترسی‌ها و توسعه بعدی سیستم است.'],
  };
  const ecosystem = document.querySelector('.nwp-ecosystem-map');
  const ecosystemTitle = document.querySelector('[data-ecosystem-title]');
  const ecosystemCopy = document.querySelector('[data-ecosystem-copy]');
  if (ecosystem && ecosystemTitle && ecosystemCopy) {
    ecosystem.querySelectorAll('[data-ecosystem-node]').forEach((node) => {
      node.addEventListener('click', () => {
        ecosystem.querySelectorAll('[data-ecosystem-node]').forEach((item) => item.classList.toggle('is-active', item === node));
        const detail = ecosystemDetails[node.dataset.ecosystemNode] || ecosystemDetails.website;
        ecosystemTitle.textContent = detail[0];
        ecosystemCopy.textContent = detail[1];
      });
    });
  }

  const form = document.querySelector('[data-project-review-form]');
  if (!form) return;
  const steps = Array.from(form.querySelectorAll('[data-form-step]'));
  const previous = form.querySelector('[data-form-prev]');
  const next = form.querySelector('[data-form-next]');
  const submit = form.querySelector('[data-form-submit]');
  const submitLabel = form.querySelector('[data-form-submit-label]');
  const submitSpinner = form.querySelector('[data-form-submit-spinner]');
  const submitLabelDefault = submitLabel?.textContent || '';
  const progressLabel = document.querySelector('[data-form-progress]');
  const progressBar = document.querySelector('[data-progress-bar]');
  const indicators = Array.from(document.querySelectorAll('[data-step-indicator]'));
  const status = form.querySelector('[data-form-status]');
  const success = document.querySelector('[data-form-success]');
  let activeStep = 0;

  const showStatus = (message) => { status.hidden = false; status.textContent = message; };
  const clearStatus = () => { status.hidden = true; status.textContent = ''; };
  const checkedValues = (name) => Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((input) => input.value);
  const valueOf = (name) => {
    const field = form.elements[name];
    if (!field) return '';
    if (field instanceof RadioNodeList) return Array.from(field).find((item) => item.checked)?.value || '';
    return String(field.value || '').trim();
  };
  const csrfToken = () => {
    const match = document.cookie.match(/(?:^|;\s*)nwp_csrf=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  };
  const conditionValues = (name) => {
    const field = form.elements[name];
    if (!field) return [];
    if (field instanceof RadioNodeList) return Array.from(field).filter((item) => item.checked).map((item) => item.value);
    return [field.value].filter(Boolean);
  };
  const matches = (condition) => {
    const [name, expected = ''] = condition.split(':');
    const wanted = expected.split(',').map((item) => item.trim());
    return conditionValues(name).some((value) => wanted.includes(value));
  };
  const syncConditionals = () => {
    form.querySelectorAll('[data-show-when]').forEach((container) => {
      const visible = matches(container.dataset.showWhen);
      container.hidden = !visible;
      container.querySelectorAll('input, textarea, select').forEach((field) => { field.disabled = !visible; });
    });
  };
  const validateChoiceGroups = (step) => {
    const group = Array.from(step.querySelectorAll('[data-min-checks]')).find((candidate) => !candidate.closest('[hidden]') && candidate.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)').length < Number(candidate.dataset.minChecks || 0));
    if (!group) return true;
    showStatus(message('لطفاً حداقل یک گزینه را انتخاب کنید.', 'Please select at least one option.'));
    group.querySelector('input')?.focus();
    return false;
  };
  const enforceMaximums = (event) => {
    if (event.target.type !== 'checkbox' || !event.target.checked) return;
    const group = event.target.closest('[data-max-checks]');
    if (!group) return;
    const max = Number(group.dataset.maxChecks);
    if (group.querySelectorAll('input[type="checkbox"]:checked').length > max) {
      event.target.checked = false;
      showStatus(message(`حداکثر ${max} اولویت انتخاب کنید.`, `Choose up to ${max} priorities.`));
    }
  };
  const validateStep = () => {
    if (!validateChoiceGroups(steps[activeStep])) return false;
    const invalid = Array.from(steps[activeStep].querySelectorAll('input:not([type="hidden"]), textarea, select')).find((field) => !field.disabled && !field.checkValidity());
    if (!invalid) return true;
    invalid.reportValidity();
    showStatus(message('لطفاً موارد این مرحله را کامل کنید.', 'Please complete the required fields in this step.'));
    return false;
  };
  const setStep = (index, focusStep = true) => {
    activeStep = Math.max(0, Math.min(index, steps.length - 1));
    syncConditionals();
    steps.forEach((step, stepIndex) => { step.hidden = stepIndex !== activeStep; });
    indicators.forEach((indicator) => {
      const number = Number(indicator.dataset.stepIndicator);
      indicator.classList.toggle('is-active', number === activeStep + 1);
      indicator.classList.toggle('is-complete', number < activeStep + 1);
    });
    previous.hidden = activeStep === 0;
    next.hidden = activeStep === steps.length - 1;
    submit.hidden = activeStep !== steps.length - 1;
    progressLabel.textContent = message(`مرحله ${activeStep + 1} از ${steps.length}`, `Step ${activeStep + 1} of ${steps.length}`);
    progressBar.style.width = `${((activeStep + 1) / steps.length) * 100}%`;
    clearStatus();
    if (focusStep) {
      indicators[activeStep]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      steps[activeStep].querySelector('legend')?.focus();
    }
  };

  const query = new URLSearchParams(window.location.search);
  const utmMapping = { utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign', utmContent: 'utm_content' };
  Object.entries(utmMapping).forEach(([inputName, queryName]) => { if (form.elements[inputName]) form.elements[inputName].value = query.get(queryName) || ''; });
  if (form.elements.formStartedAt) form.elements.formStartedAt.value = String(Date.now());
  syncConditionals();
  form.addEventListener('input', syncConditionals);
  form.addEventListener('change', (event) => { syncConditionals(); enforceMaximums(event); });
  previous.addEventListener('click', () => setStep(activeStep - 1));
  next.addEventListener('click', () => { if (validateStep()) setStep(activeStep + 1); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateStep()) return;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    if (submitLabel) submitLabel.textContent = message('در حال ارسال…', 'Sending…');
    if (submitSpinner) submitSpinner.hidden = false;
    const arrayNames = ['customerTypes', 'primaryProblems', 'impactAreas', 'websiteChallenges', 'userRoles', 'automationTasks', 'reportingNeeds', 'aiWorkAreas', 'ecommerceProducts', 'businessGoals', 'priorities', 'existingAssets'];
    const scalarNames = ['businessType', 'companySize', 'otherCustomerType', 'otherProblem', 'otherImpact', 'severity', 'currentWorkflow', 'timeConsumingTasks', 'duplicatedWhere', 'systemsTools', 'repeatedData', 'leadTracking', 'lostLeads', 'salesStageVisibility', 'websiteStatus', 'websiteUrl', 'portalNeed', 'needsIntegration', 'integrationSystems', 'automationValue', 'reportingMethod', 'hasKnowledgeBase', 'ecommerceRelevant', 'ecommerceRequirements', 'expectedOutcome', 'timeline', 'budgetLevel', 'finalProblem'];
    const answers = {};
    arrayNames.forEach((name) => { answers[name] = checkedValues(name); });
    scalarNames.forEach((name) => { answers[name] = valueOf(name); });
    const payload = {
      fullName: valueOf('fullName'), email: valueOf('email'), phone: valueOf('phone'), companyName: valueOf('companyName'),
      preferredContact: valueOf('preferredContact'), consent: Boolean(form.elements.consent.checked), website: valueOf('website'),
      formStartedAt: Number(valueOf('formStartedAt')), utmSource: valueOf('utmSource'), utmMedium: valueOf('utmMedium'),
      utmCampaign: valueOf('utmCampaign'), utmContent: valueOf('utmContent'), answers, locale: english ? 'en' : 'fa',
    };
    try {
      const response = await fetch('/api/project-reviews', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrfToken() }, credentials: 'same-origin', body: JSON.stringify(payload) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        if (response.status === 429) throw new Error(message('تعداد تلاش‌ها زیاد است. لطفاً چند دقیقه بعد دوباره امتحان کنید.', 'Too many attempts. Please try again in a few minutes.'));
        if (result.fields) {
          if (english) {
            const name = Object.keys(result.fields).find((key) => key !== 'formStartedAt');
            const field = name && form.querySelector(`[name="${CSS.escape(name)}"]`);
            if (field) {
              const stepIndex = steps.indexOf(field.closest('[data-form-step]'));
              if (stepIndex >= 0) setStep(stepIndex);
              field.focus();
            }
            throw new Error(name ? `Please review the ${name.replace(/([A-Z])/g, ' $1').toLowerCase()} field.` : 'Please wait a moment and try again.');
          }
          throw new Error(Object.values(result.fields).find((value) => value !== 'invalid') || 'لطفاً اطلاعات فرم را بررسی کنید.');
        }
        throw new Error(message('ثبت درخواست فعلاً ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.', 'We could not submit your request. Please try again shortly.'));
      }
      form.hidden = true;
      success.hidden = false;
      success.focus();
      document.dispatchEvent(new CustomEvent('nwp:lead-success', { detail: { form: 'project_review', duplicate: Boolean(result.duplicate) } }));
    } catch (error) {
      showStatus(error.message || message('ثبت درخواست با مشکل روبه‌رو شد.', 'We could not submit your request.'));
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      if (submitLabel) submitLabel.textContent = submitLabelDefault;
      if (submitSpinner) submitSpinner.hidden = true;
    }
  });
  setStep(0, false);
})();
