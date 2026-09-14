import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';

export default function InfoCard({ icon: Icon, title, children, className = '' }) {
    return (
        <Card variant="brand" className={className}>
            <CardHeader variant="brand">
                <CardTitle variant="brand">
                    {Icon ? <Icon className="w-5 h-5 shrink-0" /> : null}
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
                {children}
            </CardContent>
        </Card>
    );
}
