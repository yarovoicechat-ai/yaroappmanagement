// Centralized API endpoint definitions for app admin panel

export const API_ENDPOINTS = {
    // Admin Authentication
    ADMIN: {
        LOGIN: '/api/admin/login',
        LOGOUT: '/api/admin/logout',
        PROFILE: '/api/admin/profile',
        UPDATE_PROFILE: '/api/admin/profile',
        SETTINGS: '/api/admin/settings',
        UPDATE_SETTINGS: '/api/admin/settings',

        // SuperAdmin: Manage Admins
        CREATE_ADMIN: '/api/admin/create-admin',
        LIST_ADMINS: '/api/admin/list-admins',
        BLOCK_ADMIN: (id: string) => `/api/admin/block-admin/${id}`,
    },

    // Dashboard Analytics
    DASHBOARD: {
        STATS: '/api/admin/dashboard/stats',
        REVENUE_CHART: '/api/admin/dashboard/revenue-chart',
        EARNINGS_CHART: '/api/admin/dashboard/earnings-chart',
        LIVE_TRENDS: '/api/live/admin/trends',
        COIN_DISTRIBUTION: '/api/admin/dashboard/coin-distribution',
    },

    // User Management
    USERS: {
        LIST: '/api/user',
        CREATE_FAKE: '/api/admin/users/create-fake',
        GET: (id: string) => `/api/user/${id}`,
        UPDATE: (id: string) => `/api/user/${id}`,
        DELETE: (id: string) => `/api/user/${id}`,
        BLOCK: (id: string) => `/api/user/block/${id}`,
        UNBLOCK: (id: string) => `/api/user/unblock/${id}`,
        UPLOAD_IMAGE: (id: string) => `/api/user/upload/${id}`,
    },

    // Host Management
    HOSTS: {
        LIST: '/api/admin/hosts/list',
        APPLICATIONS: '/api/admin/hosts/applications',
        GET: (id: string) => `/api/host/${id}`,
        APPROVE: (id: string) => `/api/admin/hosts/approve/${id}`,
        BLOCK: (id: string) => `/api/admin/hosts/block/${id}`,
        SEND_FORM: (id: string) => `/api/host/send-form/${id}`,
    },

    // Call Management
    CALLS: {
        HISTORY: '/api/admin/calls/history',
        RANKING: '/api/call/ranking',
        LEVELS: '/api/call/level',
    },

    // Coin Pricing
    COINS: {
        LIST: '/api/coinsPrice',
        GET: (id: string) => `/api/coinsPrice/${id}`,
        CREATE: '/api/coinsPrice',
        UPDATE: (id: string) => `/api/coinsPrice/${id}`,
        DELETE: (id: string) => `/api/coinsPrice/${id}`,
    },

    // Frames/Levels
    FRAMES: {
        LIST: '/api/frames',
        CREATE: '/api/frames',
        UPDATE: (id: string) => `/api/frames/${id}`,
        DELETE: (id: string) => `/api/frames/${id}`,
    },

    // Entry Effects & Rides
    ENTRY_EFFECTS: {
        LIST: '/api/entry-effects/admin/all',
        PUBLIC_LIST: '/api/entry-effects',
        CREATE: '/api/entry-effects',
        UPDATE: (id: string) => `/api/entry-effects/${id}`,
        DELETE: (id: string) => `/api/entry-effects/${id}`,
        TOGGLE: (id: string) => `/api/entry-effects/${id}/toggle`,
        BROADCAST: '/api/entry-effects/broadcast',
    },

    // Upload
    UPLOAD: {
        FILE: '/api/upload/file',
        SIGNATURE: '/api/upload/signature',
    },

    // Room Reactions & Emojis
    EMOJIS: {
        LIST: '/api/emojis/admin/all',
        PUBLIC_LIST: '/api/emojis',
        UPSERT: '/api/emojis',
        DELETE: (id: string) => `/api/emojis/${id}`,
    },

    // Avatars
    AVATARS: {
        LIST: (gender: string) => `/api/avatar/${gender}`,
        CREATE: '/api/avatar',
        DELETE: (id: string) => `/api/avatar/${id}`,
    },

    // Chat
    CHAT: {
        CONVERSATIONS: '/api/chat/conversations',
        MESSAGES: '/api/chat/messages',
    },

    // Withdrawals
    WITHDRAWALS: {
        PENDING: '/api/admin/withdrawals/pending',
        PROCESS: '/api/admin/withdrawals/process',
    },

    // Gifts
    GIFTS: {
        CATEGORIES: '/api/gifts/categories',
        CREATE_CATEGORY: '/api/gift/categories',
        LIST: '/api/gift/admin-all',
        CREATE: '/api/gift/create',
        UPDATE: (id: string) => `/api/gift/${id}`,
        TOGGLE: (id: string) => `/api/gift/${id}/toggle`,
        DELETE: (id: string) => `/api/gift/${id}`,
    },

    // Banners
    BANNERS: {
        LIST: '/api/admin/banners',
        CREATE: '/api/admin/banners',
        GET: (id: string) => `/api/admin/banners/${id}`,
        UPDATE: (id: string) => `/api/admin/banners/${id}`,
        DELETE: (id: string) => `/api/admin/banners/${id}`,
        TOGGLE: (id: string) => `/api/admin/banners/${id}/toggle`,
    },

    // Levels Management (Wealth & Charm)
    LEVELS_MGMT: {
        LIST: '/api/admin/levels',
        BY_TYPE: (type?: string) => type ? `/api/admin/levels?type=${type}` : '/api/admin/levels',
        CREATE: '/api/admin/levels',
        UPDATE: (id: string) => `/api/admin/levels/${id}`,
        DELETE: (id: string) => `/api/admin/levels/${id}`,
    },

    // Unique ID Requests (Level Perk Approvals)
    UNIQUE_ID_REQUESTS: {
        LIST: (status?: string, search?: string) => {
            const params = new URLSearchParams();
            if (status && status !== 'all') params.append('status', status);
            if (search) params.append('search', search);
            const qs = params.toString();
            return `/api/admin/unique-id-requests${qs ? `?${qs}` : ''}`;
        },
        CHECK: (requestedId: string) => `/api/admin/unique-id-requests/check/${requestedId}`,
        APPROVE: (id: string) => `/api/admin/unique-id-requests/${id}/approve`,
        REJECT: (id: string) => `/api/admin/unique-id-requests/${id}/reject`,
    },

    // Reports Management
    REPORTS: {
        LIST: '/api/admin/reports',
        GET: (id: string) => `/api/admin/reports/${id}`,
        RESOLVE: (id: string) => `/api/admin/reports/${id}/resolve`,
        DISMISS: (id: string) => `/api/admin/reports/${id}/dismiss`,
    },

    // Help & Support Tickets
    HELP: {
        LIST: '/api/admin/help',
        RESOLVE: '/api/admin/help/resolve',
        REPLY: (id: string) => `/api/admin/help/${id}/reply`,
    },

    // App Releases (APK / AAB Manager)
    APP_RELEASES: {
        UPLOAD: '/api/v1/app-releases/upload',
        ALL: '/api/v1/app-releases/all',
        LATEST: '/api/v1/app-releases/latest',
        DOWNLOAD: '/api/v1/app-releases/download',
        ACTIVATE: (id: string) => `/api/v1/app-releases/${id}/activate`,
        DELETE: (id: string) => `/api/v1/app-releases/${id}`,
    },

    // App Screens Directory & Security Controls
    APP_SCREENS: {
        ALL: '/api/v1/app-screens/all',
        PUBLIC_CONFIG: '/api/v1/app-screens/public-config',
        CREATE: '/api/v1/app-screens/create',
        UPDATE: (id: string) => `/api/v1/app-screens/${id}`,
        TOGGLE_SCREENSHOT: (id: string) => `/api/v1/app-screens/${id}/toggle-screenshot`,
        TOGGLE_RECORDING: (id: string) => `/api/v1/app-screens/${id}/toggle-recording`,
        DELETE: (id: string) => `/api/v1/app-screens/${id}`,
    },
    // Store Management (Unique IDs, Chat Bubbles, Mic Waves, Themes, Frames, Entry, Tassels, VIP)
    STORE: {
        ITEMS: '/api/store/items',
        ITEM: (id: string) => `/api/store/items/${id}`,
        CREATE: '/api/store/items',
        UPDATE: (id: string) => `/api/store/items/${id}`,
        DELETE: (id: string) => `/api/store/items/${id}`,
        TOGGLE: (id: string) => `/api/store/items/${id}/toggle`,
        RESET: '/api/store/reset-catalog',
    },

    // Family System
    FAMILY: {
        LIST: '/api/family',
        ADMIN_ALL: '/api/family/admin/all',
        CREATE: '/api/family/create',
        ADMIN_CREATE: '/api/family/admin/create',
        APPROVE: (id: string) => `/api/family/admin/${id}/approve`,
        REJECT: (id: string) => `/api/family/admin/${id}/reject`,
        UPDATE: (id: string) => `/api/family/admin/${id}`,
        DELETE: (id: string) => `/api/family/admin/${id}`,
    },

    // Couple (CP) & Relationship System
    CP: {
        LIST: '/api/couple',
        ADMIN_ALL: '/api/couple/admin/all',
        CREATE: '/api/couple/admin/create',
        UPDATE: (id: string) => `/api/couple/admin/${id}`,
        DELETE: (id: string) => `/api/couple/admin/${id}`,
    },

    // System Config & Feature Flags
    SYSTEM_CONFIG: {
        GET: '/api/system-config',
        TOGGLE: '/api/system-config/toggle',
        UPDATE: '/api/system-config/update',
    },

    // Recharge Plans
    RECHARGE_PLANS: {
        LIST: '/api/recharge-plans',
        ITEM: (id: string) => `/api/recharge-plans/${id}`,
        CREATE: '/api/recharge-plans',
        UPDATE: (id: string) => `/api/recharge-plans/${id}`,
        DELETE: (id: string) => `/api/recharge-plans/${id}`,
        TOGGLE: (id: string) => `/api/recharge-plans/${id}/toggle`,
    },

    // Beans Plans
    BEANS_PLANS: {
        LIST: '/api/beans-plans',
        ITEM: (id: string) => `/api/beans-plans/${id}`,
        CREATE: '/api/beans-plans',
        UPDATE: (id: string) => `/api/beans-plans/${id}`,
        DELETE: (id: string) => `/api/beans-plans/${id}`,
        TOGGLE: (id: string) => `/api/beans-plans/${id}/toggle`,
    },

    // VIP & SVIP Suite
    VIP_SVIP: {
        VIP_LIST: '/api/vip/admin/all',
        VIP_CREATE: '/api/vip/admin/create',
        VIP_UPDATE: (id: string) => `/api/vip/admin/${id}`,
        VIP_DELETE: (id: string) => `/api/vip/admin/${id}`,
        VIP_TOGGLE: (id: string) => `/api/vip/admin/${id}/toggle`,

        SVIP_LIST: '/api/vip/admin/svip/all',
        SVIP_CREATE: '/api/vip/admin/svip/create',
        SVIP_UPDATE: (id: string) => `/api/vip/admin/svip/${id}`,
        SVIP_DELETE: (id: string) => `/api/vip/admin/svip/${id}`,
        SVIP_TOGGLE: (id: string) => `/api/vip/admin/svip/${id}/toggle`,

        GRANT: '/api/vip/admin/grant',
    },

    // Agora Multi-Project Manager & Failover
    AGORA: {
        PROJECTS: '/api/management/agora/projects',
        CREATE: '/api/management/agora/projects',
        UPDATE: (id: string) => `/api/management/agora/projects/${id}`,
        DELETE: (id: string) => `/api/management/agora/projects/${id}`,
        TEST: (id: string) => `/api/management/agora/projects/${id}/test`,
        ACTIVATE: (id: string) => `/api/management/agora/projects/${id}/activate`,
        DISABLE: (id: string) => `/api/management/agora/projects/${id}/disable`,
        ENABLE: (id: string) => `/api/management/agora/projects/${id}/enable`,
        ROLLBACK: '/api/management/agora/rollback',
        USAGE: '/api/management/agora/usage',
        USAGE_HISTORY: '/api/management/agora/usage/history',
        SYNC_USAGE: '/api/management/agora/usage/sync',
        SWITCH_HISTORY: '/api/management/agora/switch-history',
        SWITCH_POLICY: '/api/management/agora/switch-policy',
    },
} as const;

