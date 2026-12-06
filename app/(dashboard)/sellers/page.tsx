'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/Table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/Dialog";
import { UserCheck, ShieldAlert, Plus, Search, DollarSign, Award, ArrowUpRight, Coins } from "lucide-react";
import { toast } from 'sonner';
import { apiClient } from '@/lib/apiClient';

export default function SellersPage() {
    const [search, setSearch] = useState('');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [coinsLimit, setCoinsLimit] = useState('100000');

    // Recharge Seller Coins modal states
    const [isRechargeOpen, setIsRechargeOpen] = useState(false);
    const [rechargeSellerId, setRechargeSellerId] = useState('');
    const [rechargeDiamonds, setRechargeDiamonds] = useState('100000');
    const [rechargePayableAmount, setRechargePayableAmount] = useState('0');
    const [isRecharging, setIsRecharging] = useState(false);
    
    const [sellers, setSellers] = useState<any[]>([]);
    const [loadingSellers, setLoadingSellers] = useState(true);
    const [isOfflineCoinEnabled, setIsOfflineCoinEnabled] = useState(true);
    const [togglingOfflineCoin, setTogglingOfflineCoin] = useState(false);

    const loadSellers = useCallback(async () => {
        try {
            setLoadingSellers(true);
            const res = await apiClient.get('/api/admin/sellers').catch(() => null);
            const raw = res?.data?.sellers || (Array.isArray(res?.data) ? res.data : []);
            if (Array.isArray(raw)) {
                setSellers(
                    raw.map((u: any) => ({
                        _id: u._id,
                        name: u.name || 'Coin Seller',
                        email: u.email || 'N/A',
                        code: u.employeeCode || u.specialCode || `SEL${u.userId || ''}`,
                        sellerId: String(u.userId || ''),
                        coinsSold: Number(u.coinsSold || 0),
                        balance: Number(u.sellerCoins || 0),
                        status: u.isBlocked || u.status === 'Blocked' ? 'blocked' : 'active',
                        verified: true,
                    }))
                );
            }
        } finally {
            setLoadingSellers(false);
        }
    }, []);

    useEffect(() => {
        void loadSellers();
        apiClient.get<any>('/api/system-config/public')
            .then((res) => {
                if (res?.data?.isOfflineCoinEnabled !== undefined) {
                    setIsOfflineCoinEnabled(Boolean(res.data.isOfflineCoinEnabled));
                }
            })
            .catch(() => {});
    }, [loadSellers]);

    const handleToggleOfflineCoinVisibility = async () => {
        try {
            setTogglingOfflineCoin(true);
            const next = !isOfflineCoinEnabled;
            await apiClient.post('/api/system-config/toggle', { feature: 'offlineCoin', enabled: next });
            setIsOfflineCoinEnabled(next);
            toast.success(`Offline Coin option in mobile app is now ${next ? 'VISIBLE' : 'HIDDEN'}`);
        } catch (err: any) {
            toast.error(err?.message || 'Failed to update Offline Coin visibility');
        } finally {
            setTogglingOfflineCoin(false);
        }
    };

    const handleCreateSeller = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !email) return;

        const newSeller = {
            _id: Date.now().toString(),
            name,
            email,
            code: `SEL${Math.floor(100 + Math.random() * 900)}`,
            sellerId: `${Math.floor(10000 + Math.random() * 90000)}`,
            coinsSold: 0,
            balance: parseInt(coinsLimit),
            status: 'active',
            verified: true
        };

        setSellers([newSeller, ...sellers]);
        toast.success(`Coin Seller ${name} registered successfully`);
        setIsAddOpen(false);
        setName('');
        setEmail('');
        setCoinsLimit('100000');
    };

    const handleRechargeSeller = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!rechargeSellerId || !rechargeDiamonds) {
            toast.error('Please enter Seller ID and Coins amount');
            return;
        }

        try {
            setIsRecharging(true);
            const response = await apiClient.post('/api/admin/sellers/recharge', {
                sellerId: rechargeSellerId.trim(),
                diamonds: Number(rechargeDiamonds),
                payableAmount: Number(rechargePayableAmount) || 0
            });

            if (response.success) {
                toast.success(response.message || `Successfully credited ${Number(rechargeDiamonds).toLocaleString()} coins to Seller #${rechargeSellerId}`);
                setIsRechargeOpen(false);
                setRechargeSellerId('');
                setRechargeDiamonds('100000');
                setRechargePayableAmount('0');
                void loadSellers();
            } else {
                toast.error(response.message || 'Failed to credit seller coins');
            }
        } catch (error: any) {
            toast.error(error.message || 'Failed to credit coins to seller');
        } finally {
            setIsRecharging(false);
        }
    };

    const handleToggleStatus = (id: string) => {
        setSellers(prev => prev.map(s => {
            if (s._id === id) {
                const nextStatus = s.status === 'active' ? 'blocked' : 'active';
                toast.success(`Seller code ${s.code} is now ${nextStatus}`);
                return { ...s, status: nextStatus };
            }
            return s;
        }));
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">Coin Sellers</h2>
                    <p className="text-muted-foreground mt-1 font-medium">Manage default coin distribution agencies, credit limits, and sellers status</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button onClick={() => setIsRechargeOpen(true)} className="flex items-center gap-1.5 font-bold bg-amber-500 hover:bg-amber-600 text-black">
                        <Coins size={16} />
                        Recharge Seller Coins
                    </Button>
                    <Button onClick={() => setIsAddOpen(true)} className="flex items-center gap-1.5 font-bold">
                        <Plus size={16} />
                        Add Seller
                    </Button>
                </div>
            </div>

            <Card className="glass-card border-amber-500/20">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-bold text-slate-100">Show &quot;Offline Coin&quot; Option in Mobile App</p>
                        <p className="text-xs text-muted-foreground">
                            Turn OFF to hide Offline Coin sellers from Wallet &amp; Me screens in the mobile app.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Badge variant={isOfflineCoinEnabled ? 'success' : 'secondary'}>
                            {isOfflineCoinEnabled ? 'Visible in App' : 'Hidden in App'}
                        </Badge>
                        <Switch
                            checked={isOfflineCoinEnabled}
                            disabled={togglingOfflineCoin}
                            onCheckedChange={handleToggleOfflineCoinVisibility}
                        />
                    </div>
                </CardContent>
            </Card>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search coin sellers..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9"
                    />
                </div>
            </div>

            <Card className="glass-card">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="font-bold text-slate-300">Seller Agency</TableHead>
                                <TableHead className="font-bold text-slate-300">Seller Code / ID</TableHead>
                                <TableHead className="font-bold text-slate-300">Email</TableHead>
                                <TableHead className="font-bold text-slate-300">Total Coins Sold</TableHead>
                                <TableHead className="font-bold text-slate-300">Current Credit Limit</TableHead>
                                <TableHead className="font-bold text-slate-300">Status</TableHead>
                                <TableHead className="text-right font-bold text-slate-300">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingSellers ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        Loading Coin Sellers...
                                    </TableCell>
                                </TableRow>
                            ) : sellers.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || String(s.sellerId).includes(search)).length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        No Coin Sellers found.
                                    </TableCell>
                                </TableRow>
                            ) : sellers.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || String(s.sellerId).includes(search)).map((seller) => (
                                <TableRow key={seller._id} className="hover:bg-muted/30">
                                    <TableCell className="font-bold text-slate-200">
                                        <div className="flex items-center gap-2">
                                            <Award size={16} className="text-primary" />
                                            <span>{seller.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-primary font-semibold">{seller.code} {seller.sellerId ? `(#${seller.sellerId})` : ''}</TableCell>
                                    <TableCell className="text-slate-300">{seller.email}</TableCell>
                                    <TableCell className="font-bold text-slate-200">{seller.coinsSold.toLocaleString()}</TableCell>
                                    <TableCell className="font-bold text-emerald-400">{seller.balance.toLocaleString()} coins</TableCell>
                                    <TableCell>
                                        <Badge variant={seller.status === 'active' ? 'success' : 'destructive'} className="font-semibold">
                                            {seller.status === 'active' ? 'Active' : 'Blocked'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    setRechargeSellerId(seller.sellerId || seller.code || '');
                                                    setIsRechargeOpen(true);
                                                }}
                                                className="font-bold text-xs bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20"
                                            >
                                                <Coins size={14} className="mr-1" />
                                                Recharge
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleToggleStatus(seller._id)}
                                                className="font-bold text-xs"
                                            >
                                                {seller.status === 'active' ? 'Block' : 'Activate'}
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Recharge Seller Coins Dialog */}
            <Dialog open={isRechargeOpen} onOpenChange={setIsRechargeOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-400">
                            <Coins size={20} />
                            Recharge Seller Coins
                        </DialogTitle>
                        <DialogDescription>
                            Credit coin stock inventory to an official Coin Seller. They can then distribute and recharge user IDs from the mobile app.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRechargeSeller} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Seller User ID or Code</label>
                            <Input
                                placeholder="e.g. 10008 or SEL881"
                                value={rechargeSellerId}
                                onChange={(e) => setRechargeSellerId(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Coins (Diamonds) to Credit</label>
                            <Input
                                type="number"
                                placeholder="e.g. 500000"
                                value={rechargeDiamonds}
                                onChange={(e) => setRechargeDiamonds(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Payable / Billed Amount (₹)</label>
                            <Input
                                type="number"
                                placeholder="0"
                                value={rechargePayableAmount}
                                onChange={(e) => setRechargePayableAmount(e.target.value)}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsRechargeOpen(false)} className="font-semibold">Cancel</Button>
                            <Button type="submit" disabled={isRecharging} className="font-bold bg-amber-500 hover:bg-amber-600 text-black">
                                {isRecharging ? 'Crediting Coins...' : 'Confirm Recharge'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Add Seller Modal */}
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Register Coin Seller</DialogTitle>
                        <DialogDescription>
                            Create a default coin distributor with pre-allocated credit balance.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateSeller} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Seller Agency Name</label>
                            <Input
                                placeholder="e.g. Asia Payouts Hub"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Email Address</label>
                            <Input
                                type="email"
                                placeholder="seller@domain.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-300">Credit Coins Allocation</label>
                            <Input
                                type="number"
                                value={coinsLimit}
                                onChange={(e) => setCoinsLimit(e.target.value)}
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="font-semibold">Cancel</Button>
                            <Button type="submit" className="font-bold">Register Seller</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
