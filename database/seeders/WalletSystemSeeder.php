<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\WalletFraudDetectionRule;
use App\Models\WalletApprovalWorkflow;
use App\Models\Agency;
use App\Models\WalletLimit;

class WalletSystemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->createFraudDetectionRules();
        $this->createApprovalWorkflows();
        $this->createDefaultLimits();
    }

    /**
     * Create default fraud detection rules
     */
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
                'rule_name' => 'Very High Amount Transaction',
                'rule_type' => 'amount',
                'conditions' => [
                    ['field' => 'amount', 'operator' => '>', 'value' => 1000000]
                ],
                'risk_score' => 50,
                'action' => 'block',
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
                'action' => 'require_approval',
                'is_active' => true,
            ],
            [
                'rule_name' => 'Suspicious User Agent',
                'rule_type' => 'pattern',
                'conditions' => [
                    ['field' => 'user_agent', 'operator' => 'regex', 'value' => '/bot|curl|wget|python|java/i']
                ],
                'risk_score' => 40,
                'action' => 'block',
                'is_active' => true,
            ],
            [
                'rule_name' => 'Missing User Agent',
                'rule_type' => 'pattern',
                'conditions' => [
                    ['field' => 'user_agent', 'operator' => '==', 'value' => '']
                ],
                'risk_score' => 30,
                'action' => 'require_approval',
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

    /**
     * Create default approval workflows
     */
    private function createApprovalWorkflows(): void
    {
        $workflows = [
            [
                'name' => 'Low Amount Workflow',
                'min_amount' => 100,
                'max_amount' => 10000,
                'approval_chain' => ['admin'],
                'requires_dual_approval' => false,
                'timeout_hours' => 24,
                'is_active' => true,
            ],
            [
                'name' => 'Medium Amount Workflow',
                'min_amount' => 10001,
                'max_amount' => 100000,
                'approval_chain' => ['admin', 'super_admin'],
                'requires_dual_approval' => false,
                'timeout_hours' => 48,
                'is_active' => true,
            ],
            [
                'name' => 'High Amount Workflow',
                'min_amount' => 100001,
                'max_amount' => 500000,
                'approval_chain' => ['admin', 'super_admin'],
                'requires_dual_approval' => true,
                'timeout_hours' => 72,
                'is_active' => true,
            ],
            [
                'name' => 'Very High Amount Workflow',
                'min_amount' => 500001,
                'max_amount' => 1000000,
                'approval_chain' => ['super_admin', 'admin'],
                'requires_dual_approval' => true,
                'timeout_hours' => 96,
                'is_active' => true,
            ],
        ];

        foreach ($workflows as $workflow) {
            WalletApprovalWorkflow::firstOrCreate(
                ['name' => $workflow['name']],
                $workflow
            );
        }
    }

    /**
     * Create default limits for existing agencies
     */
    private function createDefaultLimits(): void
    {
        $agencies = Agency::all();

        foreach ($agencies as $agency) {
            // Daily topup limit
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'daily_topup',
                'period_start' => now()->startOfDay(),
                'period_end' => now()->endOfDay(),
            ], [
                'limit_amount' => 500000,
                'used_amount' => 0,
                'is_active' => true,
            ]);

            // Monthly topup limit
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'monthly_topup',
                'period_start' => now()->startOfMonth(),
                'period_end' => now()->endOfMonth(),
            ], [
                'limit_amount' => 10000000,
                'used_amount' => 0,
                'is_active' => true,
            ]);

            // Single transaction limit
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'single_topup',
                'period_start' => now()->startOfDay(),
                'period_end' => now()->endOfDay(),
            ], [
                'limit_amount' => 1000000,
                'used_amount' => 0,
                'is_active' => true,
            ]);

            // Daily debit limit
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'daily_debit',
                'period_start' => now()->startOfDay(),
                'period_end' => now()->endOfDay(),
            ], [
                'limit_amount' => 2000000,
                'used_amount' => 0,
                'is_active' => true,
            ]);

            // Monthly debit limit
            WalletLimit::firstOrCreate([
                'agency_id' => $agency->id,
                'limit_type' => 'monthly_debit',
                'period_start' => now()->startOfMonth(),
                'period_end' => now()->endOfMonth(),
            ], [
                'limit_amount' => 50000000,
                'used_amount' => 0,
                'is_active' => true,
            ]);
        }
    }
}
