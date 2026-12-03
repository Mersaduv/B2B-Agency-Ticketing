<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Throwable;

/**
 * Safe helper for adding MySQL foreign keys idempotently.
 */
class ForeignKeyMigrator
{
    public static function add(
        string $table,
        string $column,
        string $referencedTable,
        string $referencedColumn = 'id',
        string $onDelete = 'restrict',
        string $onUpdate = 'cascade',
        ?string $constraintName = null
    ): void {
        if (! Schema::hasTable($table) || ! Schema::hasTable($referencedTable)) {
            return;
        }

        if (! Schema::hasColumn($table, $column) || ! Schema::hasColumn($referencedTable, $referencedColumn)) {
            return;
        }

        $name = $constraintName ?: self::defaultName($table, $column);

        if (self::constraintExists($name)) {
            return;
        }

        self::ensureIndex($table, $column, $name.'_idx');

        $onDeleteSql = self::actionSql($onDelete);
        $onUpdateSql = self::actionSql($onUpdate);

        try {
            DB::statement("
                ALTER TABLE `{$table}`
                ADD CONSTRAINT `{$name}`
                FOREIGN KEY (`{$column}`)
                REFERENCES `{$referencedTable}` (`{$referencedColumn}`)
                ON DELETE {$onDeleteSql}
                ON UPDATE {$onUpdateSql}
            ");
        } catch (Throwable $e) {
            throw new RuntimeException(
                "Failed adding FK {$name} on {$table}.{$column} -> {$referencedTable}.{$referencedColumn}: ".$e->getMessage(),
                previous: $e
            );
        }
    }

    public static function dropIfExists(string $table, string $column, ?string $constraintName = null): void
    {
        $name = $constraintName ?: self::defaultName($table, $column);
        if (! self::constraintExists($name)) {
            return;
        }

        DB::statement("ALTER TABLE `{$table}` DROP FOREIGN KEY `{$name}`");
    }

    public static function constraintExists(string $name): bool
    {
        $row = DB::selectOne(
            "SELECT CONSTRAINT_NAME
             FROM information_schema.TABLE_CONSTRAINTS
             WHERE TABLE_SCHEMA = DATABASE()
               AND CONSTRAINT_TYPE = 'FOREIGN KEY'
               AND CONSTRAINT_NAME = ?",
            [$name]
        );

        return (bool) $row;
    }

    public static function defaultName(string $table, string $column): string
    {
        $raw = "fk_{$table}_{$column}";
        // MySQL identifier limit 64
        return substr($raw, 0, 64);
    }

    private static function ensureIndex(string $table, string $column, string $indexName): void
    {
        $indexes = DB::select("SHOW INDEX FROM `{$table}` WHERE Column_name = ?", [$column]);
        if (! empty($indexes)) {
            return;
        }

        $indexName = substr($indexName, 0, 64);
        DB::statement("CREATE INDEX `{$indexName}` ON `{$table}` (`{$column}`)");
    }

    private static function actionSql(string $action): string
    {
        return match (strtolower($action)) {
            'cascade' => 'CASCADE',
            'set null', 'set_null' => 'SET NULL',
            'restrict' => 'RESTRICT',
            'no action', 'no_action' => 'NO ACTION',
            default => throw new RuntimeException("Unsupported FK action: {$action}"),
        };
    }
}
