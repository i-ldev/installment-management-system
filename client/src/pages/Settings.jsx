import { useState, useEffect } from 'react';
import settingsService from '../services/settingsService';
import toast from 'react-hot-toast';

const Settings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await settingsService.getSettings();
        setSettings(data);
      } catch (error) {
        console.error('Error fetching settings', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleToggle = (field) => {
    setSettings(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsService.updateSettings(settings);
      toast.success('Settings updated successfully!');
    } catch (error) {
      console.error('Error updating settings', error);
      toast.error('Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) return <div className="p-8">Loading settings...</div>;

  // Premium Toggle Switch Component
  const Toggle = ({ enabled, onChange }) => (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${enabled ? 'bg-blue-600' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">System Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Configure system preferences and business rules.</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Settings Forms (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* General Settings Card */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="mb-6">
              <h3 className="text-base font-semibold text-gray-800">General Settings</h3>
              <p className="text-xs text-gray-500 mt-1">Define the core financial rules for all new installment plans.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Down Payment */}
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1.5 block">Minimum Down Payment</label>
                <div className="relative">
                  <input 
                    type="number" 
                    min="0" 
                    max="100" 
                    value={settings.downPaymentPercent} 
                    onChange={(e) => setSettings({...settings, downPaymentPercent: Number(e.target.value)})}
                    className="w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-8" 
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-gray-400">%</span>
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1.5 block">Max Installment Duration</label>
                <div className="relative">
                  <input 
                    type="number" 
                    min="1" 
                    value={settings.maxDurationMonths} 
                    onChange={(e) => setSettings({...settings, maxDurationMonths: Number(e.target.value)})}
                    className="w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-16" 
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-gray-400">Months</span>
                </div>
              </div>

              {/* Late Fee */}
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1.5 block">Late Fee Amount</label>
                <div className="relative">
                  <input 
                    type="number" 
                    min="0" 
                    value={settings.lateFeeAmount} 
                    onChange={(e) => setSettings({...settings, lateFeeAmount: Number(e.target.value)})}
                    className="w-full border border-gray-200 rounded-md p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10" 
                  />
                  <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-gray-400">Rs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Preferences Card */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="mb-6">
              <h3 className="text-base font-semibold text-gray-800">Additional Preferences</h3>
              <p className="text-xs text-gray-500 mt-1">Toggle system behaviors and automation features.</p>
            </div>
            
            <div className="space-y-1 divide-y divide-gray-100">
              <div className="flex items-center justify-between py-4">
                <div className="pr-4">
                  <p className="text-sm font-medium text-gray-800">Allow Early Payment</p>
                  <p className="text-xs text-gray-500 mt-0.5">Allow customers to pay off installments before the due date.</p>
                </div>
                <Toggle enabled={settings.allowEarlyPayment} onChange={() => handleToggle('allowEarlyPayment')} />
              </div>
              
              <div className="flex items-center justify-between py-4">
                <div className="pr-4">
                  <p className="text-sm font-medium text-gray-800">Require Guarantor</p>
                  <p className="text-xs text-gray-500 mt-0.5">Force staff to enter guarantor details for installment sales.</p>
                </div>
                <Toggle enabled={settings.requireGuarantor} onChange={() => handleToggle('requireGuarantor')} />
              </div>
              
              <div className="flex items-center justify-between py-4">
                <div className="pr-4">
                  <p className="text-sm font-medium text-gray-800">Auto Mark Overdue</p>
                  <p className="text-xs text-gray-500 mt-0.5">Automatically mark payments as overdue if the due date passes.</p>
                </div>
                <Toggle enabled={settings.autoMarkOverdue} onChange={() => handleToggle('autoMarkOverdue')} />
              </div>
              
              <div className="flex items-center justify-between py-4">
                <div className="pr-4">
                  <p className="text-sm font-medium text-gray-800">Enable WhatsApp Notifications</p>
                  <p className="text-xs text-gray-500 mt-0.5">Show quick WhatsApp reminder buttons for due payments.</p>
                </div>
                <Toggle enabled={settings.enableWhatsappNotifications} onChange={() => handleToggle('enableWhatsappNotifications')} />
              </div>
            </div>
          </div>

          {/* Warning Note */}
          <div className="bg-amber-50 border-l-4 border-amber-400 text-amber-800 p-4 rounded-r-lg flex items-start gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0 mt-0.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide">Warning</p>
              <p className="text-xs mt-1">Changing core settings may affect existing installment plans. Please consult with management before modifying financial rules.</p>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button 
              type="submit" 
              disabled={saving}
              className="bg-blue-600 text-white px-8 py-2.5 rounded-md hover:bg-blue-700 font-medium text-sm disabled:opacity-50 transition-colors shadow-sm"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Right Column: System Information (1/3 width) */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 sticky top-6">
            <div className="mb-6">
              <h3 className="text-base font-semibold text-gray-800">System Information</h3>
              <p className="text-xs text-gray-500 mt-1">Details about your current software installation.</p>
            </div>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
                <span className="text-gray-500 text-xs">Software Name</span>
                <span className="font-semibold text-gray-800 text-sm">InstallMS Pro</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
                <span className="text-gray-500 text-xs">Environment</span>
                <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-xs">Production</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
                <span className="text-gray-500 text-xs">Database</span>
                <span className="font-medium text-gray-800 text-sm">MongoDB Atlas</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-gray-50">
                <span className="text-gray-500 text-xs">Currency</span>
                <span className="font-medium text-gray-800 text-sm">{settings.currency || 'PKR'}</span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="text-gray-500 text-xs">License Status</span>
                <span className="font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded text-xs">Active</span>
              </div>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
};

export default Settings;