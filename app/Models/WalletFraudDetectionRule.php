<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\Auditable;

class WalletFraudDetectionRule extends Model
{
    use Auditable;

    protected $fillable = [
        'rule_name',
        'rule_type',
        'conditions',
        'risk_score',
        'action',
        'is_active',
        'description',
    ];

    protected $casts = [
        'conditions' => 'array',
        'risk_score' => 'integer',
        'is_active' => 'boolean',
    ];

    public function isActive(): bool
    {
        return $this->is_active;
    }

    public function evaluate(array $data): bool
    {
        if (!$this->isActive()) {
            return false;
        }

        foreach ($this->conditions as $condition) {
            $field = $condition['field'];
            $operator = $condition['operator'];
            $value = $condition['value'];

            if (!isset($data[$field])) {
                continue;
            }

            $fieldValue = $data[$field];

            switch ($operator) {
                case '>':
                    if (!($fieldValue > $value)) return false;
                    break;
                case '>=':
                    if (!($fieldValue >= $value)) return false;
                    break;
                case '<':
                    if (!($fieldValue < $value)) return false;
                    break;
                case '<=':
                    if (!($fieldValue <= $value)) return false;
                    break;
                case '==':
                    if (!($fieldValue == $value)) return false;
                    break;
                case '!=':
                    if (!($fieldValue != $value)) return false;
                    break;
                case 'in':
                    if (!in_array($fieldValue, (array)$value)) return false;
                    break;
                case 'not_in':
                    if (in_array($fieldValue, (array)$value)) return false;
                    break;
                case 'contains':
                    if (is_string($fieldValue) && !str_contains($fieldValue, $value)) return false;
                    break;
                case 'regex':
                    if (!preg_match($value, $fieldValue)) return false;
                    break;
            }
        }

        return true;
    }

    public static function evaluateAllRules(array $data): array
    {
        $rules = static::where('is_active', true)->get();
        $triggeredRules = [];
        $totalRiskScore = 0;
        $recommendedActions = [];

        foreach ($rules as $rule) {
            if ($rule->evaluate($data)) {
                $triggeredRules[] = [
                    'rule_name' => $rule->rule_name,
                    'rule_type' => $rule->rule_type,
                    'risk_score' => $rule->risk_score,
                    'action' => $rule->action,
                ];
                $totalRiskScore += $rule->risk_score;

                if (!in_array($rule->action, $recommendedActions)) {
                    $recommendedActions[] = $rule->action;
                }
            }
        }

        return [
            'triggered_rules' => $triggeredRules,
            'total_risk_score' => $totalRiskScore,
            'recommended_actions' => $recommendedActions,
        ];
    }
}
