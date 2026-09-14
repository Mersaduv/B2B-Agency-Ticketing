import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

export default function DeleteUserForm({ className = '' }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => setConfirmingUserDeletion(true);

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        clearErrors();
        reset();
    };

    return (
        <section className={className}>
            <p className="text-sm text-gray-600 mb-4">
                با حذف حساب، تمام اطلاعات شما برای همیشه پاک می‌شود. این عملیات قابل بازگشت نیست.
            </p>

            <DangerButton onClick={confirmUserDeletion}>حذف حساب کاربری</DangerButton>

            <Modal show={confirmingUserDeletion} onClose={closeModal}>
                <form onSubmit={deleteUser} className="p-6" dir="rtl">
                    <h2 className="text-lg font-medium text-gray-900">آیا از حذف حساب اطمینان دارید؟</h2>
                    <p className="mt-2 text-sm text-gray-600">
                        برای تأیید، رمز عبور خود را وارد کنید.
                    </p>

                    <div className="mt-6">
                        <InputLabel htmlFor="password" value="رمز عبور" className="sr-only" />
                        <TextInput
                            id="password"
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="mt-1 block w-full"
                            isFocused
                            placeholder="رمز عبور"
                        />
                        <InputError message={errors.password} className="mt-2" />
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <SecondaryButton type="button" onClick={closeModal}>انصراف</SecondaryButton>
                        <DangerButton disabled={processing}>حذف قطعی</DangerButton>
                    </div>
                </form>
            </Modal>
        </section>
    );
}
