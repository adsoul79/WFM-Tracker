import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, AlertTriangle, CheckCircle, Clock, Award } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import liveData from '../data/live_qa_data.json';
import { useMemo } from 'react';

const StatCard = ({ title, value, icon: Icon, trend, colorClass, status }: any) => (
    <div className="kpi-card group">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-2 rounded-lg bg-slate-50 group-hover:bg-white transition-colors border border-slate-100 ${colorClass}`}>
                <Icon className="w-5 h-5" />
            </div>
            {trend !== undefined && (
                <span className={`text-xs font-medium flex items-center gap-1 ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    <TrendingUp className={`w-3 h-3 ${trend < 0 ? 'rotate-180' : ''}`} />
                    {Math.abs(trend)}%
                </span>
            )}
        </div>
        <span className="text-slate-500 text-sm font-medium">{title}</span>
        <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
            {status && <span className="text-xs text-slate-400 font-normal">{status}</span>}
        </div>
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-slate-50/50 to-transparent -mr-8 -mt-8 rounded-full pointer-events-none" />
    </div>
);

const ExecutiveOverview = () => {
    const stats = useMemo(() => {
        const total = liveData.length;
        const avgScore = liveData.reduce((acc, curr: any) => acc + (curr['Total Score'] || 0), 0) / total;
        const passes = liveData.filter((curr: any) => curr['Status'] === 'Pass').length;
        const passRate = (passes / total) * 100;
        const criticalErrors = liveData.filter((curr: any) => curr['Status'] === 'Fail').length;

        // Maturity Index Calculation (Simplified for UI)
        const maturity = (avgScore * 0.35) + (passRate * 0.25) + ((1 - (criticalErrors / total)) * 100 * 0.25) + 15;

        // Monthly data for chart
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyStats = months.map(m => ({ month: m, score: 0, count: 0 }));

        liveData.forEach((curr: any) => {
            const date = new Date(curr.Date);
            const mIdx = date.getMonth();
            if (mIdx >= 0 && mIdx < 12) {
                monthlyStats[mIdx].score += (curr['Total Score'] || 0);
                monthlyStats[mIdx].count += 1;
            }
        });

        const chartData = monthlyStats
            .filter(m => m.count > 0)
            .map(m => ({
                month: m.month,
                score: Math.round(m.score / m.count),
                sla: 95
            }));

        return {
            avgScore: avgScore.toFixed(1),
            passRate: passRate.toFixed(1),
            criticalErrors,
            maturity: Math.round(maturity),
            chartData,
            pieData: [
                { name: 'Passed', value: Math.round(passRate), color: '#10b981' },
                { name: 'Failed', value: Math.round(100 - passRate), color: '#ef4444' },
            ]
        };
    }, []);

    return (
        <DashboardLayout activePage="Executive Overview">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Avg QA Score"
                    value={`${stats.avgScore}%`}
                    icon={Award}
                    trend={2.1}
                    colorClass="text-blue-600"
                />
                <StatCard
                    title="SLA Compliance"
                    value={`${stats.passRate}%`}
                    icon={Clock}
                    trend={0.8}
                    colorClass="text-emerald-600"
                    status="Target 95%"
                />
                <StatCard
                    title="Critical Errors"
                    value={stats.criticalErrors}
                    icon={AlertTriangle}
                    trend={-5}
                    colorClass="text-rose-600"
                />
                <StatCard
                    title="QA Maturity Index"
                    value={stats.maturity}
                    icon={CheckCircle}
                    trend={1.4}
                    colorClass="text-indigo-600"
                    status={stats.maturity > 80 ? "Managed" : "Defined"}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="card-premium p-8 lg:col-span-2">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h4 className="text-slate-900 font-bold">QA Performance Trend</h4>
                            <p className="text-sm text-slate-500">Monthly QA score vs SLA Target</p>
                        </div>
                        <select className="bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg px-3 py-2 outline-none">
                            <option>Actual Data Trend</option>
                        </select>
                    </div>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats.chartData}>
                                <defs>
                                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} domain={[60, 100]} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    cursor={{ stroke: '#3b82f6', strokeWidth: 2 }}
                                />
                                <Area type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                                <Area type="monotone" dataKey="sla" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" fill="none" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card-premium p-8">
                    <h4 className="text-slate-900 font-bold mb-1">Pass vs Fail Rate</h4>
                    <p className="text-sm text-slate-500 mb-8">Overall evaluation distribution</p>
                    <div className="h-[250px] w-full flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats.pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={8}
                                    dataKey="value"
                                >
                                    {stats.pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-3xl font-bold text-slate-900">{stats.passRate}%</span>
                            <span className="text-xs text-slate-400 font-medium">Pass Rate</span>
                        </div>
                    </div>
                    <div className="space-y-3 mt-4">
                        {stats.pieData.map((item) => (
                            <div key={item.name} className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                                    <span className="text-slate-600 italic">{item.name}</span>
                                </div>
                                <span className="font-semibold text-slate-900">{item.value}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default ExecutiveOverview;
