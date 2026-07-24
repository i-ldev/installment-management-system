import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // NEW
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import reportService from '../services/reportService';

// Icons for the KPI cards
const icons = {
  sales: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  customers: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  active: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  overdue: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
};

const Dashboard = () => {
  const navigate = useNavigate(); // NEW
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [focusData, setFocusData] = useState({ plan: null, payments: [], chartData: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, activityRes, focusRes] = await Promise.all([
          reportService.getDashboardSummary(),
          reportService.getRecentActivity(),
          reportService.getDashboardFocus()
        ]);
        setStats(summaryRes.data);
        setActivity(activityRes.data);
        setFocusData(focusRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="animate-pulse p-8 text-lg font-medium text-gray-500">Loading premium dashboard...</div>;
  if (!stats) return <div className="p-8 text-red-500">Failed to load dashboard data.</div>;

  // Premium KPI Cards Configuration (Added 'link' for navigation)
  const cards = [
    { name: "Today's Sales", value: `Rs ${(stats.todaySalesTotal || 0).toLocaleString()}`, change: "Today", icon: icons.sales, color: 'text-blue-600', bg: 'bg-blue-50', link: '/sales' },
    { name: 'Total Customers', value: stats.totalCustomers || 0, change: "Registered", icon: icons.customers, color: 'text-indigo-600', bg: 'bg-indigo-50', link: '/customers' },
    { name: 'Active Installments', value: stats.activeInstallmentsCount || 0, change: `${stats.closedInstallmentsCount || 0} Closed`, icon: icons.active, color: 'text-green-600', bg: 'bg-green-50', link: '/sales' },
    { name: 'Overdue Clients', value: stats.overdueCount || 0, change: "Needs attention", icon: icons.overdue, color: 'text-red-600', bg: 'bg-red-50', link: '/sales' },
  ];

  const formatPrice = (val) => `Rs ${(Number(val) || 0).toLocaleString()}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
        <p className="text-gray-500 text-sm">Welcome back! Here's what's happening today.</p>
      </div>
      
      {/* Premium KPI Cards Row (Now Clickable) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((stat) => (
          <div 
            key={stat.name} 
            onClick={() => navigate(stat.link)} 
            className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between hover:shadow-md hover:border-blue-200 transition-all cursor-pointer"
          >
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">{stat.name}</p>
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-xs mt-2 font-semibold text-gray-400">{stat.change}</p>
            </div>
            <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Recent Activity Table (2/3 width) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-800">Recent Sales & Payments</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-500 uppercase tracking-wider border-y border-gray-100">
                <tr>
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium">Description</th>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {activity.length === 0 ? (
                  <tr><td colSpan="4" className="p-8 text-center text-gray-400">No recent activity.</td></tr>
                ) : (
                  activity.map((act, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="p-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${act.type === 'Sale' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>
                          {act.type}
                        </span>
                      </td>
                      <td className="p-3 text-gray-700 font-medium">{act.description}</td>
                      <td className="p-3 text-gray-400">{new Date(act.date).toLocaleDateString()}</td>
                      <td className="p-3 text-right font-bold text-gray-800">{formatPrice(act.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Customer Focus Panel (1/3 width) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Customer Focus</h3>
          
          {focusData.plan ? (
            <>
              <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-100">
                <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Latest Active Plan</p>
                <p className="text-xl font-bold text-gray-800 mt-1">{focusData.plan.saleId?.customerId?.name || 'Unknown'}</p>
                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-gray-500">Total Amount</span>
                  <span className="font-bold text-gray-800">{formatPrice(focusData.plan.totalAmount)}</span>
                </div>
              </div>

              {/* Centered Donut Chart */}
              <div className="relative h-48 w-full mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={focusData.chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {focusData.chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatPrice(value)} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Text */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <p className="text-xs text-gray-400">Paid</p>
                  <p className="text-lg font-bold text-gray-700">
                    {Math.round((focusData.chartData[0]?.value / (focusData.chartData[0]?.value + focusData.chartData[1]?.value || 1)) * 100)}%
                  </p>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex justify-center gap-6 mb-6 text-sm border-b pb-4">
                {focusData.chartData.map((entry, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                    <span className="text-gray-500">{entry.name}</span>
                    <span className="font-semibold text-gray-800">{formatPrice(entry.value)}</span>
                  </div>
                ))}
              </div>

              {/* Recent Payments for this plan */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Recent Payments</p>
                {focusData.payments.length === 0 ? (
                  <p className="text-sm text-gray-400">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {focusData.payments.map(p => (
                      <div key={p._id} className="flex justify-between items-center text-sm bg-white border border-gray-100 p-2 rounded-lg">
                        <span className="text-gray-600">{new Date(p.paymentDate).toLocaleDateString()}</span>
                        <span className="font-bold text-green-600">+ {formatPrice(p.amountPaid)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-50 rounded-xl m-4">
              <p className="text-gray-400 text-sm p-8 text-center">No active installment plans to display.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;