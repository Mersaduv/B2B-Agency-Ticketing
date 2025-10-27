<?php

namespace App\Services;

use App\Models\Agency;
use App\Models\TopupRequest;
use App\Models\WalletTransaction;
use App\Models\WalletFraudDetectionRule;
use App\Models\WalletSecurityLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class FraudDetectionService
{
    private SecurityService $securityService;

    public function __construct(SecurityService $securityService)
    {
        $this->securityService = $securityService;
    }

    /**
     * Check transaction for fraud
     */
    public function checkTransaction(Agency $agency, string $type, float $amount, array $securityData): array
    {
        $indicators = [];
        $riskScore = 0;

        // Amount-based checks
        $amountRisk = $this->checkAmountRisk($amount, $agency);
        $riskScore += $amountRisk['score'];
        $indicators = array_merge($indicators, $amountRisk['indicators']);

        // Frequency-based checks
        $frequencyRisk = $this->checkFrequencyRisk($agency, $type, $amount);
        $riskScore += $frequencyRisk['score'];
        $indicators = array_merge($indicators, $frequencyRisk['indicators']);

        // Pattern-based checks
        $patternRisk = $this->checkPatternRisk($agency, $type, $amount, $securityData);
        $riskScore += $patternRisk['score'];
        $indicators = array_merge($indicators, $patternRisk['indicators']);

        // Time-based checks
        $timeRisk = $this->checkTimeRisk($securityData);
        $riskScore += $timeRisk['score'];
        $indicators = array_merge($indicators, $timeRisk['indicators']);

        // Location-based checks
        $locationRisk = $this->checkLocationRisk($securityData);
        $riskScore += $locationRisk['score'];
        $indicators = array_merge($indicators, $locationRisk['indicators']);

        // Apply fraud detection rules
        $ruleResults = WalletFraudDetectionRule::evaluateAllRules([
            'agency_id' => $agency->id,
            'type' => $type,
            'amount' => $amount,
            'ip_address' => $securityData['ip_address'],
            'user_agent' => $securityData['user_agent'],
            'timestamp' => $securityData['timestamp'],
        ]);

        $riskScore += $ruleResults['total_risk_score'];
        $indicators = array_merge($indicators, $ruleResults['triggered_rules']);

        return [
            'risk_score' => min($riskScore, 100),
            'indicators' => array_unique(array_filter($indicators, 'is_string')),
            'recommended_actions' => $ruleResults['recommended_actions'],
        ];
    }

    /**
     * Check topup request for fraud
     */
    public function checkTopupRequest(Agency $agency, float $amount, array $securityData): array
    {
        $indicators = [];
        $riskScore = 0;

        // Amount-based checks
        $amountRisk = $this->checkAmountRisk($amount, $agency);
        $riskScore += $amountRisk['score'];
        $indicators = array_merge($indicators, $amountRisk['indicators']);

        // Recent topup requests
        $recentTopups = $this->checkRecentTopups($agency, $amount);
        $riskScore += $recentTopups['score'];
        $indicators = array_merge($indicators, $recentTopups['indicators']);

        // Agency behavior patterns
        $behaviorRisk = $this->checkAgencyBehavior($agency, $amount);
        $riskScore += $behaviorRisk['score'];
        $indicators = array_merge($indicators, $behaviorRisk['indicators']);

        // Time-based checks
        $timeRisk = $this->checkTimeRisk($securityData);
        $riskScore += $timeRisk['score'];
        $indicators = array_merge($indicators, $timeRisk['indicators']);

        // Location-based checks
        $locationRisk = $this->checkLocationRisk($securityData);
        $riskScore += $locationRisk['score'];
        $indicators = array_merge($indicators, $locationRisk['indicators']);

        return [
            'risk_score' => min($riskScore, 100),
            'indicators' => array_unique($indicators),
        ];
    }

    /**
     * Check amount-based risk
     */
    private function checkAmountRisk(float $amount, Agency $agency): array
    {
        $indicators = [];
        $score = 0;

        // Very high amount
        if ($amount > 500000) {
            $indicators[] = 'very_high_amount';
            $score += 30;
        }
        // High amount
        elseif ($amount > 100000) {
            $indicators[] = 'high_amount';
            $score += 15;
        }

        // Check against agency's typical amounts
        $avgAmount = $this->getAgencyAverageAmount($agency);
        if ($avgAmount > 0 && $amount > ($avgAmount * 5)) {
            $indicators[] = 'unusual_amount';
            $score += 20;
        }

        // Round numbers (potential test amounts)
        if ($amount == 1000 || $amount == 10000 || $amount == 100000) {
            $indicators[] = 'round_amount';
            $score += 5;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check frequency-based risk
     */
    private function checkFrequencyRisk(Agency $agency, string $type, float $amount): array
    {
        $indicators = [];
        $score = 0;

        // Check recent transactions
        $recentCount = WalletTransaction::where('agency_id', $agency->id)
            ->where('type', $type)
            ->where('created_at', '>=', now()->subHours(1))
            ->count();

        if ($recentCount >= 10) {
            $indicators[] = 'high_frequency';
            $score += 25;
        } elseif ($recentCount >= 5) {
            $indicators[] = 'medium_frequency';
            $score += 10;
        }

        // Check daily volume
        $dailyVolume = WalletTransaction::where('agency_id', $agency->id)
            ->where('type', $type)
            ->where('created_at', '>=', now()->startOfDay())
            ->sum('amount');

        if ($dailyVolume > 1000000) {
            $indicators[] = 'high_daily_volume';
            $score += 20;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check pattern-based risk
     */
    private function checkPatternRisk(Agency $agency, string $type, float $amount, array $securityData): array
    {
        $indicators = [];
        $score = 0;

        // Check for identical amounts in short time
        $identicalCount = WalletTransaction::where('agency_id', $agency->id)
            ->where('amount', $amount)
            ->where('created_at', '>=', now()->subHours(24))
            ->count();

        if ($identicalCount >= 3) {
            $indicators[] = 'repeated_amounts';
            $score += 15;
        }

        // Check for sequential amounts
        $sequentialCount = WalletTransaction::where('agency_id', $agency->id)
            ->where('amount', '>=', $amount - 100)
            ->where('amount', '<=', $amount + 100)
            ->where('created_at', '>=', now()->subHours(6))
            ->count();

        if ($sequentialCount >= 5) {
            $indicators[] = 'sequential_amounts';
            $score += 10;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check time-based risk
     */
    private function checkTimeRisk(array $securityData): array
    {
        $indicators = [];
        $score = 0;

        $hour = now()->hour;

        // Off-hours transactions
        if ($hour < 6 || $hour > 22) {
            $indicators[] = 'off_hours';
            $score += 10;
        }

        // Weekend transactions
        if (now()->isWeekend()) {
            $indicators[] = 'weekend_transaction';
            $score += 5;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check location-based risk
     */
    private function checkLocationRisk(array $securityData): array
    {
        $indicators = [];
        $score = 0;

        // Check for VPN/Proxy indicators
        $suspiciousHeaders = [
            'x-forwarded-for',
            'x-real-ip',
            'cf-connecting-ip', // Cloudflare
        ];

        foreach ($suspiciousHeaders as $header) {
            if (isset($securityData[$header]) && !empty($securityData[$header])) {
                $indicators[] = 'proxy_detected';
                $score += 15;
                break;
            }
        }

        // Check for suspicious user agent
        $userAgent = $securityData['user_agent'] ?? '';
        if (empty($userAgent) || strlen($userAgent) < 10) {
            $indicators[] = 'suspicious_user_agent';
            $score += 10;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check recent topup requests
     */
    private function checkRecentTopups(Agency $agency, float $amount): array
    {
        $indicators = [];
        $score = 0;

        // Check recent topup requests
        $recentTopups = TopupRequest::where('agency_id', $agency->id)
            ->where('created_at', '>=', now()->subHours(24))
            ->count();

        if ($recentTopups >= 5) {
            $indicators[] = 'frequent_topup_requests';
            $score += 20;
        }

        // Check for similar amounts
        $similarAmounts = TopupRequest::where('agency_id', $agency->id)
            ->where('amount', '>=', $amount - 1000)
            ->where('amount', '<=', $amount + 1000)
            ->where('created_at', '>=', now()->subDays(7))
            ->count();

        if ($similarAmounts >= 3) {
            $indicators[] = 'similar_topup_amounts';
            $score += 15;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Check agency behavior patterns
     */
    private function checkAgencyBehavior(Agency $agency, float $amount): array
    {
        $indicators = [];
        $score = 0;

        // Check if agency is new
        if ($agency->created_at->diffInDays(now()) < 30) {
            $indicators[] = 'new_agency';
            $score += 10;
        }

        // Check if agency has been suspended before
        if ($agency->status === 'suspended') {
            $indicators[] = 'previously_suspended';
            $score += 25;
        }

        // Check KYC status
        if (!$agency->isKycApproved()) {
            $indicators[] = 'kyc_not_approved';
            $score += 20;
        }

        return ['score' => $score, 'indicators' => $indicators];
    }

    /**
     * Get agency average transaction amount
     */
    private function getAgencyAverageAmount(Agency $agency): float
    {
        return Cache::remember("agency_avg_amount_{$agency->id}", 3600, function () use ($agency) {
            return (float) WalletTransaction::where('agency_id', $agency->id)
                ->where('status', 'completed')
                ->where('created_at', '>=', now()->subDays(30))
                ->avg('amount');
        });
    }

    /**
     * Create fraud detection rules
     */
    public function createDefaultRules(): void
    {
        $rules = [
            [
                'rule_name' => 'High Amount Transaction',
                'rule_type' => 'amount',
                'conditions' => [
                    ['field' => 'amount', 'operator' => '>', 'value' => 500000]
                ],
                'risk_score' => 30,
                'action' => 'require_approval',
            ],
            [
                'rule_name' => 'Off Hours Transaction',
                'rule_type' => 'time',
                'conditions' => [
                    ['field' => 'hour', 'operator' => '<', 'value' => 6],
                    ['field' => 'hour', 'operator' => '>', 'value' => 22]
                ],
                'risk_score' => 10,
                'action' => 'flag',
            ],
            [
                'rule_name' => 'Weekend Transaction',
                'rule_type' => 'time',
                'conditions' => [
                    ['field' => 'is_weekend', 'operator' => '==', 'value' => true]
                ],
                'risk_score' => 5,
                'action' => 'flag',
            ],
            [
                'rule_name' => 'New Agency High Amount',
                'rule_type' => 'pattern',
                'conditions' => [
                    ['field' => 'agency_age_days', 'operator' => '<', 'value' => 30],
                    ['field' => 'amount', 'operator' => '>', 'value' => 100000]
                ],
                'risk_score' => 25,
                'action' => 'require_approval',
            ],
        ];

        foreach ($rules as $rule) {
            WalletFraudDetectionRule::firstOrCreate(
                ['rule_name' => $rule['rule_name']],
                $rule
            );
        }
    }
}
