/*
   Upgrade the existing Persian project-review lead table into a business
   discovery submission store. This migration is additive and preserves all
   existing rows and legacy columns from 002_create_project_review_leads.sql.
*/

IF OBJECT_ID(N'dbo.ProjectReviewLead_tbl', N'U') IS NULL
BEGIN
    THROW 51000, 'Run 002_create_project_review_leads.sql before this migration.', 1;
END;

IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'PhoneNumber') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD PhoneNumber NVARCHAR(30) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'BusinessType') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD BusinessType NVARCHAR(150) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'CompanySize') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD CompanySize NVARCHAR(50) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'PrimaryProblem') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD PrimaryProblem NVARCHAR(1200) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'Priority') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD Priority NVARCHAR(500) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'Status') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD Status NVARCHAR(40) NOT NULL CONSTRAINT DF_ProjectReviewLead_Status DEFAULT N'new';
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'AnswersJson') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD AnswersJson NVARCHAR(MAX) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'DiagnosticTags') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD DiagnosticTags NVARCHAR(MAX) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'PainAreas') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD PainAreas NVARCHAR(MAX) NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'PriorityScore') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD PriorityScore INT NULL;
IF COL_LENGTH(N'dbo.ProjectReviewLead_tbl', N'LeadComplexity') IS NULL
    ALTER TABLE dbo.ProjectReviewLead_tbl ADD LeadComplexity NVARCHAR(30) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ProjectReviewLead_Status_SubmittedAt' AND object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl'))
    CREATE INDEX IX_ProjectReviewLead_Status_SubmittedAt ON dbo.ProjectReviewLead_tbl (Status, SubmittedAt);

/*
  SQL Server can compile the whole batch before the ALTER TABLE statements
  above have made the new columns visible. Build JSON constraints dynamically
  so a first-time run does not fail with "Invalid column name".
*/
IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
      AND name IN (N'CK_ProjectReviewLead_AnswersJson_IsJson', N'CK_ProjectReviewLead_AnswersJson')
)
    EXEC sys.sp_executesql N'
        ALTER TABLE dbo.ProjectReviewLead_tbl
            ADD CONSTRAINT CK_ProjectReviewLead_AnswersJson_IsJson
            CHECK (AnswersJson IS NULL OR ISJSON(AnswersJson) = 1);';

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
      AND name IN (N'CK_ProjectReviewLead_DiagnosticTags_IsJson', N'CK_ProjectReviewLead_DiagnosticTags')
)
    EXEC sys.sp_executesql N'
        ALTER TABLE dbo.ProjectReviewLead_tbl
            ADD CONSTRAINT CK_ProjectReviewLead_DiagnosticTags_IsJson
            CHECK (DiagnosticTags IS NULL OR ISJSON(DiagnosticTags) = 1);';

IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
      AND name IN (N'CK_ProjectReviewLead_PainAreas_IsJson', N'CK_ProjectReviewLead_PainAreas')
)
    EXEC sys.sp_executesql N'
        ALTER TABLE dbo.ProjectReviewLead_tbl
            ADD CONSTRAINT CK_ProjectReviewLead_PainAreas_IsJson
            CHECK (PainAreas IS NULL OR ISJSON(PainAreas) = 1);';
