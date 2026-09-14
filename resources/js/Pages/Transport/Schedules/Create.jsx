import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import ScheduleForm from './ScheduleForm';

export default function CreateSchedule({ routes, vehicleTypes, terminals }) {
    return (
        <TransportOperatorLayout title="ایجاد برنامه سفر">
            <Head title="ایجاد برنامه سفر" />
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ایجاد برنامه سفر</h1>
                        <p className="text-gray-600">برنامه تکرارشونده برای تولید سفر در روزهای مشخص</p>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>اطلاعات برنامه</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScheduleForm routes={routes} vehicleTypes={vehicleTypes} terminals={terminals} />
                    </CardContent>
                </Card>
            </div>
        </TransportOperatorLayout>
    );
}
