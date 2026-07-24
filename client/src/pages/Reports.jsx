import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import reportService from '../services/reportService';

// Custom Tooltip for a premium look
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 shadow-lg rounded-md border border-gray-100">
        <p className="text-sm font-semibold text-gray-700 mb-1">{label}</p>
        <p className="text-sm text-blue-600 font-bold">
          Revenue: ${payload[0].value.toFixed(2)}
        </p>
        <p className="text-xs text-gray-500">
          Sales: {payload[0].payload.sales} transactions
        </p>
      </div>
    );
  }
  return null;
};

const Reports = () => {
  const [salesData, setSalesData] = useState([]);
  const [overdueList, setOverdueList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [salesRes, overdueRes] = await Promise.all([
          reportService.getMonthlySales(),
          reportService.getOverdueList()
        ]);
        setSalesData(salesRes.data);
        setOverdueList(overdueRes.data);
      } catch (error) {
        console.error('Error fetching reports', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="p-8 animate-pulse">Generating reports...</div>;

  // Calculate total revenue from the array
  const totalRevenue = salesData.reduce((sum, entry) => sum + entry.revenue, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Business Reports</h1>
        <p className="text-gray-500 text-sm">Analyze your store performance and outstanding balances.</p>
      </div>

      {/* Premium Sales Chart Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Monthly Sales Revenue</h3>
            <p className="text-sm text-gray-400">Last 6 months performance</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">Total Revenue</p>
            <p className="text-2xl font-bold text-gray-800">${totalRevenue.toFixed(2)}</p>
          </div>
        </div>
        
        <div className="h-80 w-full pl-2">
          {salesData.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-gray-400">No sales data available yet.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesData} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.2}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip cursor={{ fill: '#f9fafb' }} content={<CustomTooltip />} />
                <Bar dataKey="revenue" fill="url(#colorRevenue)" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Overdue List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Overdue Customers</h3>
            <p className="text-sm text-gray-400">Customers who missed their payment deadline.</p>
          </div>
          <span className="bg-red-50 text-red-600 text-xs font-semibold px-3 py-1 rounded-full">
            {overdueList.length} Overdue
          </span>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Late Months</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount Due</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {overdueList.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-400">No overdue payments. Great job!</td></tr>
            ) : (
              overdueList.map((customer) => (
                <tr key={customer._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.customerName}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{customer.overdueMonths} Month(s)</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-right text-red-600">
                    ${customer.overdueAmount.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Reports;