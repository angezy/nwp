const test = require('node:test');
const assert = require('node:assert/strict');
const projectReviewRoute = require('../routes/projectReviewRoute');

const validAnswers = {
  businessType: 'خدمات حرفه‌ای', companySize: 'team_5_20', customerTypes: ['b2b'],
  primaryProblems: ['scattered_customer_data', 'manual_work', 'no_reporting', 'needs_ai'], severity: 'high', impactAreas: ['sales', 'team_time'],
  currentWorkflow: 'mixed', timeConsumingTasks: 'پیگیری مشتری و گزارش‌گیری', repeatedData: 'yes', duplicatedWhere: 'سایت و Excel',
  leadTracking: 'excel', lostLeads: 'sometimes', salesStageVisibility: 'partly', systemsTools: 'CRM و نرم‌افزار حسابداری', websiteStatus: 'no',
  portalNeed: 'no', needsIntegration: 'no', automationTasks: ['data_entry'], reportingNeeds: ['sales'], reportingMethod: 'excel',
  aiWorkAreas: ['support'], hasKnowledgeBase: 'not_sure', businessGoals: ['increase_sales', 'less_manual'], expectedOutcome: 'کاهش زمان کارهای تکراری',
  priorities: ['automation', 'reporting'], timeline: 'one_to_three_months', budgetLevel: 'medium', existingAssets: ['software'], finalProblem: 'پیگیری مشتریان و گزارش‌گیری زمان زیادی از تیم می‌گیرد.',
};

test('project discovery normalization and diagnosis are deterministic', () => {
  const normalized = projectReviewRoute.normalizeAnswers(validAnswers);
  const canonical = projectReviewRoute.canonicalizeAnswers(normalized);
  assert.deepEqual(projectReviewRoute.validateAnswers(canonical), {});
  assert.deepEqual(projectReviewRoute.deriveDiagnosis(canonical), projectReviewRoute.deriveDiagnosis(canonical));
  assert.ok(projectReviewRoute.deriveDiagnosis(canonical).possibleNeeds.includes('crm'));
  assert.ok(projectReviewRoute.deriveDiagnosis(canonical).possibleNeeds.includes('dashboard'));
});

test('conditional branches are required only when relevant', () => {
  const answers = projectReviewRoute.normalizeAnswers({ ...validAnswers, primaryProblems: ['low_sales'], leadTracking: '', lostLeads: '', salesStageVisibility: '' });
  assert.deepEqual(projectReviewRoute.validateAnswers(projectReviewRoute.canonicalizeAnswers(answers)), {});
  const website = projectReviewRoute.normalizeAnswers({ ...validAnswers, websiteStatus: 'yes', websiteChallenges: [] });
  assert.equal(projectReviewRoute.validateAnswers(projectReviewRoute.canonicalizeAnswers(website)).websiteChallenges, 'حداقل یک مشکل سیستم فعلی را انتخاب کنید.');
});

test('tampered values and more than three priorities are rejected', () => {
  const tampered = projectReviewRoute.normalizeAnswers({ ...validAnswers, companySize: 'admin', primaryProblems: ['unknown_tag'] });
  assert.ok(projectReviewRoute.validateAnswers(tampered).companySize);
  const tooMany = projectReviewRoute.normalizeAnswers({ ...validAnswers, priorities: ['speed', 'architecture', 'security', 'cost'] });
  assert.equal(projectReviewRoute.validateAnswers(tooMany).priorities, 'بین ۱ تا ۳ اولویت انتخاب کنید.');
});
