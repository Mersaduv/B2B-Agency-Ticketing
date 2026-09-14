import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import ScheduleForm from './ScheduleForm';

export default function EditSchedule({ schedule, routes, vehicleTypes, terminals }) {
    return (
        <TransportOperatorLayout title="ویرایش برنامه سفر">
            <Head title="ویرایش برنامه سفر" />
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ویرایش برنامه سفر</h1>
                        <p className="text-gray-600">تغییر مسیر، زمان، روزها و قیمت پایه</p>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>اطلاعات برنامه</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScheduleForm
                            schedule={schedule}
                            routes={routes}
                            vehicleTypes={vehicleTypes}
                            terminals={terminals}
                        />
                    </CardContent>
                </Card>
            </div>
        </TransportOperatorLayout>
    );
}
