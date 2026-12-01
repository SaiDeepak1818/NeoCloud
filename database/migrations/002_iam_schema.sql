-- NeoCloud PostgreSQL IAM Schema
CREATE TABLE IF NOT EXISTS iam_users (
    id VARCHAR(100) PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    password VARCHAR(255),
    provider VARCHAR(20) NOT NULL,
    sandbox_id VARCHAR(100) NOT NULL,
    access_key_id VARCHAR(100),
    secret_access_key VARCHAR(255),
    attached_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
    user_groups JSONB NOT NULL DEFAULT '["Developers"]'::jsonb,
    status VARCHAR(50) NOT NULL DEFAULT 'Active',
    arn VARCHAR(255) NOT NULL,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_iam_users_sandbox_provider ON iam_users(sandbox_id, provider);
CREATE INDEX IF NOT EXISTS idx_iam_users_username ON iam_users(username);
