/*
   ELECOMP lead capture
   Apply this migration to the same SQL Server database configured in .env.
   It is intentionally separate from the legacy WebsiteProjectForm_tbl table.
*/

IF OBJECT_ID(N'dbo.ElecompLead_tbl', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ElecompLead_tbl (
        LeadId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ElecompLead_tbl PRIMARY KEY,
        FullName NVARCHAR(150) NOT NULL,
        Mobile NVARCHAR(20) NOT NULL,
        CompanyName NVARCHAR(200) NULL,
        Email NVARCHAR(320) NULL,
        Services NVARCHAR(1000) NOT NULL,
        ProjectStage NVARCHAR(40) NOT NULL,
        Description NVARCHAR(1200) NULL,
        Source NVARCHAR(50) NOT NULL,
        LandingPage NVARCHAR(100) NOT NULL,
        UtmSource NVARCHAR(200) NULL,
        UtmMedium NVARCHAR(200) NULL,
        UtmCampaign NVARCHAR(200) NULL,
        UtmContent NVARCHAR(200) NULL,
        Referrer NVARCHAR(500) NULL,
        SubmittedAt DATETIME2(3) NOT NULL CONSTRAINT DF_ElecompLead_SubmittedAt DEFAULT SYSUTCDATETIME()
    );

    CREATE INDEX IX_ElecompLead_Source_SubmittedAt
        ON dbo.ElecompLead_tbl (Source, SubmittedAt);

    CREATE INDEX IX_ElecompLead_Mobile_Source_SubmittedAt
        ON dbo.ElecompLead_tbl (Mobile, Source, SubmittedAt);
END;
