'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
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
    ListTodo, Plus, Trash2, Coins, Calendar, CheckSquare, Eye, EyeOff,
    Loader2, Save, Sparkles, Crown, Gift, Star, Flame, Gem, RefreshCw,
    CalendarCheck, CheckCircle2
} from "lucide-react";
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

interface CheckinReward {
    day: number;
    reward: number;
    rewardType: string;
    label: string;
    icon: string;
    isBig: boolean;
}

interface DailyTask {
    id: string;
    title: string;
    desc: string;
    day: number; // 0 for every day, 1-7 for specific days
    category: string;
    type: string;
    reward: number;
    target: number;
    isActive: boolean;
}

const DEFAULT_7_DAYS: CheckinReward[] = [
    { day: 1, reward: 50, rewardType: 'coins', label: 'Day 1', icon: 'coin', isBig: false },
    { day: 2, reward: 100, rewardType: 'coins', label: 'Day 2', icon: 'coin', isBig: false },
    { day: 3, reward: 150, rewardType: 'coins', label: 'Day 3', icon: 'gift', isBig: false },
    { day: 4, reward: 200, rewardType: 'coins', label: 'Day 4', icon: 'coin', isBig: false },
    { day: 5, reward: 300, rewardType: 'coins', label: 'Day 5', icon: 'star', isBig: false },
    { day: 6, reward: 400, rewardType: 'coins', label: 'Day 6', icon: 'coin', isBig: false },
    { day: 7, reward: 1000, rewardType: 'coins', label: 'Day 7', icon: 'crown', isBig: true },
];

const DEFAULT_TASKS: DailyTask[] = [
    { id: '1', title: 'Complete a 5-minute Live Stream', desc: 'Go live in a room for 5 minutes', day: 1, category: 'Daily', type: 'coins', reward: 150, target: 1, isActive: true },
    { id: '2', title: 'Gift 5 different hosts in a single day', desc: 'Send gifts to 5 unique hosts', day: 2, category: 'Daily', type: 'coins', reward: 250, target: 5, isActive: true },
    { id: '3', title: 'Stay on mic for 10 minutes', desc: 'Sit on room mic and talk', day: 3, category: 'Daily', type: 'coins', reward: 100, target: 10, isActive: true },
    { id: '4', title: 'Send 10 messages in room chat', desc: 'Chat actively in any voice room', day: 4, category: 'Daily', type: 'coins', reward: 80, target: 10, isActive: true },
    { id: '5', title: 'Follow 3 new friends', desc: 'Expand your social network', day: 5, category: 'Daily', type: 'coins', reward: 120, target: 3, isActive: true },
    { id: '6', title: 'Share room link with friends', desc: 'Invite friends to join room', day: 6, category: 'Daily', type: 'coins', reward: 200, target: 1, isActive: true },
    { id: '7', title: 'Login 7 consecutive days', desc: 'Claim all 7 days streak', day: 7, category: 'Weekly', type: 'coins', reward: 500, target: 7, isActive: true },
];

export default function TasksPage() {
    const [isDailyTaskEnabled, setIsDailyTaskEnabled] = useState(true);
    const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
    const [loading, setLoading] = useState(true);
    const [savingCheckin, setSavingCheckin] = useState(false);
    const [savingTasks, setSavingTasks] = useState(false);

    // 7 Days Check-in State
    const [checkinRewards, setCheckinRewards] = useState<CheckinReward[]>(DEFAULT_7_DAYS);

    // Tasks State
    const [tasks, setTasks] = useState<DailyTask[]>(DEFAULT_TASKS);
    const [selectedDayFilter, setSelectedDayFilter] = useState<number>(-1); // -1: All, 0: Everyday, 1-7: Days

    // New Task Form
    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newDay, setNewDay] = useState('0');
    const [newCategory, setNewCategory] = useState('Daily');
    const [newReward, setNewReward] = useState('100');
    const [newTarget, setNewTarget] = useState('1');

    const loadConfig = async () => {
        try {
            setLoading(true);
            const res: any = await apiClient.get('/api/system-config/public');
            if (res?.data) {
                const d = res.data;
                if (d.isDailyTaskEnabled !== undefined) {
                    setIsDailyTaskEnabled(Boolean(d.isDailyTaskEnabled));
                }
                if (Array.isArray(d.dailyCheckinRewards) && d.dailyCheckinRewards.length === 7) {
                    setCheckinRewards(d.dailyCheckinRewards);
                }
                if (Array.isArray(d.dailyTasksList) && d.dailyTasksList.length > 0) {
                    setTasks(d.dailyTasksList);
                }
            }
        } catch (err: any) {
            console.warn('Failed to load system config for daily tasks:', err?.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadConfig();
    }, []);

    const handleToggleVisibility = async () => {
        try {
            setIsTogglingVisibility(true);
            const nextVal = !isDailyTaskEnabled;
            const res: any = await apiClient.post('/api/system-config/toggle', {
                feature: 'dailyTask',
                enabled: nextVal,
            });
            if (res?.success) {
                setIsDailyTaskEnabled(nextVal);
                toast.success(nextVal ? 'Daily Task is now LIVE in the App' : 'Daily Task is now HIDDEN from the App');
            } else {
                toast.error(res?.message || 'Failed to update visibility');
            }
        } catch (err: any) {
            toast.error(err.message || 'Error updating Daily Task visibility');
        } finally {
            setIsTogglingVisibility(false);
        }
    };

    // Checkin Reward updates
    const handleCheckinChange = (index: number, field: keyof CheckinReward, value: any) => {
        setCheckinRewards(prev => {
            const next = [...prev];
            next[index] = { ...next[index], [field]: value };
            return next;
        });
    };

    const handleSaveCheckinRewards = async () => {
        setSavingCheckin(true);
        try {
            const res: any = await apiClient.post('/api/system-config/toggle', {
                dailyCheckinRewards: checkinRewards,
            });
            if (res?.success) {
                toast.success('7-Day Check-in streak rewards saved successfully!');
            } else {
                toast.error(res?.message || 'Failed to save check-in rewards');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save check-in rewards');
        } finally {
            setSavingCheckin(false);
        }
    };

    // Task Management
    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim()) return;

        const newTask: DailyTask = {
            id: Date.now().toString(),
            title: newTitle.trim(),
            desc: newDesc.trim() || newTitle.trim(),
            day: parseInt(newDay) || 0,
            category: newCategory,
            type: 'coins',
            reward: parseInt(newReward) || 50,
            target: parseInt(newTarget) || 1,
            isActive: true,
        };

        const updatedTasks = [newTask, ...tasks];
        setTasks(updatedTasks);
        setNewTitle('');
        setNewDesc('');
        setNewReward('100');
        setNewTarget('1');
        toast.success(`Task "${newTask.title}" added to list!`);

        // Auto-save to server
        try {
            await apiClient.post('/api/system-config/toggle', { dailyTasksList: updatedTasks });
        } catch (_) {}
    };

    const handleDeleteTask = async (id: string) => {
        const updated = tasks.filter(t => t.id !== id);
        setTasks(updated);
        toast.success('Task removed');
        try {
            await apiClient.post('/api/system-config/toggle', { dailyTasksList: updated });
        } catch (_) {}
    };

    const handleToggleTaskStatus = async (id: string) => {
        const updated = tasks.map(t => (t.id === id ? { ...t, isActive: !t.isActive } : t));
        setTasks(updated);
        try {
            await apiClient.post('/api/system-config/toggle', { dailyTasksList: updated });
        } catch (_) {}
    };

    const handleSaveAllTasks = async () => {
        setSavingTasks(true);
        try {
            const res: any = await apiClient.post('/api/system-config/toggle', {
                dailyTasksList: tasks,
            });
            if (res?.success) {
                toast.success('All tasks saved and updated in the app!');
            } else {
                toast.error(res?.message || 'Failed to save tasks');
            }
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save tasks');
        } finally {
            setSavingTasks(false);
        }
    };

    const filteredTasks = tasks.filter(t => {
        if (selectedDayFilter === -1) return true;
        if (selectedDayFilter === 0) return t.day === 0;
        return t.day === selectedDayFilter;
    });

    const getIconEmoji = (icon: string) => {
        switch (icon) {
            case 'crown': return '👑';
            case 'gift': return '🎁';
            case 'star': return '⭐';
            case 'flame': return '🔥';
            case 'gem': return '💎';
            default: return '🪙';
        }
    };

    return (
        <div className="space-y-8 pb-12">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                        Daily Achievements & 7-Day Rewards
                    </h2>
                    <p className="text-muted-foreground mt-1 font-medium font-sans">
                        Full day-wise control of 7-day sign-in streak coins, daily room challenges, and app visibility.
                    </p>
                </div>
                <Button variant="outline" size="sm" onClick={loadConfig} className="gap-2">
                    <RefreshCw className="h-4 w-4" /> Sync from Server
                </Button>
            </div>

            {/* 1. Daily Task App Live Visibility Card */}
            <Card className="border-border/60 bg-slate-900/60 backdrop-blur-md">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div className="space-y-1">
                            <CardTitle className="text-lg font-semibold flex items-center gap-2 text-slate-100">
                                {isDailyTaskEnabled ? (
                                    <Eye className="h-5 w-5 text-emerald-400" />
                                ) : (
                                    <EyeOff className="h-5 w-5 text-rose-400" />
                                )}
                                App Daily Task Visibility
                            </CardTitle>
                            <CardDescription className="text-sm text-slate-400">
                                Controls whether the Daily Task floating banner and check-in pop-up appear in the mobile app.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-3">
                            <Badge
                                variant="outline"
                                className={
                                    isDailyTaskEnabled
                                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-semibold px-3 py-1"
                                        : "border-rose-500/40 bg-rose-500/10 text-rose-400 font-semibold px-3 py-1"
                                }
                            >
                                {isDailyTaskEnabled ? "● LIVE IN APP" : "○ HIDDEN FROM APP"}
                            </Badge>
                            <Button
                                onClick={handleToggleVisibility}
                                disabled={isTogglingVisibility}
                                className={
                                    isDailyTaskEnabled
                                        ? "bg-rose-600 hover:bg-rose-700 text-white font-medium shadow-sm transition-all"
                                        : "bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition-all"
                                }
                            >
                                {isTogglingVisibility && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {isDailyTaskEnabled ? "Hide from App" : "Make Live in App"}
                            </Button>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            {/* 2. 7-Day Check-in Streak Rewards Manager */}
            <Card className="border-border/60 bg-slate-900/60 backdrop-blur-md">
                <CardHeader>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-lg text-slate-100">
                                <CalendarCheck className="h-5 w-5 text-amber-400" />
                                7-Day Check-in Streak Coins Rewards (Day 1 - Day 7)
                            </CardTitle>
                            <CardDescription className="text-xs text-slate-400 mt-1">
                                Customize the exact coins given to users on each day of their 7-day sign-in streak in the app.
                            </CardDescription>
                        </div>
                        <Button
                            onClick={handleSaveCheckinRewards}
                            disabled={savingCheckin}
                            className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2 text-xs"
                        >
                            {savingCheckin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            {savingCheckin ? 'Saving…' : 'Save 7-Day Rewards'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                        {checkinRewards.map((item, idx) => (
                            <div
                                key={item.day}
                                className={`rounded-xl p-3 border flex flex-col justify-between transition-all ${
                                    item.isBig
                                        ? 'bg-gradient-to-b from-amber-500/20 to-purple-500/10 border-amber-500/40 shadow-lg shadow-amber-500/10'
                                        : 'bg-black/40 border-white/10'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-extrabold text-xs text-slate-200">
                                        Day {item.day}
                                    </span>
                                    <span className="text-lg">
                                        {getIconEmoji(item.icon)}
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    <div>
                                        <label className="text-[10px] text-muted-foreground uppercase font-bold block mb-1">
                                            Coins Reward
                                        </label>
                                        <div className="relative">
                                            <Input
                                                type="number"
                                                min={1}
                                                value={item.reward}
                                                onChange={e => handleCheckinChange(idx, 'reward', parseInt(e.target.value) || 0)}
                                                className="h-8 text-xs font-mono font-bold pl-7 bg-slate-950 border-white/10 text-amber-300"
                                            />
                                            <span className="absolute left-2 top-2 text-xs">🪙</span>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[10px] text-muted-foreground uppercase font-bold block mb-1">
                                            Icon
                                        </label>
                                        <select
                                            value={item.icon || 'coin'}
                                            onChange={e => handleCheckinChange(idx, 'icon', e.target.value)}
                                            className="w-full h-7 rounded-md bg-slate-950 border border-white/10 text-[11px] text-slate-300 px-1 focus:outline-none focus:border-amber-400"
                                        >
                                            <option value="coin">🪙 Coin</option>
                                            <option value="gift">🎁 Gift</option>
                                            <option value="star">⭐ Star</option>
                                            <option value="crown">👑 Crown</option>
                                            <option value="flame">🔥 Flame</option>
                                            <option value="gem">💎 Gem</option>
                                        </select>
                                    </div>

                                    <div className="flex items-center justify-between pt-1">
                                        <span className="text-[10px] text-muted-foreground">Mega Box</span>
                                        <Switch
                                            checked={Boolean(item.isBig)}
                                            onCheckedChange={val => handleCheckinChange(idx, 'isBig', val)}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* 3. Daily & Growth Tasks Manager */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Add Task Form */}
                <Card className="glass-card md:col-span-1 h-fit">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-slate-200 text-base">
                            <Plus size={18} className="text-emerald-400" />
                            Add Day-wise Task
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Create a specific task challenge assigned to a streak day or for all days.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateTask} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Task Title</label>
                                <Input
                                    placeholder="e.g. Talk on Mic for 10 minutes"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    required
                                    className="h-9 text-xs"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">Description</label>
                                <Input
                                    placeholder="e.g. Sit on room mic and talk"
                                    value={newDesc}
                                    onChange={(e) => setNewDesc(e.target.value)}
                                    className="h-9 text-xs"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">Day Assignment</label>
                                    <select
                                        value={newDay}
                                        onChange={e => setNewDay(e.target.value)}
                                        className="w-full h-9 rounded-md bg-slate-950 border border-white/10 text-xs text-slate-300 px-2 focus:outline-none focus:border-emerald-400"
                                    >
                                        <option value="0">Everyday (All)</option>
                                        <option value="1">Day 1</option>
                                        <option value="2">Day 2</option>
                                        <option value="3">Day 3</option>
                                        <option value="4">Day 4</option>
                                        <option value="5">Day 5</option>
                                        <option value="6">Day 6</option>
                                        <option value="7">Day 7</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">Category</label>
                                    <select
                                        value={newCategory}
                                        onChange={e => setNewCategory(e.target.value)}
                                        className="w-full h-9 rounded-md bg-slate-950 border border-white/10 text-xs text-slate-300 px-2 focus:outline-none focus:border-emerald-400"
                                    >
                                        <option value="Daily">Daily Task</option>
                                        <option value="Growth">Growth Task</option>
                                        <option value="Weekly">Weekly Task</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">Coins Reward</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            value={newReward}
                                            onChange={(e) => setNewReward(e.target.value)}
                                            required
                                            className="h-9 text-xs pl-7"
                                        />
                                        <span className="absolute left-2 top-2 text-xs">🪙</span>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">Target Goal</label>
                                    <Input
                                        type="number"
                                        value={newTarget}
                                        onChange={(e) => setNewTarget(e.target.value)}
                                        required
                                        className="h-9 text-xs"
                                    />
                                </div>
                            </div>

                            <Button type="submit" className="w-full font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                                Add Task
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Tasks List Table */}
                <Card className="glass-card md:col-span-2">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <CardTitle className="flex items-center gap-2 text-slate-200 text-base">
                                <ListTodo size={18} className="text-emerald-400" />
                                Active Daily & Growth Tasks
                            </CardTitle>
                            <Button
                                size="sm"
                                onClick={handleSaveAllTasks}
                                disabled={savingTasks}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
                            >
                                {savingTasks ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                {savingTasks ? 'Saving…' : 'Save All Tasks'}
                            </Button>
                        </div>

                        {/* Day Filter Pills */}
                        <div className="flex items-center gap-1.5 flex-wrap pt-2">
                            {[-1, 0, 1, 2, 3, 4, 5, 6, 7].map(day => (
                                <button
                                    key={day}
                                    type="button"
                                    onClick={() => setSelectedDayFilter(day)}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                                        selectedDayFilter === day
                                            ? 'bg-emerald-500 text-slate-950 font-bold'
                                            : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    {day === -1 ? 'All' : day === 0 ? 'Everyday' : `Day ${day}`}
                                </button>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="font-bold text-slate-300 text-xs">Task Objective</TableHead>
                                    <TableHead className="font-bold text-slate-300 text-xs">Day</TableHead>
                                    <TableHead className="font-bold text-slate-300 text-xs">Reward</TableHead>
                                    <TableHead className="font-bold text-slate-300 text-xs">Target</TableHead>
                                    <TableHead className="font-bold text-slate-300 text-xs">Status</TableHead>
                                    <TableHead className="text-right font-bold text-slate-300 text-xs">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredTasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                                            No tasks found for this day filter.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredTasks.map((task) => (
                                        <TableRow key={task.id} className="hover:bg-muted/30">
                                            <TableCell className="font-bold text-slate-200 text-xs">
                                                <div>{task.title}</div>
                                                {task.desc && <div className="text-[10px] text-muted-foreground font-normal">{task.desc}</div>}
                                            </TableCell>
                                            <TableCell className="text-xs font-mono">
                                                <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-white/10">
                                                    {task.day === 0 ? 'Everyday' : `Day ${task.day}`}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-bold text-amber-400 text-xs">
                                                +{task.reward} 🪙
                                            </TableCell>
                                            <TableCell className="font-semibold text-slate-300 text-xs">
                                                {task.target} counts
                                            </TableCell>
                                            <TableCell>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleTaskStatus(task.id)}
                                                    className="focus:outline-none"
                                                >
                                                    <Badge
                                                        variant="outline"
                                                        className={`text-[10px] cursor-pointer py-0 px-2 ${
                                                            task.isActive
                                                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 font-semibold'
                                                                : 'border-slate-700 bg-slate-800 text-slate-400'
                                                        }`}
                                                    >
                                                        {task.isActive ? 'Active' : 'Disabled'}
                                                    </Badge>
                                                </button>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    className="h-7 w-7 p-0"
                                                    onClick={() => handleDeleteTask(task.id)}
                                                >
                                                    <Trash2 size={13} />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
