import React, { useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { 
    FaPlus, 
    FaEdit, 
    FaTrash, 
    FaToggleOn, 
    FaToggleOff, 
    FaClock, 
    FaUsers,
    FaCoins,
    FaCheckCircle,
    FaTimesCircle
} from 'react-icons/fa';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { formatAmount } from '@/Utils/formatters';

export default function Index({ workflows }) {
    const { flash } = usePage().props;

    const toggleWorkflowStatus = (workflowId) => {
        if (confirm('Are you sure you want to toggle this workflow status?')) {
            router.post(`/admin/approval-workflows/${workflowId}/toggle-status`);
        }
    };

    const deleteWorkflow = (workflowId) => {
        if (confirm('Are you sure you want to delete this workflow? This action cannot be undone.')) {
            router.delete(`/admin/approval-workflows/${workflowId}`);
        }
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <Badge variant="success" className="flex items-center space-x-1">
                <FaCheckCircle className="w-3 h-3" />
                <span>Active</span>
            </Badge>
        ) : (
            <Badge variant="secondary" className="flex items-center space-x-1">
                <FaTimesCircle className="w-3 h-3" />
                <span>Inactive</span>
            </Badge>
        );
    };

    return (
        <AdminLayout>
            <Head title="Approval Workflows Management" />

            <div className="min-h-screen bg-gray-50">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Approval Workflows</h1>
                            <p className="text-gray-600 mt-2">Manage wallet topup approval workflows and thresholds</p>
                        </div>
                        <Link href="/admin/approval-workflows/create">
                            <Button>
                                <FaPlus className="w-4 h-4 mr-2" />
                                Create New Workflow
                            </Button>
                        </Link>
                    </div>

                    {/* Flash Messages */}
                    {flash?.success && (
                        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-6">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
                            {flash.error}
                        </div>
                    )}

                    {/* Workflows List */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Configured Workflows</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {workflows && workflows.length > 0 ? (
                                <div className="space-y-4">
                                    {workflows.map((workflow) => (
                                        <div
                                            key={workflow.id}
                                            className="p-6 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow"
                                        >
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center space-x-4">
                                                    <h3 className="text-lg font-semibold text-gray-900">
                                                        {workflow.name}
                                                    </h3>
                                                    {getStatusBadge(workflow.is_active)}
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <Link href={`/admin/approval-workflows/${workflow.id}/edit`}>
                                                        <Button variant="outline" size="sm">
                                                            <FaEdit className="w-4 h-4" />
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => toggleWorkflowStatus(workflow.id)}
                                                        className={workflow.is_active ? 'text-orange-600 hover:text-orange-700' : 'text-green-600 hover:text-green-700'}
                                                    >
                                                        {workflow.is_active ? (
                                                            <FaToggleOff className="w-4 h-4" />
                                                        ) : (
                                                            <FaToggleOn className="w-4 h-4" />
                                                        )}
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => deleteWorkflow(workflow.id)}
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <FaTrash className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                                {/* Amount Range */}
                                                <div className="flex items-center space-x-2">
                                                    <FaCoins className="w-4 h-4 text-green-600" />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">Amount Range</p>
                                                        <p className="text-sm text-gray-600">
                                                            {formatAmount(workflow.min_amount)}
                                                            {workflow.max_amount ? ` - ${formatAmount(workflow.max_amount)}` : '+'} AFN
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Approval Chain */}
                                                <div className="flex items-center space-x-2">
                                                    <FaUsers className="w-4 h-4 text-blue-600" />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">Approval Chain</p>
                                                        <p className="text-sm text-gray-600">
                                                            {workflow.approval_chain.join(' → ')}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Timeout */}
                                                <div className="flex items-center space-x-2">
                                                    <FaClock className="w-4 h-4 text-orange-600" />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">Timeout</p>
                                                        <p className="text-sm text-gray-600">
                                                            {workflow.timeout_hours} hours
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Dual Approval */}
                                                <div className="flex items-center space-x-2">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">Dual Approval</p>
                                                        <p className="text-sm text-gray-600">
                                                            {workflow.requires_dual_approval ? (
                                                                <Badge variant="warning">Required</Badge>
                                                            ) : (
                                                                <Badge variant="secondary">Not Required</Badge>
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <FaUsers className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Workflows Configured</h3>
                                    <p className="text-gray-500 mb-4">Create your first approval workflow to get started</p>
                                    <Link href="/admin/approval-workflows/create">
                                        <Button>
                                            <FaPlus className="w-4 h-4 mr-2" />
                                            Create Workflow
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
