/*
   Persian project-review lead capture.
   Apply this migration to the SQL Server database configured in .env before
   enabling submissions on /fa/project-review in production.
*/

IF OBJECT_ID(N'dbo.ProjectReviewLead_tbl', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProjectReviewLead_tbl (
        LeadId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ProjectReviewLead_tbl PRIMARY KEY,
        FullName NVARCHAR(150) NOT NULL,
        Email NVARCHAR(320) NOT NULL,
        CompanyName NVARCHAR(200) NOT NULL,
        Service NVARCHAR(80) NOT NULL,
        WebsiteUrl NVARCHAR(500) NULL,
        MainProblem NVARCHAR(1200) NOT NULL,
        RequiredFeatures NVARCHAR(1200) NULL,
        TargetMarket NVARCHAR(500) NULL,
        BudgetRange NVARCHAR(80) NOT NULL,
        Timeline NVARCHAR(80) NOT NULL,
        PreferredContact NVARCHAR(40) NOT NULL,
        Source NVARCHAR(50) NOT NULL,
        LandingPage NVARCHAR(100) NOT NULL,
        UtmSource NVARCHAR(200) NULL,
        UtmMedium NVARCHAR(200) NULL,
        UtmCampaign NVARCHAR(200) NULL,
        UtmContent NVARCHAR(200) NULL,
        Referrer NVARCHAR(500) NULL,
        SubmittedAt DATETIME2(3) NOT NULL CONSTRAINT DF_ProjectReviewLead_SubmittedAt DEFAULT SYSUTCDATETIME()
    );

    CREATE INDEX IX_ProjectReviewLead_Email_SubmittedAt
        ON dbo.ProjectReviewLead_tbl (Email, SubmittedAt);
END;
