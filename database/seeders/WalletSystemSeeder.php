<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\WalletApprovalWorkflow;
use App\Models\WalletFraudDetectionRule;
use App\Models\Agency;
use App\Models\WalletLimit;

class WalletSystemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Seed approval workflows
        $this->call(WalletApprovalWorkflowSeeder::class);

        // Create default fraud detection rules
        $this->createFraudDetectionRules();

        // Create default limits for agencies
        $this->createDefaultLimits();
    }

    private function createFraudDetectionRules(): void
    {
        $rules = [
            [
                'rule_name' => 'High Amount Transaction',
                'rule_type' => 'amount',
                'conditions' => [
                    ['field' => 'amount', 'operator' => '>', 'value' => 500000]
                ],
                'risk_score' => 30,
                'action' => 'require_approval',
                'is_active' => true,
            ],
            [
                'rule_name' => 'Off Hours Transaction',
                'rule_type' => 'time',
                'conditions' => [
                    ['field' => 'hour', 'operator' => '<', 'value' => 6],
                    ['field' => 'hour', 'operator' => '>', 'value' => 22]
                ],
                'risk_score' => 10,
                'action' => 'flag',
                'is_active' => true,
            ],
            [
                'rule_name' => 'Weekend Transaction',
                'rule_type' => 'time',
                'conditions' => [
                    ['field' => 'is_weekend', 'operator' => '==', 'value' => true]
                ],
                'risk_score' => 5,
                'action' => 'flag',
                'is_active' => true,
            ],
            [
                'rule_name' => 'New Agency High Amount',
                'rule_type' => 'pattern',
                'conditions' => [
                    ['field' => 'agency_age_days', 'operator' => '<', 'value' => 30],
                    ['field' => 'amount', 'operator' => '>', 'value' => 100000]
                ],
                'risk_score' => 25,
                'action' => 'require_approval',
                'is_active' => true,
            ],
            [
                'rule_name' => 'Frequent Topup Requests',
                'rule_type' => 'frequency',
                'conditions' => [
                    ['field' => 'topup_count_24h', 'operator' => '>', 'value' => 5]
                ],
                'risk_score' => 20,
                'action' => 'flag',
                'is_active' => true,
            ],
        ];

        foreach ($rules as $rule) {
            WalletFraudDetectionRule::firstOrCreate(
                ['rule_name' => $rule['rule_name']],
                $rule
            );
        }
    }

    private function createDefaultLimits(): void
    {
        // Create default limits for all agencies
        $agencies = Agency::all();

        foreach ($agencies as $agency) {
            // Daily limit: 50,000 AFN
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'daily_topup',
            ], [
                'limit_amount' => 50000,
                'used_amount' => 0,
                'period_start' => now()->startOfDay(),
                'period_end' => now()->endOfDay(),
                'is_active' => true,
            ]);

            // Monthly limit: 1,000,000 AFN
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'monthly_topup',
            ], [
                'limit_amount' => 1000000,
                'used_amount' => 0,
                'period_start' => now()->startOfMonth(),
                'period_end' => now()->endOfMonth(),
                'is_active' => true,
            ]);

            // Single transaction limit: 100,000 AFN
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'single_topup',
            ], [
                'limit_amount' => 100000,
                'used_amount' => 0,
                'period_start' => now()->startOfDay(),
                'period_end' => now()->endOfDay(),
                'is_active' => true,
            ]);
        }
    }
}
