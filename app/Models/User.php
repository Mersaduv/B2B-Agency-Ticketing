<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use App\Traits\Auditable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, Auditable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'fullname',
        'username',
        'email',
        'phone_number',
        'password',
        'agency_id',
        'company_id',
        'role',
        'status',
        'last_login_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'last_login_at' => 'datetime',
        ];
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    /**
     * Get the company that the user belongs to.
     */
    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }


    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function canAccessAgency(): bool
    {
        return $this->isAgencyUser() && $this->agency && $this->agency->isApproved();
    }

    public function updateLastLogin(): void
    {
        $this->update(['last_login_at' => now()]);
    }

    /**
     * Get the roles for the user.
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles');
    }

    /**
     * Get permission IDs assigned to the user through roles.
     */
    public function permissionIds(): array
    {
        $roleIds = $this->roles()->pluck('roles.id');

        if ($roleIds->isEmpty()) {
            return [];
        }

        return Permission::query()
            ->whereHas('roles', fn ($query) => $query->whereIn('roles.id', $roleIds))
            ->pluck('permissions.id')
            ->unique()
            ->all();
    }

    /**
     * Check if user has a specific role.
     */
    public function hasRole(string $roleDisplayName): bool
    {
        return $this->roles()->where('display_name', $roleDisplayName)->exists();
    }

    /**
     * Check if user has any of the given roles.
     */
    public function hasAnyRole(array $roleDisplayNames): bool
    {
        return $this->roles()->whereIn('display_name', $roleDisplayNames)->exists();
    }

    /**
     * Check if user has a specific permission.
     */
    public function hasPermission(string $permissionName): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->roles()->whereHas('permissions', fn ($query) => $query->where('name', $permissionName))->exists();
    }

    /**
     * Check if user has any of the given permissions.
     */
    public function hasAnyPermission(array $permissionNames): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->roles()->whereHas('permissions', fn ($query) => $query->whereIn('name', $permissionNames))->exists();
    }

    /**
     * Assign role to user.
     */
    public function assignRole(Role $role): void
    {
        if (!$this->hasRole($role->display_name)) {
            $this->roles()->attach($role);
        }
    }

    /**
     * Remove role from user.
     */
    public function removeRole(Role $role): void
    {
        $this->roles()->detach($role);
    }

    /**
     * Sync roles for user.
     */
    public function syncRoles(array $roleIds): void
    {
        $this->roles()->sync($roleIds);
    }

    /**
     * Get user's primary role (first role).
     */
    public function getPrimaryRole(): ?Role
    {
        return $this->roles()->first();
    }

    /**
     * Get user's role names.
     */
    public function getRoleNames(): array
    {
        return $this->roles()->pluck('display_name')->toArray();
    }

    /**
     * Get user's permission names.
     */
    public function getPermissionNames(): array
    {
        if ($this->isSuperAdmin()) {
            return Permission::pluck('name')->all();
        }

        $roleIds = $this->roles()->pluck('roles.id');

        if ($roleIds->isEmpty()) {
            return [];
        }

        return Permission::query()
            ->whereHas('roles', fn ($query) => $query->whereIn('roles.id', $roleIds))
            ->pluck('name')
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Check if user is admin (backward compatibility).
     */
    public function isAdmin(): bool
    {
        return $this->hasRole('مدیر سیستم') || $this->role === 'admin';
    }

    /**
     * Check if user is super admin.
     */
    public function isSuperAdmin(): bool
    {
        return $this->hasRole('مدیر کل سیستم') || $this->role === 'super_admin';
    }

    /**
     * Check if user is agency agent (backward compatibility).
     */
    public function isAgencyAgent(): bool
    {
        return $this->hasRole('کارمند آژانس') || $this->role === 'agency_agent';
    }

    /**
     * Check if user is agency counter (backward compatibility).
     */
    public function isAgencyCounter(): bool
    {
        return $this->hasRole('صندوق‌دار') || $this->role === 'agency_counter';
    }

    /**
     * Check if user is agency manager (backward compatibility).
     */
    public function isAgencyManager(): bool
    {
        return $this->hasRole('مدیر آژانس') || $this->role === 'agency_manager';
    }

    /**
     * Check if user is agency user (backward compatibility).
     */
    public function isAgencyUser(): bool
    {
        return $this->hasAnyRole(['مدیر آژانس', 'کارمند آژانس', 'صندوق‌دار']) ||
               in_array($this->role, ['agency_manager', 'agency_agent', 'agency_counter']);
    }

    /**
     * Check if user is transport user.
     */
    public function isTransportUser(): bool
    {
        return $this->hasAnyRole(['مدیر شرکت حمل‌ونقل', 'مدیر عملیات حمل‌ونقل']) ||
               in_array($this->role, ['transport_admin', 'transport_manager']);
    }

    public function homeRouteName(): string
    {
        if ($this->isSuperAdmin() || $this->isAdmin()) {
            return 'admin.dashboard';
        }
        if ($this->isTransportUser()) {
            return 'transport.dashboard';
        }

        return 'dashboard';
    }

    /**
     * Get user's effective role (new system takes precedence).
     */
    public function getEffectiveRole(): string
    {
        $primaryRole = $this->getPrimaryRole();
        return $primaryRole ? $primaryRole->name : $this->role;
    }

    /**
     * Get user's role display name.
     */
    public function getRoleDisplayName(): string
    {
        $primaryRole = $this->getPrimaryRole();
        return $primaryRole ? $primaryRole->display_name : $this->role;
    }
}
