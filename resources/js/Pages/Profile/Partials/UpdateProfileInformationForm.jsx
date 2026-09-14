import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name,
            fullname: user.fullname || '',
            phone_number: user.phone_number || '',
            email: user.email,
        });

    const submit = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <form onSubmit={submit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <InputLabel htmlFor="fullname" value="نام کامل" />
                        <TextInput
                            id="fullname"
                            className="mt-1 block w-full"
                            value={data.fullname}
                            onChange={(e) => setData('fullname', e.target.value)}
                            autoComplete="name"
                        />
                        <InputError className="mt-2" message={errors.fullname} />
                    </div>

                    <div>
                        <InputLabel htmlFor="name" value="نام کاربری (سیستمی)" />
                        <TextInput
                            id="name"
                            className="mt-1 block w-full"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            autoComplete="username"
                        />
                        <InputError className="mt-2" message={errors.name} />
                    </div>

                    <div>
                        <InputLabel htmlFor="phone_number" value="شماره تماس" />
                        <TextInput
                            id="phone_number"
                            className="mt-1 block w-full"
                            value={data.phone_number}
                            onChange={(e) => setData('phone_number', e.target.value)}
                            autoComplete="tel"
                        />
                        <InputError className="mt-2" message={errors.phone_number} />
                    </div>

                    <div>
                        <InputLabel htmlFor="email" value="ایمیل" />
                        <TextInput
                            id="email"
                            type="email"
                            className="mt-1 block w-full"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            required
                            autoComplete="email"
                        />
                        <InputError className="mt-2" message={errors.email} />
                    </div>
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                        ایمیل شما تأیید نشده است.
                        <Link
                            href={route('verification.send')}
                            method="post"
                            as="button"
                            className="mr-2 underline hover:text-amber-950"
                        >
                            ارسال مجدد ایمیل تأیید
                        </Link>
                        {status === 'verification-link-sent' && (
                            <p className="mt-2 font-medium text-green-700">لینک تأیید ارسال شد.</p>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing}>ذخیره تغییرات</PrimaryButton>
                    <Transition
                        show={recentlySuccessful || status === 'profile-updated'}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-green-600">ذخیره شد.</p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
