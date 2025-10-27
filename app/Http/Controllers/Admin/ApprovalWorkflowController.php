<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\WalletApprovalWorkflow;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ApprovalWorkflowController extends Controller
{
    /**
     * Display a listing of approval workflows
     */
    public function index(): Response
    {
        $workflows = WalletApprovalWorkflow::orderBy('min_amount')->get();

        return Inertia::render('Admin/ApprovalWorkflows/Index', [
            'workflows' => $workflows->map(function ($workflow) {
                return [
                    'id' => $workflow->id,
                    'name' => $workflow->name,
                    'min_amount' => $workflow->min_amount,
                    'max_amount' => $workflow->max_amount,
                    'approval_chain' => $workflow->approval_chain,
                    'requires_dual_approval' => $workflow->requires_dual_approval,
                    'timeout_hours' => $workflow->timeout_hours,
                    'is_active' => $workflow->is_active,
                    'created_at' => $workflow->created_at,
                    'updated_at' => $workflow->updated_at,
                ];
            })
        ]);
    }

    /**
     * Show the form for creating a new approval workflow
     */
    public function create(): Response
    {
        return Inertia::render('Admin/ApprovalWorkflows/Create');
    }

    /**
     * Store a newly created approval workflow
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'min_amount' => 'required|numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0|gt:min_amount',
            'approval_chain' => 'required|array|min:1',
            'approval_chain.*' => 'required|string|in:admin,manager,supervisor,director',
            'requires_dual_approval' => 'boolean',
            'timeout_hours' => 'required|integer|min:1|max:8760', // Max 1 year
            'is_active' => 'boolean',
        ]);

        WalletApprovalWorkflow::create($validated);

        return redirect()->route('admin.approval-workflows.index')
            ->with('success', 'Approval workflow created successfully');
    }

    /**
     * Display the specified approval workflow
     */
    public function show(WalletApprovalWorkflow $approvalWorkflow): Response
    {
        return Inertia::render('Admin/ApprovalWorkflows/Show', [
            'workflow' => [
                'id' => $approvalWorkflow->id,
                'name' => $approvalWorkflow->name,
                'min_amount' => $approvalWorkflow->min_amount,
                'max_amount' => $approvalWorkflow->max_amount,
                'approval_chain' => $approvalWorkflow->approval_chain,
                'requires_dual_approval' => $approvalWorkflow->requires_dual_approval,
                'timeout_hours' => $approvalWorkflow->timeout_hours,
                'is_active' => $approvalWorkflow->is_active,
                'created_at' => $approvalWorkflow->created_at,
                'updated_at' => $approvalWorkflow->updated_at,
            ]
        ]);
    }

    /**
     * Show the form for editing the specified approval workflow
     */
    public function edit(WalletApprovalWorkflow $approvalWorkflow): Response
    {
        return Inertia::render('Admin/ApprovalWorkflows/Edit', [
            'workflow' => [
                'id' => $approvalWorkflow->id,
                'name' => $approvalWorkflow->name,
                'min_amount' => $approvalWorkflow->min_amount,
                'max_amount' => $approvalWorkflow->max_amount,
                'approval_chain' => $approvalWorkflow->approval_chain,
                'requires_dual_approval' => $approvalWorkflow->requires_dual_approval,
                'timeout_hours' => $approvalWorkflow->timeout_hours,
                'is_active' => $approvalWorkflow->is_active,
            ]
        ]);
    }

    /**
     * Update the specified approval workflow
     */
    public function update(Request $request, WalletApprovalWorkflow $approvalWorkflow): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'min_amount' => 'required|numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0|gt:min_amount',
            'approval_chain' => 'required|array|min:1',
            'approval_chain.*' => 'required|string|in:admin,manager,supervisor,director',
            'requires_dual_approval' => 'boolean',
            'timeout_hours' => 'required|integer|min:1|max:8760', // Max 1 year
            'is_active' => 'boolean',
        ]);

        $approvalWorkflow->update($validated);

        return redirect()->route('admin.approval-workflows.index')
            ->with('success', 'Approval workflow updated successfully');
    }

    /**
     * Remove the specified approval workflow
     */
    public function destroy(WalletApprovalWorkflow $approvalWorkflow): RedirectResponse
    {
        // Don't allow deletion if there are active topup requests using this workflow
        if ($approvalWorkflow->is_active) {
            return redirect()->route('admin.approval-workflows.index')
                ->with('error', 'Cannot delete an active approval workflow');
        }

        $approvalWorkflow->delete();

        return redirect()->route('admin.approval-workflows.index')
            ->with('success', 'Approval workflow deleted successfully');
    }

    /**
     * Toggle the active status of an approval workflow
     */
    public function toggleStatus(WalletApprovalWorkflow $approvalWorkflow): RedirectResponse
    {
        $approvalWorkflow->update([
            'is_active' => !$approvalWorkflow->is_active
        ]);

        $status = $approvalWorkflow->is_active ? 'activated' : 'deactivated';
        
        return redirect()->route('admin.approval-workflows.index')
            ->with('success', "Approval workflow {$status} successfully");
    }
}
