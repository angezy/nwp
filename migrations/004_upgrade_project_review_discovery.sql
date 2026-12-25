/*
  Business discovery fields for ProjectReviewLead_tbl.
  This migration is additive and preserves existing project-review leads.
  Run after 002_create_project_review_leads.sql.

  JSON constraints use dynamic SQL because SQL Server may compile a whole
  batch before ALTER TABLE has added the referenced columns.
*/

IF OBJECT_ID(N'dbo.ProjectReviewLead_tbl', N'U') IS NOT NULL
BEGIN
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

    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE name = N'IX_ProjectReviewLead_Status_SubmittedAt'
          AND object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
    )
        CREATE INDEX IX_ProjectReviewLead_Status_SubmittedAt
            ON dbo.ProjectReviewLead_tbl (Status, SubmittedAt);

    IF NOT EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
          AND name IN (N'CK_ProjectReviewLead_AnswersJson', N'CK_ProjectReviewLead_AnswersJson_IsJson')
    )
        EXEC sys.sp_executesql N'
            ALTER TABLE dbo.ProjectReviewLead_tbl
                ADD CONSTRAINT CK_ProjectReviewLead_AnswersJson
                CHECK (AnswersJson IS NULL OR ISJSON(AnswersJson) = 1);';

    IF NOT EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
          AND name IN (N'CK_ProjectReviewLead_DiagnosticTags', N'CK_ProjectReviewLead_DiagnosticTags_IsJson')
    )
        EXEC sys.sp_executesql N'
            ALTER TABLE dbo.ProjectReviewLead_tbl
                ADD CONSTRAINT CK_ProjectReviewLead_DiagnosticTags
                CHECK (DiagnosticTags IS NULL OR ISJSON(DiagnosticTags) = 1);';

    IF NOT EXISTS (
        SELECT 1 FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.ProjectReviewLead_tbl')
          AND name IN (N'CK_ProjectReviewLead_PainAreas', N'CK_ProjectReviewLead_PainAreas_IsJson')
    )
        EXEC sys.sp_executesql N'
            ALTER TABLE dbo.ProjectReviewLead_tbl
                ADD CONSTRAINT CK_ProjectReviewLead_PainAreas
                CHECK (PainAreas IS NULL OR ISJSON(PainAreas) = 1);';
END;
