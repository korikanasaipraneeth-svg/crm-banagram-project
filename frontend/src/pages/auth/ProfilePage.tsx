import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Camera, User, Mail, Shield, Building2, UploadCloud, Save, Info, AlertCircle, CheckCircle2, Clock, Activity, MapPin } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { currentUser, updateProfile } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(currentUser?.firstName || currentUser?.name?.split(' ')[0] || '');
  const [lastName, setLastName] = useState(currentUser?.lastName || currentUser?.name?.split(' ').slice(1).join(' ') || '');
  const [profilePicture, setProfilePicture] = useState(currentUser?.profilePicture || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  React.useEffect(() => {
    if (currentUser) {
      setFirstName(currentUser.firstName || currentUser.name?.split(' ')[0] || '');
      setLastName(currentUser.lastName || currentUser.name?.split(' ').slice(1).join(' ') || '');
      setEmail(currentUser.email || '');
      setProfilePicture(currentUser.profilePicture || '');
    }
  }, [currentUser]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setSuccessMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setErrorMsg('Only JPEG, JPG, and PNG formats are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setErrorMsg('Failed to read the selected image file.');
    };
    reader.onloadend = () => {
      const rawDataUrl = reader.result as string;
      if (!rawDataUrl) {
        setErrorMsg('Could not decode selected image.');
        return;
      }
      // Keep small images verbatim; compress/resize larger photos to max 512px so PostgreSQL/API payload remains fast & under 2MB
      if (rawDataUrl.length <= 280 * 1024) {
        setProfilePicture(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => setErrorMsg('Unsupported or corrupted image file.');
      img.onload = () => {
        try {
          const maxDim = 512;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || maxDim) * scale));
          canvas.height = Math.max(1, Math.round((img.height || maxDim) * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setProfilePicture(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setProfilePicture(compressed);
        } catch {
          setErrorMsg('Failed to optimize image size. Please try a smaller photo.');
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await updateProfile({ firstName, lastName, email, profilePicture });
      if (res.success) {
        setSuccessMsg('Profile updated successfully. Higher authorities have been notified for audit compliance.');
        setIsEditing(false);
      } else {
        setErrorMsg(res.error || 'Failed to update profile.');
      }
    } catch (err) {
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!currentUser) return null;

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="max-w-5xl mx-auto pb-12 animate-fade-in relative z-10 w-full">
      {/* Banner Area */}
      <div className="h-44 md:h-52 w-full rounded-3xl bg-gradient-to-r from-brand-navy via-brand-blue to-indigo-600 relative overflow-hidden shadow-xl">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-10 rounded-full blur-3xl transform translate-x-32 -translate-y-32" />
      </div>

      <div className="px-4 md:px-8 -mt-16 relative z-20">
        {/* Header Action Row */}
        <div className="bg-white/95 dark:bg-surface-dark/95 backdrop-blur-md border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 md:p-6 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div className="flex items-center gap-5">
            <div className="relative group shrink-0">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-white dark:border-[#07111F] shadow-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center transition-transform hover:scale-105 duration-300">
                {profilePicture ? (
                  <img src={profilePicture} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 md:w-14 md:h-14 text-slate-400" />
                )}
              </div>
              
              {isEditing && (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-brand-blue text-white text-[11px] font-semibold hover:bg-blue-600 transition-colors"
                  >
                    Upload Photo
                  </button>
                  {profilePicture && (
                    <button
                      type="button"
                      onClick={() => setProfilePicture('')}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold hover:bg-rose-100 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageChange} 
                className="hidden" 
                accept=".jpg,.jpeg,.png" 
              />
            </div>
            
            <div className="pb-2 md:pb-4">
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                {currentUser.name}
                {currentUser.role.includes('Admin') && (
                  <span className="bg-brand-gold/20 text-brand-gold text-xs px-2 py-1 rounded-full uppercase tracking-wider font-bold">VIP</span>
                )}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 font-medium mt-1 md:mt-2 text-sm md:text-base">
                Manage your enterprise identity and preferences
              </p>
            </div>
          </div>
          
          <div className="w-full md:w-auto flex justify-end mt-4 md:mt-0 pb-4">
            {!isEditing ? (
              <button 
                onClick={() => setIsEditing(true)}
                className="w-full md:w-auto px-6 py-2.5 bg-gradient-to-r from-brand-blue to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-brand-blue/30 hover:-translate-y-0.5 transition-all duration-300"
              >
                Edit Profile
              </button>
            ) : (
              <div className="flex w-full md:w-auto items-center gap-3">
                <button 
                  onClick={() => setIsEditing(false)}
                  className="flex-1 md:flex-none px-6 py-2.5 bg-slate-100 dark:bg-surface-dark-subtle text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 transition"
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5 transition-all duration-300"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="flex items-center gap-3 p-4 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-200 dark:border-rose-900/50 mb-8 shadow-sm animate-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-semibold">{errorMsg}</span>
          </div>
        )}
        
        {successMsg && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 mb-8 shadow-sm animate-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-sm font-semibold">{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Side: Summary & Meta */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-surface-dark rounded-[2rem] shadow-sm border border-slate-200/60 dark:border-border-dark p-7">
              <h3 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-6">Identity Summary</h3>
              
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-brand-blue">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Role</p>
                    <p className="font-bold text-slate-900 dark:text-white">{currentUser.role}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-600">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Organization</p>
                    <p className="font-bold text-slate-900 dark:text-white">{currentUser.organizationName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Status</p>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <p className="font-bold text-slate-900 dark:text-white">Active Account</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-brand-blue/5 to-purple-600/5 rounded-[2rem] p-6 border border-brand-blue/10 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-brand-blue" />
                <span className="font-bold text-slate-900 dark:text-white">Audit Trail Active</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Any changes made to your profile are automatically logged and synchronized with higher authorities for enterprise compliance.
              </p>
            </div>
          </div>

          {/* Right Side: Form / Details */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white dark:bg-surface-dark rounded-[2rem] shadow-sm border border-slate-200/60 dark:border-border-dark p-7 md:p-10">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-3">
                <User className="w-6 h-6 text-brand-blue" />
                Personal Information
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">First Name</label>
                  {isEditing ? (
                    <input 
                      type="text" 
                      value={firstName} 
                      onChange={e => setFirstName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue text-slate-900 dark:text-white font-medium transition-all"
                      placeholder="Enter first name"
                    />
                  ) : (
                    <div className="w-full px-4 py-3 bg-slate-50/50 dark:bg-surface-dark-subtle/50 border border-slate-100 dark:border-surface-dark-elevated rounded-xl text-slate-900 dark:text-white font-semibold">
                      {firstName || '-'}
                    </div>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Last Name</label>
                  {isEditing ? (
                    <input 
                      type="text" 
                      value={lastName} 
                      onChange={e => setLastName(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue text-slate-900 dark:text-white font-medium transition-all"
                      placeholder="Enter last name"
                    />
                  ) : (
                    <div className="w-full px-4 py-3 bg-slate-50/50 dark:bg-surface-dark-subtle/50 border border-slate-100 dark:border-surface-dark-elevated rounded-xl text-slate-900 dark:text-white font-semibold">
                      {lastName || '-'}
                    </div>
                  )}
                </div>
                
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Email Address</label>
                  {isEditing ? (
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="email" 
                        value={email} 
                        onChange={e => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue text-slate-900 dark:text-white font-medium transition-all"
                        placeholder="Enter email address"
                      />
                    </div>
                  ) : (
                    <div className="w-full px-4 py-3 bg-slate-100 dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark rounded-xl text-slate-500 dark:text-slate-400 font-medium cursor-not-allowed flex items-center justify-between">
                      <span className="truncate flex items-center gap-2">
                        <Mail className="w-4 h-4 opacity-50" />
                        {currentUser.email}
                      </span>
                      <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md font-extrabold uppercase tracking-widest">Locked</span>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1 pl-1">Email addresses are governed by your organizational domain policy.</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white dark:bg-surface-dark rounded-[2rem] shadow-sm border border-slate-200/60 dark:border-border-dark p-7 md:p-10">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-3">
                <Clock className="w-6 h-6 text-brand-blue" />
                Regional & Metadata
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Region / Timezone
                  </label>
                  <div className="w-full px-4 py-3 bg-slate-50/50 dark:bg-surface-dark-subtle/50 border border-slate-100 dark:border-surface-dark-elevated rounded-xl text-slate-700 dark:text-slate-300 font-medium">
                    {timezone.replace('_', ' ')}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Department Scope</label>
                  <div className="w-full px-4 py-3 bg-slate-50/50 dark:bg-surface-dark-subtle/50 border border-slate-100 dark:border-surface-dark-elevated rounded-xl text-slate-700 dark:text-slate-300 font-medium">
                    {currentUser.department || 'Enterprise Root'}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
