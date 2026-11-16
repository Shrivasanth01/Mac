'use client';

import React, { useState, useEffect } from 'react';
import { parentApi, ParentProfileData } from '../../../../lib/api/parent.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { User, Phone, MapPin, Briefcase, RefreshCw, GraduationCap, Shield } from 'lucide-react';

export default function GuardianProfilePage() {
  const [profile, setProfile] = useState<ParentProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const res = await parentApi.getProfile();
      setProfile(res);
    } catch (err) {
      console.error('Failed to load parent profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-walnut text-surface-white flex items-center justify-center font-bold text-2xl border border-sandstone shadow-sm">
            {profile?.first_name?.charAt(0) || 'P'}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Authorized Guardian Record</span>
              <Badge variant="walnut" size="sm" dot>Verified</Badge>
            </div>
            <h1 className="text-2xl font-semibold text-espresso tracking-tight">
              {profile?.full_name || 'Parent Profile'}
            </h1>
            <div className="flex items-center gap-3 text-xs text-taupe mt-1 flex-wrap">
              <span>Relation: <strong className="text-espresso">{profile?.relationship_type || 'Parent / Guardian'}</strong></span>
              <span>•</span>
              <span>Email: <strong className="text-espresso font-mono">{profile?.email}</strong></span>
              <span>•</span>
              <span>Phone: <strong className="text-espresso font-mono">{profile?.phone}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadProfile}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Contact Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Guardian Contact Information</CardTitle>
                <CardDescription>Official contacts registered for school alerts & bursar notices</CardDescription>
              </div>
              <User className="w-4 h-4 text-walnut" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Primary Phone</span>
                <span className="font-mono text-espresso font-semibold">{profile?.phone || '—'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Official Email</span>
                <span className="text-espresso">{profile?.email || '—'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Occupation</span>
                <span className="font-semibold text-espresso">{profile?.occupation || 'Professional'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Alternate Contact</span>
                <span className="font-mono text-espresso">{profile?.alternate_phone || profile?.emergency_contact || 'None registered'}</span>
              </div>
              <div className="col-span-2 p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Residential Address</span>
                <span className="text-espresso">
                  {profile?.address ? `${profile.address}, ${profile.city || ''} ${profile.state || ''} ${profile.postal_code || ''}` : 'On file with school admissions office'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Linked Children Cohorts */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Linked Wards Register</CardTitle>
                <CardDescription>Verified student relationships associated with this account</CardDescription>
              </div>
              <GraduationCap className="w-4 h-4 text-walnut" />
            </div>
          </CardHeader>
          <CardContent>
            {(!profile?.linked_children || profile.linked_children.length === 0) ? (
              <div className="py-6 text-center text-xs text-taupe">No linked children registered.</div>
            ) : (
              <div className="space-y-3">
                {profile.linked_children.map(child => (
                  <div
                    key={child.id}
                    className="p-3.5 bg-surface-ground rounded-xl border border-sandstone flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-espresso">{child.full_name}</div>
                      <div className="text-taupe text-[11px] mt-0.5">
                        Standard {child.class_name} — Section {child.section_name} • Roll #{child.roll_number ?? '1'}
                      </div>
                      <div className="text-taupeMuted text-[10px] font-mono mt-0.5">
                        Adm: {child.admission_number}
                      </div>
                    </div>
                    <Badge variant="walnut" size="sm">Active Ward</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

