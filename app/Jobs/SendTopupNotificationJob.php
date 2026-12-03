<?php

namespace App\Jobs;

use App\Models\TopupRequest;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\NotificationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use Throwable;

class SendTopupNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public string $event,
        public int $topupRequestId,
        public ?int $actorId = null,
        public ?string $reason = null,
        public ?int $walletTransactionId = null,
    ) {
        $this->afterCommit();
        $this->onQueue('notifications');
    }

    public function handle(NotificationService $notifications): void
    {
        $topup = TopupRequest::with('agency.users')->find($this->topupRequestId);
        if (! $topup) {
            return;
        }

        $actor = $this->actorId ? User::find($this->actorId) : null;

        match ($this->event) {
            'created' => $notifications->notifyTopupRequestCreated($topup),
            'approved' => $actor
                ? $notifications->notifyTopupRequestApproved($topup, $actor)
                : null,
            'second_approved' => $actor
                ? $notifications->notifyTopupRequestSecondApproved($topup, $actor)
                : null,
            'rejected' => $actor
                ? $notifications->notifyTopupRequestRejected($topup, $actor, (string) $this->reason)
                : null,
            'processed' => $this->notifyProcessed($notifications, $topup),
            default => throw new InvalidArgumentException("Unknown topup notification event: {$this->event}"),
        };
    }

    private function notifyProcessed(NotificationService $notifications, TopupRequest $topup): void
    {
        $txn = $this->walletTransactionId
            ? WalletTransaction::find($this->walletTransactionId)
            : null;

        if (! $txn) {
            return;
        }

        $notifications->notifyTopupProcessed($topup, $txn);
    }

    public function failed(Throwable $e): void
    {
        Log::error('SendTopupNotificationJob failed', [
            'event' => $this->event,
            'topup_request_id' => $this->topupRequestId,
            'error' => $e->getMessage(),
        ]);
    }
}
