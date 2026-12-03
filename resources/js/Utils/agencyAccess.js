/**
 * Client helper mirroring App\Support\AgencyAccess (UX only — server enforces).
 */
export function isAgencyPanelLocked(agencyAccess, agency) {
    if (agencyAccess && typeof agencyAccess.locked === 'boolean') {
        return agencyAccess.locked;
    }

    if (!agency) return false;

    return agency.kyc_status !== 'approved';
}

export function canAgencyOperate(agencyAccess, agency) {
    if (agencyAccess && typeof agencyAccess.can_operate === 'boolean') {
        return agencyAccess.can_operate;
    }

    return !isAgencyPanelLocked(agencyAccess, agency);
}
