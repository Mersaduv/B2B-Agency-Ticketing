<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\WalletApprovalWorkflow;

class WalletApprovalWorkflowSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $workflows = [
            [
                'name' => 'Low Amount Workflow',
                'min_amount' => 0,
                'max_amount' => 10000,
                'approval_chain' => ['admin'],
                'requires_dual_approval' => false,
                'timeout_hours' => 24,
                'is_active' => true,
            ],
            [
                'name' => 'Medium Amount Workflow',
                'min_amount' => 10000,
                'max_amount' => 100000,
                'approval_chain' => ['admin', 'super_admin'],
                'requires_dual_approval' => false,
                'timeout_hours' => 12,
                'is_active' => true,
            ],
            [
                'name' => 'High Amount Workflow',
                'min_amount' => 100000,
                'max_amount' => 500000,
                'approval_chain' => ['admin', 'super_admin'],
                'requires_dual_approval' => true,
                'timeout_hours' => 6,
                'is_active' => true,
            ],
            [
                'name' => 'Very High Amount Workflow',
                'min_amount' => 500000,
                'max_amount' => null,
                'approval_chain' => ['admin', 'super_admin', 'financial_manager'],
                'requires_dual_approval' => true,
                'timeout_hours' => 2,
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
}
