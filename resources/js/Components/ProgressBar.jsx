import React from 'react';
import { CheckCircle, Circle } from 'lucide-react';

export default function ProgressBar({ steps, currentStep, className = '' }) {
    return (
        <div className={`w-full ${className}`}>
            <div className="flex items-center justify-between">
                {steps.map((step, index) => {
                    const isCompleted = index < currentStep;
                    const isCurrent = index === currentStep;
                    const isUpcoming = index > currentStep;

                    return (
                        <div key={step.id} className="flex items-center">
                            {/* Step Circle */}
                            <div className="flex flex-col items-center">
                                <div className={`
                                    w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300
                                    ${isCompleted
                                        ? 'bg-green-500 border-green-500 text-white'
                                        : isCurrent
                                            ? 'bg-blue-500 border-blue-500 text-white'
                                            : 'bg-gray-100 border-gray-300 text-gray-400'
                                    }
                                `}>
                                    {isCompleted ? (
                                        <CheckCircle className="w-5 h-5" />
                                    ) : (
                                        <Circle className="w-5 h-5" />
                                    )}
                                </div>

                                {/* Step Label */}
                                <div className="mt-2 text-center">
                                    <div className={`
                                        text-sm font-medium transition-colors duration-300
                                        ${isCompleted || isCurrent
                                            ? 'text-gray-900'
                                            : 'text-gray-500'
                                        }
                                    `}>
                                        {step.label}
                                    </div>
                                    {step.description && (
                                        <div className={`
                                            text-xs mt-1 transition-colors duration-300
                                            ${isCompleted || isCurrent
                                                ? 'text-gray-600'
                                                : 'text-gray-400'
                                            }
                                        `}>
                                            {step.description}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Connector Line */}
                            {index < steps.length - 1 && (
                                <div className={`
                                    flex-1 h-0.5 mx-4 transition-colors duration-300
                                    ${isCompleted
                                        ? 'bg-green-500'
                                        : 'bg-gray-200'
                                    }
                                `} />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
