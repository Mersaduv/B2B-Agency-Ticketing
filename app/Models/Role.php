<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Traits\Auditable;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Role extends Model
{
    use HasFactory, Auditable;

    protected $fillable = [
        'display_name',
        'description',
        'guard_name',
        'is_active',
        'scope',
        'is_system_role',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_system_role' => 'boolean',
    ];

    /**
     * Get the permissions for the role.
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions');
    }

    /**
     * Get the users for the role.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles');
    }

    /**
     * Check if role has a specific permission.
     */
    public function hasPermission(string $permission): bool
    {
        return $this->permissions()->where('name', $permission)->exists();
    }

    /**
     * Give permission to role.
     */
    public function givePermissionTo(Permission $permission): void
    {
        if (!$this->hasPermission($permission->name)) {
            $this->permissions()->attach($permission);
        }
    }

    /**
     * Revoke permission from role.
     */
    public function revokePermissionTo(Permission $permission): void
    {
        $this->permissions()->detach($permission);
    }

    /**
     * Sync permissions for role.
     */
    public function syncPermissions(array $permissionIds): void
    {
        $this->permissions()->sync($permissionIds);
    }

    /**
     * Scope for active roles.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope for ordering by creation date.
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('created_at', 'desc');
    }

    /**
     * Get role permissions grouped by group.
     */
    public function getPermissionsByGroup(): array
    {
        return $this->permissions()
            ->active()
            ->orderBy('group')
            ->orderBy('display_name')
            ->get()
            ->groupBy('group')
            ->toArray();
    }

    /**
     * Check if role is system role (cannot be deleted).
     */
    public function isSystemRole(): bool
    {
        return $this->is_system_role || in_array($this->display_name, ['مدیر کل سیستم', 'مدیر سیستم']);
    }

    /**
     * Scope for roles by scope.
     */
    public function scopeByScope($query, string $scope)
    {
        return $query->where('scope', $scope);
    }

    /**
     * Scope for admin roles.
     */
    public function scopeAdmin($query)
    {
        return $query->where('scope', 'admin');
    }

    /**
     * Scope for agency roles.
     */
    public function scopeAgency($query)
    {
        return $query->where('scope', 'agency');
    }

    /**
     * Scope for system roles.
     */
    public function scopeSystem($query)
    {
        return $query->where('scope', 'system');
    }

    /**
     * Get role statistics.
     */
    public function getStats(): array
    {
        return [
            'users_count' => $this->users()->count(),
            'permissions_count' => $this->permissions()->count(),
            'is_system_role' => $this->isSystemRole(),
        ];
    }
}
