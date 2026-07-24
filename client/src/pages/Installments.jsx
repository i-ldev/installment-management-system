import { useState, useEffect } from 'react';
import installmentService from '../services/installmentService';
import ScheduleTable from '../components/installments/ScheduleTable';

const Installments = () => {
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPlans = async () => {
    try {
      const { data } = await installmentService.getPlans();
      setPlans(data);
    } catch (error) {
      console.error('Error fetching plans', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  if (loading) return <div>Loading installments...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">Installment Plans</h1>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monthly Amt</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {plans.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No installment plans found.</td></tr>
            ) : (
              plans.map((plan) => (
                <tr key={plan._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {plan.saleId?.customerId?.name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{plan.durationMonths || 0} Months</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">Rs {(Number(plan.monthlyAmount) || 0).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                     <span className={`px-2 py-1 rounded text-xs ${plan.status === 'active' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                      {plan.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onClick={() => setSelectedPlan(plan)} className="text-indigo-600 hover:text-indigo-900">
                      View Schedule
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedPlan && (
        <ScheduleTable 
          plan={selectedPlan} 
          onClose={() => setSelectedPlan(null)} 
          onPaymentRecorded={() => {
            setSelectedPlan(null);
            fetchPlans(); 
          }} 
        />
      )}
    </div>
  );
};

export default Installments;