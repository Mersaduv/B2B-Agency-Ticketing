<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'display_name',
        'description',
        'group',
        'guard_name',
        'is_active',
        'sort_order',
        'scope',
        'is_system_permission',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_system_permission' => 'boolean',
    ];

    /**
     * Get the roles for the permission.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions');
    }

    /**
     * Scope for active permissions.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for ordering by sort_order.
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('display_name');
    }

    /**
     * Scope for filtering by group.
     */
    public function scopeByGroup($query, string $group)
    {
        return $query->where('group', $group);
    }

    /**
     * Get all permission groups.
     */
    public static function getGroups(): array
    {
        return self::select('group')
            ->distinct()
            ->whereNotNull('group')
            ->orderBy('group')
            ->pluck('group')
            ->toArray();
    }

    /**
     * Get permissions grouped by group.
     */
    public static function getGroupedPermissions(): array
    {
        return self::active()
            ->ordered()
            ->get()
            ->groupBy('group')
            ->toArray();
    }

    /**
     * Check if permission is system permission (cannot be deleted).
     */
    public function isSystemPermission(): bool
    {
        return $this->is_system_permission || in_array($this->name, [
            'admin.access',
            'admin.roles.manage',
            'admin.permissions.manage',
            'admin.users.manage',
        ]);
    }

    /**
     * Scope for permissions by scope.
     */
    public function scopeByScope($query, string $scope)
    {
        return $query->where('scope', $scope);
    }

    /**
     * Scope for admin permissions.
     */
    public function scopeAdmin($query)
    {
        return $query->where('scope', 'admin');
    }

    /**
     * Scope for agency permissions.
     */
    public function scopeAgency($query)
    {
        return $query->where('scope', 'agency');
    }

    /**
     * Scope for system permissions.
     */
    public function scopeSystem($query)
    {
        return $query->where('scope', 'system');
    }

    /**
     * Get permission statistics.
     */
    public function getStats(): array
    {
        return [
            'roles_count' => $this->roles()->count(),
            'is_system_permission' => $this->isSystemPermission(),
        ];
    }

    /**
     * Get permission action (create, read, update, delete).
     */
    public function getAction(): string
    {
        $parts = explode('.', $this->name);
        return end($parts);
    }

    /**
     * Get permission resource.
     */
    public function getResource(): string
    {
        $parts = explode('.', $this->name);
        return implode('.', array_slice($parts, 0, -1));
    }
}
