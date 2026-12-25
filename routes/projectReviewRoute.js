const express = require('express');
const rateLimit = require('express-rate-limit');
const sql = require('mssql');
const validator = require('validator');
const dbConfig = require('../config/db');
const { sendEmail, getConfiguredRecipients } = require('../models/mailer');

const router = express.Router();

const SETS = {
  companySize: new Set(['personal', 'small', 'team_5_20', 'company_20_100', 'enterprise', 'prelaunch']),
  customerTypes: new Set(['b2c', 'b2b', 'both', 'internal', 'other']),
  primaryProblems: new Set(['low_sales', 'followup', 'scattered_customer_data', 'manual_work', 'spreadsheet_messaging', 'disconnected_systems', 'no_reporting', 'unclear_business', 'website_not_converting', 'site_slow', 'legacy_system', 'ready_software_limited', 'online_sales', 'customer_portal', 'needs_crm', 'needs_automation', 'needs_ai', 'api_integration', 'security_concern', 'seo_visibility', 'conversion_low', 'new_idea', 'unknown_problem', 'other']),
  severity: new Set(['low', 'medium', 'high', 'critical']),
  impactAreas: new Set(['sales', 'team_time', 'cost', 'customer_satisfaction', 'speed', 'management', 'reporting', 'growth', 'security', 'user_experience', 'other']),
  currentWorkflow: new Set(['manual', 'excel', 'messengers', 'multiple_tools', 'crm', 'erp', 'custom_software', 'current_portal', 'mixed', 'no_process']),
  repeatedData: new Set(['yes', 'no', 'not_sure']),
  leadTracking: new Set(['none', 'excel', 'messengers', 'crm', 'accounting', 'website', 'multiple', 'other']),
  lostLeads: new Set(['often', 'sometimes', 'rarely', 'never', 'unknown']),
  salesStageVisibility: new Set(['yes', 'partly', 'no']),
  websiteStatus: new Set(['yes', 'no', 'building']),
  websiteChallenges: new Set(['design', 'speed', 'sales', 'conversion', 'seo', 'content', 'limited', 'hard_development', 'security', 'mobile', 'integration', 'errors', 'other']),
  portalNeed: new Set(['yes', 'no', 'maybe', 'unknown']),
  userRoles: new Set(['manager', 'employee', 'customer', 'seller', 'supplier', 'representative', 'accountant', 'other']),
  needsIntegration: new Set(['yes', 'no', 'maybe', 'unknown']),
  automationTasks: new Set(['data_entry', 'initial_response', 'messages', 'followup', 'orders', 'invoices', 'reports', 'transfer', 'assignments', 'reminders', 'support', 'documents', 'other']),
  reportingNeeds: new Set(['sales', 'customers', 'conversion', 'staff', 'orders', 'profit_cost', 'inventory', 'campaigns', 'projects', 'support', 'other']),
  reportingMethod: new Set(['automatic', 'manual', 'excel', 'multiple_systems', 'none']),
  aiWorkAreas: new Set(['support', 'questions', 'documents', 'content', 'classification', 'recommendation', 'internal_search', 'analysis', 'sales', 'none', 'other']),
  hasKnowledgeBase: new Set(['yes', 'no', 'not_sure']),
  ecommerceRelevant: new Set(['yes', 'no', 'maybe']),
  ecommerceProducts: new Set(['physical', 'digital', 'services', 'subscription', 'b2b', 'marketplace', 'mixed']),
  businessGoals: new Set(['increase_sales', 'more_customers', 'less_manual', 'lower_cost', 'team_speed', 'fewer_errors', 'customer_experience', 'management_information', 'business_growth', 'new_product', 'digitize_process', 'other']),
  priorities: new Set(['speed', 'architecture', 'scalability', 'security', 'cost', 'user_experience', 'seo', 'automation', 'reporting']),
  timeline: new Set(['urgent', 'under_one_month', 'one_to_three_months', 'three_to_six_months', 'over_six_months', 'unknown']),
  budgetLevel: new Set(['unknown', 'small', 'medium', 'large', 'enterprise', 'assessment']),
  existingAssets: new Set(['domain', 'hosting', 'website', 'uiux', 'branding', 'database', 'api', 'software', 'documents', 'none', 'other']),
};

const ARRAY_FIELDS = Object.keys(SETS).filter((name) => !['companySize', 'severity', 'currentWorkflow', 'repeatedData', 'leadTracking', 'lostLeads', 'salesStageVisibility', 'websiteStatus', 'portalNeed', 'needsIntegration', 'reportingMethod', 'hasKnowledgeBase', 'ecommerceRelevant', 'timeline', 'budgetLevel'].includes(name));
const TEXT_FIELDS = ['businessType', 'otherCustomerType', 'otherProblem', 'otherImpact', 'timeConsumingTasks', 'duplicatedWhere', 'systemsTools', 'websiteUrl', 'integrationSystems', 'automationValue', 'ecommerceRequirements', 'expectedOutcome', 'finalProblem'];
const TEXT_LIMITS = {
  businessType: 150, otherCustomerType: 300, otherProblem: 500, otherImpact: 300, timeConsumingTasks: 1200,
  duplicatedWhere: 600, systemsTools: 1200, websiteUrl: 500, integrationSystems: 800, automationValue: 600,
  ecommerceRequirements: 800, expectedOutcome: 800, finalProblem: 1200,
};

const LABELS = {
  companySize: { personal: 'شخصی / فریلنسر', small: 'کسب‌وکار کوچک', team_5_20: 'تیم ۵ تا ۲۰ نفر', company_20_100: 'شرکت ۲۰ تا ۱۰۰ نفر', enterprise: 'سازمان بزرگ‌تر', prelaunch: 'هنوز شروع نکرده‌ام' },
  customerTypes: { b2c: 'مصرف‌کننده نهایی (B2C)', b2b: 'کسب‌وکارها (B2B)', both: 'B2C و B2B', internal: 'کاربران داخلی سازمان', other: 'سایر' },
  primaryProblems: { low_sales: 'فروش کم', followup: 'پیگیری دیرهنگام مشتری', scattered_customer_data: 'پراکندگی اطلاعات مشتری', manual_work: 'کارهای دستی', spreadsheet_messaging: 'وابستگی به Excel و پیام‌رسان', disconnected_systems: 'عدم اتصال سیستم‌ها', no_reporting: 'نبود گزارش مدیریتی', unclear_business: 'نبود دید کافی از کسب‌وکار', website_not_converting: 'نتیجه نگرفتن از سایت', site_slow: 'کندی سایت یا نرم‌افزار', legacy_system: 'سیستم قدیمی', ready_software_limited: 'کافی نبودن نرم‌افزار آماده', online_sales: 'فروش آنلاین', customer_portal: 'پنل مشتری', needs_crm: 'نیاز به مدیریت مشتری و سرنخ', needs_automation: 'نیاز به اتوماسیون', needs_ai: 'فرصت هوش مصنوعی', api_integration: 'اتصال از طریق API', security_concern: 'نگرانی امنیتی', seo_visibility: 'دیده‌نشدن در گوگل', conversion_low: 'نرخ تبدیل پایین', new_idea: 'ایده جدید', unknown_problem: 'نامشخص بودن دقیق مشکل', other: 'سایر' },
  severity: { low: 'کم', medium: 'متوسط', high: 'زیاد', critical: 'بحرانی' },
  impactAreas: { sales: 'فروش', team_time: 'زمان تیم', cost: 'هزینه‌ها', customer_satisfaction: 'رضایت مشتری', speed: 'سرعت انجام کار', management: 'مدیریت', reporting: 'گزارش‌گیری', growth: 'رشد کسب‌وکار', security: 'امنیت', user_experience: 'تجربه کاربر', other: 'سایر' },
  currentWorkflow: { manual: 'کاملاً دستی', excel: 'بیشتر با Excel', messengers: 'با پیام‌رسان‌ها', multiple_tools: 'با چند نرم‌افزار مختلف', crm: 'با CRM', erp: 'با ERP', custom_software: 'نرم‌افزار اختصاصی', current_portal: 'سایت یا پنل فعلی', mixed: 'ترکیبی از چند روش', no_process: 'فرایند مشخص نداریم' },
  repeatedData: { yes: 'بله', no: 'خیر', not_sure: 'مطمئن نیستم' },
  websiteStatus: { yes: 'بله', no: 'خیر', building: 'در حال ساخت' },
  portalNeed: { yes: 'بله', no: 'خیر', maybe: 'احتمالاً', unknown: 'نمی‌دانم' },
  needsIntegration: { yes: 'بله', no: 'خیر', maybe: 'احتمالاً', unknown: 'نمی‌دانم' },
  reportingMethod: { automatic: 'خودکار', manual: 'دستی', excel: 'Excel', multiple_systems: 'چند سیستم', none: 'گزارش مشخص نداریم' },
  hasKnowledgeBase: { yes: 'بله', no: 'خیر', not_sure: 'مطمئن نیستم' },
  ecommerceRelevant: { yes: 'بله', no: 'خیر', maybe: 'احتمالاً' },
  timeline: { urgent: 'فوری', under_one_month: 'کمتر از ۱ ماه', one_to_three_months: '۱ تا ۳ ماه', three_to_six_months: '۳ تا ۶ ماه', over_six_months: 'بیشتر از ۶ ماه', unknown: 'هنوز مشخص نیست' },
  budgetLevel: { unknown: 'هنوز مشخص نکرده‌ایم', small: 'پروژه کوچک', medium: 'پروژه متوسط', large: 'پروژه جدی / چندبخشی', enterprise: 'پروژه سازمانی', assessment: 'بعد از بررسی نیازها مشخص شود' },
  priorities: { speed: 'سرعت اجرا', architecture: 'کیفیت معماری', scalability: 'قابلیت توسعه آینده', security: 'امنیت', cost: 'هزینه', user_experience: 'تجربه کاربر', seo: 'SEO', automation: 'اتوماسیون', reporting: 'گزارش‌گیری' },
  businessGoals: { increase_sales: 'افزایش فروش', more_customers: 'افزایش تعداد مشتری', less_manual: 'کاهش کار دستی', lower_cost: 'کاهش هزینه', team_speed: 'افزایش سرعت تیم', fewer_errors: 'جلوگیری از خطا', customer_experience: 'تجربه بهتر مشتری', management_information: 'اطلاعات مدیریتی دقیق', business_growth: 'رشد کسب‌وکار', new_product: 'راه‌اندازی محصول جدید', digitize_process: 'دیجیتالی کردن فرایندها', other: 'سایر' },
};

const limitText = (value, maxLength) => (typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n/g, '\n').trim().slice(0, maxLength) : '');
const normalizePhone = (value) => limitText(value, 30).replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))).replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[^+\d]/g, '');
const list = (value) => (Array.isArray(value) ? value.map((item) => limitText(item, 80)).filter(Boolean).slice(0, 40) : []);

const normalizeAnswers = (source) => {
  const input = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const shapeErrors = [];
  const answers = {};
  TEXT_FIELDS.forEach((name) => {
    if (input[name] !== undefined && Array.isArray(input[name])) shapeErrors.push(name);
    answers[name] = limitText(input[name], TEXT_LIMITS[name]);
  });
  Object.keys(SETS).forEach((name) => {
    if (ARRAY_FIELDS.includes(name)) {
      if (input[name] !== undefined && (!Array.isArray(input[name]) || input[name].length > 40)) shapeErrors.push(name);
      answers[name] = list(input[name]);
    } else {
      if (input[name] !== undefined && Array.isArray(input[name])) shapeErrors.push(name);
      answers[name] = limitText(input[name], 80);
    }
  });
  Object.defineProperty(answers, '__shapeErrors', { value: shapeErrors, enumerable: false });
  return answers;
};

const hasOnlyAllowed = (values, allowed) => Array.isArray(values) && values.length <= 40 && values.every((value) => allowed.has(value));
const has = (answers, name, value) => answers[name] === value;
const includes = (answers, name, value) => Array.isArray(answers[name]) && answers[name].includes(value);
const requireText = (fields, answers, name, min, message) => { if (answers[name].length < min) fields[name] = message; };

const validateAnswers = (answers) => {
  const fields = {};
  if (!answers || typeof answers !== 'object') return { answers: 'اطلاعات تشخیصی فرم نامعتبر است.' };
  if (answers.__shapeErrors?.length) answers.__shapeErrors.forEach((name) => { fields[name] = 'قالب پاسخ نامعتبر است.'; });
  Object.entries(SETS).forEach(([name, allowed]) => {
    if (ARRAY_FIELDS.includes(name)) {
      if (!hasOnlyAllowed(answers[name], allowed)) fields[name] = 'یکی از گزینه‌های انتخاب‌شده نامعتبر است.';
    } else if (answers[name] && !allowed.has(answers[name])) fields[name] = 'گزینه انتخاب‌شده نامعتبر است.';
  });
  requireText(fields, answers, 'businessType', 2, 'حوزه فعالیت کسب‌وکار را وارد کنید.');
  if (!answers.companySize) fields.companySize = 'اندازه کسب‌وکار را انتخاب کنید.';
  if (!answers.customerTypes.length) fields.customerTypes = 'حداقل یک نوع مشتری را انتخاب کنید.';
  if (includes(answers, 'customerTypes', 'other') && answers.otherCustomerType.length < 2) fields.otherCustomerType = 'نوع مشتری دیگر را بنویسید.';
  if (!answers.primaryProblems.length) fields.primaryProblems = 'حداقل یک مسئله را انتخاب کنید.';
  if (!answers.severity) fields.severity = 'شدت اثر مشکل را انتخاب کنید.';
  if (!answers.impactAreas.length) fields.impactAreas = 'حداقل یک حوزه اثر را انتخاب کنید.';
  if (!answers.currentWorkflow) fields.currentWorkflow = 'روش فعلی انجام کار را انتخاب کنید.';
  requireText(fields, answers, 'timeConsumingTasks', 5, 'کارهای زمان‌گیر تیم را کوتاه توضیح دهید.');
  if (!answers.repeatedData) fields.repeatedData = 'وضعیت ورود تکراری اطلاعات را مشخص کنید.';
  if (has(answers, 'repeatedData', 'yes')) requireText(fields, answers, 'duplicatedWhere', 2, 'محل ورود تکراری اطلاعات را بنویسید.');
  const crmNeeded = ['scattered_customer_data', 'followup', 'needs_crm'].some((value) => includes(answers, 'primaryProblems', value));
  if (crmNeeded) {
    if (!answers.leadTracking) fields.leadTracking = 'روش ثبت مشتری را انتخاب کنید.';
    if (!answers.lostLeads) fields.lostLeads = 'وضعیت پیگیری مشتری را مشخص کنید.';
    if (!answers.salesStageVisibility) fields.salesStageVisibility = 'وضعیت مرحله فروش را مشخص کنید.';
  }
  if (!answers.websiteStatus) fields.websiteStatus = 'وضعیت سایت یا سیستم آنلاین را مشخص کنید.';
  if (has(answers, 'websiteStatus', 'yes')) {
    if (!answers.websiteChallenges.length) fields.websiteChallenges = 'حداقل یک مشکل سیستم فعلی را انتخاب کنید.';
    if (answers.websiteUrl && !validator.isURL(answers.websiteUrl, { require_protocol: true, protocols: ['http', 'https'] })) fields.websiteUrl = 'نشانی سایت باید با http:// یا https:// شروع شود.';
  }
  if (!answers.portalNeed) fields.portalNeed = 'نیاز به پنل کاربری را مشخص کنید.';
  if (['yes', 'maybe'].includes(answers.portalNeed) && !answers.userRoles.length) fields.userRoles = 'حداقل یک نقش کاربری را انتخاب کنید.';
  if (!answers.needsIntegration) fields.needsIntegration = 'نیاز به تبادل اطلاعات را مشخص کنید.';
  if (['yes', 'maybe'].includes(answers.needsIntegration)) requireText(fields, answers, 'integrationSystems', 2, 'سیستم‌هایی را که باید متصل شوند بنویسید.');
  if (['manual_work', 'spreadsheet_messaging', 'needs_automation'].some((value) => includes(answers, 'primaryProblems', value)) && !answers.automationTasks.length) fields.automationTasks = 'حداقل یک کار تکراری را انتخاب کنید.';
  if (['no_reporting', 'unclear_business'].some((value) => includes(answers, 'primaryProblems', value))) {
    if (!answers.reportingNeeds.length) fields.reportingNeeds = 'حداقل یک نیاز گزارش‌گیری را انتخاب کنید.';
    if (!answers.reportingMethod) fields.reportingMethod = 'روش تهیه گزارش را انتخاب کنید.';
  }
  if (includes(answers, 'primaryProblems', 'needs_ai')) {
    if (!answers.aiWorkAreas.length) fields.aiWorkAreas = 'حداقل یک حوزه کاری را انتخاب کنید.';
    if (!answers.hasKnowledgeBase) fields.hasKnowledgeBase = 'وضعیت اطلاعات داخلی را مشخص کنید.';
  }
  if (includes(answers, 'primaryProblems', 'online_sales')) {
    if (!answers.ecommerceRelevant) fields.ecommerceRelevant = 'ارتباط فروش آنلاین با پروژه را مشخص کنید.';
    if (['yes', 'maybe'].includes(answers.ecommerceRelevant) && !answers.ecommerceProducts.length) fields.ecommerceProducts = 'نوع محصول یا خدمت را انتخاب کنید.';
  }
  if (!answers.businessGoals.length) fields.businessGoals = 'حداقل یک هدف را انتخاب کنید.';
  requireText(fields, answers, 'expectedOutcome', 5, 'نتیجه مورد انتظار را کوتاه بنویسید.');
  if (!answers.priorities.length || answers.priorities.length > 3) fields.priorities = 'بین ۱ تا ۳ اولویت انتخاب کنید.';
  if (!answers.timeline) fields.timeline = 'زمان‌بندی پروژه را انتخاب کنید.';
  if (!answers.budgetLevel) fields.budgetLevel = 'سطح بودجه را انتخاب کنید.';
  if (!answers.existingAssets.length) fields.existingAssets = 'حداقل یک دارایی موجود را انتخاب کنید.';
  requireText(fields, answers, 'finalProblem', 10, 'مشکل اصلی را در چند کلمه توضیح دهید.');
  return fields;
};

const canonicalizeAnswers = (source) => {
  const answers = { ...source };
  if (!includes(answers, 'customerTypes', 'other')) answers.otherCustomerType = '';
  if (!includes(answers, 'primaryProblems', 'other')) answers.otherProblem = '';
  if (!includes(answers, 'impactAreas', 'other')) answers.otherImpact = '';
  if (answers.repeatedData !== 'yes') answers.duplicatedWhere = '';
  const crmNeeded = ['scattered_customer_data', 'followup', 'needs_crm'].some((value) => includes(answers, 'primaryProblems', value));
  if (!crmNeeded) ['leadTracking', 'lostLeads', 'salesStageVisibility'].forEach((name) => { answers[name] = ''; });
  if (answers.websiteStatus !== 'yes') { answers.websiteChallenges = []; answers.websiteUrl = ''; }
  if (!['yes', 'maybe'].includes(answers.portalNeed)) answers.userRoles = [];
  if (!['yes', 'maybe'].includes(answers.needsIntegration)) answers.integrationSystems = '';
  if (!['manual_work', 'spreadsheet_messaging', 'needs_automation'].some((value) => includes(answers, 'primaryProblems', value))) { answers.automationTasks = []; answers.automationValue = ''; }
  if (!['no_reporting', 'unclear_business'].some((value) => includes(answers, 'primaryProblems', value))) { answers.reportingNeeds = []; answers.reportingMethod = ''; }
  if (!includes(answers, 'primaryProblems', 'needs_ai')) { answers.aiWorkAreas = []; answers.hasKnowledgeBase = ''; }
  if (!includes(answers, 'primaryProblems', 'online_sales')) { answers.ecommerceRelevant = ''; answers.ecommerceProducts = []; answers.ecommerceRequirements = ''; }
  if (!['yes', 'maybe'].includes(answers.ecommerceRelevant)) { answers.ecommerceProducts = []; answers.ecommerceRequirements = ''; }
  return answers;
};

const addUnique = (items, value) => { if (!items.includes(value)) items.push(value); };
const deriveDiagnosis = (answers) => {
  const possibleNeeds = [];
  const painAreas = [];
  const problems = answers.primaryProblems || [];
  const challenge = answers.websiteChallenges || [];
  const addNeed = (tag, condition) => { if (condition) addUnique(possibleNeeds, tag); };
  addNeed('crm', ['scattered_customer_data', 'followup', 'needs_crm'].some((value) => problems.includes(value)) || answers.lostLeads === 'often');
  addNeed('business_automation', ['manual_work', 'spreadsheet_messaging', 'needs_automation'].some((value) => problems.includes(value)) || answers.automationTasks?.length > 0);
  addNeed('custom_software', ['customer_portal', 'ready_software_limited', 'new_idea'].some((value) => problems.includes(value)));
  addNeed('ecommerce', answers.ecommerceRelevant === 'yes' || problems.includes('online_sales') && answers.ecommerceRelevant === 'maybe');
  addNeed('website_redesign', problems.includes('website_not_converting') || answers.websiteStatus === 'yes' && challenge.some((value) => ['design', 'content', 'limited', 'mobile'].includes(value)));
  addNeed('technical_seo', problems.includes('seo_visibility') || challenge.includes('seo'));
  addNeed('performance', problems.includes('site_slow') || challenge.includes('speed'));
  addNeed('dashboard', ['no_reporting', 'unclear_business'].some((value) => problems.includes(value)) || answers.reportingNeeds?.length > 0);
  addNeed('api_integration', ['disconnected_systems', 'api_integration'].some((value) => problems.includes(value)) || ['yes', 'maybe'].includes(answers.needsIntegration));
  addNeed('ai_assistant', problems.includes('needs_ai') && answers.aiWorkAreas?.length > 0);
  addNeed('security', problems.includes('security_concern') || challenge.includes('security'));
  addNeed('legacy_modernization', problems.includes('legacy_system'));
  if (!possibleNeeds.length) possibleNeeds.push('discovery_workshop');

  if (['low_sales', 'followup', 'online_sales', 'conversion_low'].some((value) => problems.includes(value))) addUnique(painAreas, 'sales');
  if (['manual_work', 'spreadsheet_messaging', 'disconnected_systems', 'needs_automation'].some((value) => problems.includes(value))) addUnique(painAreas, 'operations');
  if (['no_reporting', 'unclear_business'].some((value) => problems.includes(value))) addUnique(painAreas, 'reporting');
  if (['scattered_customer_data', 'followup', 'needs_crm', 'customer_portal'].some((value) => problems.includes(value))) addUnique(painAreas, 'customer_management');
  if (possibleNeeds.some((value) => ['custom_software', 'api_integration', 'legacy_modernization', 'performance'].includes(value))) addUnique(painAreas, 'technology');
  if (['online_sales', 'new_idea', 'seo_visibility', 'conversion_low'].some((value) => problems.includes(value))) addUnique(painAreas, 'growth');
  if (['website_not_converting', 'conversion_low'].some((value) => problems.includes(value)) || challenge.some((value) => ['design', 'mobile'].includes(value))) addUnique(painAreas, 'user_experience');
  if (problems.includes('security_concern') || challenge.includes('security')) addUnique(painAreas, 'security');
  if (!painAreas.length) painAreas.push('technology');

  const severityScore = { low: 8, medium: 18, high: 28, critical: 38 }[answers.severity] || 0;
  const timelineScore = { urgent: 14, under_one_month: 10, one_to_three_months: 7, three_to_six_months: 4, over_six_months: 2, unknown: 0 }[answers.timeline] || 0;
  const priorityScore = Math.min(100, 10 + severityScore + timelineScore + Math.min(problems.length * 3, 24) + Math.min(painAreas.length * 3, 18) + (answers.companySize === 'enterprise' ? 10 : 0));
  const leadComplexity = answers.companySize === 'enterprise' ? 'enterprise' : possibleNeeds.length >= 5 || priorityScore >= 75 ? 'complex' : possibleNeeds.length >= 3 || priorityScore >= 45 ? 'medium' : 'simple';
  return { possibleNeeds, painAreas, priorityScore, leadComplexity };
};

const getSiteOrigin = (req) => {
  const configured = String(process.env.PUBLIC_SITE_URL || process.env.SITE_URL || 'https://nickswebprojects.site').trim().replace(/\/$/, '');
  try { return new URL(configured).origin; } catch { return `${req.protocol}://${req.get('host')}`; }
};
const isSameOrigin = (req) => {
  const origin = req.get('origin');
  if (!origin) return true;
  return new Set([`${req.protocol}://${req.get('host')}`, getSiteOrigin(req)]).has(origin);
};
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const displayList = (answers, name) => (answers[name] || []).map((value) => LABELS[name]?.[value] || value).join('، ') || '—';

const leadRateLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'rate_limited' } });

router.post('/api/project-reviews', leadRateLimiter, async (req, res) => {
  if (!req.is('application/json') || !isSameOrigin(req)) return res.status(403).json({ error: 'invalid_request' });
  const input = req.body && typeof req.body === 'object' ? req.body : {};
  if (typeof input.website === 'string' && input.website.trim()) return res.status(200).json({ ok: true });
  const fullName = limitText(input.fullName, 150);
  const email = validator.normalizeEmail(limitText(input.email, 320), { gmail_remove_dots: false }) || '';
  const phone = normalizePhone(input.phone);
  const companyName = limitText(input.companyName, 200);
  const preferredContact = limitText(input.preferredContact, 40);
  const formStartedAt = Number(input.formStartedAt);
  const rawAnswers = normalizeAnswers(input.answers);
  const rawFields = validateAnswers(rawAnswers);
  const answers = canonicalizeAnswers(rawAnswers);
  const fields = validateAnswers(answers);
  Object.assign(fields, rawFields);
  if (fullName.length < 2) fields.fullName = 'نام و نام خانوادگی را وارد کنید.';
  if (!email || !validator.isEmail(email)) fields.email = 'یک ایمیل کاری معتبر وارد کنید.';
  if (phone.length < 7) fields.phone = 'شماره تماس معتبر وارد کنید.';
  if (!['email', 'phone', 'whatsapp'].includes(preferredContact)) fields.preferredContact = 'روش تماس ترجیحی را انتخاب کنید.';
  if (input.consent !== true) fields.consent = 'برای ثبت درخواست باید با بررسی اطلاعات موافقت کنید.';
  const age = Date.now() - formStartedAt;
  if (!Number.isFinite(formStartedAt) || age < 1200 || age > 2 * 60 * 60 * 1000) fields.formStartedAt = 'invalid';
  if (Object.keys(fields).length) return res.status(400).json({ error: 'validation_failed', fields });

  const diagnosis = deriveDiagnosis(answers);
  const persistedAnswers = { ...answers };
  const service = diagnosis.possibleNeeds[0] === 'discovery_workshop' ? 'discovery' : diagnosis.possibleNeeds[0];
  const mainProblem = answers.finalProblem || answers.expectedOutcome || displayList(answers, 'primaryProblems');
  const requiredFeatures = limitText([answers.systemsTools, answers.integrationSystems, answers.ecommerceRequirements, answers.automationValue].filter(Boolean).join('\n'), 1200);
  const targetMarket = displayList(answers, 'customerTypes');
  const db = req.app.get('dbConfig') || dbConfig;
  try {
    const pool = await sql.connect(db);
    const duplicate = await pool.request().input('Email', sql.NVarChar(320), email).input('PhoneNumber', sql.NVarChar(30), phone).query(`SELECT TOP 1 LeadId FROM dbo.ProjectReviewLead_tbl WHERE (Email = @Email OR PhoneNumber = @PhoneNumber) AND SubmittedAt >= DATEADD(MINUTE, -10, SYSUTCDATETIME())`);
    if (duplicate.recordset.length) return res.status(200).json({ ok: true, duplicate: true });
    await pool.request()
      .input('FullName', sql.NVarChar(150), fullName).input('Email', sql.NVarChar(320), email).input('PhoneNumber', sql.NVarChar(30), phone)
      .input('CompanyName', sql.NVarChar(200), companyName || '—').input('Service', sql.NVarChar(80), service)
      .input('WebsiteUrl', sql.NVarChar(500), answers.websiteUrl || null).input('MainProblem', sql.NVarChar(1200), mainProblem)
      .input('RequiredFeatures', sql.NVarChar(1200), requiredFeatures || null).input('TargetMarket', sql.NVarChar(500), targetMarket)
      .input('BudgetRange', sql.NVarChar(80), answers.budgetLevel).input('Timeline', sql.NVarChar(80), answers.timeline).input('PreferredContact', sql.NVarChar(40), preferredContact)
      .input('BusinessType', sql.NVarChar(150), answers.businessType).input('CompanySize', sql.NVarChar(50), answers.companySize)
      .input('PrimaryProblem', sql.NVarChar(1200), displayList(answers, 'primaryProblems')).input('Priority', sql.NVarChar(500), displayList(answers, 'priorities'))
      .input('Status', sql.NVarChar(40), 'new').input('AnswersJson', sql.NVarChar(sql.MAX), JSON.stringify(persistedAnswers))
      .input('DiagnosticTags', sql.NVarChar(sql.MAX), JSON.stringify(diagnosis)).input('PainAreas', sql.NVarChar(sql.MAX), JSON.stringify(diagnosis.painAreas))
      .input('PriorityScore', sql.Int, diagnosis.priorityScore).input('LeadComplexity', sql.NVarChar(30), diagnosis.leadComplexity)
      .input('Source', sql.NVarChar(50), input.locale === 'en' ? 'NWP_EN' : 'NWP_FA').input('LandingPage', sql.NVarChar(100), input.locale === 'en' ? '/project-review' : '/fa/project-review')
      .input('UtmSource', sql.NVarChar(200), limitText(input.utmSource, 200) || null).input('UtmMedium', sql.NVarChar(200), limitText(input.utmMedium, 200) || null)
      .input('UtmCampaign', sql.NVarChar(200), limitText(input.utmCampaign, 200) || null).input('UtmContent', sql.NVarChar(200), limitText(input.utmContent, 200) || null)
      .input('Referrer', sql.NVarChar(500), limitText(req.get('referer'), 500) || null).input('SubmittedAt', sql.DateTime2(3), new Date())
      .query(`INSERT INTO dbo.ProjectReviewLead_tbl (FullName, Email, PhoneNumber, CompanyName, Service, WebsiteUrl, MainProblem, RequiredFeatures, TargetMarket, BudgetRange, Timeline, PreferredContact, BusinessType, CompanySize, PrimaryProblem, Priority, Status, AnswersJson, DiagnosticTags, PainAreas, PriorityScore, LeadComplexity, Source, LandingPage, UtmSource, UtmMedium, UtmCampaign, UtmContent, Referrer, SubmittedAt) VALUES (@FullName, @Email, @PhoneNumber, @CompanyName, @Service, @WebsiteUrl, @MainProblem, @RequiredFeatures, @TargetMarket, @BudgetRange, @Timeline, @PreferredContact, @BusinessType, @CompanySize, @PrimaryProblem, @Priority, @Status, @AnswersJson, @DiagnosticTags, @PainAreas, @PriorityScore, @LeadComplexity, @Source, @LandingPage, @UtmSource, @UtmMedium, @UtmCampaign, @UtmContent, @Referrer, @SubmittedAt)`);

    const summary = diagnosis.possibleNeeds.map((tag) => tag.replaceAll('_', ' ')).join(' + ');
    const textMessage = `درخواست مشاوره رایگان جدید\nنام: ${fullName}\nکسب‌وکار: ${answers.businessType}\nتشخیص اولیه سیستم: ${summary}\nامتیاز اولویت: ${diagnosis.priorityScore}\nپیچیدگی: ${diagnosis.leadComplexity}`;
    const htmlMessage = `<strong>درخواست مشاوره رایگان جدید</strong><br>نام: ${escapeHtml(fullName)}<br>کسب‌وکار: ${escapeHtml(answers.businessType)}<br>تشخیص اولیه سیستم: ${escapeHtml(summary)}<br>امتیاز اولویت: ${diagnosis.priorityScore}<br>پیچیدگی: ${escapeHtml(diagnosis.leadComplexity)}`;
    try {
      await sendEmail(getConfiguredRecipients(), 'درخواست مشاوره رایگان جدید', textMessage, htmlMessage, { replyTo: email, replyToName: fullName });
    } catch (mailError) {
      console.error('Project-review notification failed:', mailError.code || mailError.name || 'unknown_error');
    }
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Project-review lead persistence failed:', error.code || error.name || 'unknown_error');
    return res.status(500).json({ error: 'lead_unavailable' });
  }
});

router.normalizeAnswers = normalizeAnswers;
router.canonicalizeAnswers = canonicalizeAnswers;
router.validateAnswers = validateAnswers;
router.deriveDiagnosis = deriveDiagnosis;
router.LABELS = LABELS;
module.exports = router;
