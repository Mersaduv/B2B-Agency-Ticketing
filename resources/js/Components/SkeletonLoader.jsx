import React from 'react';
import SkeletonTable from './SkeletonTable';
import SkeletonCard from './SkeletonCard';
import SkeletonList from './SkeletonList';
import SkeletonForm from './SkeletonForm';
import SkeletonStats from './SkeletonStats';

export default function SkeletonLoader({
    type = 'table',
    ...props
}) {
    const components = {
        table: SkeletonTable,
        card: SkeletonCard,
        list: SkeletonList,
        form: SkeletonForm,
        stats: SkeletonStats,
    };

    const Component = components[type] || SkeletonTable;

    return <Component {...props} />;
}

// Export individual components for direct use
export { SkeletonTable, SkeletonCard, SkeletonList, SkeletonForm, SkeletonStats };
