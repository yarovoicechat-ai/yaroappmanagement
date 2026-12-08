'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard, Settings, Menu, X, LogOut, Award, Gift, FileCheck,
    Layers, Crown, Users, FileText, Terminal, ChevronDown, ChevronRight,
    MessageCircle, Download, ShieldCheck, Share2, Smartphone, Sparkles, Sliders, Bell, ShoppingBag, Car,
    Heart, Flame, Radio, Coins, Gem, Hash, Zap, Briefcase, Smile, Gamepad2,
    ListTodo, Palette, CalendarCheck,
    type LucideIcon
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';

interface SubmenuItem {
    name: string;
    href: string;
}

interface SidebarItem {
    name: string;
    href?: string;
    icon: LucideIcon;
    submenu?: SubmenuItem[];
    ownerOnly?: boolean;
    allowedRoles?: string[];
}

interface SidebarSection {
    title: string;
    items: SidebarItem[];
}

const storeSubmenu: SubmenuItem[] = [
    { name: 'Store Overview', href: '/store' },
    { name: '🎨 Room & Seat Assets (Mic, Lock, Theme)', href: '/store/room-assets' },
    { name: '🎁 Virtual Gifts (💎)', href: '/gifts' },
    { name: 'User Unique IDs', href: '/users/unique-ids' },
    { name: 'Unique ID Catalog', href: '/store/unique-ids' },
    { name: '⭐ Unique ID Levels', href: '/store/unique-id-levels' },
    { name: 'Frames', href: '/store/frames' },
    { name: 'Chat Bubbles', href: '/store/chat-bubbles' },
    { name: 'Themes: Store & Room Tools', href: '/store/themes' },
    { name: 'Seat Skins: Store & Room Tools', href: '/store/seat-skins' },
    { name: 'Entrance', href: '/store/entrance' },
    { name: 'Entry', href: '/store/entry' },
    { name: 'Mic Waves', href: '/store/mic-waves' },
    { name: 'Profile Cards', href: '/store/profile-cards' },
    { name: 'Room Cards', href: '/store/room-cards' },
    { name: 'Profile Entries', href: '/store/profile-entries' },
    { name: 'Badges', href: '/store/badges' },
    { name: 'Tags', href: '/store/tags' },
];

const levelSubmenu: SubmenuItem[] = [
    { name: 'Wealth Level (Gifter)', href: '/levels/wealth' },
    { name: 'Charm Level (Host)', href: '/levels/charm' },
];

const sidebarSections: SidebarSection[] = [
    {
        title: 'Core Console',
        items: [
            { name: 'Dashboard', href: '/', icon: LayoutDashboard },
            { name: 'Daily Tasks & 7-Day Rewards', href: '/tasks', icon: ListTodo },
            { name: 'Room & Seat Assets', href: '/store/room-assets', icon: Palette },
            { name: 'App Releases (APK)', href: '/app-releases', icon: Download },
            { name: 'Feature Flags', href: '/feature-flags', icon: Sliders },
            { name: 'Mini-Games Management', href: '/games', icon: Gamepad2 },
            { name: 'CP Space & Relations', href: '/cp', icon: Heart },
            { name: 'Family Guilds', href: '/family', icon: Users },
            { name: 'Medals & Badges', href: '/store/badges', icon: Award },
            { name: 'Screen Security & Code', href: '/screen-security', icon: ShieldCheck },
            { name: 'Team & Hosting Targets', href: '/team', icon: Users },
            { name: 'Video Live Rooms', href: '/live/rooms', icon: Radio },
            { name: 'App Settings', href: '/settings', icon: Settings },
            {
                name: 'Communication Services',
                icon: Radio,
                submenu: [
                    { name: 'Agora Project Manager', href: '/settings/communication/agora' },
                ],
            },
            { name: 'Agora Project Manager', href: '/settings/communication/agora', icon: Zap },
            { name: 'System Logs', href: '/logs', icon: Terminal }
        ]
    },
    {
        title: 'Referral Management',
        items: [
            { name: 'User Refer & Earn', href: '/referrals', icon: Share2 },
            { name: 'Admin & Staff Referrals', href: '/referrals/links', icon: Users }
        ]
    },
    {
        title: 'Device & Security Control',
        items: [
            { name: 'Official ID Powers', href: '/official-id-powers', icon: Zap, ownerOnly: true },
            { name: 'Device Limits & Bans', href: '/bans/device', icon: Smartphone, allowedRoles: ['owner', 'operator'] },
            { name: 'ID & Account Bans', href: '/bans/id', icon: ShieldCheck, allowedRoles: ['owner', 'operator'] }
        ]
    },
    {
        title: 'App Content & Economy',
        items: [
            { name: 'Room Reactions / Emojis', href: '/emojis', icon: Smile },
            { name: 'Virtual Gifts (💎)', href: '/gifts', icon: Gift },
            { name: 'CMS Editor', href: '/cms', icon: FileText },
            {
                name: 'Store Management',
                icon: ShoppingBag,
                submenu: storeSubmenu,
            },
            { name: 'User Unique IDs', href: '/users/unique-ids', icon: Hash },
            { name: 'Unique ID Levels', href: '/store/unique-id-levels', icon: Layers },
            { name: 'App BD & Agency Access', href: '/bd-agency-access', icon: Briefcase },
            { name: 'Recharge Plans', href: '/plans/recharge', icon: Coins },
            { name: 'Beans Plans', href: '/plans/beans', icon: Gem },
            { name: 'King of Kings (KOK)', href: '/king-of-kings', icon: Crown },
            { name: 'VIP', href: '/plans/svip', icon: Sparkles },
            { name: 'Identity Studio', href: '/identity-vip-studio', icon: Sparkles },
            { name: 'Avatars', href: '/avatars', icon: Award },
            { name: 'Banners', href: '/banners', icon: Layers },
            { name: 'Ads', href: '/ads', icon: Layers },
            { name: 'Content Moderation', href: '/moderation', icon: Settings }
        ]
    },
    {
        title: 'Events & Messaging',
        items: [
            { name: 'Campaign Center', href: '/notifications/campaigns', icon: Bell },
            { name: 'Events', href: '/events', icon: FileText },
            { name: 'Staff Approval Requests', href: '/staff-requests', icon: FileCheck },
            { name: 'Activity Messages', href: '/messages/activity', icon: MessageCircle }
        ]
    }
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
            if (window.innerWidth < 768) setIsOpen(false);
            else setIsOpen(true);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const toggleMenu = (name: string) => {
        setExpandedMenus(prev => ({
            ...prev,
            [name]: !prev[name]
        }));
    };

    return (
        <>
            {/* Mobile Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-slate-900/90 text-white md:hidden hover:bg-slate-800 transition-all shadow-xl border border-white/10 backdrop-blur-xl"
                aria-label="Toggle Sidebar"
            >
                {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Mobile Overlay */}
            <AnimatePresence>
                {isOpen && isMobile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-30 bg-black/80 backdrop-blur-md md:hidden"
                        onClick={() => setIsOpen(false)}
                    />
                )}
            </AnimatePresence>

            {/* Sidebar Container */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col border-r border-white/10 bg-[#070a13]/95 backdrop-blur-2xl transition-transform duration-300 md:relative md:translate-x-0 shadow-2xl shadow-black/80",
                    !isOpen && isMobile ? "-translate-x-full" : "translate-x-0"
                )}
            >
                {/* Brand Header */}
                <div className="p-4 border-b border-pink-500/20 bg-gradient-to-r from-pink-500/10 via-purple-500/5 to-transparent">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="h-12 w-12 rounded-2xl p-[1.5px] bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 shadow-lg shadow-pink-500/30">
                                <img
                                    src="/logo.png"
                                    alt="YARO Logo"
                                    className="h-full w-full rounded-[14px] object-cover"
                                />
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-[#070a13] shadow-sm animate-pulse" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-pink-400 via-purple-300 to-white bg-clip-text text-transparent">
                                YARO Studio
                            </h1>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-pink-400 animate-ping" />
                                <p className="text-[10px] font-black tracking-[0.16em] uppercase text-pink-400">
                                    App Operations
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Navigation Sections */}
                <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4 custom-scrollbar">
                    {sidebarSections.map((section, idx) => (
                        <div key={idx} className="space-y-1">
                            <h3 className="px-3 text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">
                                {section.title}
                            </h3>
                            <div className="space-y-1 pt-1">
                                {section.items.map((item) => {
                                    const normalizedUserRole = String(user?.role || '').toLowerCase().replace(/[-_\s]/g, '');
                                    if (item.ownerOnly && normalizedUserRole !== 'owner') return null;
                                    if (item.allowedRoles && !item.allowedRoles.includes(normalizedUserRole)) return null;
                                    if (item.href === '/team' && !['owner', 'operator', 'superAdmin', 'admin', 'bdLeader', 'bd-leader', 'bd', 'agency', 'host'].includes(String(user?.role))) return null;
                                    const hasSubmenu = !!item.submenu;
                                    const isExpanded = !!expandedMenus[item.name];
                                    const isActive = item.href ? (pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))) : false;

                                    if (hasSubmenu) {
                                        return (
                                            <div key={item.name} className="space-y-0.5">
                                                <button
                                                    onClick={() => toggleMenu(item.name)}
                                                    className={cn(
                                                        "w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 text-sm font-medium",
                                                        isExpanded
                                                            ? "text-white bg-white/[0.06] shadow-sm"
                                                            : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <item.icon size={18} className={cn(isExpanded ? "text-cyan-400" : "text-slate-500")} />
                                                        <span>{item.name}</span>
                                                    </div>
                                                    {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-500" />}
                                                </button>

                                                <AnimatePresence initial={false}>
                                                    {isExpanded && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className="overflow-hidden pl-7 pr-1 space-y-1 pt-1 border-l border-white/5 ml-4"
                                                        >
                                                            {item.submenu?.map((sub) => {
                                                                const isSubActive = pathname === sub.href;
                                                                return (
                                                                    <Link
                                                                        key={sub.href}
                                                                        href={sub.href}
                                                                        onClick={() => {
                                                                            if (window.innerWidth < 768) setIsOpen(false);
                                                                        }}
                                                                        className={cn(
                                                                            "block px-3 py-2 text-xs font-medium rounded-lg transition-all",
                                                                            isSubActive
                                                                                ? "text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 shadow-sm shadow-cyan-500/10"
                                                                                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                                                                        )}
                                                                    >
                                                                        {sub.name}
                                                                    </Link>
                                                                );
                                                            })}
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href!}
                                            onClick={() => {
                                                if (window.innerWidth < 768) setIsOpen(false);
                                            }}
                                            className={cn(
                                                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group text-sm font-medium",
                                                isActive
                                                    ? "text-white bg-gradient-to-r from-pink-500/20 via-purple-600/20 to-transparent border-l-2 border-pink-400 shadow-md shadow-pink-950/30"
                                                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                                            )}
                                        >
                                            <item.icon size={18} className={cn(isActive ? "text-pink-400" : "text-slate-500 group-hover:text-slate-300 transition-colors")} />
                                            <span>{item.name}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Footer User Profile & Theme */}
                <div className="p-3.5 mt-auto border-t border-white/10 bg-black/20 space-y-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/60 p-2.5 backdrop-blur-xl transition-all">
                        <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="h-9 w-9 rounded-xl border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center text-xs font-bold text-cyan-300 shrink-0 shadow-inner">
                                {user?.name?.[0]?.toUpperCase() || 'M'}
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-[9px] font-black uppercase tracking-wider text-cyan-400">
                                    Manager
                                </p>
                                <p className="text-xs font-bold text-white truncate max-w-[100px]">
                                    {user?.name || 'Manager'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <ThemeToggle />
                            <button
                                onClick={logout}
                                title="Sign Out"
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                                <LogOut size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}
