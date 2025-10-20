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
    ];

    protected $casts = [
        'conditions' => 'array',
        'is_active' => 'boolean',
    ];

    public function evaluate(array $data): array
    {
        if (!$this->is_active) {
            return ['triggered' => false, 'risk_score' => 0];
        }

        $triggered = $this->checkConditions($data);

        return [
            'triggered' => $triggered,
            'risk_score' => $triggered ? $this->risk_score : 0,
            'rule_name' => $this->rule_name,
            'action' => $this->action,
        ];
    }

    private function checkConditions(array $data): bool
    {
        foreach ($this->conditions as $condition) {
            if (!$this->evaluateCondition($condition, $data)) {
                return false;
            }
        }
        return true;
    }

    private function evaluateCondition(array $condition, array $data): bool
    {
        $field = $condition['field'];
        $operator = $condition['operator'];
        $value = $condition['value'];

        if (!isset($data[$field])) {
            return false;
        }

        $dataValue = $data[$field];

        switch ($operator) {
            case '>':
                return $dataValue > $value;
            case '>=':
                return $dataValue >= $value;
            case '<':
                return $dataValue < $value;
            case '<=':
                return $dataValue <= $value;
            case '==':
                return $dataValue == $value;
            case '!=':
                return $dataValue != $value;
            case 'in':
                return in_array($dataValue, $value);
            case 'not_in':
                return !in_array($dataValue, $value);
            case 'contains':
                return str_contains($dataValue, $value);
            case 'regex':
                return preg_match($value, $dataValue);
            default:
                return false;
        }
    }

    public static function evaluateAllRules(array $data): array
    {
        $results = [];
        $totalRiskScore = 0;
        $actions = [];

        foreach (static::where('is_active', true)->get() as $rule) {
            $result = $rule->evaluate($data);
            if ($result['triggered']) {
                $results[] = $result;
                $totalRiskScore += $result['risk_score'];
                $actions[] = $result['action'];
            }
        }

        return [
            'triggered_rules' => $results,
            'total_risk_score' => min($totalRiskScore, 100),
            'recommended_actions' => array_unique($actions),
        ];
    }
}
