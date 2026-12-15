USE website_db;

SELECT COUNT(*) INTO @created_at_column_exists
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'users'
  AND COLUMN_NAME = 'created_at';

SET @created_at_migration = IF(
    @created_at_column_exists = 0,
    'ALTER TABLE users ADD COLUMN created_at TIMESTAMP NULL DEFAULT NULL',
    'SELECT 1'
);

PREPARE add_created_at_column FROM @created_at_migration;
EXECUTE add_created_at_column;
DEALLOCATE PREPARE add_created_at_column;
