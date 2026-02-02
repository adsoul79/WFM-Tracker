import React from 'react';
import { useLocation } from 'react-router-dom';

interface DashboardLayoutProps {
    children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
    const location = useLocation();
    
    const getPageTitle = (path: string) => {
        switch (path) {
            case '/': return 'Dashboard';
            case '/calendar': return 'Calendar';
            case '/team-visibility': return 'Team Visibility';
            case '/analytics': return 'Analytics & Insights';
            case '/employees': return 'Employee Management';
            case '/leave-types': return 'Leave Types Configuration';
            default: return 'Leave Tracker';
        }
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            <main className="flex-1 flex flex-col min-w-0">
                <header className="h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-10">
                    <h1 className="text-lg font-semibold text-slate-800">{getPageTitle(location.pathname)}</h1>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-medium text-slate-600">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                            Live Data: Leave Tracker
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300"></div>
                    </div>
                </header>
                <div className="p-8">
                    <div className="max-w-7xl mx-auto space-y-8">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
