
import React, { useState } from 'react';
import { User, AppEnvironment } from '../types';
import { useApp } from '../core/state/AppContext';
import { LogIn, ShieldCheck, ChevronRight, Lock, AlertTriangle, FlaskConical, Server } from 'lucide-react';

interface LoginViewProps {
    users: User[];
    onLogin: (userId: string, password: string) => boolean;
}

const EnvironmentBanner: React.FC<{ environment: AppEnvironment }> = ({ environment }) => {
    const getBannerStyle = () => {
        switch (environment) {
            case 'UAT':
                return { icon: <AlertTriangle size={16} />, text: 'UAT Environment', className: 'bg-orange-100 text-orange-800' };
            case 'Development':
                return { icon: <FlaskConical size={16} />, text: 'Development', className: 'bg-blue-100 text-blue-800' };
            case 'Production':
                return { icon: <Server size={16} />, text: 'Production', className: 'bg-green-100 text-green-800' };
            default:
                return { icon: <Server size={16} />, text: 'Production', className: 'bg-gray-100 text-gray-800' };
        }
    };

    const { icon, text, className } = getBannerStyle();

    return (
        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${className}`}>
            {icon}
            <span className="ml-2">{text}</span>
        </div>
    );
};

const LoginView: React.FC<LoginViewProps> = ({ users, onLogin }) => {
    const { appEnvironment } = useApp();
    const [selectedUserId, setSelectedUserId] = useState(users[0]?.id || '');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (selectedUserId) {
            const success = onLogin(selectedUserId, password);
            if (!success) {
                setError('Invalid password. Please try again.');
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
                <div className="bg-indigo-600 p-10 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-full bg-white/10 opacity-20 transform -skew-y-6 origin-top-left scale-150"></div>
                    <div className="relative z-10">
                        <div className="mx-auto bg-white/20 w-20 h-20 rounded-full flex items-center justify-center mb-4 backdrop-blur-md shadow-lg">
                            <ShieldCheck size={40} className="text-white" />
                        </div>
                        <h1 className="text-3xl font-extrabold text-white tracking-tight">Brookspeed</h1>
                        <p className="text-indigo-100 mt-2 font-medium">Intelligent Dispatch System</p>
                    </div>
                </div>
                
                <div className="p-8">
                    <div className="mb-6 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-bold text-gray-800">Welcome Back</h2>
                            <p className="text-gray-500 text-sm">Please log in to continue</p>
                        </div>
                        <EnvironmentBanner environment={appEnvironment} />
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-semibold border border-red-100 animate-fade-in">
                                {error}
                            </div>
                        )}
                        <div>
                            <label htmlFor="user" className="block text-sm font-semibold text-gray-700 mb-2">
                                Select Account
                            </label>
                            <div className="relative">
                                <select
                                    id="user"
                                    value={selectedUserId}
                                    onChange={(e) => setSelectedUserId(e.target.value)}
                                    className="block w-full pl-4 pr-10 py-3 text-gray-700 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent rounded-xl bg-gray-50 transition-all hover:bg-white"
                                >
                                    {users.map((user) => (
                                        <option key={user.id} value={user.id}>
                                            {user.name} — {user.role}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                                Password
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock size={18} className="text-gray-400" />
                                </div>
                                <input
                                    type="password"
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-4 py-3 text-gray-700 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent rounded-xl bg-gray-50 transition-all hover:bg-white"
                                    placeholder="Enter password"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="w-full flex justify-between items-center px-6 py-4 border border-transparent rounded-xl shadow-lg text-base font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all transform hover:scale-[1.02] active:scale-95 group"
                        >
                            <span className="flex items-center"><LogIn className="mr-2 h-5 w-5" /> Log In</span>
                            <ChevronRight className="h-5 w-5 opacity-70 group-hover:translate-x-1 transition-transform" />
                        </button>
                    </form>
                    
                    <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                        <p className="text-xs text-gray-400 font-medium">
                            Authorized Access Only &bull; v7.26
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginView;
