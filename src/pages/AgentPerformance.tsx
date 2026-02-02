import { Search, Filter, ArrowUpRight, ArrowDownRight, MoreHorizontal } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import liveData from '../data/live_qa_data.json';
import { useMemo, useState } from 'react';

const AgentPerformance = () => {
    const [searchTerm, setSearchTerm] = useState('');

    const agents = useMemo(() => {
        const agentMap: Record<string, any> = {};

        liveData.forEach((curr: any) => {
            const name = curr['Employee Name'] || 'Unknown';
            if (!agentMap[name]) {
                agentMap[name] = {
                    name,
                    evaluations: 0,
                    totalScore: 0,
                    passes: 0,
                    critical: 0,
                };
            }
            agentMap[name].evaluations += 1;
            agentMap[name].totalScore += (curr['Total Score'] || 0);
            if (curr['Status'] === 'Pass') agentMap[name].passes += 1;
            if (curr['Status'] === 'Fail') agentMap[name].critical += 1;
        });

        return Object.values(agentMap).map((agent, index) => {
            const score = agent.totalScore / agent.evaluations;
            const sla = (agent.passes / agent.evaluations) * 100;

            let status = 'Medium';
            if (score >= 95 && agent.critical === 0) status = 'High';
            else if (agent.critical > 2 || score < 80) status = 'At Risk';

            return {
                id: index + 1,
                name: agent.name,
                evaluations: agent.evaluations,
                score: score.toFixed(1),
                sla: Math.round(sla),
                critical: agent.critical,
                status: status
            };
        }).sort((a, b) => parseFloat(b.score) - parseFloat(a.score));
    }, []);

    const filteredAgents = agents.filter(a =>
        a.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <DashboardLayout activePage="Agent Performance">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search agents by name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                    />
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                        <Filter className="w-4 h-4" />
                        Category: All
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors">
                        Export Report
                    </button>
                </div>
            </div>

            <div className="card-premium overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Agent Name</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Evaluations</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Avg Score</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">SLA Met</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Critical Errors</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Maturity</th>
                                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredAgents.map((agent) => (
                                <tr key={agent.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
                                                {agent.name.split(' ').map((n: string) => n[0]).join('')}
                                            </div>
                                            <span className="font-semibold text-slate-900">{agent.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center text-slate-600 font-medium">{agent.evaluations}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex items-center justify-center gap-1.5 font-bold text-slate-900">
                                            {agent.score}%
                                            {parseFloat(agent.score) > 90 ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-rose-500" />}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center text-slate-600 font-medium">{agent.sla}%</td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-2 py-1 rounded-md text-xs font-bold ${agent.critical > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                            {agent.critical}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`kpi-badge ${agent.status === 'High' ? 'bg-emerald-100 text-emerald-700' :
                                            agent.status === 'At Risk' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                                            }`}>
                                            {agent.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button className="p-1.5 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-200">
                                            <MoreHorizontal className="w-4 h-4 text-slate-400" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default AgentPerformance;
