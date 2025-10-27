<?php

namespace App\Services;

use App\Models\TopupRequest;
use App\Models\WalletTransaction;
use App\Models\User;
use App\Models\Booking;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Notify topup request created
     */
    public function notifyTopupRequestCreated(TopupRequest $topupRequest): void
    {
        try {
            // Notify agency users
            $agencyUsers = $topupRequest->agency->users()->where('status', 'active')->get();
            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Topup Request Created', 'emails.topup-request-created', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                ]);
            }

            // Notify admin users who can approve
            $adminUsers = User::whereHas('roles.permissions', function ($query) {
                $query->where('name', 'wallet.topup.approve');
            })->where('status', 'active')->get();

            foreach ($adminUsers as $admin) {
                $this->sendEmail($admin->email, 'New Topup Request Requires Approval', 'emails.topup-request-pending', [
                    'admin' => $admin,
                    'topupRequest' => $topupRequest,
                ]);
            }

            // Log notification
            Log::info('Topup request notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'agency_id' => $topupRequest->agency_id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send topup request notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify topup request approved
     */
    public function notifyTopupRequestApproved(TopupRequest $topupRequest, User $approver): void
    {
        try {
            // Notify agency users
            $agencyUsers = $topupRequest->agency->users()->where('status', 'active')->get();
            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Topup Request Approved', 'emails.topup-request-approved', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                    'approver' => $approver,
                ]);
            }

            // Log notification
            Log::info('Topup request approval notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'approver_id' => $approver->id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send topup approval notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify topup request second approved
     */
    public function notifyTopupRequestSecondApproved(TopupRequest $topupRequest, User $approver): void
    {
        try {
            // Notify agency users
            $agencyUsers = $topupRequest->agency->users()->where('status', 'active')->get();
            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Topup Request Fully Approved', 'emails.topup-request-second-approved', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                    'approver' => $approver,
                ]);
            }

            // Log notification
            Log::info('Topup request second approval notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'approver_id' => $approver->id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send topup second approval notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify topup request rejected
     */
    public function notifyTopupRequestRejected(TopupRequest $topupRequest, User $rejector, string $reason): void
    {
        try {
            // Notify agency users
            $agencyUsers = $topupRequest->agency->users()->where('status', 'active')->get();
            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Topup Request Rejected', 'emails.topup-request-rejected', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                    'rejector' => $rejector,
                    'reason' => $reason,
                ]);
            }

            // Log notification
            Log::info('Topup request rejection notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'rejector_id' => $rejector->id,
                'reason' => $reason,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send topup rejection notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify topup processed
     */
    public function notifyTopupProcessed(TopupRequest $topupRequest, WalletTransaction $transaction): void
    {
        try {
            // Notify agency users
            $agencyUsers = $topupRequest->agency->users()->where('status', 'active')->get();
            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Topup Processed Successfully', 'emails.topup-processed', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                    'transaction' => $transaction,
                ]);
            }

            // Log notification
            Log::info('Topup processed notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'transaction_id' => $transaction->id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send topup processed notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify high-risk transaction
     */
    public function notifyHighRiskTransaction(WalletTransaction $transaction, array $riskData): void
    {
        try {
            // Notify security team
            $securityUsers = User::whereHas('roles.permissions', function ($query) {
                $query->where('name', 'wallet.security.manage');
            })->where('status', 'active')->get();

            foreach ($securityUsers as $user) {
                $this->sendEmail($user->email, 'High Risk Transaction Detected', 'emails.high-risk-transaction', [
                    'user' => $user,
                    'transaction' => $transaction,
                    'riskData' => $riskData,
                ]);
            }

            // Log notification
            Log::warning('High risk transaction notifications sent', [
                'transaction_id' => $transaction->id,
                'risk_score' => $riskData['risk_score'],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send high risk transaction notifications', [
                'transaction_id' => $transaction->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify fraud detected
     */
    public function notifyFraudDetected(TopupRequest $topupRequest, array $fraudData): void
    {
        try {
            // Notify security team
            $securityUsers = User::whereHas('roles.permissions', function ($query) {
                $query->where('name', 'wallet.security.manage');
            })->where('status', 'active')->get();

            foreach ($securityUsers as $user) {
                $this->sendEmail($user->email, 'Fraud Detected in Topup Request', 'emails.fraud-detected', [
                    'user' => $user,
                    'topupRequest' => $topupRequest,
                    'fraudData' => $fraudData,
                ]);
            }

            // Log notification
            Log::critical('Fraud detection notifications sent', [
                'topup_request_id' => $topupRequest->id,
                'fraud_indicators' => $fraudData['indicators'],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send fraud detection notifications', [
                'topup_request_id' => $topupRequest->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify booking confirmed
     */
    public function notifyBookingConfirmed(Booking $booking): void
    {
        try {
            // Get agency users
            $agencyUsers = $booking->agency->users()->where('status', 'active')->get();

            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Booking Confirmed', 'emails.booking-confirmed', [
                    'user' => $user,
                    'booking' => $booking,
                ]);
            }

            // Log notification
            Log::info('Booking confirmation notifications sent', [
                'booking_id' => $booking->id,
                'agency_id' => $booking->agency_id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send booking confirmation notifications', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Notify booking cancelled
     */
    public function notifyBookingCancelled(Booking $booking): void
    {
        try {
            // Get agency users
            $agencyUsers = $booking->agency->users()->where('status', 'active')->get();

            foreach ($agencyUsers as $user) {
                $this->sendEmail($user->email, 'Booking Cancelled', 'emails.booking-cancelled', [
                    'user' => $user,
                    'booking' => $booking,
                ]);
            }

            // Log notification
            Log::info('Booking cancellation notifications sent', [
                'booking_id' => $booking->id,
                'agency_id' => $booking->agency_id,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send booking cancellation notifications', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Send email notification
     */
    private function sendEmail(string $email, string $subject, string $template, array $data): void
    {
        try {
            Mail::send($template, $data, function ($message) use ($email, $subject) {
                $message->to($email)
                    ->subject($subject);
            });
        } catch (\Exception $e) {
            Log::error('Failed to send email notification', [
                'email' => $email,
                'subject' => $subject,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Send SMS notification (placeholder for future implementation)
     */
    public function sendSms(string $phone, string $message): void
    {
        // TODO: Implement SMS service integration
        Log::info('SMS notification would be sent', [
            'phone' => $phone,
            'message' => $message,
        ]);
    }

    /**
     * Send push notification (placeholder for future implementation)
     */
    public function sendPushNotification(User $user, string $title, string $message, array $data = []): void
    {
        // TODO: Implement push notification service
        Log::info('Push notification would be sent', [
            'user_id' => $user->id,
            'title' => $title,
            'message' => $message,
            'data' => $data,
        ]);
    }
}
