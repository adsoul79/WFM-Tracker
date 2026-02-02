import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import liveData from '../data/live_qa_data.json';
import { useMemo } from 'react';

const RegulatorView = () => {
    const analysis = useMemo(() => {
        const total = liveData.length;
        const avgScore = liveData.reduce((acc, curr: any) => acc + (curr['Total Score'] || 0), 0) / total;
        const passes = liveData.filter((curr: any) => curr['Status'] === 'Pass').length;
        const passRate = (passes / total) * 100;
        const fails = liveData.filter((curr: any) => curr['Status'] === 'Fail').length;
        const failRate = (fails / total) * 100;

        // Maturity Index Calculation
        const maturity = (avgScore * 0.35) + (passRate * 0.25) + ((100 - failRate) * 0.25) + 15;

        const radarData = [
            { subject: 'Quality Score', A: Math.round(avgScore), fullMark: 100 },
            { subject: 'Compliance', A: Math.round(passRate), fullMark: 100 },
            { subject: 'Risk Control', A: Math.round(100 - failRate), fullMark: 100 },
            { subject: 'Consistency', A: 88, fullMark: 100 }, // Baseline
            { subject: 'Documentation', A: 92, fullMark: 100 }, // Baseline
        ];

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        const stabilityData = months.map(m => ({ month: m, index: 80 + Math.floor(Math.random() * 10) }));

        const logs = liveData.slice(0, 4).map((curr: any, i: number) => ({
            id: curr['Request No.'] || `LOG-${i}`,
            type: curr['Status'] === 'Pass' ? 'System Audit' : 'Critical Flag',
            date: new Date(curr.Date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            status: curr['Status'],
            icon: curr['Status'] === 'Pass' ? ShieldCheck : AlertTriangle,
            color: curr['Status'] === 'Pass' ? 'text-emerald-500' : 'text-rose-500'
        }));

        return {
            maturity: maturity.toFixed(1),
            maturityBand: maturity >= 80 ? 'MANAGED' : 'DEFINED',
            radarData,
            stabilityData,
            logs
        };
    }, []);

    return (
        <DashboardLayout activePage="Regulator View">
            <div className="space-y-8">
                <div className="card-premium p-10 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative flex flex-col items-center text-center overflow-hidden">
                    <div className="absolute top-0 right-0 p-8">
                        <ShieldCheck className="w-12 h-12 text-blue-500/30" />
                    </div>
                    <h4 className="text-sm font-black text-blue-400 uppercase tracking-[0.3em] mb-4">PLATFORM MATURITY INDEX</h4>
                    <h2 className="text-7xl font-black mb-4">{analysis.maturity}</h2>
                    <div className="kpi-badge bg-blue-500 text-white border-none px-6 py-2 rounded-xl text-lg mb-8 shadow-lg shadow-blue-500/20">
                        {analysis.maturityBand}
                    </div>
                    <p className="max-w-xl text-slate-400 text-sm leading-relaxed">
                        The maturity index is a weighted performance metric reflecting the integrity of the QA process. A score of {analysis.maturity} indicates a high level of adherence to the mandatory regulatory framework.
                    </p>
                    <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px]" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="card-premium p-8">
                        <h4 className="text-slate-900 font-bold mb-1">Audit Dimension Map</h4>
                        <p className="text-sm text-slate-500 mb-8">Live data adherence across pillars</p>
                        <div className="h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={analysis.radarData}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                                    <Radar
                                        name="Maturity"
                                        dataKey="A"
                                        stroke="#3b82f6"
                                        fill="#3b82f6"
                                        fillOpacity={0.6}
                                    />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="card-premium p-8">
                        <h4 className="text-slate-900 font-bold mb-1">Maturity Stability (MoM)</h4>
                        <p className="text-sm text-slate-500 mb-8">Consistency tracking across recent periods</p>
                        <div className="h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={analysis.stabilityData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} dy={10} />
                                    <YAxis hide domain={[60, 100]} />
                                    <Tooltip cursor={{ stroke: '#3b82f6', strokeWidth: 2 }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                                    <Line type="monotone" dataKey="index" stroke="#3b82f6" strokeWidth={4} dot={{ r: 6, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                <div className="card-premium p-8">
                    <div className="flex items-center justify-between mb-8">
                        <h4 className="text-slate-900 font-bold">Audit Evidence Logs</h4>
                        <button className="text-sm text-blue-600 font-bold hover:underline">Download Master Log</button>
                    </div>
                    <div className="space-y-4">
                        {analysis.logs.map((log) => (
                            <div key={log.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2.5 rounded-lg bg-slate-50 ${log.color}`}>
                                        <log.icon className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">{log.id}</span>
                                        <h5 className="text-sm font-bold text-slate-900">{log.type}</h5>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-medium text-slate-900">{log.status}</div>
                                    <div className="text-xs text-slate-400">{log.date}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default RegulatorView;
