<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Phase 1: Convert every MyISAM table to InnoDB so real foreign keys can exist.
 * No FK creation here — only engine change + integrity re-check hooks.
 */
return new class extends Migration
{
    public function up(): void
    {
        $driver = DB::getDriverName();
        if ($driver !== 'mysql') {
            return;
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=0');

        $tables = array_map(
            fn ($row) => array_values((array) $row)[0],
            DB::select('SHOW TABLES')
        );

        foreach ($tables as $table) {
            $status = DB::selectOne('SHOW TABLE STATUS LIKE '.$this->quote($table));
            $engine = strtoupper((string) ($status->Engine ?? ''));
            if ($engine === 'INNODB') {
                continue;
            }

            DB::statement("ALTER TABLE `{$table}` ENGINE=InnoDB");
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }

    public function down(): void
    {
        // Irreversible by design: reverting to MyISAM would drop FK capability.
    }

    private function quote(string $value): string
    {
        return DB::getPdo()->quote($value);
    }
};
