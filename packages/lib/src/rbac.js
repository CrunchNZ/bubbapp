"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAuthenticated = exports.hasAnyRole = exports.hasRole = exports.can = exports.ROLES = void 0;
exports.ROLES = {
    ADMIN: 'admin',
    AGENT: 'agent',
    PHOTOGRAPHER: 'photographer',
    ACCOUNTS: 'accounts',
    TALENT: 'talent',
    CASTING: 'casting',
};
exports.can = {
    // Talent management
    readTalent: (claims, targetUserId, talentOwnerId) => {
        if (claims.admin || claims.agent)
            return true;
        if (claims.talent && targetUserId === talentOwnerId)
            return true;
        return false;
    },
    writeTalent: (claims, targetUserId, talentOwnerId) => {
        if (claims.admin)
            return true;
        if (claims.talent && targetUserId === talentOwnerId)
            return true;
        return false;
    },
    approveTalent: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    // Campaign management
    readCampaign: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    writeCampaign: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    // Lightbox management
    readLightbox: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    writeLightbox: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    shareLightbox: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    // Booking management
    readBookings: (claims) => {
        return !!(claims.admin || claims.agent || claims.photographer);
    },
    writeBookings: (claims) => {
        return !!(claims.admin || claims.agent);
    },
    // Billing
    readInvoices: (claims) => {
        return !!(claims.admin || claims.accounts);
    },
    writeInvoices: (claims) => {
        return !!(claims.admin || claims.accounts);
    },
    // Admin functions
    manageUsers: (claims) => {
        return !!claims.admin;
    },
    viewAuditLogs: (claims) => {
        return !!claims.admin;
    },
    manageSettings: (claims) => {
        return !!claims.admin;
    },
};
const hasRole = (claims, role) => {
    return !!claims[role];
};
exports.hasRole = hasRole;
const hasAnyRole = (claims, roles) => {
    return roles.some(role => (0, exports.hasRole)(claims, role));
};
exports.hasAnyRole = hasAnyRole;
const isAuthenticated = (claims) => {
    return Object.keys(claims).length > 0;
};
exports.isAuthenticated = isAuthenticated;
